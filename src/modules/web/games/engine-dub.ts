import {
  BUILTIN_DUB_SCENES,
  DEFAULT_CUSTOM_ROLES,
  generateCustomDubCues,
  getBuiltinDubScene,
  isValidDubMediaId,
  parseYoutubeVideoId,
  type DubCue,
  type DubRoleSpec,
  type DubScene,
  type DubSourceType,
} from './dub-media.js';
import type { PartyGameEngine, PartyPlayer } from './hub-core.js';

/**
 * Игровой движок «🎬 Студия Дубляжа» (`dub`, `/games/dub`).
 * Фазы: lobby -> assign (опционально) -> recording -> premiere -> voting -> results.
 * Поддерживает 1–8 игроков, режим «По сценарию» и «Импровизация», баттл-роли
 * (когда игроков больше, чем ролей), голосовые дубли с FX, SFX-саундборд и TTS-фолбэк.
 */

export type DubPhase = 'lobby' | 'assign' | 'recording' | 'premiere' | 'voting' | 'results';
export type DubMode = 'scripted' | 'improv';
export type DubVoiceFx = 'none' | 'villain' | 'chipmunk' | 'radio' | 'cave';

export interface DubConfig {
  mode: DubMode;
  recordSeconds: 60 | 90 | 120;
  origVolume: 0 | 15 | 35;
}

export interface DubSfxStamp {
  t: number;
  sfx: string;
}

export interface DubTake {
  playerId: string;
  roleIndex: number;
  mediaId: string | null;
  audioUrl: string | null;
  voiceFx: DubVoiceFx;
  sfxCues: DubSfxStamp[];
  textLines: Record<string, string>;
  ready: boolean;
  submittedAtMs: number;
}

export interface DubRoundActorResult {
  playerId: string;
  name: string;
  avatar: string;
  color: string;
  roleIndex: number;
  roleName: string;
  roleEmoji: string;
  roleColor: string;
  votes: number;
  voters: string[];
  pointsEarned: number;
  isOscarWinner: boolean;
  hasAudio: boolean;
  voiceFx: DubVoiceFx;
  sfxCount: number;
  badge: string;
}

export interface DubState {
  phase: DubPhase;
  roundNumber: number;
  config: DubConfig;
  scene: DubScene;
  usedBuiltinIds: string[];
  roleAssignments: Record<string, number>;
  takes: Record<string, DubTake>;
  votes: Record<string, string>;
  phaseStartedAtMs: number | null;
  phaseEndsAtMs: number | null;
  premierePlaying: boolean;
  premierePlayStartedAtMs: number | null;
  premierePlaybackSeq: number;
  scores: Record<string, number>;
  oscars: Record<string, number>;
  lastRoundResults: DubRoundActorResult[];
}

const VALID_VOICE_FX = new Set<DubVoiceFx>(['none', 'villain', 'chipmunk', 'radio', 'cave']);
const VALID_SFX_IDS = new Set<string>(['boom', 'laugh', 'slap', 'dun', 'scream', 'fail']);
const VALID_RECORD_SECS = new Set<number>([60, 90, 120]);
const VALID_ORIG_VOLS = new Set<number>([0, 15, 35]);
const VOTING_SECONDS = 45;
const PREMIERE_LEAD_IN_MS = 1_100;

function isRecord(v: unknown): v is Record<string, unknown> {
  return typeof v === 'object' && v !== null && !Array.isArray(v);
}

function getDefaultScene(): DubScene {
  return BUILTIN_DUB_SCENES[0]!;
}

function sanitizeHttpOrMediaUrl(raw: unknown): string {
  if (typeof raw !== 'string') return '';
  const trimmed = raw.trim();
  if (!trimmed || trimmed.length > 1000) return '';
  if (trimmed.startsWith('/api/games/dub/media/')) return trimmed;
  try {
    const u = new URL(trimmed);
    if (u.protocol === 'https:' || u.protocol === 'http:') {
      return u.toString();
    }
  } catch {
    return '';
  }
  return '';
}

function sanitizeCustomRoles(raw: unknown): DubRoleSpec[] {
  if (!Array.isArray(raw) || raw.length === 0) {
    return DEFAULT_CUSTOM_ROLES.map((r) => ({ ...r }));
  }
  const palette = ['#ef4444', '#38bdf8', '#facc15', '#34d399', '#a855f7', '#fb923c'];
  const emojis = ['🎬', '🕶️', '🎙️', '⚡', '🎭', '🔥'];
  const out: DubRoleSpec[] = [];
  for (let i = 0; i < Math.min(4, raw.length); i++) {
    const item = raw[i];
    if (!isRecord(item)) continue;
    const name = typeof item.name === 'string' && item.name.trim()
      ? item.name.trim().slice(0, 28)
      : `Роль ${i + 1}`;
    const color = typeof item.color === 'string' && /^#[0-9a-fA-F]{6}$/.test(item.color)
      ? item.color
      : (palette[i % palette.length] ?? '#ef4444');
    const emoji = typeof item.emoji === 'string' && item.emoji.trim()
      ? item.emoji.trim().slice(0, 4)
      : (emojis[i % emojis.length] ?? '🎭');
    out.push({ index: out.length, name, color, emoji });
  }
  return out.length > 0 ? out : DEFAULT_CUSTOM_ROLES.map((r) => ({ ...r }));
}

function sanitizeCustomCues(raw: unknown, durationSec: number, roles: readonly DubRoleSpec[]): DubCue[] {
  if (!Array.isArray(raw) || raw.length === 0) {
    return generateCustomDubCues(durationSec, roles);
  }
  const maxRole = Math.max(0, roles.length - 1);
  const out: DubCue[] = [];
  for (let i = 0; i < Math.min(16, raw.length); i++) {
    const item = raw[i];
    if (!isRecord(item)) continue;
    const roleIndex = typeof item.roleIndex === 'number' && Number.isFinite(item.roleIndex)
      ? Math.max(0, Math.min(maxRole, Math.floor(item.roleIndex)))
      : i % Math.max(1, roles.length);
    const startSec = typeof item.startSec === 'number' && Number.isFinite(item.startSec)
      ? Math.max(0, Math.min(durationSec - 1, Number(item.startSec.toFixed(1))))
      : 1 + i * 3;
    const rawEnd = typeof item.endSec === 'number' && Number.isFinite(item.endSec)
      ? item.endSec
      : startSec + 3;
    const endSec = Math.max(startSec + 0.8, Math.min(durationSec, Number(rawEnd.toFixed(1))));
    const text = typeof item.text === 'string' && item.text.trim()
      ? item.text.trim().slice(0, 160)
      : 'Твоя реплика!';
    const emotion = typeof item.emotion === 'string' && item.emotion.trim()
      ? item.emotion.trim().slice(0, 40)
      : 'Экспрессия';
    out.push({
      id: `cc${i + 1}`,
      roleIndex,
      startSec,
      endSec,
      text,
      emotion,
    });
  }
  if (out.length === 0) return generateCustomDubCues(durationSec, roles);
  out.sort((a, b) => a.startSec - b.startSec);
  return out;
}

function ensureScores(state: DubState, players: readonly PartyPlayer[]): void {
  for (const p of players) {
    if (state.scores[p.playerId] === undefined) state.scores[p.playerId] = 0;
    if (state.oscars[p.playerId] === undefined) state.oscars[p.playerId] = 0;
  }
}

function assignRemainingRoles(state: DubState, players: readonly PartyPlayer[]): void {
  const roleCount = Math.max(1, state.scene.roles.length);
  const counts = new Array<number>(roleCount).fill(0);

  // Clamp existing claims
  for (const p of players) {
    const existing = state.roleAssignments[p.playerId];
    if (existing !== undefined && existing >= 0 && existing < roleCount) {
      counts[existing] = (counts[existing] ?? 0) + 1;
    } else {
      delete state.roleAssignments[p.playerId];
    }
  }

  // Assign unassigned players to least-occupied roles for maximum balance
  for (const p of players) {
    if (state.roleAssignments[p.playerId] !== undefined) continue;
    let bestIdx = 0;
    let bestCount = counts[0] ?? 0;
    for (let i = 1; i < roleCount; i++) {
      const c = counts[i] ?? 0;
      if (c < bestCount) {
        bestCount = c;
        bestIdx = i;
      }
    }
    state.roleAssignments[p.playerId] = bestIdx;
    counts[bestIdx] = bestCount + 1;
  }
}

function randomizeAllRoles(state: DubState, players: readonly PartyPlayer[]): void {
  const roleCount = Math.max(1, state.scene.roles.length);
  const shuffled = [...players];
  for (let i = shuffled.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    const tmp = shuffled[i]!;
    shuffled[i] = shuffled[j]!;
    shuffled[j] = tmp;
  }
  state.roleAssignments = {};
  for (let i = 0; i < shuffled.length; i++) {
    const p = shuffled[i];
    if (p) state.roleAssignments[p.playerId] = i % roleCount;
  }
}

function enterPremiere(
  state: DubState,
  nowMs: number,
  pushSystemChat: (text: string) => void,
  reason?: string,
): void {
  state.phase = 'premiere';
  state.phaseStartedAtMs = nowMs;
  state.phaseEndsAtMs = null;
  state.premierePlaying = true;
  state.premierePlayStartedAtMs = nowMs + PREMIERE_LEAD_IN_MS;
  state.premierePlaybackSeq += 1;
  pushSystemChat(reason ?? `🎬 Свет гаснет! Начинается премьера «${state.scene.title}»!`);
}

function enterVoting(state: DubState, nowMs: number, pushSystemChat: (text: string) => void): void {
  state.phase = 'voting';
  state.votes = {};
  state.premierePlaying = false;
  state.premierePlayStartedAtMs = null;
  state.phaseStartedAtMs = nowMs;
  state.phaseEndsAtMs = nowMs + VOTING_SECONDS * 1000;
  pushSystemChat('🏆 Премьера отгремела! Голосуйте за лучшего актёра дубляжа — кому достанется Оскар?');
}

function pickActorBadge(r: {
  isOscarWinner: boolean;
  hasAudio: boolean;
  sfxCount: number;
  voiceFx: DubVoiceFx;
}): string {
  if (r.isOscarWinner) return '🏆 Золотой Оскар';
  if (r.sfxCount >= 4) return '💥 Мастер SFX';
  if (r.voiceFx === 'villain') return '👹 Голос Тьмы';
  if (r.voiceFx === 'chipmunk') return '🐿️ Энергия Бурундука';
  if (r.voiceFx === 'radio') return '📻 Выход в эфир';
  if (r.voiceFx === 'cave') return '🏰 Эпичное эхо';
  if (r.hasAudio) return '🎙️ Звезда микрофона';
  return '⌨️ Сценарист-импровизатор';
}

function finishVotingAndAward(
  state: DubState,
  players: readonly PartyPlayer[],
  nowMs: number,
  pushSystemChat: (text: string) => void,
): void {
  ensureScores(state, players);

  const voteCounts = new Map<string, string[]>();
  for (const [voterId, targetId] of Object.entries(state.votes)) {
    const arr = voteCounts.get(targetId) ?? [];
    arr.push(voterId);
    voteCounts.set(targetId, arr);
  }

  let maxVotes = 0;
  for (const voters of voteCounts.values()) {
    if (voters.length > maxVotes) maxVotes = voters.length;
  }

  const results: DubRoundActorResult[] = [];
  for (const p of players) {
    const roleIdx = state.roleAssignments[p.playerId] ?? 0;
    const role = state.scene.roles[roleIdx] ?? state.scene.roles[0] ?? DEFAULT_CUSTOM_ROLES[0]!;
    const take = state.takes[p.playerId];
    const voters = voteCounts.get(p.playerId) ?? [];
    const votes = voters.length;
    const isOscarWinner = maxVotes > 0 && votes === maxVotes;
    const submittedBonus = take?.ready ? 50 : 0;
    const pointsEarned = submittedBonus + votes * 100 + (isOscarWinner ? 150 : 0);

    state.scores[p.playerId] = (state.scores[p.playerId] ?? 0) + pointsEarned;
    if (isOscarWinner) {
      state.oscars[p.playerId] = (state.oscars[p.playerId] ?? 0) + 1;
    }

    const hasAudio = Boolean(take?.audioUrl);
    const voiceFx: DubVoiceFx = take?.voiceFx ?? 'none';
    const sfxCount = take?.sfxCues.length ?? 0;

    results.push({
      playerId: p.playerId,
      name: p.name,
      avatar: p.avatar,
      color: p.color,
      roleIndex: roleIdx,
      roleName: role.name,
      roleEmoji: role.emoji,
      roleColor: role.color,
      votes,
      voters,
      pointsEarned,
      isOscarWinner,
      hasAudio,
      voiceFx,
      sfxCount,
      badge: pickActorBadge({ isOscarWinner, hasAudio, sfxCount, voiceFx }),
    });
  }

  results.sort((a, b) => {
    if (b.votes !== a.votes) return b.votes - a.votes;
    if (b.pointsEarned !== a.pointsEarned) return b.pointsEarned - a.pointsEarned;
    return a.name.localeCompare(b.name, 'ru');
  });

  state.lastRoundResults = results;
  state.phase = 'results';
  state.phaseStartedAtMs = nowMs;
  state.phaseEndsAtMs = null;

  const winners = results.filter((r) => r.isOscarWinner);
  if (winners.length > 0) {
    const names = winners.map((w) => `${w.avatar} ${w.name}`).join(', ');
    pushSystemChat(`🏆 Оскар за сцену «${state.scene.title}» уходит: ${names}!`);
  } else {
    pushSystemChat(`🎬 Раунд «${state.scene.title}» завершён! Можно пересмотреть премьеру или выбрать новую сцену.`);
  }
}

function buildLeaderboard(state: DubState, players: readonly PartyPlayer[]) {
  return [...players]
    .map((p) => ({
      playerId: p.playerId,
      name: p.name,
      avatar: p.avatar,
      color: p.color,
      score: state.scores[p.playerId] ?? 0,
      oscars: state.oscars[p.playerId] ?? 0,
    }))
    .sort((a, b) => {
      if (b.score !== a.score) return b.score - a.score;
      if (b.oscars !== a.oscars) return b.oscars - a.oscars;
      return a.name.localeCompare(b.name, 'ru');
    })
    .map((row, idx) => ({ ...row, rank: idx + 1 }));
}

function pickNextBuiltinScene(usedIds: readonly string[]): DubScene {
  const unused = BUILTIN_DUB_SCENES.filter((s) => !usedIds.includes(s.id));
  if (unused.length > 0) return unused[0]!;
  return BUILTIN_DUB_SCENES[usedIds.length % BUILTIN_DUB_SCENES.length] ?? getDefaultScene();
}

export const dubEngine: PartyGameEngine<DubState> = {
  gameId: 'dub',

  createInitialState(): DubState {
    const initialScene = getDefaultScene();
    return {
      phase: 'lobby',
      roundNumber: 1,
      config: {
        mode: 'scripted',
        recordSeconds: 90,
        origVolume: 15,
      },
      scene: initialScene,
      usedBuiltinIds: [initialScene.id],
      roleAssignments: {},
      takes: {},
      votes: {},
      phaseStartedAtMs: null,
      phaseEndsAtMs: null,
      premierePlaying: false,
      premierePlayStartedAtMs: null,
      premierePlaybackSeq: 0,
      scores: {},
      oscars: {},
      lastRoundResults: [],
    };
  },

  onPlayersChanged(state, players) {
    ensureScores(state, players);
    const activeIds = new Set(players.map((p) => p.playerId));
    if (state.phase === 'lobby' || state.phase === 'assign') {
      for (const pid of Object.keys(state.roleAssignments)) {
        if (!activeIds.has(pid)) delete state.roleAssignments[pid];
      }
    }
  },

  handleAction(state, { playerId, isHost, players, action, payload, nowMs, pushSystemChat }) {
    ensureScores(state, players);
    const actor = players.find((p) => p.playerId === playerId);

    switch (action) {
      case 'set_config': {
        if (!isHost) return { ok: false, error: 'Только хост может менять настройки студии.' };
        if (state.phase !== 'lobby' && state.phase !== 'assign') {
          return { ok: false, error: 'Настройки доступны в лобби до начала записи.' };
        }
        if (payload.mode === 'scripted' || payload.mode === 'improv') {
          state.config.mode = payload.mode;
        }
        if (typeof payload.recordSeconds === 'number' && VALID_RECORD_SECS.has(payload.recordSeconds)) {
          state.config.recordSeconds = payload.recordSeconds as 60 | 90 | 120;
        }
        if (typeof payload.origVolume === 'number' && VALID_ORIG_VOLS.has(payload.origVolume)) {
          state.config.origVolume = payload.origVolume as 0 | 15 | 35;
        }
        return { ok: true };
      }

      case 'select_scene': {
        if (!isHost) return { ok: false, error: 'Только хост может выбирать сцену.' };
        if (state.phase !== 'lobby' && state.phase !== 'assign') {
          return { ok: false, error: 'Сцену можно сменить только в лобби.' };
        }

        if (typeof payload.sceneId === 'string' && payload.sceneId.trim()) {
          const found = getBuiltinDubScene(payload.sceneId.trim());
          if (!found) return { ok: false, error: 'Встроенная сцена не найдена.' };
          state.scene = found;
          if (!state.usedBuiltinIds.includes(found.id)) {
            state.usedBuiltinIds.push(found.id);
          }
          // Clamp existing role claims to new scene's role count
          const maxIdx = Math.max(0, found.roles.length - 1);
          for (const [pid, idx] of Object.entries(state.roleAssignments)) {
            if (idx > maxIdx) state.roleAssignments[pid] = idx % found.roles.length;
          }
          pushSystemChat(`🎞️ Хост выбрал сцену: ${found.thumbnailEmoji} «${found.title}»`);
          return { ok: true };
        }

        if (isRecord(payload.customScene)) {
          const cs = payload.customScene;
          const rawSource = cs.sourceType;
          const sourceType: DubSourceType =
            rawSource === 'youtube' || rawSource === 'mp4' || rawSource === 'uploaded'
              ? rawSource
              : 'mp4';

          const rawDuration = typeof cs.durationSec === 'number' && Number.isFinite(cs.durationSec)
            ? cs.durationSec
            : 25;
          const durationSec = Math.max(10, Math.min(60, Math.round(rawDuration)));
          const rawStart = typeof cs.startSec === 'number' && Number.isFinite(cs.startSec) ? cs.startSec : 0;
          const startSec = Math.max(0, Math.min(7200, Math.floor(rawStart)));

          let videoUrl = sanitizeHttpOrMediaUrl(cs.videoUrl);
          let youtubeId: string | undefined;

          if (sourceType === 'youtube') {
            const candidate =
              (typeof cs.youtubeId === 'string' && cs.youtubeId.trim()) ||
              parseYoutubeVideoId(typeof cs.videoUrl === 'string' ? cs.videoUrl : '') ||
              '';
            const parsedId = parseYoutubeVideoId(candidate) ?? (/^[A-Za-z0-9_-]{11}$/.test(candidate) ? candidate : null);
            if (!parsedId) {
              return { ok: false, error: 'Вставь корректную ссылку на YouTube / Shorts.' };
            }
            youtubeId = parsedId;
            videoUrl = `https://www.youtube.com/watch?v=${parsedId}`;
          } else {
            if (!videoUrl) {
              return { ok: false, error: 'Укажи корректную ссылку на видео (.mp4/.webm) или загрузи файл.' };
            }
          }

          const title = typeof cs.title === 'string' && cs.title.trim()
            ? cs.title.trim().slice(0, 80)
            : sourceType === 'youtube'
              ? 'YouTube-отрывок'
              : sourceType === 'uploaded'
                ? 'Загруженный клип'
                : 'Видео из интернета';
          const description = typeof cs.description === 'string' && cs.description.trim()
            ? cs.description.trim().slice(0, 160)
            : sourceType === 'youtube'
              ? `Фрагмент YouTube с ${startSec}с на ${durationSec}с`
              : `Видеофрагмент (${durationSec}с) — озвучь по ролям!`;

          const roles = sanitizeCustomRoles(cs.roles);
          const cues = sanitizeCustomCues(cs.cues, durationSec, roles);
          const emoji = sourceType === 'youtube' ? '▶️' : sourceType === 'uploaded' ? '📁' : '🌐';

          const customScene: DubScene = {
            id: `custom-${nowMs.toString(36)}`,
            title,
            category: sourceType === 'youtube' ? 'YouTube' : sourceType === 'uploaded' ? 'Свой файл' : 'Из интернета',
            description,
            sourceType,
            videoUrl,
            ...(youtubeId ? { youtubeId } : {}),
            startSec,
            durationSec,
            roles,
            cues,
            thumbnailEmoji: emoji,
          };

          state.scene = customScene;
          const maxIdx = Math.max(0, roles.length - 1);
          for (const [pid, idx] of Object.entries(state.roleAssignments)) {
            if (idx > maxIdx) state.roleAssignments[pid] = idx % roles.length;
          }
          pushSystemChat(`${emoji} Хост зарядил свой клип: «${customScene.title}» (${durationSec}с)!`);
          return { ok: true };
        }

        return { ok: false, error: 'Укажи sceneId или customScene.' };
      }

      case 'claim_role': {
        if (state.phase !== 'lobby' && state.phase !== 'assign') {
          return { ok: false, error: 'Роль можно выбрать только до начала записи.' };
        }
        const roleIndex = typeof payload.roleIndex === 'number' ? Math.floor(payload.roleIndex) : -1;
        if (roleIndex < 0) {
          delete state.roleAssignments[playerId];
          return { ok: true };
        }
        if (roleIndex >= state.scene.roles.length) {
          return { ok: false, error: 'Такой роли нет в выбранной сцене.' };
        }
        state.roleAssignments[playerId] = roleIndex;
        return { ok: true };
      }

      case 'randomize_roles': {
        if (!isHost) return { ok: false, error: 'Только хост может перемешать роли.' };
        if (state.phase !== 'lobby' && state.phase !== 'assign') {
          return { ok: false, error: 'Перемешать роли можно только до старта записи.' };
        }
        randomizeAllRoles(state, players);
        pushSystemChat('🎲 Хост случайно распределил роли между актёрами!');
        return { ok: true };
      }

      case 'open_assign': {
        if (!isHost) return { ok: false, error: 'Только хост может открыть кастинг.' };
        if (state.phase !== 'lobby') return { ok: false, error: 'Кастинг открывается из лобби.' };
        assignRemainingRoles(state, players);
        state.phase = 'assign';
        state.phaseStartedAtMs = nowMs;
        state.phaseEndsAtMs = null;
        pushSystemChat(`🎭 Кастинг открыт! Разбирайте роли для сцены «${state.scene.title}»!`);
        return { ok: true };
      }

      case 'start_game': {
        if (!isHost) return { ok: false, error: 'Только хост может запустить запись.' };
        if (state.phase !== 'lobby' && state.phase !== 'assign') {
          return { ok: false, error: 'Игра уже идёт.' };
        }
        if (players.length < 1) {
          return { ok: false, error: 'Нужен хотя бы 1 игрок.' };
        }
        assignRemainingRoles(state, players);
        state.takes = {};
        state.votes = {};
        state.lastRoundResults = [];
        state.premierePlaying = false;
        state.premierePlayStartedAtMs = null;
        state.phase = 'recording';
        state.phaseStartedAtMs = nowMs;
        state.phaseEndsAtMs = nowMs + state.config.recordSeconds * 1000;
        const modeTxt = state.config.mode === 'improv' ? 'Импровизация' : 'По сценарию';
        pushSystemChat(
          `🔴 ON AIR! Сцена «${state.scene.title}» (${modeTxt}) — у вас ${state.config.recordSeconds}с на запись дубля!`,
        );
        return { ok: true };
      }

      case 'submit_take': {
        if (state.phase !== 'recording') {
          return { ok: false, error: 'Сейчас не фаза записи дубля.' };
        }
        const assignedRole = state.roleAssignments[playerId] ?? 0;

        let mediaId: string | null = null;
        let audioUrl: string | null = null;
        if (typeof payload.mediaId === 'string' && payload.mediaId.trim()) {
          const cleanId = payload.mediaId.trim();
          if (!isValidDubMediaId(cleanId)) {
            return { ok: false, error: 'Некорректный идентификатор аудиозаписи.' };
          }
          mediaId = cleanId;
          audioUrl = `/api/games/dub/media/${encodeURIComponent(cleanId)}`;
        }

        const rawFx = typeof payload.voiceFx === 'string' ? payload.voiceFx : 'none';
        const voiceFx: DubVoiceFx = VALID_VOICE_FX.has(rawFx as DubVoiceFx) ? (rawFx as DubVoiceFx) : 'none';

        const sfxCues: DubSfxStamp[] = [];
        if (Array.isArray(payload.sfxCues)) {
          for (const item of payload.sfxCues.slice(0, 40)) {
            if (!isRecord(item)) continue;
            const t = typeof item.t === 'number' && Number.isFinite(item.t)
              ? Math.max(0, Math.min(state.scene.durationSec, Number(item.t.toFixed(2))))
              : -1;
            const sfx = typeof item.sfx === 'string' ? item.sfx.trim() : '';
            if (t >= 0 && VALID_SFX_IDS.has(sfx)) {
              sfxCues.push({ t, sfx });
            }
          }
          sfxCues.sort((a, b) => a.t - b.t);
        }

        const textLines: Record<string, string> = {};
        if (isRecord(payload.textLines)) {
          let count = 0;
          for (const [cueId, rawText] of Object.entries(payload.textLines)) {
            if (count >= 20) break;
            if (typeof rawText !== 'string') continue;
            const trimmed = rawText.trim().slice(0, 180);
            if (trimmed) {
              textLines[cueId.slice(0, 24)] = trimmed;
              count++;
            }
          }
        }

        const ready = payload.ready !== false;
        state.takes[playerId] = {
          playerId,
          roleIndex: assignedRole,
          mediaId,
          audioUrl,
          voiceFx,
          sfxCues,
          textLines,
          ready,
          submittedAtMs: nowMs,
        };

        if (ready && actor) {
          const modeLabel = audioUrl ? '🎙️ аудио-дубль' : '⌨️ текст/SFX-дубль';
          pushSystemChat(`✅ ${actor.avatar} ${actor.name} отправил(а) ${modeLabel} в премьеру!`);
        }

        // Check if every connected player has submitted ready=true
        const activePlayers = players.filter((p) => p.connectedCount > 0);
        const checkPool = activePlayers.length > 0 ? activePlayers : players;
        const allReady = checkPool.length > 0 && checkPool.every((p) => state.takes[p.playerId]?.ready === true);
        if (allReady) {
          enterPremiere(state, nowMs, pushSystemChat, '🎬 Все актёры готовы! Запускаем мировую премьеру!');
        }
        return { ok: true };
      }

      case 'start_premiere': {
        if (!isHost) return { ok: false, error: 'Только хост может досрочно запустить премьеру.' };
        if (state.phase !== 'recording') return { ok: false, error: 'Премьеру можно запустить только из фазы записи.' };
        enterPremiere(state, nowMs, pushSystemChat, '🎬 Хост запустил премьеру! Попкорн наготове!');
        return { ok: true };
      }

      case 'premiere_control': {
        if (!isHost) return { ok: false, error: 'Только хост управляет кинопроектором.' };
        if (state.phase !== 'premiere') return { ok: false, error: 'Управление доступно только на премьере.' };
        const cmd = typeof payload.command === 'string' ? payload.command : '';
        if (cmd === 'play' || cmd === 'restart') {
          state.premierePlaying = true;
          state.premierePlayStartedAtMs = nowMs + 850;
          state.premierePlaybackSeq += 1;
          return { ok: true };
        }
        if (cmd === 'pause') {
          state.premierePlaying = false;
          state.premierePlayStartedAtMs = null;
          return { ok: true };
        }
        if (cmd === 'to_voting') {
          enterVoting(state, nowMs, pushSystemChat);
          return { ok: true };
        }
        return { ok: false, error: 'Неизвестная команда премьеры.' };
      }

      case 'cast_vote': {
        if (state.phase !== 'voting') {
          return { ok: false, error: 'Сейчас не фаза голосования.' };
        }
        const targetPlayerId = typeof payload.targetPlayerId === 'string' ? payload.targetPlayerId.trim() : '';
        if (!targetPlayerId) return { ok: false, error: 'Выбери актёра для голосования.' };
        const target = players.find((p) => p.playerId === targetPlayerId);
        if (!target) return { ok: false, error: 'Игрок не найден в комнате.' };
        if (players.length > 1 && targetPlayerId === playerId) {
          return { ok: false, error: 'Нельзя голосовать за себя — выбери коллегу по сцене!' };
        }

        state.votes[playerId] = targetPlayerId;

        const connectedVoters = players.filter((p) => p.connectedCount > 0);
        const voterPool = connectedVoters.length > 0 ? connectedVoters : players;
        const everyoneVoted = voterPool.length > 0 && voterPool.every((p) => state.votes[p.playerId] !== undefined);
        if (everyoneVoted) {
          finishVotingAndAward(state, players, nowMs, pushSystemChat);
        }
        return { ok: true };
      }

      case 'finish_voting': {
        if (!isHost) return { ok: false, error: 'Только хост может завершить голосование досрочно.' };
        if (state.phase !== 'voting') return { ok: false, error: 'Голосование сейчас не идёт.' };
        finishVotingAndAward(state, players, nowMs, pushSystemChat);
        return { ok: true };
      }

      case 'replay_premiere': {
        if (!isHost) return { ok: false, error: 'Только хост может включить повтор премьеры.' };
        if (state.phase !== 'voting' && state.phase !== 'results') {
          return { ok: false, error: 'Повтор доступен после премьеры.' };
        }
        enterPremiere(state, nowMs, pushSystemChat, '🔁 Бис! Пересматриваем шедевр ещё раз!');
        return { ok: true };
      }

      case 'next_round': {
        if (!isHost) return { ok: false, error: 'Только хост может начать следующий раунд.' };
        state.roundNumber += 1;
        const nextScene = pickNextBuiltinScene(state.usedBuiltinIds);
        state.scene = nextScene;
        if (!state.usedBuiltinIds.includes(nextScene.id)) {
          state.usedBuiltinIds.push(nextScene.id);
        }
        state.roleAssignments = {};
        state.takes = {};
        state.votes = {};
        state.lastRoundResults = [];
        state.premierePlaying = false;
        state.premierePlayStartedAtMs = null;
        state.phase = 'lobby';
        state.phaseStartedAtMs = nowMs;
        state.phaseEndsAtMs = null;
        pushSystemChat(`🎬 Раунд ${state.roundNumber}! Новая сцена: ${nextScene.thumbnailEmoji} «${nextScene.title}»`);
        return { ok: true };
      }

      case 'back_to_lobby': {
        if (!isHost) return { ok: false, error: 'Только хост может вернуть комнату в лобби.' };
        if (payload.resetScores === true) {
          state.scores = {};
          state.oscars = {};
          state.roundNumber = 1;
          ensureScores(state, players);
        }
        state.takes = {};
        state.votes = {};
        state.premierePlaying = false;
        state.premierePlayStartedAtMs = null;
        state.phase = 'lobby';
        state.phaseStartedAtMs = nowMs;
        state.phaseEndsAtMs = null;
        pushSystemChat('🏠 Студия вернулась в лобби. Выбирайте новый ролик и роли!');
        return { ok: true };
      }

      default:
        return { ok: false, error: `Неизвестное действие студии: ${action}` };
    }
  },

  onTick(state, { players, nowMs, pushSystemChat }) {
    if (!state.phaseEndsAtMs || nowMs < state.phaseEndsAtMs) return false;

    if (state.phase === 'recording') {
      enterPremiere(state, nowMs, pushSystemChat, '⏰ Время в студии вышло! Запускаем общую премьеру!');
      return true;
    }

    if (state.phase === 'voting') {
      finishVotingAndAward(state, players, nowMs, pushSystemChat);
      return true;
    }

    return false;
  },

  sanitizeForPlayer(state, playerId, players) {
    const revealAllTakes =
      state.phase === 'premiere' || state.phase === 'voting' || state.phase === 'results';

    const takesSummary = players.map((p) => {
      const t = state.takes[p.playerId];
      const roleIdx = state.roleAssignments[p.playerId] ?? 0;
      const isMine = playerId !== null && p.playerId === playerId;
      if (revealAllTakes || isMine) {
        return {
          playerId: p.playerId,
          roleIndex: t?.roleIndex ?? roleIdx,
          ready: t?.ready ?? false,
          hasAudio: Boolean(t?.audioUrl),
          mediaId: t?.mediaId ?? null,
          audioUrl: t?.audioUrl ?? null,
          voiceFx: t?.voiceFx ?? ('none' as DubVoiceFx),
          sfxCues: t?.sfxCues ?? [],
          textLines: t?.textLines ?? {},
          sfxCount: t?.sfxCues.length ?? 0,
        };
      }
      return {
        playerId: p.playerId,
        roleIndex: t?.roleIndex ?? roleIdx,
        ready: t?.ready ?? false,
        hasAudio: Boolean(t?.audioUrl),
        mediaId: null,
        audioUrl: null,
        voiceFx: t?.voiceFx ?? ('none' as DubVoiceFx),
        sfxCues: [] as DubSfxStamp[],
        textLines: {} as Record<string, string>,
        sfxCount: t?.sfxCues.length ?? 0,
      };
    });

    const isBattleMode = players.length > state.scene.roles.length;
    const myRoleIndex = playerId !== null && state.roleAssignments[playerId] !== undefined
      ? state.roleAssignments[playerId]!
      : null;

    const myVote = playerId !== null ? (state.votes[playerId] ?? null) : null;
    const voteCandidates = players.map((p) => {
      const roleIdx = state.roleAssignments[p.playerId] ?? 0;
      const role = state.scene.roles[roleIdx] ?? state.scene.roles[0] ?? DEFAULT_CUSTOM_ROLES[0]!;
      const take = state.takes[p.playerId];
      return {
        playerId: p.playerId,
        name: p.name,
        avatar: p.avatar,
        color: p.color,
        roleIndex: roleIdx,
        roleName: role.name,
        roleEmoji: role.emoji,
        roleColor: role.color,
        ready: take?.ready ?? false,
        hasAudio: Boolean(take?.audioUrl),
        voiceFx: take?.voiceFx ?? ('none' as DubVoiceFx),
        sfxCount: take?.sfxCues.length ?? 0,
        canPick: players.length <= 1 || p.playerId !== playerId,
      };
    });

    return {
      phase: state.phase,
      roundNumber: state.roundNumber,
      config: state.config,
      scene: state.scene,
      builtinScenes: BUILTIN_DUB_SCENES.map((s) => ({
        id: s.id,
        title: s.title,
        category: s.category,
        description: s.description,
        durationSec: s.durationSec,
        thumbnailEmoji: s.thumbnailEmoji,
        roles: s.roles,
        cueCount: s.cues.length,
      })),
      roleAssignments: state.roleAssignments,
      myRoleIndex,
      isBattleMode,
      takes: takesSummary,
      readyCount: takesSummary.filter((t) => t.ready).length,
      phaseStartedAtMs: state.phaseStartedAtMs,
      phaseEndsAtMs: state.phaseEndsAtMs,
      premierePlaying: state.premierePlaying,
      premierePlayStartedAtMs: state.premierePlayStartedAtMs,
      premierePlaybackSeq: state.premierePlaybackSeq,
      votedPlayerIds: Object.keys(state.votes),
      myVote,
      voteCandidates,
      roundResults: state.phase === 'results' ? state.lastRoundResults : [],
      scores: state.scores,
      oscars: state.oscars,
      leaderboard: buildLeaderboard(state, players),
    };
  },
};
