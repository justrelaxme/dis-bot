import {
  shuffleArray,
  type PartyChatMsg,
  type PartyGameEngine,
  type PartyPlayer,
} from './hub-core.js';

export type AvalonRole =
  | 'merlin'
  | 'percival'
  | 'servant'
  | 'assassin'
  | 'morgana'
  | 'mordred'
  | 'minion';

export type AvalonSide = 'good' | 'evil';

export type AvalonPhase =
  | 'lobby'
  | 'team_select'
  | 'team_vote'
  | 'quest'
  | 'quest_result'
  | 'assassinate'
  | 'finished';

export type AvalonQuestCard = 'success' | 'fail';

export interface AvalonRoleMeta {
  readonly role: AvalonRole;
  readonly label: string;
  readonly emoji: string;
  readonly side: AvalonSide;
  readonly description: string;
}

export const AVALON_ROLE_META: Readonly<Record<AvalonRole, AvalonRoleMeta>> = {
  merlin: {
    role: 'merlin',
    label: 'Мерлин',
    emoji: '🧙‍♂️',
    side: 'good',
    description: 'Знает всех слуг Зла (кроме Мордреда), но обязан скрывать себя от Ассасина.',
  },
  percival: {
    role: 'percival',
    label: 'Персиваль',
    emoji: '🔮',
    side: 'good',
    description: 'Видит Мерлина и Моргану, но не знает, кто из них настоящий Мерлин.',
  },
  servant: {
    role: 'servant',
    label: 'Рыцарь Артура',
    emoji: '🛡️',
    side: 'good',
    description: 'Верный сторонник Добра. Вычисляй предателей по голосованиям и итогам миссий.',
  },
  assassin: {
    role: 'assassin',
    label: 'Ассасин',
    emoji: '🗡️',
    side: 'evil',
    description: 'Слуга Зла. Если Добро выиграет 3 миссии, получает последний шанс убить Мерлина!',
  },
  morgana: {
    role: 'morgana',
    label: 'Моргана',
    emoji: '🦇',
    side: 'evil',
    description: 'Слуга Зла. Маскируется под Мерлина, чтобы сбить Персиваля с толку.',
  },
  mordred: {
    role: 'mordred',
    label: 'Мордред',
    emoji: '👑',
    side: 'evil',
    description: 'Тайный повелитель Зла. Его тёмная природа скрыта даже от взора Мерлина.',
  },
  minion: {
    role: 'minion',
    label: 'Приспешник Мордреда',
    emoji: '⚔️',
    side: 'evil',
    description: 'Слуга Зла. Знает союзников и тайно саботирует походы Камелота.',
  },
};

export interface AvalonConfig {
  enablePercivalMorgana: boolean;
  enableMordred: boolean;
}

export interface AvalonParticipantInternal {
  playerId: string;
  name: string;
  avatar: string;
  color: string;
  role: AvalonRole;
  side: AvalonSide;
}

export interface AvalonMissionRecord {
  index: number; // 0..4
  missionNumber: number; // 1..5
  teamSize: number;
  failsRequired: number;
  status: 'pending' | 'current' | 'good' | 'evil';
  leaderId: string | null;
  teamIds: string[];
  successCount: number | null;
  failCount: number | null;
  cardsShuffled: AvalonQuestCard[] | null;
}

export interface AvalonVoteHistoryEntry {
  missionNumber: number;
  attempt: number; // 1..5
  leaderId: string;
  leaderName: string;
  teamIds: string[];
  votes: Record<string, boolean>; // playerId -> approve
  approveCount: number;
  rejectCount: number;
  approved: boolean;
}

export interface AvalonQuestResultSummary {
  missionNumber: number;
  leaderId: string;
  teamIds: string[];
  successCount: number;
  failCount: number;
  failsRequired: number;
  cardsShuffled: AvalonQuestCard[];
  outcome: AvalonSide;
}

export interface AvalonAssassinationRecord {
  assassinId: string;
  assassinName: string;
  targetId: string;
  targetName: string;
  targetRole: AvalonRole;
  hitMerlin: boolean;
}

export interface AvalonSetupPreview {
  playerCount: number;
  goodCount: number;
  evilCount: number;
  teamSizes: readonly number[];
  failsRequired: readonly number[];
  roles: AvalonRole[];
}

export interface AvalonState {
  phase: AvalonPhase;
  round: number;
  config: AvalonConfig;
  participants: AvalonParticipantInternal[];
  missions: AvalonMissionRecord[];
  missionIndex: number; // 0..4
  leaderIndex: number;
  rejectTrack: number; // 0..5 consecutive rejections
  proposedTeamIds: string[];
  teamVotes: Record<string, boolean>; // secret during 'team_vote'
  lastTeamVote: AvalonVoteHistoryEntry | null;
  voteHistory: AvalonVoteHistoryEntry[];
  questCards: Record<string, AvalonQuestCard>; // strictly secret!
  lastQuestResult: AvalonQuestResultSummary | null;
  goodWins: number;
  evilWins: number;
  assassinId: string | null;
  assassination: AvalonAssassinationRecord | null;
  phaseEndsAtMs: number | null;
  winner: AvalonSide | null;
  winReason: string | null;
}

export interface AvalonParticipantPublic {
  playerId: string;
  name: string;
  avatar: string;
  color: string;
  isLeader: boolean;
  onProposedTeam: boolean;
  hasVotedTeam: boolean;
  hasSubmittedQuest: boolean;
  knownBadge: string | null;
  knownKind: 'evil' | 'merlin_or_morgana' | null;
  revealedRole: AvalonRole | null;
  revealedRoleMeta: AvalonRoleMeta | null;
}

export interface AvalonKnownEntry {
  playerId: string;
  name: string;
  avatar: string;
  badge: string;
  kind: 'evil' | 'merlin_or_morgana';
}

export interface AvalonSanitizedState {
  phase: AvalonPhase;
  round: number;
  config: AvalonConfig;
  minPlayers: number;
  maxPlayers: number;
  setupPreview: AvalonSetupPreview | null;
  participants: AvalonParticipantPublic[];
  missions: AvalonMissionRecord[];
  missionIndex: number;
  currentMission: AvalonMissionRecord | null;
  leaderId: string | null;
  rejectTrack: number;
  maxRejects: number;
  proposedTeamIds: string[];
  goodWins: number;
  evilWins: number;
  phaseEndsAtMs: number | null;

  // Голосование за отряд (в 'team_vote' чужие голоса скрыты до завершения!)
  votedPlayerIds: string[];
  myTeamVote: boolean | null;
  lastTeamVote: AvalonVoteHistoryEntry | null;
  voteHistory: AvalonVoteHistoryEntry[];

  // Фаза похода (в 'quest' видны ТОЛЬКО id сдавших карту, НИКОГДА не сами карты!)
  questSubmittedIds: string[];
  myQuestSubmitted: boolean;
  canSubmitQuest: boolean;
  canPlayFail: boolean;
  lastQuestResult: AvalonQuestResultSummary | null;

  // Фаза убийства Мерлина
  assassinId: string | null;
  canAssassinate: boolean;
  assassination: AvalonAssassinationRecord | null;

  // Персональная секретная проекция (античит)
  isParticipant: boolean;
  isLeader: boolean;
  myRole: AvalonRole | null;
  myRoleMeta: AvalonRoleMeta | null;
  mySide: AvalonSide | null;
  knownPlayers: AvalonKnownEntry[];
  knownByPlayerId: Record<string, { badge: string; kind: 'evil' | 'merlin_or_morgana' }>;

  // Финал (allRoles открывается ТОЛЬКО в phase === 'finished')
  winner: AvalonSide | null;
  winReason: string | null;
  allRoles: Record<string, AvalonRole> | null;
}

const MIN_PLAYERS = 4;
const MAX_PLAYERS = 10;
const MAX_REJECTS = 5;
const QUEST_RESULT_DURATION_MS = 9_000;
const MAX_VOTE_HISTORY = 30;

interface BoardSpec {
  readonly evilCount: number;
  readonly teamSizes: readonly [number, number, number, number, number];
  readonly failsRequired: readonly [number, number, number, number, number];
}

const BOARD_SPECS: Readonly<Record<number, BoardSpec>> = {
  4: { evilCount: 2, teamSizes: [2, 2, 2, 3, 3], failsRequired: [1, 1, 1, 1, 1] },
  5: { evilCount: 2, teamSizes: [2, 3, 2, 3, 3], failsRequired: [1, 1, 1, 1, 1] },
  6: { evilCount: 2, teamSizes: [2, 3, 4, 3, 4], failsRequired: [1, 1, 1, 1, 1] },
  7: { evilCount: 3, teamSizes: [2, 3, 3, 4, 4], failsRequired: [1, 1, 1, 2, 1] },
  8: { evilCount: 3, teamSizes: [3, 4, 4, 5, 5], failsRequired: [1, 1, 1, 2, 1] },
  9: { evilCount: 3, teamSizes: [3, 4, 4, 5, 5], failsRequired: [1, 1, 1, 2, 1] },
  10: { evilCount: 4, teamSizes: [3, 4, 4, 5, 5], failsRequired: [1, 1, 1, 2, 1] },
};

function defaultConfig(): AvalonConfig {
  return {
    enablePercivalMorgana: true,
    enableMordred: false,
  };
}

function getBoardSpec(playerCount: number): BoardSpec | null {
  return BOARD_SPECS[playerCount] ?? null;
}

function isEvilRole(role: AvalonRole): boolean {
  return AVALON_ROLE_META[role].side === 'evil';
}

function buildRoleList(playerCount: number, config: AvalonConfig): AvalonRole[] | null {
  const spec = getBoardSpec(playerCount);
  if (!spec) return null;

  const evilCount = spec.evilCount;
  const goodCount = playerCount - evilCount;

  const goodRoles: AvalonRole[] = ['merlin'];
  const evilRoles: AvalonRole[] = ['assassin'];

  if (config.enablePercivalMorgana && goodRoles.length < goodCount && evilRoles.length < evilCount) {
    goodRoles.push('percival');
    evilRoles.push('morgana');
  }

  if (config.enableMordred && evilRoles.length < evilCount) {
    evilRoles.push('mordred');
  }

  while (goodRoles.length < goodCount) {
    goodRoles.push('servant');
  }
  while (evilRoles.length < evilCount) {
    evilRoles.push('minion');
  }

  return [...goodRoles, ...evilRoles];
}

function buildSetupPreview(playerCount: number, config: AvalonConfig): AvalonSetupPreview | null {
  const spec = getBoardSpec(playerCount);
  const roles = buildRoleList(playerCount, config);
  if (!spec || !roles) return null;
  return {
    playerCount,
    goodCount: playerCount - spec.evilCount,
    evilCount: spec.evilCount,
    teamSizes: spec.teamSizes,
    failsRequired: spec.failsRequired,
    roles,
  };
}

function findParticipant(
  state: AvalonState,
  playerId: string,
): AvalonParticipantInternal | undefined {
  return state.participants.find((p) => p.playerId === playerId);
}

function getLeader(state: AvalonState): AvalonParticipantInternal | null {
  if (state.participants.length === 0) return null;
  return state.participants[state.leaderIndex % state.participants.length] ?? null;
}

function getCurrentMission(state: AvalonState): AvalonMissionRecord | null {
  return state.missions[state.missionIndex] ?? null;
}

function formatNamesList(state: AvalonState, ids: readonly string[]): string {
  return ids.map((id) => findParticipant(state, id)?.name ?? 'Игрок').join(', ');
}

function startNewGame(
  state: AvalonState,
  players: readonly PartyPlayer[],
  pushSystemChat: (text: string, kind?: PartyChatMsg['kind']) => void,
): { ok: true } | { ok: false; error: string } {
  if (players.length < MIN_PLAYERS) {
    return { ok: false, error: `Для игры «Авалон» нужно минимум ${MIN_PLAYERS} игрока.` };
  }
  if (players.length > MAX_PLAYERS) {
    return { ok: false, error: `В «Авалоне» может участвовать не более ${MAX_PLAYERS} игроков.` };
  }

  const spec = getBoardSpec(players.length);
  const rolePool = buildRoleList(players.length, state.config);
  if (!spec || !rolePool) {
    return { ok: false, error: 'Неподдерживаемое количество игроков.' };
  }

  const orderedPlayers = shuffleArray(players);
  const shuffledRoles = shuffleArray(rolePool);

  const participants: AvalonParticipantInternal[] = orderedPlayers.map((p, idx) => {
    const role = shuffledRoles[idx] ?? 'servant';
    return {
      playerId: p.playerId,
      name: p.name,
      avatar: p.avatar,
      color: p.color,
      role,
      side: AVALON_ROLE_META[role].side,
    };
  });

  const missions: AvalonMissionRecord[] = spec.teamSizes.map((teamSize, idx) => ({
    index: idx,
    missionNumber: idx + 1,
    teamSize,
    failsRequired: spec.failsRequired[idx] ?? 1,
    status: idx === 0 ? 'current' : 'pending',
    leaderId: null,
    teamIds: [],
    successCount: null,
    failCount: null,
    cardsShuffled: null,
  }));

  const assassin = participants.find((p) => p.role === 'assassin') ?? null;

  state.phase = 'team_select';
  state.round += 1;
  state.participants = participants;
  state.missions = missions;
  state.missionIndex = 0;
  state.leaderIndex = 0;
  state.rejectTrack = 0;
  state.proposedTeamIds = [];
  state.teamVotes = {};
  state.lastTeamVote = null;
  state.voteHistory = [];
  state.questCards = {};
  state.lastQuestResult = null;
  state.goodWins = 0;
  state.evilWins = 0;
  state.assassinId = assassin ? assassin.playerId : null;
  state.assassination = null;
  state.phaseEndsAtMs = null;
  state.winner = null;
  state.winReason = null;

  const leader = getLeader(state);
  const firstMission = missions[0]!;
  const goodCount = participants.length - spec.evilCount;
  pushSystemChat(
    `🛡️ Партия #${state.round} в «Авалон» началась! Добро: ${goodCount}, Зло: ${spec.evilCount}. Миссия 1 (отряд из ${firstMission.teamSize} чел.) — лидер ${leader?.name ?? 'Игрок'} собирает поход.`,
    'system',
  );
  return { ok: true };
}

function resetToLobby(state: AvalonState): void {
  state.phase = 'lobby';
  state.participants = [];
  state.missions = [];
  state.missionIndex = 0;
  state.leaderIndex = 0;
  state.rejectTrack = 0;
  state.proposedTeamIds = [];
  state.teamVotes = {};
  state.lastTeamVote = null;
  state.voteHistory = [];
  state.questCards = {};
  state.lastQuestResult = null;
  state.goodWins = 0;
  state.evilWins = 0;
  state.assassinId = null;
  state.assassination = null;
  state.phaseEndsAtMs = null;
  state.winner = null;
  state.winReason = null;
}

function resolveTeamVote(
  state: AvalonState,
  pushSystemChat: (text: string, kind?: PartyChatMsg['kind']) => void,
): void {
  const mission = getCurrentMission(state);
  const leader = getLeader(state);
  if (!mission || !leader) return;

  let approveCount = 0;
  let rejectCount = 0;
  const votesSnapshot: Record<string, boolean> = {};

  for (const p of state.participants) {
    const v = state.teamVotes[p.playerId];
    if (v === true) {
      approveCount += 1;
      votesSnapshot[p.playerId] = true;
    } else {
      rejectCount += 1;
      votesSnapshot[p.playerId] = false;
    }
  }

  const approved = approveCount > rejectCount;
  const entry: AvalonVoteHistoryEntry = {
    missionNumber: mission.missionNumber,
    attempt: state.rejectTrack + 1,
    leaderId: leader.playerId,
    leaderName: leader.name,
    teamIds: [...state.proposedTeamIds],
    votes: votesSnapshot,
    approveCount,
    rejectCount,
    approved,
  };

  state.lastTeamVote = entry;
  state.voteHistory.push(entry);
  if (state.voteHistory.length > MAX_VOTE_HISTORY) {
    state.voteHistory.splice(0, state.voteHistory.length - MAX_VOTE_HISTORY);
  }
  state.teamVotes = {};

  if (approved) {
    state.rejectTrack = 0;
    state.questCards = {};
    state.phase = 'quest';
    mission.leaderId = leader.playerId;
    mission.teamIds = [...state.proposedTeamIds];

    const teamNames = formatNamesList(state, state.proposedTeamIds);
    pushSystemChat(
      `✅ Отряд утверждён (${approveCount} за / ${rejectCount} против)! В миссию ${mission.missionNumber} отправляются: ${teamNames}.`,
      'system',
    );
    return;
  }

  state.rejectTrack += 1;
  state.proposedTeamIds = [];

  if (state.rejectTrack >= MAX_REJECTS) {
    state.phase = 'finished';
    state.phaseEndsAtMs = null;
    state.winner = 'evil';
    state.winReason = 'Пять отрядов подряд были отклонены! Хаос охватил Камелот — победа Зла!';
    pushSystemChat(`💀 ${state.winReason}`, 'guess_ok');
    return;
  }

  state.leaderIndex = (state.leaderIndex + 1) % state.participants.length;
  state.phase = 'team_select';
  const nextLeader = getLeader(state);
  pushSystemChat(
    `❌ Отряд отклонён (${approveCount} за / ${rejectCount} против). Отклонений подряд: ${state.rejectTrack}/${MAX_REJECTS}. Новый лидер: ${nextLeader?.name ?? 'Игрок'}.`,
    'system',
  );
}

function resolveQuest(
  state: AvalonState,
  nowMs: number,
  pushSystemChat: (text: string, kind?: PartyChatMsg['kind']) => void,
): void {
  const mission = getCurrentMission(state);
  const leader = getLeader(state);
  if (!mission || !leader) return;

  const cards: AvalonQuestCard[] = [];
  let successCount = 0;
  let failCount = 0;

  for (const pid of state.proposedTeamIds) {
    const card: AvalonQuestCard = state.questCards[pid] === 'fail' ? 'fail' : 'success';
    cards.push(card);
    if (card === 'fail') failCount += 1;
    else successCount += 1;
  }

  const cardsShuffled = shuffleArray(cards);
  const failed = failCount >= mission.failsRequired;
  const outcome: AvalonSide = failed ? 'evil' : 'good';

  mission.status = outcome;
  mission.leaderId = leader.playerId;
  mission.teamIds = [...state.proposedTeamIds];
  mission.successCount = successCount;
  mission.failCount = failCount;
  mission.cardsShuffled = cardsShuffled;

  if (outcome === 'evil') {
    state.evilWins += 1;
  } else {
    state.goodWins += 1;
  }

  state.lastQuestResult = {
    missionNumber: mission.missionNumber,
    leaderId: leader.playerId,
    teamIds: [...state.proposedTeamIds],
    successCount,
    failCount,
    failsRequired: mission.failsRequired,
    cardsShuffled,
    outcome,
  };

  // Очищаем индивидуальные карты — они никогда не раскрываются!
  state.questCards = {};
  state.phase = 'quest_result';
  state.phaseEndsAtMs = nowMs + QUEST_RESULT_DURATION_MS;

  if (outcome === 'good') {
    const failNote = failCount > 0 ? ` (провалов: ${failCount}, нужно было ${mission.failsRequired})` : '';
    pushSystemChat(
      `🏆 Миссия ${mission.missionNumber} — УСПЕХ! Успехов: ${successCount}${failNote}. Счёт: Добро ${state.goodWins} : ${state.evilWins} Зло.`,
      'guess_ok',
    );
  } else {
    pushSystemChat(
      `🔥 Миссия ${mission.missionNumber} — ПРОВАЛ! Провалов: ${failCount} (порог: ${mission.failsRequired}). Счёт: Добро ${state.goodWins} : ${state.evilWins} Зло.`,
      'system',
    );
  }
}

function advanceAfterQuestResult(
  state: AvalonState,
  pushSystemChat: (text: string, kind?: PartyChatMsg['kind']) => void,
): void {
  state.phaseEndsAtMs = null;

  if (state.evilWins >= 3) {
    state.phase = 'finished';
    state.winner = 'evil';
    state.winReason = 'Зло сорвало 3 миссии из 5! Мордред и его приспешники захватили Камелот!';
    pushSystemChat(`😈 ${state.winReason}`, 'guess_ok');
    return;
  }

  if (state.goodWins >= 3) {
    if (state.assassinId) {
      state.phase = 'assassinate';
      const assassin = findParticipant(state, state.assassinId);
      pushSystemChat(
        `🗡️ Добро выполнило 3 миссии! Но Ассасин (${assassin?.name ?? 'Ассасин'}) выходит из тени — последний шанс вычислить и убить Мерлина!`,
        'system',
      );
      return;
    }
    state.phase = 'finished';
    state.winner = 'good';
    state.winReason = 'Добро успешно завершило 3 миссии! Победа рыцарей Артура!';
    pushSystemChat(`👑 ${state.winReason}`, 'guess_ok');
    return;
  }

  state.missionIndex += 1;
  const nextMission = getCurrentMission(state);
  if (nextMission) {
    nextMission.status = 'current';
  }
  state.leaderIndex = (state.leaderIndex + 1) % state.participants.length;
  state.rejectTrack = 0;
  state.proposedTeamIds = [];
  state.teamVotes = {};
  state.questCards = {};
  state.phase = 'team_select';

  const leader = getLeader(state);
  if (nextMission) {
    const twoFailsHint = nextMission.failsRequired > 1 ? ' · ⚠️ для провала нужно 2 карты' : '';
    pushSystemChat(
      `🛡️ Миссия ${nextMission.missionNumber} (отряд: ${nextMission.teamSize} чел.${twoFailsHint}). Новый лидер: ${leader?.name ?? 'Игрок'}.`,
      'system',
    );
  }
}

function buildKnowledgeForViewer(
  state: AvalonState,
  viewer: AvalonParticipantInternal | undefined,
): {
  knownPlayers: AvalonKnownEntry[];
  knownByPlayerId: Record<string, { badge: string; kind: 'evil' | 'merlin_or_morgana' }>;
} {
  const knownPlayers: AvalonKnownEntry[] = [];
  const knownByPlayerId: Record<string, { badge: string; kind: 'evil' | 'merlin_or_morgana' }> = {};

  if (!viewer || state.phase === 'lobby') {
    return { knownPlayers, knownByPlayerId };
  }

  // Итерируем строго в порядке стола (state.participants), чтобы порядок массива никогда не выдавал роль!
  for (const p of state.participants) {
    if (p.playerId === viewer.playerId) continue;

    if (viewer.role === 'merlin') {
      if (p.side === 'evil' && p.role !== 'mordred') {
        const badge = '😈 Слуга Зла';
        knownPlayers.push({ playerId: p.playerId, name: p.name, avatar: p.avatar, badge, kind: 'evil' });
        knownByPlayerId[p.playerId] = { badge, kind: 'evil' };
      }
    } else if (viewer.role === 'percival') {
      if (p.role === 'merlin' || p.role === 'morgana') {
        const badge = '🔮 Мерлин или Моргана';
        knownPlayers.push({
          playerId: p.playerId,
          name: p.name,
          avatar: p.avatar,
          badge,
          kind: 'merlin_or_morgana',
        });
        knownByPlayerId[p.playerId] = { badge, kind: 'merlin_or_morgana' };
      }
    } else if (viewer.side === 'evil') {
      if (p.side === 'evil') {
        const badge = '😈 Союзник Зла';
        knownPlayers.push({ playerId: p.playerId, name: p.name, avatar: p.avatar, badge, kind: 'evil' });
        knownByPlayerId[p.playerId] = { badge, kind: 'evil' };
      }
    }
    // Рыцарь (servant) не видит ничьих ролей
  }

  return { knownPlayers, knownByPlayerId };
}

export const avalonEngine: PartyGameEngine<AvalonState> = {
  gameId: 'avalon',

  createInitialState(): AvalonState {
    return {
      phase: 'lobby',
      round: 0,
      config: defaultConfig(),
      participants: [],
      missions: [],
      missionIndex: 0,
      leaderIndex: 0,
      rejectTrack: 0,
      proposedTeamIds: [],
      teamVotes: {},
      lastTeamVote: null,
      voteHistory: [],
      questCards: {},
      lastQuestResult: null,
      goodWins: 0,
      evilWins: 0,
      assassinId: null,
      assassination: null,
      phaseEndsAtMs: null,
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

    if (action === 'set_config' || action === 'config') {
      if (!isHost) return { ok: false, error: 'Менять настройки может только хост.', status: 403 };
      if (state.phase !== 'lobby') {
        return { ok: false, error: 'Настройки доступны только в лобби.' };
      }

      if (typeof payload['enablePercivalMorgana'] === 'boolean') {
        state.config.enablePercivalMorgana = payload['enablePercivalMorgana'];
      }
      if (typeof payload['enableMordred'] === 'boolean') {
        state.config.enableMordred = payload['enableMordred'];
      }
      return { ok: true };
    }

    if (action === 'start') {
      if (!isHost) return { ok: false, error: 'Запустить игру может только хост.', status: 403 };
      if (state.phase !== 'lobby' && state.phase !== 'finished') {
        return { ok: false, error: 'Партия уже идёт.' };
      }
      return startNewGame(state, players, pushSystemChat);
    }

    if (action === 'rematch') {
      if (!isHost) return { ok: false, error: 'Начать новую партию может только хост.', status: 403 };
      if (state.phase !== 'finished' && state.phase !== 'lobby') {
        return { ok: false, error: 'Сначала завершите текущую партию.' };
      }
      return startNewGame(state, players, pushSystemChat);
    }

    if (action === 'to_lobby') {
      if (!isHost) return { ok: false, error: 'Вернуть комнату в лобби может только хост.', status: 403 };
      resetToLobby(state);
      pushSystemChat('🔄 Хост вернул комнату в лобби.', 'system');
      return { ok: true };
    }

    if (action === 'toggle_member') {
      if (state.phase !== 'team_select') {
        return { ok: false, error: 'Выбирать состав отряда можно только на этапе сбора команды.' };
      }
      const leader = getLeader(state);
      if (!leader || leader.playerId !== playerId) {
        return { ok: false, error: 'Отряд собирает только текущий лидер похода.', status: 403 };
      }
      const mission = getCurrentMission(state);
      if (!mission) return { ok: false, error: 'Активная миссия не найдена.' };

      const targetId = typeof payload['targetId'] === 'string' ? payload['targetId'].trim() : '';
      if (!targetId || !findParticipant(state, targetId)) {
        return { ok: false, error: 'Игрок не найден среди участников партии.' };
      }

      const existingIdx = state.proposedTeamIds.indexOf(targetId);
      if (existingIdx >= 0) {
        state.proposedTeamIds.splice(existingIdx, 1);
        return { ok: true };
      }

      if (state.proposedTeamIds.length >= mission.teamSize) {
        return {
          ok: false,
          error: `В миссию ${mission.missionNumber} нужно выбрать ровно ${mission.teamSize} чел. Сначала уберите кого-то.`,
        };
      }
      state.proposedTeamIds.push(targetId);
      return { ok: true };
    }

    if (action === 'propose_team') {
      if (state.phase !== 'team_select') {
        return { ok: false, error: 'Выдвинуть отряд можно только на этапе сбора команды.' };
      }
      const leader = getLeader(state);
      if (!leader || leader.playerId !== playerId) {
        return { ok: false, error: 'Выдвинуть отряд может только текущий лидер.', status: 403 };
      }
      const mission = getCurrentMission(state);
      if (!mission) return { ok: false, error: 'Активная миссия не найдена.' };

      if (Array.isArray(payload['teamIds'])) {
        const candidateIds = [
          ...new Set(
            payload['teamIds']
              .filter((id): id is string => typeof id === 'string')
              .map((id) => id.trim())
              .filter((id) => findParticipant(state, id) !== undefined),
          ),
        ];
        state.proposedTeamIds = candidateIds;
      }

      if (state.proposedTeamIds.length !== mission.teamSize) {
        return {
          ok: false,
          error: `Выберите ровно ${mission.teamSize} участников для миссии ${mission.missionNumber}.`,
        };
      }

      state.phase = 'team_vote';
      state.teamVotes = {};

      const teamNames = formatNamesList(state, state.proposedTeamIds);
      pushSystemChat(
        `📜 Лидер ${leader.name} предлагает отряд на миссию ${mission.missionNumber}: ${teamNames}. Голосуйте — ЗА или ПРОТИВ!`,
        'system',
      );
      return { ok: true };
    }

    if (action === 'vote_team') {
      if (state.phase !== 'team_vote') {
        return { ok: false, error: 'Голосование за отряд сейчас не активно.' };
      }
      const voter = findParticipant(state, playerId);
      if (!voter) {
        return { ok: false, error: 'Голосовать могут только участники партии.', status: 403 };
      }
      if (typeof payload['approve'] !== 'boolean') {
        return { ok: false, error: 'Укажите решение голосования (approve: true/false).' };
      }

      state.teamVotes[voter.playerId] = payload['approve'];

      if (Object.keys(state.teamVotes).length >= state.participants.length) {
        resolveTeamVote(state, pushSystemChat);
      }
      return { ok: true };
    }

    if (action === 'quest_card') {
      if (state.phase !== 'quest') {
        return { ok: false, error: 'Сейчас не фаза прохождения миссии.' };
      }
      const member = findParticipant(state, playerId);
      if (!member || !state.proposedTeamIds.includes(member.playerId)) {
        return { ok: false, error: 'Карту миссии играют только участники выбранного отряда.', status: 403 };
      }
      if (state.questCards[member.playerId] !== undefined) {
        return { ok: false, error: 'Ты уже отправил свою карту миссии.' };
      }
      if (typeof payload['success'] !== 'boolean') {
        return { ok: false, error: 'Укажите карту миссии (success: true/false).' };
      }

      // Жёсткое правило Авалона: сторонники Добра могут играть ТОЛЬКО Успех!
      if (!isEvilRole(member.role) && !payload['success']) {
        return {
          ok: false,
          error: 'Рыцари Добра не могут проваливать миссию — доступна только карта «Успех»!',
          status: 403,
        };
      }

      state.questCards[member.playerId] = payload['success'] ? 'success' : 'fail';

      if (Object.keys(state.questCards).length >= state.proposedTeamIds.length) {
        resolveQuest(state, nowMs, pushSystemChat);
      }
      return { ok: true };
    }

    if (action === 'next') {
      if (state.phase !== 'quest_result') {
        return { ok: false, error: 'Сейчас не экран итогов миссии.' };
      }
      if (!isHost) {
        return { ok: false, error: 'Перейти к следующей фазе досрочно может только хост.', status: 403 };
      }
      advanceAfterQuestResult(state, pushSystemChat);
      return { ok: true };
    }

    if (action === 'assassinate') {
      if (state.phase !== 'assassinate') {
        return { ok: false, error: 'Сейчас не фаза покушения на Мерлина.' };
      }
      if (!state.assassinId || playerId !== state.assassinId) {
        return { ok: false, error: 'Выстрел делает только Ассасин!', status: 403 };
      }

      const targetId = typeof payload['targetId'] === 'string' ? payload['targetId'].trim() : '';
      const target = targetId ? findParticipant(state, targetId) : undefined;
      if (!target) {
        return { ok: false, error: 'Выберите корректную цель.' };
      }
      if (target.side === 'evil') {
        return { ok: false, error: 'Нельзя убить союзника Зла — выберите игрока стороны Добра!' };
      }

      const assassin = findParticipant(state, state.assassinId);
      const hitMerlin = target.role === 'merlin';
      state.assassination = {
        assassinId: state.assassinId,
        assassinName: assassin?.name ?? 'Ассасин',
        targetId: target.playerId,
        targetName: target.name,
        targetRole: target.role,
        hitMerlin,
      };
      state.phase = 'finished';
      state.phaseEndsAtMs = null;

      if (hitMerlin) {
        state.winner = 'evil';
        state.winReason = `Ассасин (${assassin?.name ?? 'Ассасин'}) вычислил и убил Мерлина — ${target.name}! Зло вырвало победу!`;
        pushSystemChat(`🗡️💀 ${state.winReason}`, 'guess_ok');
      } else {
        const targetMeta = AVALON_ROLE_META[target.role];
        state.winner = 'good';
        state.winReason = `Ассасин промахнулся, выбрав ${target.name} (${targetMeta.emoji} ${targetMeta.label})! Мерлин спасён — победа Добра!`;
        pushSystemChat(`👑🛡️ ${state.winReason}`, 'guess_ok');
      }
      return { ok: true };
    }

    return { ok: false, error: `Неизвестное действие: ${action}` };
  },

  onTick(state, ctx): boolean {
    if (
      state.phase === 'quest_result' &&
      state.phaseEndsAtMs !== null &&
      ctx.nowMs >= state.phaseEndsAtMs
    ) {
      advanceAfterQuestResult(state, ctx.pushSystemChat);
      return true;
    }
    return false;
  },

  sanitizeForPlayer(state, playerId, players): AvalonSanitizedState {
    const liveById = new Map(players.map((p) => [p.playerId, p]));
    const viewer = playerId ? findParticipant(state, playerId) : undefined;
    const isFinished = state.phase === 'finished';
    const leader = getLeader(state);
    const currentMission = getCurrentMission(state);

    const { knownPlayers, knownByPlayerId } = buildKnowledgeForViewer(state, viewer);

    const proposedSet = new Set(state.proposedTeamIds);
    const questSubmittedIds =
      state.phase === 'quest'
        ? state.proposedTeamIds.filter((pid) => state.questCards[pid] !== undefined)
        : [];
    const questSubmittedSet = new Set(questSubmittedIds);

    const votedPlayerIds =
      state.phase === 'team_vote'
        ? state.participants
            .filter((p) => state.teamVotes[p.playerId] !== undefined)
            .map((p) => p.playerId)
        : [];
    const votedSet = new Set(votedPlayerIds);

    const participants: AvalonParticipantPublic[] = state.participants.map((p) => {
      const live = liveById.get(p.playerId);
      const known = !isFinished ? knownByPlayerId[p.playerId] : undefined;
      return {
        playerId: p.playerId,
        name: live ? live.name : p.name,
        avatar: live ? live.avatar : p.avatar,
        color: live ? live.color : p.color,
        isLeader: leader !== null && leader.playerId === p.playerId && !isFinished,
        onProposedTeam: proposedSet.has(p.playerId),
        hasVotedTeam: votedSet.has(p.playerId),
        hasSubmittedQuest: questSubmittedSet.has(p.playerId),
        knownBadge: known ? known.badge : null,
        knownKind: known ? known.kind : null,
        revealedRole: isFinished ? p.role : null,
        revealedRoleMeta: isFinished ? AVALON_ROLE_META[p.role] : null,
      };
    });

    const myRole: AvalonRole | null = viewer ? viewer.role : null;
    const myRoleMeta: AvalonRoleMeta | null = myRole ? AVALON_ROLE_META[myRole] : null;
    const mySide: AvalonSide | null = viewer ? viewer.side : null;

    const myTeamVote: boolean | null =
      state.phase === 'team_vote' && viewer
        ? (state.teamVotes[viewer.playerId] ?? null)
        : null;

    const myQuestSubmitted =
      state.phase === 'quest' && viewer !== undefined && state.questCards[viewer.playerId] !== undefined;

    const canSubmitQuest =
      state.phase === 'quest' &&
      viewer !== undefined &&
      proposedSet.has(viewer.playerId) &&
      !myQuestSubmitted;

    const canPlayFail = canSubmitQuest && viewer !== undefined && viewer.side === 'evil';

    const visibleAssassinId =
      state.phase === 'assassinate' || isFinished ? state.assassinId : null;

    const canAssassinate =
      state.phase === 'assassinate' &&
      viewer !== undefined &&
      state.assassinId !== null &&
      viewer.playerId === state.assassinId;

    let allRoles: Record<string, AvalonRole> | null = null;
    if (isFinished) {
      allRoles = {};
      for (const p of state.participants) {
        allRoles[p.playerId] = p.role;
      }
    }

    const setupPreview =
      state.phase === 'lobby'
        ? buildSetupPreview(players.length, state.config)
        : buildSetupPreview(state.participants.length, state.config);

    return {
      phase: state.phase,
      round: state.round,
      config: { ...state.config },
      minPlayers: MIN_PLAYERS,
      maxPlayers: MAX_PLAYERS,
      setupPreview,
      participants,
      missions: state.missions.map((m) => ({
        ...m,
        teamIds: [...m.teamIds],
        cardsShuffled: m.cardsShuffled ? [...m.cardsShuffled] : null,
      })),
      missionIndex: state.missionIndex,
      currentMission: currentMission
        ? {
            ...currentMission,
            teamIds: [...currentMission.teamIds],
            cardsShuffled: currentMission.cardsShuffled ? [...currentMission.cardsShuffled] : null,
          }
        : null,
      leaderId: leader ? leader.playerId : null,
      rejectTrack: state.rejectTrack,
      maxRejects: MAX_REJECTS,
      proposedTeamIds: [...state.proposedTeamIds],
      goodWins: state.goodWins,
      evilWins: state.evilWins,
      phaseEndsAtMs: state.phaseEndsAtMs,

      votedPlayerIds,
      myTeamVote,
      lastTeamVote: state.lastTeamVote
        ? {
            ...state.lastTeamVote,
            teamIds: [...state.lastTeamVote.teamIds],
            votes: { ...state.lastTeamVote.votes },
          }
        : null,
      voteHistory: state.voteHistory.map((h) => ({
        ...h,
        teamIds: [...h.teamIds],
        votes: { ...h.votes },
      })),

      questSubmittedIds,
      myQuestSubmitted,
      canSubmitQuest,
      canPlayFail,
      lastQuestResult: state.lastQuestResult
        ? {
            ...state.lastQuestResult,
            teamIds: [...state.lastQuestResult.teamIds],
            cardsShuffled: [...state.lastQuestResult.cardsShuffled],
          }
        : null,

      assassinId: visibleAssassinId,
      canAssassinate,
      assassination: isFinished && state.assassination ? { ...state.assassination } : null,

      isParticipant: viewer !== undefined,
      isLeader: leader !== null && viewer !== undefined && leader.playerId === viewer.playerId,
      myRole,
      myRoleMeta,
      mySide,
      knownPlayers: isFinished ? [] : knownPlayers,
      knownByPlayerId: isFinished ? {} : knownByPlayerId,

      winner: isFinished ? state.winner : null,
      winReason: isFinished ? state.winReason : null,
      allRoles,
    };
  },
};
