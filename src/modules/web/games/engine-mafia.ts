import type { PartyChatMsg, PartyGameEngine, PartyPlayer } from './hub-core.js';
import { shuffleArray } from './hub-core.js';

export type MafiaRole = 'civilian' | 'mafia' | 'don' | 'sheriff' | 'doctor' | 'maniac' | 'lover';
export type MafiaPhase = 'lobby' | 'night' | 'morning' | 'day' | 'vote' | 'finished';
export type MafiaWinner = 'civilians' | 'mafia' | 'maniac';
export type MafiaTeam = 'civilians' | 'mafia' | 'maniac';

export interface MafiaRoleMeta {
  readonly role: MafiaRole;
  readonly label: string;
  readonly emoji: string;
  readonly team: MafiaTeam;
  readonly description: string;
}

export const MAFIA_ROLE_META: Readonly<Record<MafiaRole, MafiaRoleMeta>> = {
  civilian: {
    role: 'civilian',
    label: 'Мирный житель',
    emoji: '🧑',
    team: 'civilians',
    description: 'Вычисляй мафию днём и голосуй на городском суде.',
  },
  mafia: {
    role: 'mafia',
    label: 'Мафия',
    emoji: '🕶️',
    team: 'mafia',
    description: 'Ночью выбирай жертву с командой, днём притворяйся мирным.',
  },
  don: {
    role: 'don',
    label: 'Дон мафии',
    emoji: '🎩',
    team: 'mafia',
    description: 'Глава мафии: выбирает жертву и каждую ночь ищет Шерифа.',
  },
  sheriff: {
    role: 'sheriff',
    label: 'Шериф',
    emoji: '⭐',
    team: 'civilians',
    description: 'Каждую ночь проверяет игрока на принадлежность к мафии.',
  },
  doctor: {
    role: 'doctor',
    label: 'Доктор',
    emoji: '🩺',
    team: 'civilians',
    description: 'Ночью спасает выбранного игрока (себя нельзя лечить 2 ночи подряд).',
  },
  lover: {
    role: 'lover',
    label: 'Красотка',
    emoji: '💃',
    team: 'civilians',
    description: 'Ночью отвлекает выбранного игрока, отменяя его ночное действие.',
  },
  maniac: {
    role: 'maniac',
    label: 'Маньяк',
    emoji: '🔪',
    team: 'maniac',
    description: 'Одиночка: каждую ночь убивает выбранную цель. Побеждает, оставшись 1 на 1.',
  },
};

export interface MafiaConfig {
  nightSeconds: 30 | 45;
  daySeconds: 60 | 90 | 120;
  voteSeconds: 30 | 45;
  enableDoctor: boolean;
  enableSheriff: boolean;
  enableManiac: boolean;
  enableLover: boolean;
}

export interface MafiaParticipantInternal {
  playerId: string;
  name: string;
  avatar: string;
  color: string;
  role: MafiaRole;
  alive: boolean;
  diedRound: number | null;
  diedPhase: 'night' | 'vote' | null;
}

export interface MafiaInvestigationEntry {
  round: number;
  targetId: string;
  targetName: string;
  result: 'mafia' | 'peaceful' | 'sheriff' | 'not_sheriff';
}

export interface MafiaMorningReport {
  round: number;
  headline: string;
  summary: string;
  killedIds: string[];
  savedByDoctor: boolean;
}

export interface MafiaVoteResult {
  round: number;
  eliminatedId: string | null;
  eliminatedName: string | null;
  eliminatedRole: MafiaRole | null;
  summary: string;
  skipped: boolean;
  tie: boolean;
}

export interface MafiaHistoryItem {
  round: number;
  phase: 'night' | 'vote';
  text: string;
}

interface NightVoteEntry {
  targetId: string;
  ts: number;
}

export interface MafiaState {
  phase: MafiaPhase;
  round: number;
  config: MafiaConfig;
  phaseEndsAtMs: number | null;
  participants: MafiaParticipantInternal[];
  roleComposition: Record<MafiaRole, number>;

  // Секретные ночные действия (очищаются каждую ночь)
  mafiaVotes: Record<string, NightVoteEntry>;
  donCheckTargetId: string | null;
  sheriffTargetId: string | null;
  doctorTargetId: string | null;
  loverTargetId: string | null;
  maniacTargetId: string | null;
  doctorLastSelfHealRound: number | null;

  // Приватные журналы расследований и ночной фидбэк
  sheriffInvestigations: MafiaInvestigationEntry[];
  donInvestigations: MafiaInvestigationEntry[];
  nightFeedbackByPlayer: Record<string, string>;

  // Публичные итоги фаз
  morningReport: MafiaMorningReport | null;
  votes: Record<string, string>; // voterId -> targetId | 'skip'
  lastVoteResult: MafiaVoteResult | null;
  history: MafiaHistoryItem[];

  winner: MafiaWinner | null;
  winReason: string | null;
}

export interface MafiaParticipantPublic {
  playerId: string;
  name: string;
  avatar: string;
  color: string;
  alive: boolean;
  revealedRole: MafiaRole | null;
  revealedRoleMeta: MafiaRoleMeta | null;
  diedRound: number | null;
  diedPhase: 'night' | 'vote' | null;
  voted: boolean;
}

export interface MafiaTeammatePublic {
  playerId: string;
  name: string;
  avatar: string;
  role: 'mafia' | 'don';
  alive: boolean;
  nightVoteTargetId: string | null;
}

export interface MafiaSanitizedState {
  phase: MafiaPhase;
  round: number;
  config: MafiaConfig;
  phaseEndsAtMs: number | null;
  participants: MafiaParticipantPublic[];
  roleComposition: Record<MafiaRole, number>;

  // Персональная информация зрителя (античит)
  isParticipant: boolean;
  amAlive: boolean;
  myRole: MafiaRole | null;
  myRoleMeta: MafiaRoleMeta | null;
  canActTonight: boolean;
  myNightTarget: string | null;
  canDonCheck: boolean;
  myDonCheckTarget: string | null;
  doctorCanHealSelf: boolean;
  myInvestigations: MafiaInvestigationEntry[];
  mafiaTeammates: MafiaTeammatePublic[];
  myNightFeedback: string | null;
  myVote: string | null;

  // Публичные сводки фаз
  nightProgress: { acted: number; total: number } | null;
  morningReport: MafiaMorningReport | null;
  votes: Record<string, string>;
  voteCounts: Record<string, number>;
  lastVoteResult: MafiaVoteResult | null;
  history: MafiaHistoryItem[];

  winner: MafiaWinner | null;
  winReason: string | null;
  allRoles: Record<string, MafiaRole> | null;
}

const MORNING_DURATION_MS = 7_000;
const MIN_PLAYERS = 3;
const MAX_HISTORY = 24;

function isMafiaRole(role: MafiaRole): role is 'mafia' | 'don' {
  return role === 'mafia' || role === 'don';
}

function isNightActiveRole(role: MafiaRole): boolean {
  return role !== 'civilian';
}

function emptyRoleComposition(): Record<MafiaRole, number> {
  return {
    civilian: 0,
    mafia: 0,
    don: 0,
    sheriff: 0,
    doctor: 0,
    maniac: 0,
    lover: 0,
  };
}

function defaultConfig(): MafiaConfig {
  return {
    nightSeconds: 30,
    daySeconds: 90,
    voteSeconds: 30,
    enableDoctor: true,
    enableSheriff: true,
    enableManiac: false,
    enableLover: true,
  };
}

function findParticipant(state: MafiaState, playerId: string): MafiaParticipantInternal | undefined {
  return state.participants.find((p) => p.playerId === playerId);
}

function hasAliveRole(state: MafiaState, role: MafiaRole): boolean {
  return state.participants.some((p) => p.alive && p.role === role);
}

function pushHistory(state: MafiaState, item: MafiaHistoryItem): void {
  state.history.push(item);
  if (state.history.length > MAX_HISTORY) {
    state.history.splice(0, state.history.length - MAX_HISTORY);
  }
}

function buildRoleDeck(playerCount: number, config: MafiaConfig): MafiaRole[] {
  // 1 mafia/don для 3–5, 2 mafia для 6–8, 3 mafia для 9–14
  const mafiaTotal = playerCount <= 5 ? 1 : playerCount <= 8 ? 2 : 3;
  const roles: MafiaRole[] = ['don'];
  for (let i = 1; i < mafiaTotal; i++) {
    roles.push('mafia');
  }

  // Оставляем минимум 1 обычного мирного (не превышаем players.length - 1 спецролями)
  const maxTotalSpecials = Math.max(1, playerCount - 1);

  const tryAdd = (role: MafiaRole, enabled: boolean, minPlayersForRole: number): void => {
    if (!enabled) return;
    if (playerCount < minPlayersForRole) return;
    if (roles.length >= maxTotalSpecials) return;
    roles.push(role);
  };

  tryAdd('sheriff', config.enableSheriff, 3);
  tryAdd('doctor', config.enableDoctor, 3);
  tryAdd('maniac', config.enableManiac, 5);
  tryAdd('lover', config.enableLover, 4);

  while (roles.length < playerCount) {
    roles.push('civilian');
  }

  return shuffleArray(roles);
}

function clearNightActions(state: MafiaState): void {
  state.mafiaVotes = {};
  state.donCheckTargetId = null;
  state.sheriffTargetId = null;
  state.doctorTargetId = null;
  state.loverTargetId = null;
  state.maniacTargetId = null;
}

function getNightProgress(state: MafiaState): { acted: number; total: number } {
  let total = 0;
  let acted = 0;
  const sheriffAlive = hasAliveRole(state, 'sheriff');

  for (const p of state.participants) {
    if (!p.alive || !isNightActiveRole(p.role)) continue;
    total += 1;
    if (p.role === 'mafia') {
      if (state.mafiaVotes[p.playerId] !== undefined) acted += 1;
    } else if (p.role === 'don') {
      const votedKill = state.mafiaVotes[p.playerId] !== undefined;
      const checkedIfNeeded = !sheriffAlive || state.donCheckTargetId !== null;
      if (votedKill && checkedIfNeeded) acted += 1;
    } else if (p.role === 'sheriff') {
      if (state.sheriffTargetId !== null) acted += 1;
    } else if (p.role === 'doctor') {
      if (state.doctorTargetId !== null) acted += 1;
    } else if (p.role === 'lover') {
      if (state.loverTargetId !== null) acted += 1;
    } else if (p.role === 'maniac') {
      if (state.maniacTargetId !== null) acted += 1;
    }
  }

  return { acted, total };
}

function checkWinner(state: MafiaState): { winner: MafiaWinner; reason: string } | null {
  let aliveMafia = 0;
  let aliveManiac = 0;
  let aliveCivilians = 0;

  for (const p of state.participants) {
    if (!p.alive) continue;
    if (isMafiaRole(p.role)) {
      aliveMafia += 1;
    } else if (p.role === 'maniac') {
      aliveManiac += 1;
    } else {
      aliveCivilians += 1;
    }
  }

  const totalAlive = aliveMafia + aliveManiac + aliveCivilians;

  if (aliveMafia === 0 && aliveManiac === 0) {
    return {
      winner: 'civilians',
      reason: 'Все мафиози и маньяк обезврежены! Мирные жители победили!',
    };
  }

  if (aliveManiac > 0 && totalAlive <= 2) {
    return {
      winner: 'maniac',
      reason: 'Маньяк остался среди последних выживших и забирает город себе!',
    };
  }

  if (aliveManiac === 0 && aliveMafia >= aliveCivilians) {
    return {
      winner: 'mafia',
      reason: 'Мафия захватила большинство и взяла город под контроль!',
    };
  }

  return null;
}

function applyFinish(
  state: MafiaState,
  win: { winner: MafiaWinner; reason: string },
  pushSystemChat: (text: string, kind?: PartyChatMsg['kind']) => void,
): void {
  state.phase = 'finished';
  state.phaseEndsAtMs = null;
  state.winner = win.winner;
  state.winReason = win.reason;
  const emoji = win.winner === 'civilians' ? '🏆' : win.winner === 'mafia' ? '🎩' : '🔪';
  pushSystemChat(`${emoji} Игра окончена! ${win.reason}`, 'guess_ok');
}

function chooseMafiaKill(state: MafiaState): { targetId: string; killerId: string } | null {
  const tally = new Map<string, { count: number; latestTs: number; voters: { id: string; ts: number }[] }>();

  for (const p of state.participants) {
    if (!p.alive || !isMafiaRole(p.role)) continue;
    const vote = state.mafiaVotes[p.playerId];
    if (!vote) continue;
    const target = findParticipant(state, vote.targetId);
    if (!target || !target.alive) continue;

    let entry = tally.get(vote.targetId);
    if (!entry) {
      entry = { count: 0, latestTs: 0, voters: [] };
      tally.set(vote.targetId, entry);
    }
    entry.count += 1;
    if (vote.ts > entry.latestTs) entry.latestTs = vote.ts;
    entry.voters.push({ id: p.playerId, ts: vote.ts });
  }

  let bestTargetId: string | null = null;
  let bestCount = -1;
  let bestLatestTs = -1;
  let bestVoters: { id: string; ts: number }[] = [];

  for (const [targetId, info] of tally) {
    if (info.count > bestCount || (info.count === bestCount && info.latestTs > bestLatestTs)) {
      bestTargetId = targetId;
      bestCount = info.count;
      bestLatestTs = info.latestTs;
      bestVoters = info.voters;
    }
  }

  if (!bestTargetId || bestVoters.length === 0) return null;

  // Исполнитель выстрела: живой Дон (если голосовал за эту цель), иначе последний проголосовавший мафиози
  const aliveDon = state.participants.find((p) => p.alive && p.role === 'don');
  const donVotedForTarget = aliveDon ? bestVoters.some((v) => v.id === aliveDon.playerId) : false;
  if (aliveDon && donVotedForTarget) {
    return { targetId: bestTargetId, killerId: aliveDon.playerId };
  }

  let latestVoter = bestVoters[0]!;
  for (const v of bestVoters) {
    if (v.ts >= latestVoter.ts) latestVoter = v;
  }
  return { targetId: bestTargetId, killerId: latestVoter.id };
}

function resolveNight(
  state: MafiaState,
  nowMs: number,
  pushSystemChat: (text: string, kind?: PartyChatMsg['kind']) => void,
): void {
  const feedback: Record<string, string> = {};

  const aliveLover = state.participants.find((p) => p.alive && p.role === 'lover');
  const aliveDoctor = state.participants.find((p) => p.alive && p.role === 'doctor');
  const aliveSheriff = state.participants.find((p) => p.alive && p.role === 'sheriff');
  const aliveDon = state.participants.find((p) => p.alive && p.role === 'don');
  const aliveManiac = state.participants.find((p) => p.alive && p.role === 'maniac');

  // 1. Красотка блокирует цель
  let blockedId: string | null = null;
  if (aliveLover && state.loverTargetId) {
    const blockedTarget = findParticipant(state, state.loverTargetId);
    if (blockedTarget && blockedTarget.alive && blockedTarget.playerId !== aliveLover.playerId) {
      blockedId = blockedTarget.playerId;
      feedback[aliveLover.playerId] = `💃 Ты провела ночь у ${blockedTarget.name} и отвлекла от ночных дел.`;
      feedback[blockedId] = '💃 Красотка отвлекла тебя этой ночью — твоё действие не сработало!';
    }
  }

  // 2. Доктор лечит цель (если не заблокирован Красоткой)
  let healedId: string | null = null;
  if (aliveDoctor && state.doctorTargetId) {
    if (blockedId !== aliveDoctor.playerId) {
      const healTarget = findParticipant(state, state.doctorTargetId);
      if (healTarget && healTarget.alive) {
        healedId = healTarget.playerId;
        if (healedId === aliveDoctor.playerId) {
          state.doctorLastSelfHealRound = state.round;
        }
      }
    }
  }

  // 3. Проверка Шерифа (если не заблокирован)
  if (aliveSheriff && state.sheriffTargetId) {
    if (blockedId !== aliveSheriff.playerId) {
      const target = findParticipant(state, state.sheriffTargetId);
      if (target && target.alive) {
        const res: 'mafia' | 'peaceful' = isMafiaRole(target.role) ? 'mafia' : 'peaceful';
        state.sheriffInvestigations.push({
          round: state.round,
          targetId: target.playerId,
          targetName: target.name,
          result: res,
        });
        feedback[aliveSheriff.playerId] =
          res === 'mafia'
            ? `⭐ Проверка ${target.name}: ЭТО МАФИЯ!`
            : `⭐ Проверка ${target.name}: чист (не мафия).`;
      }
    }
  }

  // 4. Проверка Дона на Шерифа (если не заблокирован)
  if (aliveDon && state.donCheckTargetId) {
    if (blockedId !== aliveDon.playerId) {
      const target = findParticipant(state, state.donCheckTargetId);
      if (target && target.alive) {
        const isSher = target.role === 'sheriff';
        state.donInvestigations.push({
          round: state.round,
          targetId: target.playerId,
          targetName: target.name,
          result: isSher ? 'sheriff' : 'not_sheriff',
        });
        feedback[aliveDon.playerId] = isSher
          ? `🎩 Проверка ${target.name}: ЭТО ШЕРИФ!`
          : `🎩 Проверка ${target.name}: не Шериф.`;
      }
    }
  }

  // 5. Выстрел Мафии и удар Маньяка
  const mafiaPick = chooseMafiaKill(state);
  let mafiaTargetId: string | null = null;
  if (mafiaPick) {
    if (blockedId === mafiaPick.killerId) {
      feedback[mafiaPick.killerId] = '💃 Красотка отвлекла тебя этой ночью — выстрел мафии сорвался!';
    } else {
      mafiaTargetId = mafiaPick.targetId;
    }
  }

  let maniacTargetId: string | null = null;
  if (aliveManiac && state.maniacTargetId) {
    if (blockedId !== aliveManiac.playerId) {
      const target = findParticipant(state, state.maniacTargetId);
      if (target && target.alive && target.playerId !== aliveManiac.playerId) {
        maniacTargetId = target.playerId;
      }
    }
  }

  // 6. Применяем лечение Доктора и фиксируем погибших
  const attackedIds = new Set<string>();
  if (mafiaTargetId) attackedIds.add(mafiaTargetId);
  if (maniacTargetId) attackedIds.add(maniacTargetId);

  let savedByDoctor = false;
  const killed: MafiaParticipantInternal[] = [];

  for (const victimId of attackedIds) {
    if (healedId === victimId) {
      savedByDoctor = true;
      continue;
    }
    const victim = findParticipant(state, victimId);
    if (victim && victim.alive) {
      victim.alive = false;
      victim.diedRound = state.round;
      victim.diedPhase = 'night';
      killed.push(victim);
    }
  }

  if (aliveDoctor && healedId && blockedId !== aliveDoctor.playerId) {
    if (savedByDoctor) {
      feedback[aliveDoctor.playerId] = '🩺 Твоё лечение спасло жизнь этой ночью!';
    } else {
      const healedP = findParticipant(state, healedId);
      feedback[aliveDoctor.playerId] = healedP
        ? `🩺 Ты приглядывал за ${healedP.name}, но нападения на эту цель не было.`
        : '🩺 Ночь прошла спокойно.';
    }
  }

  // 7. Формируем утреннюю газету
  let summary: string;
  if (killed.length === 0) {
    summary = savedByDoctor
      ? 'Этой ночью никто не погиб — Доктор спас жертву!'
      : 'Этой ночью никто не погиб — город проснулся в полном составе!';
  } else if (killed.length === 1) {
    const v = killed[0]!;
    const meta = MAFIA_ROLE_META[v.role];
    summary = savedByDoctor
      ? `Этой ночью погиб ${v.name} (${meta.emoji} ${meta.label}), но Доктор успел спасти вторую жертву!`
      : `Этой ночью город потерял игрока ${v.name} (${meta.emoji} ${meta.label}).`;
  } else {
    const names = killed
      .map((v) => {
        const meta = MAFIA_ROLE_META[v.role];
        return `${v.name} (${meta.emoji} ${meta.label})`;
      })
      .join(' и ');
    summary = `Кровавая ночь! Город потерял сразу двоих: ${names}.`;
  }

  state.nightFeedbackByPlayer = feedback;
  state.morningReport = {
    round: state.round,
    headline: `🗞️ Утренняя газета · День ${state.round}`,
    summary,
    killedIds: killed.map((k) => k.playerId),
    savedByDoctor,
  };

  clearNightActions(state);
  pushHistory(state, { round: state.round, phase: 'night', text: summary });
  pushSystemChat(`🌅 Ночь ${state.round}: ${summary}`, 'system');

  const win = checkWinner(state);
  if (win) {
    applyFinish(state, win, pushSystemChat);
    return;
  }

  state.phase = 'morning';
  state.phaseEndsAtMs = nowMs + MORNING_DURATION_MS;
}

function startDayPhase(
  state: MafiaState,
  nowMs: number,
  pushSystemChat: (text: string, kind?: PartyChatMsg['kind']) => void,
): void {
  state.phase = 'day';
  state.phaseEndsAtMs = nowMs + state.config.daySeconds * 1000;
  pushSystemChat(`☀️ День ${state.round}: обсуждение открыто (${state.config.daySeconds} сек).`, 'system');
}

function startVotePhase(
  state: MafiaState,
  nowMs: number,
  pushSystemChat: (text: string, kind?: PartyChatMsg['kind']) => void,
): void {
  state.phase = 'vote';
  state.votes = {};
  state.phaseEndsAtMs = nowMs + state.config.voteSeconds * 1000;
  pushSystemChat(`⚖️ Городское голосование! Выберите подозреваемого или пропустите (${state.config.voteSeconds} сек).`, 'system');
}

function resolveVote(
  state: MafiaState,
  nowMs: number,
  pushSystemChat: (text: string, kind?: PartyChatMsg['kind']) => void,
): void {
  const counts = new Map<string, number>();
  for (const [voterId, targetId] of Object.entries(state.votes)) {
    const voter = findParticipant(state, voterId);
    if (!voter || !voter.alive) continue;
    if (targetId !== 'skip') {
      const target = findParticipant(state, targetId);
      if (!target || !target.alive) continue;
    }
    counts.set(targetId, (counts.get(targetId) ?? 0) + 1);
  }

  let maxVotes = 0;
  for (const c of counts.values()) {
    if (c > maxVotes) maxVotes = c;
  }

  const topKeys: string[] = [];
  if (maxVotes > 0) {
    for (const [k, c] of counts) {
      if (c === maxVotes) topKeys.push(k);
    }
  }

  let eliminated: MafiaParticipantInternal | null = null;
  let skipped = false;
  let tie = false;
  let summary: string;

  if (maxVotes === 0) {
    skipped = true;
    summary = 'Никто не проголосовал — город никого не изгнал.';
  } else if (topKeys.length > 1) {
    tie = true;
    summary = 'Ничья на голосовании! Мнения разделились — никто не покинул город.';
  } else if (topKeys[0] === 'skip') {
    skipped = true;
    summary = 'Большинство решило пропустить голосование — сегодня без жертв.';
  } else {
    const victim = findParticipant(state, topKeys[0]!);
    if (victim && victim.alive) {
      victim.alive = false;
      victim.diedRound = state.round;
      victim.diedPhase = 'vote';
      eliminated = victim;
      const meta = MAFIA_ROLE_META[victim.role];
      summary = `Город изгнал игрока ${victim.name}! Его роль: ${meta.emoji} ${meta.label}.`;
    } else {
      skipped = true;
      summary = 'Голосование завершилось без изгнания.';
    }
  }

  state.lastVoteResult = {
    round: state.round,
    eliminatedId: eliminated ? eliminated.playerId : null,
    eliminatedName: eliminated ? eliminated.name : null,
    eliminatedRole: eliminated ? eliminated.role : null,
    summary,
    skipped,
    tie,
  };
  state.votes = {};

  pushHistory(state, { round: state.round, phase: 'vote', text: summary });
  pushSystemChat(`⚖️ Итог дня ${state.round}: ${summary}`, 'system');

  const win = checkWinner(state);
  if (win) {
    applyFinish(state, win, pushSystemChat);
    return;
  }

  // Переход к следующей ночи
  state.round += 1;
  state.phase = 'night';
  state.phaseEndsAtMs = nowMs + state.config.nightSeconds * 1000;
  state.morningReport = null;
  state.nightFeedbackByPlayer = {};
  clearNightActions(state);
  pushSystemChat(`🌙 Город засыпает... Наступает Ночь ${state.round}.`, 'system');
}

function startNewMatch(
  state: MafiaState,
  players: readonly PartyPlayer[],
  nowMs: number,
  pushSystemChat: (text: string, kind?: PartyChatMsg['kind']) => void,
): { ok: true } | { ok: false; error: string } {
  if (players.length < MIN_PLAYERS) {
    return { ok: false, error: `Для игры в Мафию нужно минимум ${MIN_PLAYERS} игрока.` };
  }

  const roles = buildRoleDeck(players.length, state.config);
  const comp = emptyRoleComposition();
  const participants: MafiaParticipantInternal[] = players.map((p, idx) => {
    const role = roles[idx] ?? 'civilian';
    comp[role] += 1;
    return {
      playerId: p.playerId,
      name: p.name,
      avatar: p.avatar,
      color: p.color,
      role,
      alive: true,
      diedRound: null,
      diedPhase: null,
    };
  });

  state.phase = 'night';
  state.round = 1;
  state.phaseEndsAtMs = nowMs + state.config.nightSeconds * 1000;
  state.participants = participants;
  state.roleComposition = comp;
  clearNightActions(state);
  state.doctorLastSelfHealRound = null;
  state.sheriffInvestigations = [];
  state.donInvestigations = [];
  state.nightFeedbackByPlayer = {};
  state.morningReport = null;
  state.votes = {};
  state.lastVoteResult = null;
  state.history = [];
  state.winner = null;
  state.winReason = null;

  pushSystemChat(`🎭 Игра началась (${participants.length} игроков)! Город засыпает — Ночь 1.`, 'system');
  return { ok: true };
}

function resetToLobby(state: MafiaState): void {
  state.phase = 'lobby';
  state.round = 0;
  state.phaseEndsAtMs = null;
  state.participants = [];
  state.roleComposition = emptyRoleComposition();
  clearNightActions(state);
  state.doctorLastSelfHealRound = null;
  state.sheriffInvestigations = [];
  state.donInvestigations = [];
  state.nightFeedbackByPlayer = {};
  state.morningReport = null;
  state.votes = {};
  state.lastVoteResult = null;
  state.history = [];
  state.winner = null;
  state.winReason = null;
}

function getMyNightTarget(state: MafiaState, participant: MafiaParticipantInternal): string | null {
  if (state.phase !== 'night' || !participant.alive) return null;
  if (isMafiaRole(participant.role)) {
    return state.mafiaVotes[participant.playerId]?.targetId ?? null;
  }
  if (participant.role === 'sheriff') return state.sheriffTargetId;
  if (participant.role === 'doctor') return state.doctorTargetId;
  if (participant.role === 'lover') return state.loverTargetId;
  if (participant.role === 'maniac') return state.maniacTargetId;
  return null;
}

export const mafiaEngine: PartyGameEngine<MafiaState> = {
  gameId: 'mafia',

  createInitialState(): MafiaState {
    return {
      phase: 'lobby',
      round: 0,
      config: defaultConfig(),
      phaseEndsAtMs: null,
      participants: [],
      roleComposition: emptyRoleComposition(),
      mafiaVotes: {},
      donCheckTargetId: null,
      sheriffTargetId: null,
      doctorTargetId: null,
      loverTargetId: null,
      maniacTargetId: null,
      doctorLastSelfHealRound: null,
      sheriffInvestigations: [],
      donInvestigations: [],
      nightFeedbackByPlayer: {},
      morningReport: null,
      votes: {},
      lastVoteResult: null,
      history: [],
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

      const nightSec = payload['nightSeconds'];
      if (nightSec === 30 || nightSec === 45) state.config.nightSeconds = nightSec;

      const daySec = payload['daySeconds'];
      if (daySec === 60 || daySec === 90 || daySec === 120) state.config.daySeconds = daySec;

      const voteSec = payload['voteSeconds'];
      if (voteSec === 30 || voteSec === 45) state.config.voteSeconds = voteSec;

      if (typeof payload['enableDoctor'] === 'boolean') state.config.enableDoctor = payload['enableDoctor'];
      if (typeof payload['enableSheriff'] === 'boolean') state.config.enableSheriff = payload['enableSheriff'];
      if (typeof payload['enableManiac'] === 'boolean') state.config.enableManiac = payload['enableManiac'];
      if (typeof payload['enableLover'] === 'boolean') state.config.enableLover = payload['enableLover'];

      return { ok: true };
    }

    if (action === 'start') {
      if (!isHost) return { ok: false, error: 'Запустить игру может только хост.', status: 403 };
      if (state.phase !== 'lobby' && state.phase !== 'finished') {
        return { ok: false, error: 'Игра уже идёт.' };
      }
      return startNewMatch(state, players, nowMs, pushSystemChat);
    }

    if (action === 'rematch') {
      if (!isHost) return { ok: false, error: 'Начать реванш может только хост.', status: 403 };
      if (state.phase !== 'finished' && state.phase !== 'lobby') {
        return { ok: false, error: 'Дождитесь окончания текущей партии.' };
      }
      return startNewMatch(state, players, nowMs, pushSystemChat);
    }

    if (action === 'to_lobby') {
      if (!isHost) return { ok: false, error: 'Вернуть комнату в лобби может только хост.', status: 403 };
      resetToLobby(state);
      pushSystemChat('🔄 Хост вернул комнату в лобби.', 'system');
      return { ok: true };
    }

    if (action === 'next_phase') {
      if (!isHost) return { ok: false, error: 'Переключать фазу может только хост.', status: 403 };
      if (state.phase === 'morning') {
        startDayPhase(state, nowMs, pushSystemChat);
        return { ok: true };
      }
      if (state.phase === 'day') {
        startVotePhase(state, nowMs, pushSystemChat);
        return { ok: true };
      }
      return { ok: false, error: 'Сейчас нельзя пропустить фазу.' };
    }

    if (action === 'night_act') {
      if (state.phase !== 'night') return { ok: false, error: 'Ночные действия доступны только ночью.' };
      const actor = findParticipant(state, playerId);
      if (!actor || !actor.alive) return { ok: false, error: 'Выбывшие и зрители не могут действовать ночью.' };
      if (!isNightActiveRole(actor.role)) return { ok: false, error: 'У мирного жителя нет ночного действия.' };

      const targetId = typeof payload['targetId'] === 'string' ? payload['targetId'].trim() : '';
      const target = findParticipant(state, targetId);
      if (!target || !target.alive) return { ok: false, error: 'Выберите живого игрока.' };

      if (isMafiaRole(actor.role)) {
        if (isMafiaRole(target.role)) {
          return { ok: false, error: 'Нельзя выбирать целью союзника по мафии.' };
        }
        state.mafiaVotes[actor.playerId] = { targetId: target.playerId, ts: nowMs };
      } else if (actor.role === 'sheriff') {
        if (target.playerId === actor.playerId) return { ok: false, error: 'Шериф не может проверять сам себя.' };
        state.sheriffTargetId = target.playerId;
      } else if (actor.role === 'doctor') {
        if (target.playerId === actor.playerId && state.doctorLastSelfHealRound === state.round - 1) {
          return { ok: false, error: 'Доктор не может лечить себя две ночи подряд!' };
        }
        state.doctorTargetId = target.playerId;
      } else if (actor.role === 'lover') {
        if (target.playerId === actor.playerId) return { ok: false, error: 'Красотка не может выбрать саму себя.' };
        state.loverTargetId = target.playerId;
      } else if (actor.role === 'maniac') {
        if (target.playerId === actor.playerId) return { ok: false, error: 'Маньяк не может выбрать сам себя.' };
        state.maniacTargetId = target.playerId;
      }

      const progress = getNightProgress(state);
      if (progress.total > 0 && progress.acted >= progress.total) {
        resolveNight(state, nowMs, pushSystemChat);
      }
      return { ok: true };
    }

    if (action === 'don_check') {
      if (state.phase !== 'night') return { ok: false, error: 'Проверка Дона доступна только ночью.' };
      const actor = findParticipant(state, playerId);
      if (!actor || !actor.alive || actor.role !== 'don') {
        return { ok: false, error: 'Проверка на Шерифа доступна только живому Дону.', status: 403 };
      }
      if (!hasAliveRole(state, 'sheriff')) {
        return { ok: false, error: 'В живых нет Шерифа — проверка не требуется.' };
      }

      const targetId = typeof payload['targetId'] === 'string' ? payload['targetId'].trim() : '';
      const target = findParticipant(state, targetId);
      if (!target || !target.alive) return { ok: false, error: 'Выберите живого игрока для проверки.' };
      if (isMafiaRole(target.role)) return { ok: false, error: 'Нельзя проверять союзника по мафии.' };

      state.donCheckTargetId = target.playerId;

      const progress = getNightProgress(state);
      if (progress.total > 0 && progress.acted >= progress.total) {
        resolveNight(state, nowMs, pushSystemChat);
      }
      return { ok: true };
    }

    if (action === 'vote') {
      if (state.phase !== 'vote') return { ok: false, error: 'Голосование сейчас закрыто.' };
      const voter = findParticipant(state, playerId);
      if (!voter || !voter.alive) return { ok: false, error: 'Голосовать могут только живые участники.' };

      const targetId = typeof payload['targetId'] === 'string' ? payload['targetId'].trim() : '';
      if (targetId !== 'skip') {
        if (targetId === voter.playerId) return { ok: false, error: 'Нельзя голосовать против самого себя.' };
        const target = findParticipant(state, targetId);
        if (!target || !target.alive) return { ok: false, error: 'Выберите живого игрока или «Пропустить».' };
      }

      state.votes[voter.playerId] = targetId;

      const aliveCount = state.participants.filter((p) => p.alive).length;
      const votedAliveCount = state.participants.filter((p) => p.alive && state.votes[p.playerId] !== undefined).length;
      if (aliveCount > 0 && votedAliveCount >= aliveCount) {
        resolveVote(state, nowMs, pushSystemChat);
      }
      return { ok: true };
    }

    return { ok: false, error: `Неизвестное действие: ${action}` };
  },

  onTick(state, ctx): boolean {
    const { nowMs, pushSystemChat } = ctx;
    if (state.phaseEndsAtMs === null || nowMs < state.phaseEndsAtMs) return false;

    if (state.phase === 'night') {
      resolveNight(state, nowMs, pushSystemChat);
      return true;
    }
    if (state.phase === 'morning') {
      startDayPhase(state, nowMs, pushSystemChat);
      return true;
    }
    if (state.phase === 'day') {
      startVotePhase(state, nowMs, pushSystemChat);
      return true;
    }
    if (state.phase === 'vote') {
      resolveVote(state, nowMs, pushSystemChat);
      return true;
    }
    return false;
  },

  sanitizeForPlayer(state, playerId, players): MafiaSanitizedState {
    const liveById = new Map(players.map((p) => [p.playerId, p]));
    const viewer = playerId ? findParticipant(state, playerId) : undefined;
    const isFinished = state.phase === 'finished';

    // Античит: живые роли скрыты от всех, кроме финала и уже выбывших
    const participants: MafiaParticipantPublic[] = state.participants.map((p) => {
      const live = liveById.get(p.playerId);
      const revealedRole = isFinished || !p.alive ? p.role : null;
      return {
        playerId: p.playerId,
        name: live ? live.name : p.name,
        avatar: live ? live.avatar : p.avatar,
        color: live ? live.color : p.color,
        alive: p.alive,
        revealedRole,
        revealedRoleMeta: revealedRole ? MAFIA_ROLE_META[revealedRole] : null,
        diedRound: p.diedRound,
        diedPhase: p.diedPhase,
        voted: state.phase === 'vote' && state.votes[p.playerId] !== undefined,
      };
    });

    const myRole = viewer ? viewer.role : null;
    const amAlive = viewer ? viewer.alive : false;

    const myInvestigations: MafiaInvestigationEntry[] =
      myRole === 'sheriff'
        ? state.sheriffInvestigations.map((i) => ({ ...i }))
        : myRole === 'don'
          ? state.donInvestigations.map((i) => ({ ...i }))
          : [];

    // Античит: список союзников мафии и их ночные цели видны ТОЛЬКО мафии и Дону!
    const mafiaTeammates: MafiaTeammatePublic[] =
      myRole && isMafiaRole(myRole)
        ? state.participants
            .filter((p): p is MafiaParticipantInternal & { role: 'mafia' | 'don' } => isMafiaRole(p.role))
            .map((p) => {
              const live = liveById.get(p.playerId);
              return {
                playerId: p.playerId,
                name: live ? live.name : p.name,
                avatar: live ? live.avatar : p.avatar,
                role: p.role,
                alive: p.alive,
                nightVoteTargetId: state.phase === 'night' ? (state.mafiaVotes[p.playerId]?.targetId ?? null) : null,
              };
            })
        : [];

    const voteCounts: Record<string, number> = {};
    if (state.phase === 'vote') {
      for (const targetId of Object.values(state.votes)) {
        voteCounts[targetId] = (voteCounts[targetId] ?? 0) + 1;
      }
    }

    const allRoles: Record<string, MafiaRole> | null = isFinished
      ? Object.fromEntries(state.participants.map((p) => [p.playerId, p.role]))
      : null;

    const sheriffAlive = hasAliveRole(state, 'sheriff');

    return {
      phase: state.phase,
      round: state.round,
      config: { ...state.config },
      phaseEndsAtMs: state.phaseEndsAtMs,
      participants,
      roleComposition: { ...state.roleComposition },

      isParticipant: viewer !== undefined,
      amAlive,
      myRole,
      myRoleMeta: myRole ? MAFIA_ROLE_META[myRole] : null,
      canActTonight: state.phase === 'night' && amAlive && myRole !== null && isNightActiveRole(myRole),
      myNightTarget: viewer ? getMyNightTarget(state, viewer) : null,
      canDonCheck: state.phase === 'night' && amAlive && myRole === 'don' && sheriffAlive,
      myDonCheckTarget:
        state.phase === 'night' && amAlive && myRole === 'don' ? state.donCheckTargetId : null,
      doctorCanHealSelf:
        state.phase === 'night' &&
        myRole === 'doctor' &&
        amAlive &&
        state.doctorLastSelfHealRound !== state.round - 1,
      myInvestigations,
      mafiaTeammates,
      myNightFeedback: playerId ? (state.nightFeedbackByPlayer[playerId] ?? null) : null,
      myVote: state.phase === 'vote' && playerId ? (state.votes[playerId] ?? null) : null,

      nightProgress: state.phase === 'night' ? getNightProgress(state) : null,
      morningReport: state.morningReport ? { ...state.morningReport, killedIds: [...state.morningReport.killedIds] } : null,
      votes: state.phase === 'vote' ? { ...state.votes } : {},
      voteCounts,
      lastVoteResult: state.lastVoteResult ? { ...state.lastVoteResult } : null,
      history: state.history.map((h) => ({ ...h })),

      winner: state.winner,
      winReason: state.winReason,
      allRoles,
    };
  },
};
