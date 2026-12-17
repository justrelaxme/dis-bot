import {
  editDistance,
  normalizeGuessText,
  shuffleArray,
  type PartyChatMsg,
  type PartyGameEngine,
  type PartyPlayer,
} from './hub-core.js';
import { MUSIC_PLAYLIST_PRESETS, type AutoMusicTrack } from './media-services.js';

export type MusicPhase = 'lobby' | 'playing' | 'reveal' | 'finished';
export type MusicAnswerMode = 'choice' | 'type';
export type MusicRoundsOption = 8 | 10 | 15;
export type MusicListenSeconds = 20 | 25;
export type MusicOptionIndex = 0 | 1 | 2 | 3;

export interface MusicConfig {
  presetId: string;
  customQuery: string;
  rounds: MusicRoundsOption;
  listenSeconds: MusicListenSeconds;
  answerMode: MusicAnswerMode;
}

export interface PreparedMusicRound {
  track: AutoMusicTrack;
  options: [string, string, string, string];
  correctIndex: MusicOptionIndex;
}

export interface MusicSubmittedAnswer {
  optionIndex: MusicOptionIndex | null;
  text: string | null;
  answeredAtMs: number;
  answerTimeMs: number;
  remainingRatio: number;
}

export interface MusicPlayerStats {
  score: number;
  streak: number;
  bestStreak: number;
  correctCount: number;
  answeredCount: number;
  totalAnswerMs: number;
  fastestCount: number;
  lastDelta: number;
}

export interface MusicRoundPlayerResult {
  playerId: string;
  name: string;
  avatar: string;
  color: string;
  optionIndex: MusicOptionIndex | null;
  text: string | null;
  correct: boolean;
  isFastest: boolean;
  basePoints: number;
  streakMultiplier: number;
  finalMultiplier: number;
  delta: number;
  totalScore: number;
  streak: number;
  answerTimeMs: number | null;
}

export interface MusicRevealedTrack {
  id: string;
  title: string;
  artist: string;
  displayLabel: string;
  previewUrl: string;
  artworkUrl: string;
  genre: string;
  year: string;
}

export interface MusicFastestBadge {
  playerId: string;
  name: string;
  avatar: string;
  color: string;
  answerTimeMs: number;
}

export interface MusicRevealData {
  correctIndex: MusicOptionIndex;
  track: MusicRevealedTrack;
  optionCounts: [number, number, number, number];
  playerResults: MusicRoundPlayerResult[];
  fastestPlayer: MusicFastestBadge | null;
}

export interface MusicLeaderboardEntry {
  rank: number;
  playerId: string;
  name: string;
  avatar: string;
  color: string;
  score: number;
  delta: number;
  streak: number;
  bestStreak: number;
  correctCount: number;
  answeredCount: number;
  totalTracks: number;
  accuracyPct: number;
  avgAnswerMs: number | null;
  fastestCount: number;
  isWinner: boolean;
}

export interface MusicPresetSummary {
  id: string;
  label: string;
  emoji: string;
}

export interface MusicPublicPlayingTrack {
  previewUrl: string;
  artworkUrl: string;
  options: string[];
}

export interface MusicState {
  phase: MusicPhase;
  config: MusicConfig;
  loadedTracks: AutoMusicTrack[];
  loadedLabel: string;
  usingFallback: boolean;
  deck: PreparedMusicRound[];
  roundIndex: number;
  phaseStartedAtMs: number | null;
  phaseEndsAtMs: number | null;
  currentAnswers: Record<string, MusicSubmittedAnswer>;
  stats: Record<string, MusicPlayerStats>;
  lastReveal: MusicRevealData | null;
  usedTrackIds: string[];
}

export interface MusicSanitizedState {
  phase: MusicPhase;
  config: MusicConfig;
  presets: MusicPresetSummary[];
  loadedTrackCount: number;
  loadedLabel: string;
  usingFallback: boolean;
  roundIndex: number;
  roundNumber: number;
  totalRounds: number;
  isFinal: boolean;
  phaseStartedAtMs: number | null;
  phaseEndsAtMs: number | null;
  previewUrl: string | null;
  artworkUrl: string | null;
  options: string[];
  currentTrack: MusicPublicPlayingTrack | null;
  answeredIds: string[];
  answeredCount: number;
  expectedCount: number;
  myAnswer: {
    optionIndex: MusicOptionIndex | null;
    text: string | null;
    answerTimeMs: number;
  } | null;
  reveal: MusicRevealData | null;
  leaderboard: MusicLeaderboardEntry[];
  podium: MusicLeaderboardEntry[] | null;
}

/**
 * Встроенный офлайн-набор из 15 узнаваемых ретро-чиптюн и культовых мелодий (`previewUrl: 'synth:...'`),
 * чтобы старт работал мгновенно даже без сети или в автотестах.
 */
export const FALLBACK_MUSIC_TRACKS: readonly AutoMusicTrack[] = [
  {
    id: 'synth-tetris',
    title: 'Tetris Theme (Коробейники)',
    artist: 'Hirokazu Tanaka',
    displayLabel: 'Hirokazu Tanaka — Tetris Theme (Коробейники)',
    previewUrl: 'synth:tetris',
    artworkUrl: '',
    genre: 'Chiptune / Игры',
    year: '1989',
  },
  {
    id: 'synth-mario',
    title: 'Super Mario Bros. Theme',
    artist: 'Koji Kondo',
    displayLabel: 'Koji Kondo — Super Mario Bros. Theme',
    previewUrl: 'synth:mario',
    artworkUrl: '',
    genre: 'Chiptune / Игры',
    year: '1985',
  },
  {
    id: 'synth-megalovania',
    title: 'MEGALOVANIA',
    artist: 'Toby Fox',
    displayLabel: 'Toby Fox — MEGALOVANIA',
    previewUrl: 'synth:megalovania',
    artworkUrl: '',
    genre: 'OST Игр',
    year: '2015',
  },
  {
    id: 'synth-imperial',
    title: 'Imperial March',
    artist: 'John Williams',
    displayLabel: 'John Williams — Imperial March',
    previewUrl: 'synth:imperial',
    artworkUrl: '',
    genre: 'OST Кино',
    year: '1980',
  },
  {
    id: 'synth-pirates',
    title: "He's a Pirate",
    artist: 'Hans Zimmer',
    displayLabel: "Hans Zimmer — He's a Pirate",
    previewUrl: 'synth:pirates',
    artworkUrl: '',
    genre: 'OST Кино',
    year: '2003',
  },
  {
    id: 'synth-harry',
    title: "Hedwig's Theme",
    artist: 'John Williams',
    displayLabel: "John Williams — Hedwig's Theme",
    previewUrl: 'synth:harry',
    artworkUrl: '',
    genre: 'OST Кино',
    year: '2001',
  },
  {
    id: 'synth-doom',
    title: "At Doom's Gate (E1M1)",
    artist: 'Bobby Prince',
    displayLabel: "Bobby Prince — At Doom's Gate (E1M1)",
    previewUrl: 'synth:doom',
    artworkUrl: '',
    genre: 'OST Игр',
    year: '1993',
  },
  {
    id: 'synth-nokia',
    title: 'Nokia Tune',
    artist: 'Francisco Tárrega',
    displayLabel: 'Francisco Tárrega — Nokia Tune',
    previewUrl: 'synth:nokia',
    artworkUrl: '',
    genre: 'Ретро / Рингтон',
    year: '1994',
  },
  {
    id: 'synth-zelda',
    title: 'Zelda Overworld Theme',
    artist: 'Koji Kondo',
    displayLabel: 'Koji Kondo — Zelda Overworld Theme',
    previewUrl: 'synth:zelda',
    artworkUrl: '',
    genre: 'Chiptune / Игры',
    year: '1986',
  },
  {
    id: 'synth-beethoven5',
    title: 'Симфония № 5',
    artist: 'Людвиг ван Бетховен',
    displayLabel: 'Людвиг ван Бетховен — Симфония № 5',
    previewUrl: 'synth:beethoven5',
    artworkUrl: '',
    genre: 'Классика',
    year: '1808',
  },
  {
    id: 'synth-elise',
    title: 'К Элизе',
    artist: 'Людвиг ван Бетховен',
    displayLabel: 'Людвиг ван Бетховен — К Элизе',
    previewUrl: 'synth:elise',
    artworkUrl: '',
    genre: 'Классика',
    year: '1810',
  },
  {
    id: 'synth-gravity',
    title: 'Gravity Falls Theme',
    artist: 'Brad Breeck',
    displayLabel: 'Brad Breeck — Gravity Falls Theme',
    previewUrl: 'synth:gravity',
    artworkUrl: '',
    genre: 'OST Сериалы',
    year: '2012',
  },
  {
    id: 'synth-mortal-kombat',
    title: 'Techno Syndrome (Mortal Kombat)',
    artist: 'The Immortals',
    displayLabel: 'The Immortals — Techno Syndrome (Mortal Kombat)',
    previewUrl: 'synth:mortal_kombat',
    artworkUrl: '',
    genre: 'OST Игр',
    year: '1994',
  },
  {
    id: 'synth-seven-nation',
    title: 'Seven Nation Army',
    artist: 'The White Stripes',
    displayLabel: 'The White Stripes — Seven Nation Army',
    previewUrl: 'synth:seven_nation',
    artworkUrl: '',
    genre: 'Рок',
    year: '2003',
  },
  {
    id: 'synth-smoke',
    title: 'Smoke on the Water',
    artist: 'Deep Purple',
    displayLabel: 'Deep Purple — Smoke on the Water',
    previewUrl: 'synth:smoke',
    artworkUrl: '',
    genre: 'Рок',
    year: '1972',
  },
];

const DEFAULT_PRESET_ID = 'pop_hits';
const VALID_ROUNDS: readonly MusicRoundsOption[] = [8, 10, 15];
const VALID_LISTEN_SECONDS: readonly MusicListenSeconds[] = [20, 25];
const VALID_ANSWER_MODES: readonly MusicAnswerMode[] = ['choice', 'type'];
const REVEAL_DURATION_MS = 7_000;
const MAX_LOADED_TRACKS = 60;

const PRESET_SUMMARIES: readonly MusicPresetSummary[] = MUSIC_PLAYLIST_PRESETS.map((p) => ({
  id: p.id,
  label: p.label,
  emoji: p.emoji,
}));

function getActivePlayers(players: readonly PartyPlayer[]): readonly PartyPlayer[] {
  const online = players.filter((p) => p.connectedCount > 0);
  return online.length > 0 ? online : players;
}

function emptyStats(): MusicPlayerStats {
  return {
    score: 0,
    streak: 0,
    bestStreak: 0,
    correctCount: 0,
    answeredCount: 0,
    totalAnswerMs: 0,
    fastestCount: 0,
    lastDelta: 0,
  };
}

function ensurePlayerStats(state: MusicState, playerId: string): MusicPlayerStats {
  let entry = state.stats[playerId];
  if (!entry) {
    entry = emptyStats();
    state.stats[playerId] = entry;
  }
  return entry;
}

function computeStreakMultiplier(streak: number): number {
  if (streak >= 5) return 2.0;
  if (streak >= 3) return 1.5;
  if (streak >= 2) return 1.2;
  return 1.0;
}

function isFinalRound(state: MusicState): boolean {
  return state.deck.length > 0 && state.roundIndex === state.deck.length - 1;
}

function sanitizeIncomingTracks(raw: unknown): AutoMusicTrack[] {
  if (!Array.isArray(raw)) return [];
  const out: AutoMusicTrack[] = [];
  const seen = new Set<string>();

  for (const item of raw) {
    if (!item || typeof item !== 'object') continue;
    const obj = item as Record<string, unknown>;
    const title = typeof obj['title'] === 'string' ? obj['title'].trim().slice(0, 80) : '';
    const artist = typeof obj['artist'] === 'string' ? obj['artist'].trim().slice(0, 64) : '';
    const previewUrl = typeof obj['previewUrl'] === 'string' ? obj['previewUrl'].trim().slice(0, 400) : '';
    if (!title || !artist || !previewUrl) continue;

    // Разрешаем только безопасные URL превью (https:// или встроенные synth:).
    if (!previewUrl.startsWith('https://') && !previewUrl.startsWith('http://') && !previewUrl.startsWith('synth:')) {
      continue;
    }

    const dedupeKey = `${artist.toLowerCase()}::${title.toLowerCase()}`;
    if (seen.has(dedupeKey)) continue;
    seen.add(dedupeKey);

    const id =
      typeof obj['id'] === 'string' && obj['id'].trim()
        ? obj['id'].trim().slice(0, 64)
        : `trk-${out.length + 1}`;
    const displayLabel =
      typeof obj['displayLabel'] === 'string' && obj['displayLabel'].trim()
        ? obj['displayLabel'].trim().slice(0, 100)
        : `${artist} — ${title}`.slice(0, 100);
    const artworkUrl =
      typeof obj['artworkUrl'] === 'string' ? obj['artworkUrl'].trim().slice(0, 400) : '';
    const genre =
      typeof obj['genre'] === 'string' && obj['genre'].trim()
        ? obj['genre'].trim().slice(0, 40)
        : 'Музыка';
    const year =
      typeof obj['year'] === 'string' ? obj['year'].trim().slice(0, 8) : '';

    out.push({
      id,
      title,
      artist,
      displayLabel,
      previewUrl,
      artworkUrl,
      genre,
      year,
    });
    if (out.length >= MAX_LOADED_TRACKS) break;
  }

  return out;
}

function getPresetLabel(presetId: string): string {
  const preset = MUSIC_PLAYLIST_PRESETS.find((p) => p.id === presetId);
  return preset ? `${preset.emoji} ${preset.label}` : '🎵 Плейлист';
}

function buildRoundOptions(
  track: AutoMusicTrack,
  distractorPool: readonly AutoMusicTrack[],
): { options: [string, string, string, string]; correctIndex: MusicOptionIndex } {
  const correctNorm = normalizeGuessText(track.displayLabel);
  const candidates = shuffleArray(
    distractorPool.filter(
      (t) => t.id !== track.id && normalizeGuessText(t.displayLabel) !== correctNorm,
    ),
  );

  const chosenLabels: string[] = [];
  const usedNorms = new Set<string>([correctNorm]);
  for (const c of candidates) {
    const norm = normalizeGuessText(c.displayLabel);
    if (usedNorms.has(norm)) continue;
    usedNorms.add(norm);
    chosenLabels.push(c.displayLabel);
    if (chosenLabels.length === 3) break;
  }

  // На случай совсем крошечного пула добираем из встроенного списка.
  if (chosenLabels.length < 3) {
    for (const fb of shuffleArray(FALLBACK_MUSIC_TRACKS)) {
      const norm = normalizeGuessText(fb.displayLabel);
      if (usedNorms.has(norm)) continue;
      usedNorms.add(norm);
      chosenLabels.push(fb.displayLabel);
      if (chosenLabels.length === 3) break;
    }
  }

  const tagged = shuffleArray([
    { label: track.displayLabel, isCorrect: true },
    { label: chosenLabels[0] ?? 'Неизвестный трек A', isCorrect: false },
    { label: chosenLabels[1] ?? 'Неизвестный трек B', isCorrect: false },
    { label: chosenLabels[2] ?? 'Неизвестный трек C', isCorrect: false },
  ]);

  const correctIdx = tagged.findIndex((x) => x.isCorrect);
  return {
    options: [
      tagged[0]!.label,
      tagged[1]!.label,
      tagged[2]!.label,
      tagged[3]!.label,
    ],
    correctIndex: (correctIdx >= 0 && correctIdx <= 3 ? correctIdx : 0) as MusicOptionIndex,
  };
}

function buildDeck(state: MusicState): { deck: PreparedMusicRound[]; usingFallback: boolean } {
  const hasNetworkTracks = state.loadedTracks.length > 0;
  const sourcePool: readonly AutoMusicTrack[] = hasNetworkTracks
    ? state.loadedTracks
    : FALLBACK_MUSIC_TRACKS;
  const distractorPool: readonly AutoMusicTrack[] =
    sourcePool.length >= 4 ? sourcePool : [...sourcePool, ...FALLBACK_MUSIC_TRACKS];

  const usedSet = new Set(state.usedTrackIds);
  const fresh = shuffleArray(sourcePool.filter((t) => !usedSet.has(t.id)));
  const recycled = shuffleArray(sourcePool.filter((t) => usedSet.has(t.id)));

  const targetCount = Math.min(state.config.rounds, sourcePool.length);
  const selected = [...fresh, ...recycled].slice(0, targetCount);

  if (fresh.length < targetCount) {
    const poolIds = new Set(sourcePool.map((t) => t.id));
    state.usedTrackIds = state.usedTrackIds.filter((id) => !poolIds.has(id));
  }
  for (const t of selected) {
    if (!state.usedTrackIds.includes(t.id)) {
      state.usedTrackIds.push(t.id);
    }
  }

  const deck: PreparedMusicRound[] = selected.map((track) => {
    const { options, correctIndex } = buildRoundOptions(track, distractorPool);
    return { track, options, correctIndex };
  });

  return { deck, usingFallback: !hasNetworkTracks };
}

function isTypedMusicGuessCorrect(rawInput: string, track: AutoMusicTrack): boolean {
  const guess = normalizeGuessText(rawInput);
  if (!guess) return false;

  const cleanTitle = track.title.replace(/\s*\([^)]*\)/g, '').trim();
  const candidates = [
    track.title,
    cleanTitle,
    track.artist,
    track.displayLabel,
    `${track.artist} ${track.title}`,
    `${track.title} ${track.artist}`,
  ];

  for (const rawTarget of candidates) {
    const target = normalizeGuessText(rawTarget);
    if (!target) continue;
    if (guess === target) return true;

    if (target.length >= 5) {
      if (editDistance(guess, target, 2) <= 2) return true;
    } else if (target.length >= 3) {
      if (editDistance(guess, target, 1) <= 1) return true;
    }

    if (target.length >= 4 && guess.length > target.length) {
      if (` ${guess} `.includes(` ${target} `)) return true;
    }
  }
  return false;
}

function haveAllActiveAnswered(state: MusicState, players: readonly PartyPlayer[]): boolean {
  const active = getActivePlayers(players);
  if (active.length === 0) return false;
  return active.every((p) => Object.prototype.hasOwnProperty.call(state.currentAnswers, p.playerId));
}

function buildLeaderboard(
  state: MusicState,
  players: readonly PartyPlayer[],
  markWinners: boolean,
): MusicLeaderboardEntry[] {
  const totalTracks =
    state.phase === 'finished'
      ? state.deck.length
      : state.phase === 'reveal'
        ? state.roundIndex + 1
        : state.phase === 'playing'
          ? state.roundIndex
          : 0;

  const entries: MusicLeaderboardEntry[] = players.map((p) => {
    const st = state.stats[p.playerId] ?? emptyStats();
    const avgAnswerMs =
      st.answeredCount > 0 ? Math.round(st.totalAnswerMs / st.answeredCount) : null;
    const accuracyPct =
      totalTracks > 0 ? Math.round((st.correctCount / totalTracks) * 100) : 0;
    return {
      rank: 1,
      playerId: p.playerId,
      name: p.name,
      avatar: p.avatar,
      color: p.color,
      score: st.score,
      delta: st.lastDelta,
      streak: st.streak,
      bestStreak: st.bestStreak,
      correctCount: st.correctCount,
      answeredCount: st.answeredCount,
      totalTracks,
      accuracyPct,
      avgAnswerMs,
      fastestCount: st.fastestCount,
      isWinner: false,
    };
  });

  entries.sort((a, b) => {
    if (b.score !== a.score) return b.score - a.score;
    if (b.correctCount !== a.correctCount) return b.correctCount - a.correctCount;
    if (b.bestStreak !== a.bestStreak) return b.bestStreak - a.bestStreak;
    const avgA = a.avgAnswerMs ?? Number.MAX_SAFE_INTEGER;
    const avgB = b.avgAnswerMs ?? Number.MAX_SAFE_INTEGER;
    return avgA - avgB;
  });

  const topScore = entries[0]?.score ?? 0;
  for (let i = 0; i < entries.length; i++) {
    const item = entries[i]!;
    item.rank = i + 1;
    if (markWinners && entries.length > 0 && item.score === topScore && (topScore > 0 || i === 0)) {
      item.isWinner = true;
    }
  }
  return entries;
}

function startPlayingPhase(
  state: MusicState,
  nowMs: number,
  pushSystemChat: (text: string, kind?: PartyChatMsg['kind']) => void,
): void {
  state.phase = 'playing';
  state.currentAnswers = {};
  state.lastReveal = null;
  state.phaseStartedAtMs = nowMs;
  state.phaseEndsAtMs = nowMs + state.config.listenSeconds * 1_000;

  for (const st of Object.values(state.stats)) {
    st.lastDelta = 0;
  }

  if (isFinalRound(state)) {
    pushSystemChat('🔥 ФИНАЛЬНЫЙ ТРЕК ×2! Двойные очки за последний раунд!');
  }
}

function startNewMatch(
  state: MusicState,
  players: readonly PartyPlayer[],
  nowMs: number,
  pushSystemChat: (text: string, kind?: PartyChatMsg['kind']) => void,
): void {
  const built = buildDeck(state);
  state.deck = built.deck;
  state.usingFallback = built.usingFallback;
  state.roundIndex = 0;
  state.currentAnswers = {};
  state.lastReveal = null;
  state.stats = {};
  for (const p of players) {
    state.stats[p.playerId] = emptyStats();
  }

  const label = state.usingFallback
    ? '🎹 Встроенные чиптюн-мелодии'
    : state.loadedLabel || (state.config.customQuery ? `🔎 ${state.config.customQuery}` : getPresetLabel(state.config.presetId));
  pushSystemChat(`🎵 Угадай мелодию стартовала! Плейлист: ${label}, треков: ${state.deck.length}.`);
  startPlayingPhase(state, nowMs, pushSystemChat);
}

function resolveCurrentTrack(
  state: MusicState,
  players: readonly PartyPlayer[],
  nowMs: number,
  pushSystemChat: (text: string, kind?: PartyChatMsg['kind']) => void,
): void {
  if (state.phase !== 'playing') return;
  const currentRound = state.deck[state.roundIndex];
  if (!currentRound) {
    state.phase = 'finished';
    state.phaseStartedAtMs = nowMs;
    state.phaseEndsAtMs = null;
    return;
  }

  const finalMult = isFinalRound(state) ? 2 : 1;
  const optionCounts: [number, number, number, number] = [0, 0, 0, 0];
  const playerResults: MusicRoundPlayerResult[] = [];
  let correctPlayers = 0;
  let fastest: { player: PartyPlayer; answerTimeMs: number } | null = null;

  for (const p of players) {
    const st = ensurePlayerStats(state, p.playerId);
    const ans = state.currentAnswers[p.playerId];
    if (ans) {
      if (ans.optionIndex !== null) {
        optionCounts[ans.optionIndex] += 1;
      }
      st.answeredCount += 1;
      st.totalAnswerMs += ans.answerTimeMs;
    }

    let isCorrect = false;
    if (ans) {
      if (state.config.answerMode === 'choice') {
        isCorrect = ans.optionIndex === currentRound.correctIndex;
      } else {
        isCorrect = ans.text !== null && isTypedMusicGuessCorrect(ans.text, currentRound.track);
      }
    }

    let basePoints = 0;
    let streakMult = 1.0;
    let delta = 0;

    if (isCorrect && ans) {
      correctPlayers += 1;
      st.correctCount += 1;
      st.streak += 1;
      if (st.streak > st.bestStreak) {
        st.bestStreak = st.streak;
      }
      basePoints = 500 + Math.round(500 * ans.remainingRatio);
      streakMult = computeStreakMultiplier(st.streak);
      delta = Math.round(basePoints * streakMult * finalMult);
      st.score += delta;

      if (!fastest || ans.answerTimeMs < fastest.answerTimeMs) {
        fastest = { player: p, answerTimeMs: ans.answerTimeMs };
      }
    } else {
      st.streak = 0;
    }

    st.lastDelta = delta;

    playerResults.push({
      playerId: p.playerId,
      name: p.name,
      avatar: p.avatar,
      color: p.color,
      optionIndex: ans ? ans.optionIndex : null,
      text: ans ? ans.text : null,
      correct: isCorrect,
      isFastest: false,
      basePoints,
      streakMultiplier: streakMult,
      finalMultiplier: finalMult,
      delta,
      totalScore: st.score,
      streak: st.streak,
      answerTimeMs: ans ? ans.answerTimeMs : null,
    });
  }

  let fastestBadge: MusicFastestBadge | null = null;
  if (fastest) {
    const fst = ensurePlayerStats(state, fastest.player.playerId);
    fst.fastestCount += 1;
    fastestBadge = {
      playerId: fastest.player.playerId,
      name: fastest.player.name,
      avatar: fastest.player.avatar,
      color: fastest.player.color,
      answerTimeMs: fastest.answerTimeMs,
    };
    const r = playerResults.find((item) => item.playerId === fastest!.player.playerId);
    if (r) r.isFastest = true;
  }

  playerResults.sort((a, b) => {
    if (b.delta !== a.delta) return b.delta - a.delta;
    const tA = a.answerTimeMs ?? Number.MAX_SAFE_INTEGER;
    const tB = b.answerTimeMs ?? Number.MAX_SAFE_INTEGER;
    if (tA !== tB) return tA - tB;
    return b.totalScore - a.totalScore;
  });

  state.lastReveal = {
    correctIndex: currentRound.correctIndex,
    track: {
      id: currentRound.track.id,
      title: currentRound.track.title,
      artist: currentRound.track.artist,
      displayLabel: currentRound.track.displayLabel,
      previewUrl: currentRound.track.previewUrl,
      artworkUrl: currentRound.track.artworkUrl,
      genre: currentRound.track.genre,
      year: currentRound.track.year,
    },
    optionCounts,
    playerResults,
    fastestPlayer: fastestBadge,
  };
  state.phase = 'reveal';
  state.phaseStartedAtMs = nowMs;
  state.phaseEndsAtMs = nowMs + REVEAL_DURATION_MS;

  const fastNote = fastestBadge
    ? ` ⚡ Быстрее всех: ${fastestBadge.name} (${(fastestBadge.answerTimeMs / 1000).toFixed(1)}с)`
    : '';
  pushSystemChat(
    `🎵 Это был трек: ${currentRound.track.artist} — ${currentRound.track.title} (угадали: ${correctPlayers}/${players.length}).${fastNote}`,
  );
}

function advanceAfterReveal(
  state: MusicState,
  players: readonly PartyPlayer[],
  nowMs: number,
  pushSystemChat: (text: string, kind?: PartyChatMsg['kind']) => void,
): void {
  if (state.phase !== 'reveal') return;
  if (state.roundIndex + 1 < state.deck.length) {
    state.roundIndex += 1;
    startPlayingPhase(state, nowMs, pushSystemChat);
    return;
  }

  state.phase = 'finished';
  state.phaseStartedAtMs = nowMs;
  state.phaseEndsAtMs = null;

  const podium = buildLeaderboard(state, players, true);
  const winners = podium.filter((entry) => entry.isWinner);
  if (winners.length === 1) {
    const w = winners[0]!;
    pushSystemChat(
      `🏆 Музыкальный баттл завершён! Победитель: ${w.avatar} ${w.name} (${w.score} очков, точность ${w.accuracyPct}%).`,
    );
  } else if (winners.length > 1) {
    const names = winners.map((w) => `${w.avatar} ${w.name}`).join(', ');
    pushSystemChat(`🏆 Музыкальный баттл завершён! Ничья: ${names} (${winners[0]!.score} очков).`);
  } else {
    pushSystemChat('🏁 Угадай мелодию завершена!');
  }
}

function resetToLobby(state: MusicState): void {
  state.phase = 'lobby';
  state.deck = [];
  state.roundIndex = 0;
  state.phaseStartedAtMs = null;
  state.phaseEndsAtMs = null;
  state.currentAnswers = {};
  state.stats = {};
  state.lastReveal = null;
}

export const musicEngine: PartyGameEngine<MusicState> = {
  gameId: 'music',

  createInitialState(): MusicState {
    return {
      phase: 'lobby',
      config: {
        presetId: DEFAULT_PRESET_ID,
        customQuery: '',
        rounds: 10,
        listenSeconds: 20,
        answerMode: 'choice',
      },
      loadedTracks: [],
      loadedLabel: '',
      usingFallback: false,
      deck: [],
      roundIndex: 0,
      phaseStartedAtMs: null,
      phaseEndsAtMs: null,
      currentAnswers: {},
      stats: {},
      lastReveal: null,
      usedTrackIds: [],
    };
  },

  onPlayersChanged(state, players): void {
    if (state.phase === 'lobby') return;
    for (const p of players) {
      ensurePlayerStats(state, p.playerId);
    }
  },

  handleAction(state, ctx) {
    const { playerId, isHost, players, action, payload, nowMs, pushSystemChat } = ctx;

    switch (action) {
      case 'config': {
        if (!isHost) return { ok: false, error: 'Менять настройки может только хост комнаты.', status: 403 };
        if (state.phase !== 'lobby') {
          return { ok: false, error: 'Настройки можно менять только в лобби.' };
        }

        let querySourceChanged = false;

        if (payload['presetId'] !== undefined) {
          const presetId = payload['presetId'];
          if (
            typeof presetId !== 'string' ||
            !MUSIC_PLAYLIST_PRESETS.some((p) => p.id === presetId)
          ) {
            return { ok: false, error: 'Некорректный музыкальный пресет.' };
          }
          if (state.config.presetId !== presetId) {
            state.config.presetId = presetId;
            querySourceChanged = true;
          }
        }

        if (payload['customQuery'] !== undefined) {
          const rawQuery = payload['customQuery'];
          if (typeof rawQuery !== 'string') {
            return { ok: false, error: 'Поисковый запрос должен быть строкой.' };
          }
          const cleanQuery = rawQuery.replace(/[\r\n\t]+/g, ' ').trim().slice(0, 80);
          if (state.config.customQuery !== cleanQuery) {
            state.config.customQuery = cleanQuery;
            querySourceChanged = true;
          }
        }

        if (payload['rounds'] !== undefined) {
          const rounds = Number(payload['rounds']);
          if (!(VALID_ROUNDS as readonly number[]).includes(rounds)) {
            return { ok: false, error: 'Количество раундов должно быть 8, 10 или 15.' };
          }
          state.config.rounds = rounds as MusicRoundsOption;
        }

        if (payload['listenSeconds'] !== undefined) {
          const secs = Number(payload['listenSeconds']);
          if (!(VALID_LISTEN_SECONDS as readonly number[]).includes(secs)) {
            return { ok: false, error: 'Длительность раунда должна быть 20 или 25 секунд.' };
          }
          state.config.listenSeconds = secs as MusicListenSeconds;
        }

        if (payload['answerMode'] !== undefined) {
          const mode = payload['answerMode'];
          if (typeof mode !== 'string' || !(VALID_ANSWER_MODES as readonly string[]).includes(mode)) {
            return { ok: false, error: 'Режим ответа должен быть choice или type.' };
          }
          state.config.answerMode = mode as MusicAnswerMode;
        }

        if (querySourceChanged) {
          state.loadedTracks = [];
          state.loadedLabel = '';
        }

        return { ok: true };
      }

      case 'load_tracks': {
        if (!isHost) return { ok: false, error: 'Загружать плейлист может только хост комнаты.', status: 403 };
        if (state.phase !== 'lobby' && state.phase !== 'finished') {
          return { ok: false, error: 'Загрузить треки можно только в лобби или после окончания матча.' };
        }
        const tracks = sanitizeIncomingTracks(payload['tracks']);
        const rawLabel = payload['label'];
        const label =
          typeof rawLabel === 'string'
            ? rawLabel.replace(/[\r\n\t]+/g, ' ').trim().slice(0, 80)
            : '';

        state.loadedTracks = tracks;
        state.loadedLabel = label;
        state.usingFallback = tracks.length === 0;

        if (tracks.length > 0) {
          pushSystemChat(`🎧 Загружен плейлист${label ? ` «${label}»` : ''}: ${tracks.length} треков.`);
        } else {
          pushSystemChat('🎹 Сетевые треки недоступны — включён встроенный чиптюн-набор!');
        }

        if (payload['autoStart'] === true && state.phase === 'lobby' && players.length >= 1) {
          startNewMatch(state, players, nowMs, pushSystemChat);
        }

        return { ok: true };
      }

      case 'start': {
        if (!isHost) return { ok: false, error: 'Запустить игру может только хост комнаты.', status: 403 };
        if (state.phase !== 'lobby') {
          return { ok: false, error: 'Игра уже запущена.' };
        }
        if (players.length < 1) {
          return { ok: false, error: 'Нужен хотя бы 1 игрок для старта.' };
        }
        startNewMatch(state, players, nowMs, pushSystemChat);
        return { ok: true };
      }

      case 'answer': {
        if (state.phase !== 'playing') {
          return { ok: false, error: 'Сейчас нельзя отправлять ответ.' };
        }
        if (Object.prototype.hasOwnProperty.call(state.currentAnswers, playerId)) {
          return { ok: false, error: 'Ты уже ответил в этом раунде!' };
        }

        let optionIndex: MusicOptionIndex | null = null;
        let text: string | null = null;

        if (state.config.answerMode === 'choice') {
          const rawIdx = payload['optionIndex'];
          if (typeof rawIdx !== 'number' || !Number.isInteger(rawIdx) || rawIdx < 0 || rawIdx > 3) {
            return { ok: false, error: 'Выберите вариант ответа от 0 до 3.' };
          }
          optionIndex = rawIdx as MusicOptionIndex;
        } else {
          const rawText = payload['text'];
          if (typeof rawText !== 'string') {
            return { ok: false, error: 'Введите название трека или исполнителя.' };
          }
          const cleaned = rawText.replace(/[\r\n\t]+/g, ' ').trim().slice(0, 120);
          if (!cleaned) {
            return { ok: false, error: 'Ответ не может быть пустым.' };
          }
          text = cleaned;
        }

        ensurePlayerStats(state, playerId);

        const startedAt = state.phaseStartedAtMs ?? nowMs;
        const endsAt = state.phaseEndsAtMs ?? startedAt + state.config.listenSeconds * 1_000;
        const durationMs = Math.max(1, endsAt - startedAt);
        const answerTimeMs = Math.max(0, Math.min(durationMs, nowMs - startedAt));
        const remainingMs = Math.max(0, endsAt - nowMs);
        const remainingRatio = Math.min(1, Math.max(0, remainingMs / durationMs));

        state.currentAnswers[playerId] = {
          optionIndex,
          text,
          answeredAtMs: nowMs,
          answerTimeMs,
          remainingRatio,
        };

        if (haveAllActiveAnswered(state, players)) {
          resolveCurrentTrack(state, players, nowMs, pushSystemChat);
        }

        return { ok: true };
      }

      case 'next': {
        if (!isHost) return { ok: false, error: 'Переключить трек может только хост комнаты.', status: 403 };
        if (state.phase !== 'reveal') {
          return { ok: false, error: 'Переход возможен только на экране раскрытия трека.' };
        }
        advanceAfterReveal(state, players, nowMs, pushSystemChat);
        return { ok: true };
      }

      case 'rematch': {
        if (!isHost) return { ok: false, error: 'Начать реванш может только хост комнаты.', status: 403 };
        if (state.phase !== 'finished') {
          return { ok: false, error: 'Реванш доступен после окончания матча.' };
        }
        if (players.length < 1) {
          return { ok: false, error: 'Нужен хотя бы 1 игрок для реванша.' };
        }
        startNewMatch(state, players, nowMs, pushSystemChat);
        return { ok: true };
      }

      case 'to_lobby': {
        if (!isHost) return { ok: false, error: 'Вернуться в лобби может только хост комнаты.', status: 403 };
        if (state.phase === 'lobby') return { ok: true };
        resetToLobby(state);
        pushSystemChat('🔄 Комната возвращена в лобби «Угадай мелодию».');
        return { ok: true };
      }

      default:
        return { ok: false, error: `Неизвестное действие музыкальной игры: ${action}` };
    }
  },

  onTick(state, ctx): boolean {
    const { players, nowMs, pushSystemChat } = ctx;

    if (state.phase === 'playing') {
      const timedOut = state.phaseEndsAtMs !== null && nowMs >= state.phaseEndsAtMs;
      if (timedOut || haveAllActiveAnswered(state, players)) {
        resolveCurrentTrack(state, players, nowMs, pushSystemChat);
        return true;
      }
      return false;
    }

    if (state.phase === 'reveal') {
      if (state.phaseEndsAtMs !== null && nowMs >= state.phaseEndsAtMs) {
        advanceAfterReveal(state, players, nowMs, pushSystemChat);
        return true;
      }
      return false;
    }

    return false;
  },

  sanitizeForPlayer(state, playerId, players): MusicSanitizedState {
    const currentRound =
      state.phase === 'playing' || state.phase === 'reveal'
        ? state.deck[state.roundIndex] ?? null
        : null;

    // Античит: во время 'playing' НИКОГДА не отдаём correctIndex, title, artist или correctTrack!
    const publicOptions =
      currentRound && state.config.answerMode === 'choice'
        ? [...currentRound.options]
        : [];

    const currentTrack: MusicPublicPlayingTrack | null = currentRound
      ? {
          previewUrl: currentRound.track.previewUrl,
          artworkUrl: currentRound.track.artworkUrl,
          options: publicOptions,
        }
      : null;

    const answeredIds =
      state.phase === 'playing' || state.phase === 'reveal'
        ? Object.keys(state.currentAnswers)
        : [];

    const viewerAnswer =
      playerId && (state.phase === 'playing' || state.phase === 'reveal')
        ? state.currentAnswers[playerId] ?? null
        : null;

    const leaderboard = buildLeaderboard(state, players, state.phase === 'finished');
    const expectedCount = getActivePlayers(players).length;
    const availableCount =
      state.loadedTracks.length > 0 ? state.loadedTracks.length : FALLBACK_MUSIC_TRACKS.length;

    return {
      phase: state.phase,
      config: { ...state.config },
      presets: [...PRESET_SUMMARIES],
      loadedTrackCount: state.loadedTracks.length,
      loadedLabel: state.loadedLabel,
      usingFallback: state.usingFallback,
      roundIndex: state.roundIndex,
      roundNumber: state.phase === 'lobby' ? 0 : state.roundIndex + 1,
      totalRounds:
        state.phase === 'lobby'
          ? Math.min(state.config.rounds, availableCount)
          : state.deck.length,
      isFinal:
        state.phase === 'playing' || state.phase === 'reveal' ? isFinalRound(state) : false,
      phaseStartedAtMs: state.phaseStartedAtMs,
      phaseEndsAtMs: state.phaseEndsAtMs,
      previewUrl: currentTrack ? currentTrack.previewUrl : null,
      artworkUrl: currentTrack ? currentTrack.artworkUrl : null,
      options: publicOptions,
      currentTrack,
      answeredIds,
      answeredCount: answeredIds.length,
      expectedCount,
      myAnswer: viewerAnswer
        ? {
            optionIndex: viewerAnswer.optionIndex,
            text: viewerAnswer.text,
            answerTimeMs: viewerAnswer.answerTimeMs,
          }
        : null,
      reveal: state.phase === 'reveal' ? state.lastReveal : null,
      leaderboard,
      podium: state.phase === 'finished' ? leaderboard : null,
    };
  },
};
