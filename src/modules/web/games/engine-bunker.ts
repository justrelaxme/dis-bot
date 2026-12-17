import {
  pickRandom,
  shuffleArray,
  type PartyChatMsg,
  type PartyGameEngine,
  type PartyPlayer,
} from './hub-core.js';
import {
  BUNKER_ACTION_CARDS,
  BUNKER_BIOLOGY,
  BUNKER_CATASTROPHES,
  BUNKER_HEALTH,
  BUNKER_HOBBIES,
  BUNKER_LUGGAGE,
  BUNKER_PHOBIAS,
  BUNKER_PROFESSIONS,
  type BunkerActionCard,
  type BunkerCatastrophe,
} from './data-words.js';

export type BunkerPhase =
  | 'lobby'
  | 'reveal'
  | 'discuss'
  | 'vote'
  | 'vote_result'
  | 'finished';

export type BunkerTraitKey =
  | 'profession'
  | 'health'
  | 'biology'
  | 'hobby'
  | 'luggage'
  | 'phobia';

export type BunkerActionCardId =
  | 'heal_self'
  | 'swap_luggage'
  | 'reveal_health'
  | 'reveal_phobia'
  | 'reroll_prof'
  | 'shield'
  | 'double_vote'
  | 'swap_prof'
  | 'reroll_luggage'
  | 'reveal_luggage';

export interface BunkerConfig {
  discussionSeconds: number;
  voteSeconds: number;
}

export interface BunkerTrait {
  key: BunkerTraitKey;
  label: string;
  value: string;
  revealed: boolean;
}

export interface BunkerPlayerActionCard {
  id: BunkerActionCardId;
  title: string;
  desc: string;
  needsTarget: boolean;
  used: boolean;
}

export interface BunkerPlayerDossier {
  playerId: string;
  alive: boolean;
  exiledRound: number | null;
  traits: BunkerTrait[];
  actionCard: BunkerPlayerActionCard;
  shieldedRound: number | null;
  doubleVoteRound: number | null;
}

export interface BunkerActionEvent {
  round: number;
  actorId: string;
  actorName: string;
  targetId: string | null;
  targetName: string | null;
  cardId: BunkerActionCardId;
  cardTitle: string;
  summary: string;
  ts: number;
}

export interface BunkerVoteEntry {
  voterId: string;
  targetId: string;
  weight: number;
}

export interface BunkerVoteResult {
  round: number;
  exiledId: string | null;
  exiledName: string | null;
  tieBroken: boolean;
  tally: Record<string, number>;
  votes: BunkerVoteEntry[];
  shieldedIds: string[];
  willFinish: boolean;
}

export interface BunkerVerdict {
  survivalScore: number;
  verdictTitle: string;
  verdictSummary: string;
  highlights: string[];
  survivors: string[];
  exiled: string[];
}

export interface BunkerState {
  phase: BunkerPhase;
  config: BunkerConfig;
  catastrophe: BunkerCatastrophe | null;
  bunkerSlots: number;
  round: number;
  playerOrder: string[];
  dossiers: Record<string, BunkerPlayerDossier>;
  revealedThisRound: string[];
  votes: Record<string, string>;
  lastVoteResult: BunkerVoteResult | null;
  actionLog: BunkerActionEvent[];
  verdict: BunkerVerdict | null;
  phaseEndsAtMs: number | null;
}

export interface BunkerSanitizedTrait {
  key: BunkerTraitKey;
  label: string;
  value: string | null;
  revealed: boolean;
}

export interface BunkerSanitizedDossier {
  playerId: string;
  alive: boolean;
  exiledRound: number | null;
  traits: BunkerSanitizedTrait[];
  actionCard: BunkerPlayerActionCard | null;
  hasUnusedActionCard: boolean;
  shielded: boolean;
  doubleVote: boolean;
  revealedThisRound: boolean;
  hasVoted: boolean;
}

export interface BunkerSanitizedState {
  phase: BunkerPhase;
  config: BunkerConfig;
  catastrophe: BunkerCatastrophe | null;
  bunkerSlots: number;
  aliveCount: number;
  round: number;
  phaseEndsAtMs: number | null;
  playerOrder: string[];
  dossiers: Record<string, BunkerSanitizedDossier>;
  viewerDossier: BunkerSanitizedDossier | null;
  canRevealTrait: boolean;
  canUseAction: boolean;
  canVote: boolean;
  myVote: string | null;
  votedCount: number;
  eligibleVotersCount: number;
  lastVoteResult: BunkerVoteResult | null;
  actionLog: BunkerActionEvent[];
  verdict: BunkerVerdict | null;
}

const TRAIT_ORDER: readonly BunkerTraitKey[] = [
  'profession',
  'health',
  'biology',
  'hobby',
  'luggage',
  'phobia',
];

const TRAIT_LABELS: Record<BunkerTraitKey, string> = {
  profession: 'Профессия',
  health: 'Здоровье',
  biology: 'Биология',
  hobby: 'Хобби',
  luggage: 'Багаж',
  phobia: 'Фобия / Черта',
};

const TRAIT_EMOJIS: Record<BunkerTraitKey, string> = {
  profession: '💼',
  health: '❤️‍🩹',
  biology: '🧬',
  hobby: '🎯',
  luggage: '🎒',
  phobia: '🧠',
};

const VOTE_RESULT_SECONDS = 8;

function isTraitKey(value: unknown): value is BunkerTraitKey {
  return typeof value === 'string' && (TRAIT_ORDER as readonly string[]).includes(value);
}

function getPlayerName(players: readonly PartyPlayer[], playerId: string): string {
  return players.find((p) => p.playerId === playerId)?.name ?? 'Игрок';
}

function getTrait(dossier: BunkerPlayerDossier, key: BunkerTraitKey): BunkerTrait | undefined {
  return dossier.traits.find((t) => t.key === key);
}

function getAlivePlayerIds(state: BunkerState): string[] {
  return state.playerOrder.filter((pid) => state.dossiers[pid]?.alive === true);
}

function hasHiddenTraits(dossier: BunkerPlayerDossier): boolean {
  return dossier.traits.some((t) => !t.revealed);
}

function isRevealSatisfied(state: BunkerState, pid: string): boolean {
  const dossier = state.dossiers[pid];
  if (!dossier || !dossier.alive) return true;
  if (state.revealedThisRound.includes(pid)) return true;
  return !hasHiddenTraits(dossier);
}

function allAliveSatisfiedReveal(state: BunkerState): boolean {
  const alive = getAlivePlayerIds(state);
  return alive.every((pid) => isRevealSatisfied(state, pid));
}

function getEligibleVoters(state: BunkerState): string[] {
  const alive = getAlivePlayerIds(state);
  return alive.filter((voterId) =>
    alive.some((targetId) => {
      if (targetId === voterId) return false;
      const target = state.dossiers[targetId];
      return target !== undefined && target.shieldedRound !== state.round;
    }),
  );
}

function pickUnusedDeckValue(
  deck: readonly string[],
  currentValue: string,
  state: BunkerState,
  traitKey: BunkerTraitKey,
): string {
  const used = new Set<string>([currentValue]);
  for (const d of Object.values(state.dossiers)) {
    const t = getTrait(d, traitKey);
    if (t) used.add(t.value);
  }
  const fresh = deck.filter((item) => !used.has(item));
  if (fresh.length > 0) return pickRandom(fresh);
  const different = deck.filter((item) => item !== currentValue);
  return different.length > 0 ? pickRandom(different) : currentValue;
}

function toActionCard(card: BunkerActionCard): BunkerPlayerActionCard {
  return {
    id: card.id as BunkerActionCardId,
    title: card.title,
    desc: card.desc,
    needsTarget: card.needsTarget,
    used: false,
  };
}

function startNewMatch(
  state: BunkerState,
  players: readonly PartyPlayer[],
  pushSystemChat: (text: string, kind?: PartyChatMsg['kind']) => void,
): void {
  const catastrophe = pickRandom(BUNKER_CATASTROPHES);
  const bunkerSlots = Math.max(1, Math.floor(players.length / 2));

  const professions = shuffleArray(BUNKER_PROFESSIONS);
  const healths = shuffleArray(BUNKER_HEALTH);
  const biologies = shuffleArray(BUNKER_BIOLOGY);
  const hobbies = shuffleArray(BUNKER_HOBBIES);
  const luggages = shuffleArray(BUNKER_LUGGAGE);
  const phobias = shuffleArray(BUNKER_PHOBIAS);

  const actionPool: BunkerActionCard[] = [
    ...shuffleArray(BUNKER_ACTION_CARDS),
    ...shuffleArray(BUNKER_ACTION_CARDS),
  ];

  const dossiers: Record<string, BunkerPlayerDossier> = {};
  const playerOrder: string[] = [];

  players.forEach((p, idx) => {
    playerOrder.push(p.playerId);
    const prof = professions[idx % professions.length] ?? BUNKER_PROFESSIONS[0]!;
    const health = healths[idx % healths.length] ?? BUNKER_HEALTH[0]!;
    const bio = biologies[idx % biologies.length] ?? BUNKER_BIOLOGY[0]!;
    const hobby = hobbies[idx % hobbies.length] ?? BUNKER_HOBBIES[0]!;
    const luggage = luggages[idx % luggages.length] ?? BUNKER_LUGGAGE[0]!;
    const phobia = phobias[idx % phobias.length] ?? BUNKER_PHOBIAS[0]!;
    const rawCard = actionPool[idx % actionPool.length] ?? BUNKER_ACTION_CARDS[0]!;

    dossiers[p.playerId] = {
      playerId: p.playerId,
      alive: true,
      exiledRound: null,
      traits: [
        { key: 'profession', label: TRAIT_LABELS.profession, value: prof, revealed: false },
        { key: 'health', label: TRAIT_LABELS.health, value: health, revealed: false },
        { key: 'biology', label: TRAIT_LABELS.biology, value: bio, revealed: false },
        { key: 'hobby', label: TRAIT_LABELS.hobby, value: hobby, revealed: false },
        { key: 'luggage', label: TRAIT_LABELS.luggage, value: luggage, revealed: false },
        { key: 'phobia', label: TRAIT_LABELS.phobia, value: phobia, revealed: false },
      ],
      actionCard: toActionCard(rawCard),
      shieldedRound: null,
      doubleVoteRound: null,
    };
  });

  state.phase = 'reveal';
  state.catastrophe = catastrophe;
  state.bunkerSlots = bunkerSlots;
  state.round = 1;
  state.playerOrder = playerOrder;
  state.dossiers = dossiers;
  state.revealedThisRound = [];
  state.votes = {};
  state.lastVoteResult = null;
  state.actionLog = [];
  state.verdict = null;
  state.phaseEndsAtMs = null;

  pushSystemChat(
    `☢️ Катастрофа: «${catastrophe.title}» (${catastrophe.duration})! Мест в бункере: ${bunkerSlots} из ${players.length}. Раунд 1: каждый вскрывает по 1 карте (рекомендуем начать с Профессии)!`,
  );
}

function enterDiscussPhase(
  state: BunkerState,
  nowMs: number,
  pushSystemChat: (text: string, kind?: PartyChatMsg['kind']) => void,
): void {
  state.phase = 'discuss';
  state.phaseEndsAtMs = nowMs + state.config.discussionSeconds * 1000;
  pushSystemChat(
    `🗣️ Все карты раунда ${state.round} вскрыты! Обсуждение (${state.config.discussionSeconds} сек) — убеди остальных, что бункеру нужен именно ты, или сыграй спецкарту!`,
  );
}

function enterVotePhase(
  state: BunkerState,
  players: readonly PartyPlayer[],
  nowMs: number,
  pushSystemChat: (text: string, kind?: PartyChatMsg['kind']) => void,
): void {
  state.phase = 'vote';
  state.votes = {};

  const eligibleVoters = getEligibleVoters(state);
  if (eligibleVoters.length === 0) {
    // Edge case: nobody has any unshielded target to vote for
    resolveVote(state, players, nowMs, pushSystemChat);
    return;
  }

  state.phaseEndsAtMs = nowMs + state.config.voteSeconds * 1000;
  pushSystemChat(
    `🗳️ Раунд ${state.round}: время голосовать! Выберите, кто останется за дверью бункера (${state.config.voteSeconds} сек).`,
  );
}

function resolveVote(
  state: BunkerState,
  players: readonly PartyPlayer[],
  nowMs: number,
  pushSystemChat: (text: string, kind?: PartyChatMsg['kind']) => void,
): void {
  const alive = getAlivePlayerIds(state);
  const shieldedIds = alive.filter((pid) => state.dossiers[pid]?.shieldedRound === state.round);

  const tally: Record<string, number> = {};
  for (const pid of alive) {
    tally[pid] = 0;
  }

  const voteEntries: BunkerVoteEntry[] = [];
  for (const [voterId, targetId] of Object.entries(state.votes)) {
    const voter = state.dossiers[voterId];
    const target = state.dossiers[targetId];
    if (!voter?.alive || !target?.alive) continue;
    if (voterId === targetId) continue;
    if (target.shieldedRound === state.round) continue;
    const weight = voter.doubleVoteRound === state.round ? 2 : 1;
    tally[targetId] = (tally[targetId] ?? 0) + weight;
    voteEntries.push({ voterId, targetId, weight });
  }

  let maxVotes = 0;
  for (const pid of alive) {
    const score = tally[pid] ?? 0;
    if (score > maxVotes) maxVotes = score;
  }

  let exiledId: string | null = null;
  let tieBroken = false;

  if (maxVotes > 0) {
    const leaders = alive.filter((pid) => (tally[pid] ?? 0) === maxVotes);
    if (leaders.length === 1) {
      exiledId = leaders[0] ?? null;
    } else if (leaders.length > 1) {
      exiledId = pickRandom(leaders);
      tieBroken = true;
    }
  }

  let exiledName: string | null = null;
  if (exiledId) {
    const exiledDossier = state.dossiers[exiledId];
    if (exiledDossier) {
      exiledDossier.alive = false;
      exiledDossier.exiledRound = state.round;
    }
    exiledName = getPlayerName(players, exiledId);
  }

  const remainingAlive = getAlivePlayerIds(state).length;
  const willFinish = remainingAlive <= state.bunkerSlots;

  state.lastVoteResult = {
    round: state.round,
    exiledId,
    exiledName,
    tieBroken,
    tally,
    votes: voteEntries,
    shieldedIds,
    willFinish,
  };
  state.phase = 'vote_result';
  state.phaseEndsAtMs = nowMs + VOTE_RESULT_SECONDS * 1000;

  if (exiledId && exiledName) {
    const tieText = tieBroken ? ' (ничья — решил жребий!)' : '';
    pushSystemChat(
      `🚪 По итогам голосования ${exiledName} набрал(а) ${maxVotes} голос(ов) и остаётся за дверью бункера${tieText}! В бункере осталось ${remainingAlive}/${state.bunkerSlots}.`,
    );
  } else if (shieldedIds.length >= alive.length) {
    pushSystemChat('🛡️ Все выжившие защищены бронежилетами — в этом раунде никто не изгнан!');
  } else {
    pushSystemChat('🤷 Никто не проголосовал — в этом раунде никто не изгнан!');
  }
}

function computeVerdict(state: BunkerState): BunkerVerdict {
  const survivors = state.playerOrder.filter((pid) => state.dossiers[pid]?.alive === true);
  const exiled = state.playerOrder.filter((pid) => state.dossiers[pid]?.alive === false);

  let score = 48;
  const highlights: string[] = [];

  const usefulProfsRe =
    /хирург|врач|инженер|агроном|биолог|повар|электрик|сварщик|пожарн|сантехник|химик|автомеханик|охотник|ветеринар|архитектор|геолог|стоматолог|пилот|спецназ|кузнец|фермер|радиотехник|психотерапевт|водолаз|капитан/i;
  const memeProfsRe = /тиктокер|стример|таролог|тестировщик матрасов|крипто|депутат|стендап|диджей/i;
  const goodHealthRe = /идеально здоров|иммунитет|идеальное зрение|вылечен/i;
  const badHealthRe = /диабет|астма|бесплодие|эпилепсия|перелом|клаустрофобия|шумы в сердце|язва|ожирение|анемия/i;
  const usefulLuggageRe =
    /аптечк|инструмент|семян|фильтр|автомат|википед|тушёнк|спирт|хирургич|солнечная|противогаз|дозиметр|рация|сварочн|энциклопед|бензопила|спальный|топор/i;
  const moraleLuggageRe = /гитара|настолок|кот|шоколада|виски/i;
  const goodHobbyRe =
    /гидропоник|радиолюбител|охота|выживание|медицина|кулинария|столярн|шитьё|рыбалка|кроликов|грибов|шахматы|бокс/i;
  const badPhobiaRe = /клептоман|параноик|вспыльчив|замкнутых пространств|крови|микробов/i;
  const goodPhobiaRe = /хладнокровен|стальные нервы|оптимист|трудоголик/i;

  let usefulProfs = 0;
  let memeProfs = 0;
  let healthyCount = 0;
  let sickCount = 0;
  let usefulGear = 0;
  let moraleGear = 0;
  let hasMan = false;
  let hasWoman = false;
  let hasInfertileOrChildfree = 0;

  for (const pid of survivors) {
    const d = state.dossiers[pid];
    if (!d) continue;
    const prof = getTrait(d, 'profession')?.value ?? '';
    const health = getTrait(d, 'health')?.value ?? '';
    const bio = getTrait(d, 'biology')?.value ?? '';
    const hobby = getTrait(d, 'hobby')?.value ?? '';
    const luggage = getTrait(d, 'luggage')?.value ?? '';
    const phobia = getTrait(d, 'phobia')?.value ?? '';

    if (usefulProfsRe.test(prof)) {
      usefulProfs += 1;
      score += 8;
    } else if (memeProfsRe.test(prof)) {
      memeProfs += 1;
      score -= 4;
    } else {
      score += 3;
    }

    if (goodHealthRe.test(health)) {
      healthyCount += 1;
      score += 6;
    } else if (badHealthRe.test(health)) {
      sickCount += 1;
      score -= 5;
    }

    if (/мужчина/i.test(bio)) hasMan = true;
    if (/женщина/i.test(bio)) hasWoman = true;
    if (/бесплодие/i.test(health) || /чайлдфри/i.test(bio)) hasInfertileOrChildfree += 1;
    if (/беременна/i.test(bio)) score += 6;

    if (usefulLuggageRe.test(luggage)) {
      usefulGear += 1;
      score += 6;
    } else if (moraleLuggageRe.test(luggage)) {
      moraleGear += 1;
      score += 3;
    }

    if (goodHobbyRe.test(hobby)) score += 4;
    if (goodPhobiaRe.test(phobia)) score += 4;
    if (badPhobiaRe.test(phobia)) score -= 4;
  }

  if (usefulProfs > 0) highlights.push(`💼 Ценных специалистов: ${usefulProfs}`);
  if (memeProfs > 0) highlights.push(`🤡 В бункер пробрались медийные/мемные кадры (${memeProfs})`);
  if (healthyCount > 0) highlights.push(`💚 Отличное здоровье у ${healthyCount} выживших`);
  if (sickCount > 0) highlights.push(`🩺 Хронических проблем со здоровьем: ${sickCount}`);
  if (usefulGear > 0) highlights.push(`🎒 Ключевого снаряжения для выживания: ${usefulGear}`);
  if (moraleGear > 0) highlights.push('🎸 Есть чем поднимать боевой дух в изоляции');

  if (hasMan && hasWoman && hasInfertileOrChildfree < survivors.length) {
    score += 10;
    highlights.push('🧬 Есть шанс на продолжение рода и возрождение цивилизации!');
  } else if (survivors.length > 1) {
    score -= 4;
    highlights.push('🧬 Продолжение рода внутри бункера под большим вопросом...');
  }

  const survivalScore = Math.max(5, Math.min(100, Math.round(score)));

  let verdictTitle: string;
  let verdictSummary: string;
  if (survivalScore >= 85) {
    verdictTitle = '🏆 Легендарная колония!';
    verdictSummary = 'Идеальный отбор: эта команда переживёт изоляцию и построит новый мир!';
  } else if (survivalScore >= 65) {
    verdictTitle = '✅ Бункер выстоит';
    verdictSummary = 'Крепкий состав с полезными навыками и ресурсами. Человечество спасено!';
  } else if (survivalScore >= 45) {
    verdictTitle = '⚠️ На грани выживания';
    verdictSummary = 'Шансы 50/50: придётся импровизировать, чинить всё скотчем и не перессориться.';
  } else {
    verdictTitle = '💀 Хаос внутри бункера';
    verdictSummary = 'Снаружи было опасно, но внутри бункера, похоже, ещё веселее... Держитесь!';
  }

  return {
    survivalScore,
    verdictTitle,
    verdictSummary,
    highlights,
    survivors,
    exiled,
  };
}

function finishGame(
  state: BunkerState,
  players: readonly PartyPlayer[],
  pushSystemChat: (text: string, kind?: PartyChatMsg['kind']) => void,
): void {
  // Reveal all remaining hidden traits of every player
  for (const dossier of Object.values(state.dossiers)) {
    for (const trait of dossier.traits) {
      trait.revealed = true;
    }
  }

  const verdict = computeVerdict(state);
  state.verdict = verdict;
  state.phase = 'finished';
  state.phaseEndsAtMs = null;

  const survivorNames = verdict.survivors.map((pid) => getPlayerName(players, pid)).join(', ') || 'никого';
  pushSystemChat(
    `🏁 Бункер запечатан! Выжившие: ${survivorNames}. Шанс выживания колонии: ${verdict.survivalScore}% — ${verdict.verdictTitle}`,
    'guess_ok',
  );
}

function advanceAfterVoteResult(
  state: BunkerState,
  players: readonly PartyPlayer[],
  nowMs: number,
  pushSystemChat: (text: string, kind?: PartyChatMsg['kind']) => void,
): void {
  const aliveCount = getAlivePlayerIds(state).length;
  if (aliveCount <= state.bunkerSlots) {
    finishGame(state, players, pushSystemChat);
    return;
  }

  state.round += 1;
  state.revealedThisRound = [];
  state.votes = {};
  state.lastVoteResult = null;
  state.phase = 'reveal';
  state.phaseEndsAtMs = null;

  if (allAliveSatisfiedReveal(state)) {
    pushSystemChat(`☢️ Раунд ${state.round}! Все карты выживших уже вскрыты — переходим сразу к обсуждению!`);
    enterDiscussPhase(state, nowMs, pushSystemChat);
    return;
  }

  pushSystemChat(
    `☢️ Раунд ${state.round}! В бункере ${aliveCount} чел. (мест: ${state.bunkerSlots}). Каждый выживший вскрывает ещё 1 скрытую карту!`,
  );
}

export const bunkerEngine: PartyGameEngine<BunkerState> = {
  gameId: 'bunker',

  createInitialState(): BunkerState {
    return {
      phase: 'lobby',
      config: {
        discussionSeconds: 90,
        voteSeconds: 45,
      },
      catastrophe: null,
      bunkerSlots: 1,
      round: 0,
      playerOrder: [],
      dossiers: {},
      revealedThisRound: [],
      votes: {},
      lastVoteResult: null,
      actionLog: [],
      verdict: null,
      phaseEndsAtMs: null,
    };
  },

  handleAction(state, ctx) {
    const { playerId, isHost, players, action, payload, nowMs, pushSystemChat } = ctx;

    switch (action) {
      case 'config': {
        if (!isHost) return { ok: false, error: 'Только хост может менять настройки.', status: 403 };
        if (state.phase !== 'lobby') {
          return { ok: false, error: 'Настройки можно менять только в лобби.' };
        }
        if (payload.discussionSeconds !== undefined) {
          const secs = Number(payload.discussionSeconds);
          if (!Number.isInteger(secs) || secs < 30 || secs > 300) {
            return { ok: false, error: 'Время обсуждения должно быть от 30 до 300 секунд.' };
          }
          state.config.discussionSeconds = secs;
        }
        if (payload.voteSeconds !== undefined) {
          const secs = Number(payload.voteSeconds);
          if (!Number.isInteger(secs) || secs < 15 || secs > 120) {
            return { ok: false, error: 'Время голосования должно быть от 15 до 120 секунд.' };
          }
          state.config.voteSeconds = secs;
        }
        return { ok: true };
      }

      case 'start': {
        if (!isHost) return { ok: false, error: 'Только хост может запустить игру.', status: 403 };
        if (state.phase !== 'lobby') return { ok: false, error: 'Игра уже идёт.' };
        if (players.length < 2) {
          return { ok: false, error: 'Для старта нужно минимум 2 игрока.' };
        }
        startNewMatch(state, players, pushSystemChat);
        return { ok: true };
      }

      case 'reveal_trait': {
        if (state.phase !== 'reveal') {
          return { ok: false, error: 'Вскрывать карты можно только в фазе вскрытия.' };
        }
        const dossier = state.dossiers[playerId];
        if (!dossier || !dossier.alive) {
          return { ok: false, error: 'Ты не участвуешь в этом раунде или уже изгнан.', status: 403 };
        }
        if (state.revealedThisRound.includes(playerId)) {
          return { ok: false, error: 'В этом раунде ты уже вскрыл свою карту.' };
        }
        if (!isTraitKey(payload.key)) {
          return { ok: false, error: 'Неизвестная характеристика.' };
        }
        const trait = getTrait(dossier, payload.key);
        if (!trait) {
          return { ok: false, error: 'Характеристика не найдена.' };
        }
        if (trait.revealed) {
          return { ok: false, error: 'Эта характеристика уже вскрыта.' };
        }

        trait.revealed = true;
        state.revealedThisRound.push(playerId);

        const playerName = getPlayerName(players, playerId);
        pushSystemChat(
          `${TRAIT_EMOJIS[trait.key]} ${playerName} вскрывает [${trait.label}]: «${trait.value}»!`,
        );

        if (allAliveSatisfiedReveal(state)) {
          enterDiscussPhase(state, nowMs, pushSystemChat);
        }
        return { ok: true };
      }

      case 'use_action': {
        if (state.phase !== 'reveal' && state.phase !== 'discuss') {
          return { ok: false, error: 'Спецкарту можно применить только на фазе вскрытия или обсуждения.' };
        }
        const dossier = state.dossiers[playerId];
        if (!dossier || !dossier.alive) {
          return { ok: false, error: 'Применять спецкарты могут только выжившие игроки.', status: 403 };
        }
        const card = dossier.actionCard;
        if (card.used) {
          return { ok: false, error: 'Твоя спецкарта уже использована.' };
        }

        let targetId: string | null = null;
        let targetDossier: BunkerPlayerDossier | undefined;
        if (card.needsTarget) {
          if (typeof payload.targetId !== 'string' || !payload.targetId.trim()) {
            return { ok: false, error: 'Выбери цель для применения этой спецкарты.' };
          }
          targetId = payload.targetId.trim();
          if (targetId === playerId) {
            return { ok: false, error: 'Нельзя выбрать целью самого себя.' };
          }
          targetDossier = state.dossiers[targetId];
          if (!targetDossier || !targetDossier.alive) {
            return { ok: false, error: 'Выбранная цель не найдена или уже изгнана.' };
          }
        }

        const actorName = getPlayerName(players, playerId);
        const targetName = targetId ? getPlayerName(players, targetId) : null;
        let summary = '';

        switch (card.id) {
          case 'heal_self': {
            const health = getTrait(dossier, 'health');
            if (health) {
              health.value = 'Идеально здоров (вылечен)';
              health.revealed = true;
            }
            summary = `💊 ${actorName} применил «Аптечку судьбы»! Теперь его здоровье: «Идеально здоров (вылечен)»!`;
            break;
          }

          case 'swap_luggage': {
            const myLuggage = getTrait(dossier, 'luggage');
            const theirLuggage = targetDossier ? getTrait(targetDossier, 'luggage') : undefined;
            if (!myLuggage || !theirLuggage) {
              return { ok: false, error: 'Не удалось обменять багаж.' };
            }
            const tmpVal = myLuggage.value;
            const tmpRev = myLuggage.revealed;
            myLuggage.value = theirLuggage.value;
            myLuggage.revealed = theirLuggage.revealed;
            theirLuggage.value = tmpVal;
            theirLuggage.revealed = tmpRev;
            summary = `🎒 ${actorName} применил «Обмен багажом» и махнулся вещами с ${targetName}!`;
            break;
          }

          case 'reveal_health': {
            const theirHealth = targetDossier ? getTrait(targetDossier, 'health') : undefined;
            if (!theirHealth) return { ok: false, error: 'Характеристика цели не найдена.' };
            if (theirHealth.revealed) {
              return { ok: false, error: 'Здоровье этого игрока уже вскрыто! Выбери другую цель.' };
            }
            theirHealth.revealed = true;
            summary = `🩺 ${actorName} устроил «Медосмотр» для ${targetName}! Вскрыто здоровье: «${theirHealth.value}»!`;
            break;
          }

          case 'reveal_phobia': {
            const theirPhobia = targetDossier ? getTrait(targetDossier, 'phobia') : undefined;
            if (!theirPhobia) return { ok: false, error: 'Характеристика цели не найдена.' };
            if (theirPhobia.revealed) {
              return { ok: false, error: 'Фобия этого игрока уже вскрыта! Выбери другую цель.' };
            }
            theirPhobia.revealed = true;
            summary = `🧠 ${actorName} провёл «Сеанс психолога» для ${targetName}! Вскрыта черта: «${theirPhobia.value}»!`;
            break;
          }

          case 'reroll_prof': {
            const prof = getTrait(dossier, 'profession');
            if (!prof) return { ok: false, error: 'Профессия не найдена.' };
            prof.value = pickUnusedDeckValue(BUNKER_PROFESSIONS, prof.value, state, 'profession');
            summary = prof.revealed
              ? `📜 ${actorName} прошёл «Переквалификацию»! Новая профессия: «${prof.value}»!`
              : `📜 ${actorName} втайне прошёл «Переквалификацию» и получил новую профессию!`;
            break;
          }

          case 'shield': {
            dossier.shieldedRound = state.round;
            summary = `🛡️ ${actorName} надел «Бронежилет»! В раунде ${state.round} его невозможно изгнать!`;
            break;
          }

          case 'double_vote': {
            dossier.doubleVoteRound = state.round;
            summary = `🗳️ ${actorName} активировал «Двойной голос»! На голосовании этого раунда его голос считается за ДВА!`;
            break;
          }

          case 'swap_prof': {
            const myProf = getTrait(dossier, 'profession');
            const theirProf = targetDossier ? getTrait(targetDossier, 'profession') : undefined;
            if (!myProf || !theirProf) {
              return { ok: false, error: 'Не удалось обменять профессию.' };
            }
            const tmpVal = myProf.value;
            const tmpRev = myProf.revealed;
            myProf.value = theirProf.value;
            myProf.revealed = theirProf.revealed;
            theirProf.value = tmpVal;
            theirProf.revealed = tmpRev;
            summary = `🔄 ${actorName} применил «Кражу диплома» и обменялся профессией с ${targetName}!`;
            break;
          }

          case 'reroll_luggage': {
            const luggage = getTrait(dossier, 'luggage');
            if (!luggage) return { ok: false, error: 'Багаж не найден.' };
            luggage.value = pickUnusedDeckValue(BUNKER_LUGGAGE, luggage.value, state, 'luggage');
            summary = luggage.revealed
              ? `📦 ${actorName} активировал «Находку в кладовке»! Новый багаж: «${luggage.value}»!`
              : `📦 ${actorName} порылся в кладовке и втайне сменил свой багаж!`;
            break;
          }

          case 'reveal_luggage': {
            const theirLuggage = targetDossier ? getTrait(targetDossier, 'luggage') : undefined;
            if (!theirLuggage) return { ok: false, error: 'Характеристика цели не найдена.' };
            if (theirLuggage.revealed) {
              return { ok: false, error: 'Багаж этого игрока уже вскрыт! Выбери другую цель.' };
            }
            theirLuggage.revealed = true;
            summary = `🔦 ${actorName} устроил «Таможенный досмотр» для ${targetName}! Вскрыт багаж: «${theirLuggage.value}»!`;
            break;
          }
        }

        card.used = true;
        state.actionLog.push({
          round: state.round,
          actorId: playerId,
          actorName,
          targetId,
          targetName,
          cardId: card.id,
          cardTitle: card.title,
          summary,
          ts: nowMs,
        });
        pushSystemChat(summary);

        if (state.phase === 'reveal' && allAliveSatisfiedReveal(state)) {
          enterDiscussPhase(state, nowMs, pushSystemChat);
        }
        return { ok: true };
      }

      case 'vote': {
        if (state.phase !== 'vote') {
          return { ok: false, error: 'Сейчас не фаза голосования.' };
        }
        const voter = state.dossiers[playerId];
        if (!voter || !voter.alive) {
          return { ok: false, error: 'Голосовать могут только выжившие игроки.', status: 403 };
        }
        if (typeof payload.targetId !== 'string' || !payload.targetId.trim()) {
          return { ok: false, error: 'Выбери игрока для голосования.' };
        }
        const targetId = payload.targetId.trim();
        if (targetId === playerId) {
          return { ok: false, error: 'Нельзя голосовать за самого себя.' };
        }
        const target = state.dossiers[targetId];
        if (!target || !target.alive) {
          return { ok: false, error: 'Этот игрок уже изгнан или не участвует.' };
        }
        if (target.shieldedRound === state.round) {
          return { ok: false, error: 'У этого игрока активен 🛡️ Бронежилет — в этом раунде он защищён от изгнания!' };
        }

        state.votes[playerId] = targetId;

        const eligibleVoters = getEligibleVoters(state);
        const allVoted = eligibleVoters.every((vid) =>
          Object.prototype.hasOwnProperty.call(state.votes, vid),
        );
        if (allVoted) {
          resolveVote(state, players, nowMs, pushSystemChat);
        }
        return { ok: true };
      }

      case 'next_phase': {
        if (!isHost) return { ok: false, error: 'Только хост может переключать фазы.', status: 403 };

        switch (state.phase) {
          case 'reveal': {
            // Auto-reveal 1 trait for alive players who haven't revealed yet this round
            for (const pid of getAlivePlayerIds(state)) {
              if (isRevealSatisfied(state, pid)) continue;
              const d = state.dossiers[pid];
              if (!d) continue;
              const hidden = d.traits.filter((t) => !t.revealed);
              if (hidden.length === 0) continue;
              const chosen =
                state.round === 1
                  ? (hidden.find((t) => t.key === 'profession') ?? pickRandom(hidden))
                  : pickRandom(hidden);
              chosen.revealed = true;
              state.revealedThisRound.push(pid);
              const name = getPlayerName(players, pid);
              pushSystemChat(
                `${TRAIT_EMOJIS[chosen.key]} ${name} авто-вскрывает [${chosen.label}]: «${chosen.value}»!`,
              );
            }
            enterDiscussPhase(state, nowMs, pushSystemChat);
            return { ok: true };
          }

          case 'discuss': {
            enterVotePhase(state, players, nowMs, pushSystemChat);
            return { ok: true };
          }

          case 'vote': {
            resolveVote(state, players, nowMs, pushSystemChat);
            return { ok: true };
          }

          case 'vote_result': {
            advanceAfterVoteResult(state, players, nowMs, pushSystemChat);
            return { ok: true };
          }

          default:
            return { ok: false, error: 'В текущей фазе нельзя переключить этап.' };
        }
      }

      case 'rematch': {
        if (!isHost) return { ok: false, error: 'Только хост может начать новую партию.', status: 403 };
        if (players.length < 2) {
          return { ok: false, error: 'Для новой партии нужно минимум 2 игрока.' };
        }
        startNewMatch(state, players, pushSystemChat);
        return { ok: true };
      }

      case 'to_lobby': {
        if (!isHost) return { ok: false, error: 'Только хост может вернуть комнату в лобби.', status: 403 };
        state.phase = 'lobby';
        state.catastrophe = null;
        state.bunkerSlots = 1;
        state.round = 0;
        state.playerOrder = [];
        state.dossiers = {};
        state.revealedThisRound = [];
        state.votes = {};
        state.lastVoteResult = null;
        state.actionLog = [];
        state.verdict = null;
        state.phaseEndsAtMs = null;
        pushSystemChat('🏠 Хост вернул комнату в лобби.');
        return { ok: true };
      }

      default:
        return { ok: false, error: `Неизвестное действие: ${action}` };
    }
  },

  onTick(state, ctx): boolean {
    if (state.phaseEndsAtMs === null || ctx.nowMs < state.phaseEndsAtMs) return false;

    switch (state.phase) {
      case 'discuss':
        enterVotePhase(state, ctx.players, ctx.nowMs, ctx.pushSystemChat);
        return true;

      case 'vote':
        resolveVote(state, ctx.players, ctx.nowMs, ctx.pushSystemChat);
        return true;

      case 'vote_result':
        advanceAfterVoteResult(state, ctx.players, ctx.nowMs, ctx.pushSystemChat);
        return true;

      default:
        return false;
    }
  },

  sanitizeForPlayer(state, playerId): BunkerSanitizedState {
    const isFinished = state.phase === 'finished';
    const dossiers: Record<string, BunkerSanitizedDossier> = {};

    for (const pid of state.playerOrder) {
      const d = state.dossiers[pid];
      if (!d) continue;
      const isSelf = pid === playerId;

      // Anti-cheat:
      // 1. Unrevealed traits of OTHER players have value: null while phase !== 'finished'.
      // 2. Unused actionCard of OTHER players is hidden (null) while phase !== 'finished'.
      // 3. Viewer ALWAYS sees all of their own traits and their own actionCard.
      dossiers[pid] = {
        playerId: d.playerId,
        alive: d.alive,
        exiledRound: d.exiledRound,
        traits: d.traits.map((t) => ({
          key: t.key,
          label: t.label,
          value: t.revealed || isSelf || isFinished ? t.value : null,
          revealed: t.revealed,
        })),
        actionCard: isSelf || isFinished || d.actionCard.used ? { ...d.actionCard } : null,
        hasUnusedActionCard: !d.actionCard.used,
        shielded: d.shieldedRound === state.round,
        doubleVote: d.doubleVoteRound === state.round,
        revealedThisRound: state.revealedThisRound.includes(pid),
        hasVoted: state.phase === 'vote' && Object.prototype.hasOwnProperty.call(state.votes, pid),
      };
    }

    const viewerDossier = playerId ? (dossiers[playerId] ?? null) : null;
    const rawViewer = playerId ? state.dossiers[playerId] : undefined;
    const eligibleVoters = state.phase === 'vote' ? getEligibleVoters(state) : [];

    const canRevealTrait =
      state.phase === 'reveal' &&
      rawViewer !== undefined &&
      rawViewer.alive &&
      !state.revealedThisRound.includes(rawViewer.playerId) &&
      hasHiddenTraits(rawViewer);

    const canUseAction =
      (state.phase === 'reveal' || state.phase === 'discuss') &&
      rawViewer !== undefined &&
      rawViewer.alive &&
      !rawViewer.actionCard.used;

    const canVote =
      state.phase === 'vote' &&
      rawViewer !== undefined &&
      rawViewer.alive &&
      eligibleVoters.includes(rawViewer.playerId);

    const myVote =
      state.phase === 'vote' && playerId && Object.prototype.hasOwnProperty.call(state.votes, playerId)
        ? (state.votes[playerId] ?? null)
        : null;

    const votedCount =
      state.phase === 'vote'
        ? eligibleVoters.filter((vid) => Object.prototype.hasOwnProperty.call(state.votes, vid)).length
        : 0;

    return {
      phase: state.phase,
      config: { ...state.config },
      catastrophe: state.catastrophe ? { ...state.catastrophe } : null,
      bunkerSlots: state.bunkerSlots,
      aliveCount: getAlivePlayerIds(state).length,
      round: state.round,
      phaseEndsAtMs: state.phaseEndsAtMs,
      playerOrder: [...state.playerOrder],
      dossiers,
      viewerDossier,
      canRevealTrait,
      canUseAction,
      canVote,
      myVote,
      votedCount,
      eligibleVotersCount: eligibleVoters.length,
      lastVoteResult: state.lastVoteResult
        ? {
            ...state.lastVoteResult,
            tally: { ...state.lastVoteResult.tally },
            votes: state.lastVoteResult.votes.map((v) => ({ ...v })),
            shieldedIds: [...state.lastVoteResult.shieldedIds],
          }
        : null,
      actionLog: state.actionLog.map((e) => ({ ...e })),
      verdict: state.verdict
        ? {
            ...state.verdict,
            highlights: [...state.verdict.highlights],
            survivors: [...state.verdict.survivors],
            exiled: [...state.verdict.exiled],
          }
        : null,
    };
  },
};
