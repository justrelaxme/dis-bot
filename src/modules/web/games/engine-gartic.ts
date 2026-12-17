import {
  pickRandom,
  shuffleArray,
  type PartyChatMsg,
  type PartyGameEngine,
  type PartyPlayer,
} from './hub-core.js';

export type GarticPhase = 'lobby' | 'playing' | 'showcase';
export type GarticStepType = 'write' | 'draw' | 'guess';

export interface GarticConfig {
  writeSeconds: 35 | 45 | 60;
  drawSeconds: 60 | 80 | 100;
}

export interface GarticStroke {
  color: string;
  size: number;
  pts: [number, number][];
}

export interface GarticAlbumStep {
  stepIndex: number;
  stepType: GarticStepType;
  authorId: string;
  authorName: string;
  authorAvatar: string;
  authorColor: string;
  text: string | null;
  strokes: GarticStroke[] | null;
  timedOut: boolean;
  submittedAtMs: number;
}

export interface GarticAlbum {
  ownerId: string;
  ownerName: string;
  ownerAvatar: string;
  ownerColor: string;
  steps: GarticAlbumStep[];
}

export interface GarticState {
  phase: GarticPhase;
  config: GarticConfig;
  playerOrder: string[];
  albums: GarticAlbum[];
  stepIndex: number;
  totalSteps: number;
  stepSubmissions: Record<string, GarticAlbumStep>;
  phaseStartedAtMs: number;
  phaseEndsAtMs: number;
  showcaseAlbumIdx: number;
  showcaseStepIdx: number;
}

export interface GarticCurrentTask {
  stepType: GarticStepType;
  previousText: string | null;
  previousStrokes: GarticStroke[] | null;
  alreadySubmitted: boolean;
  mySubmittedText: string | null;
  mySubmittedStrokesCount: number;
}

export interface GarticSanitizedState {
  phase: GarticPhase;
  config: GarticConfig;
  stepIndex: number;
  totalSteps: number;
  stepType: GarticStepType | null;
  phaseStartedAtMs: number;
  phaseEndsAtMs: number;
  submittedIds: string[];
  expectedIds: string[];
  isParticipant: boolean;
  currentTask: GarticCurrentTask | null;
  showcaseAlbumIdx: number;
  showcaseStepIdx: number;
  hasPrevSlide: boolean;
  hasNextSlide: boolean;
  albums: GarticAlbum[];
}

const VALID_WRITE_SECONDS = new Set<number>([35, 45, 60]);
const VALID_DRAW_SECONDS = new Set<number>([60, 80, 100]);

const MAX_TEXT_LENGTH = 100;
const MAX_STROKES = 250;
const MAX_POINTS_PER_STROKE = 400;
const COLOR_RE = /^#([0-9a-fA-F]{3}|[0-9a-fA-F]{6}|[0-9a-fA-F]{8})$/;

const FALLBACK_INITIAL_PROMPTS: readonly string[] = [
  'Кот-программист чинит сервер молотком',
  'Динозавр опаздывает на утреннюю маршрутку',
  'Бабушка в очках тащит катку в киберспорте',
  'Пингвин на скейтборде убегает от пиццы',
  'Капибара в короне правит галактикой',
  'Енот варит борщ в космическом шлеме',
  'Инопланетянин впервые пробует шаурму',
  'Рыцарь сражается с гигантским будильником',
  'Осьминог играет сразу на четырёх гитарах',
  'Робот-пылесос стал президентом котов',
  'Лягушка-детектив ищет пропавший пельмень',
  'Дракон задувает свечки на торте',
];

function getStepType(stepIndex: number): GarticStepType {
  if (stepIndex === 0) return 'write';
  return stepIndex % 2 === 1 ? 'draw' : 'guess';
}

function getStepDurationMs(state: GarticState, stepIndex: number): number {
  const stepType = getStepType(stepIndex);
  const seconds = stepType === 'draw' ? state.config.drawSeconds : state.config.writeSeconds;
  return seconds * 1_000;
}

function getAlbumIndexForPlayer(playerIdx: number, stepIndex: number, totalPlayers: number): number {
  if (totalPlayers <= 0) return 0;
  return (playerIdx + stepIndex) % totalPlayers;
}

function round4(n: number): number {
  return Math.round(n * 10_000) / 10_000;
}

function clamp01(n: number): number {
  if (n <= 0) return 0;
  if (n >= 1) return 1;
  return n;
}

function cloneStroke(stroke: GarticStroke): GarticStroke {
  return {
    color: stroke.color,
    size: stroke.size,
    pts: stroke.pts.map(([x, y]) => [x, y] as [number, number]),
  };
}

function cloneAlbum(album: GarticAlbum): GarticAlbum {
  return {
    ownerId: album.ownerId,
    ownerName: album.ownerName,
    ownerAvatar: album.ownerAvatar,
    ownerColor: album.ownerColor,
    steps: album.steps.map((s) => ({
      stepIndex: s.stepIndex,
      stepType: s.stepType,
      authorId: s.authorId,
      authorName: s.authorName,
      authorAvatar: s.authorAvatar,
      authorColor: s.authorColor,
      text: s.text,
      strokes: s.strokes ? s.strokes.map(cloneStroke) : null,
      timedOut: s.timedOut,
      submittedAtMs: s.submittedAtMs,
    })),
  };
}

function parseStrokesPayload(
  raw: unknown,
): { ok: true; strokes: GarticStroke[] } | { ok: false; error: string } {
  if (!Array.isArray(raw)) {
    return { ok: false, error: 'Ожидается массив штрихов рисунка.' };
  }

  const capped = raw.slice(0, MAX_STROKES);
  const strokes: GarticStroke[] = [];

  for (const item of capped) {
    if (typeof item !== 'object' || item === null) {
      return { ok: false, error: 'Некорректный формат штриха.' };
    }
    const obj = item as Record<string, unknown>;

    const rawColor = obj['color'];
    if (typeof rawColor !== 'string' || !COLOR_RE.test(rawColor.trim())) {
      return { ok: false, error: 'Некорректный цвет кисти (ожидается hex).' };
    }
    const color = rawColor.trim();

    const rawSize = obj['size'];
    if (typeof rawSize !== 'number' || !Number.isFinite(rawSize) || rawSize <= 0) {
      return { ok: false, error: 'Некорректный размер кисти.' };
    }
    const size = round4(Math.min(64, Math.max(0.001, rawSize)));

    const rawPts = obj['pts'];
    if (!Array.isArray(rawPts)) {
      return { ok: false, error: 'Некорректный массив точек штриха.' };
    }
    if (rawPts.length === 0) continue;

    const parsedPts: [number, number][] = [];
    for (const ptItem of rawPts) {
      if (!Array.isArray(ptItem) || ptItem.length < 2) {
        return { ok: false, error: 'Некорректный формат точки штриха.' };
      }
      const x = ptItem[0];
      const y = ptItem[1];
      if (typeof x !== 'number' || typeof y !== 'number' || !Number.isFinite(x) || !Number.isFinite(y)) {
        return { ok: false, error: 'Координаты точек должны быть конечными числами.' };
      }
      parsedPts.push([round4(clamp01(x)), round4(clamp01(y))]);
    }

    let pts = parsedPts;
    if (parsedPts.length > MAX_POINTS_PER_STROKE) {
      const downsampled: [number, number][] = [];
      const lastIdx = parsedPts.length - 1;
      for (let i = 0; i < MAX_POINTS_PER_STROKE; i++) {
        const idx = Math.round((i * lastIdx) / (MAX_POINTS_PER_STROKE - 1));
        const pt = parsedPts[idx];
        if (pt) downsampled.push(pt);
      }
      pts = downsampled;
    }

    strokes.push({ color, size, pts });
  }

  return { ok: true, strokes };
}

function getActiveParticipants(state: GarticState, players: readonly PartyPlayer[]): string[] {
  const onlineIds = new Set(players.filter((p) => p.connectedCount > 0).map((p) => p.playerId));
  const activeOnline = state.playerOrder.filter((id) => onlineIds.has(id));
  return activeOnline.length > 0 ? activeOnline : state.playerOrder;
}

function haveAllActiveSubmitted(state: GarticState, players: readonly PartyPlayer[]): boolean {
  const active = getActiveParticipants(state, players);
  if (active.length === 0) return false;
  return active.every((id) => Object.prototype.hasOwnProperty.call(state.stepSubmissions, id));
}

function announceStep(
  state: GarticState,
  pushSystemChat: (text: string, kind?: PartyChatMsg['kind']) => void,
): void {
  const stepNum = state.stepIndex + 1;
  const stepType = getStepType(state.stepIndex);
  if (stepType === 'write') {
    pushSystemChat(
      `📞 Шаг ${stepNum}/${state.totalSteps}: Придумайте самую безумную фразу! (${state.config.writeSeconds} сек)`,
    );
  } else if (stepType === 'draw') {
    pushSystemChat(
      `🎨 Шаг ${stepNum}/${state.totalSteps}: Нарисуйте полученную фразу! (${state.config.drawSeconds} сек)`,
    );
  } else {
    pushSystemChat(
      `💬 Шаг ${stepNum}/${state.totalSteps}: Угадайте, что изображено на рисунке! (${state.config.writeSeconds} сек)`,
    );
  }
}

function startNewGame(
  state: GarticState,
  players: readonly PartyPlayer[],
  nowMs: number,
  pushSystemChat: (text: string, kind?: PartyChatMsg['kind']) => void,
): void {
  const orderedPlayers = shuffleArray(players);
  const participantCount = orderedPlayers.length;
  const totalSteps = participantCount === 2 ? 4 : Math.min(participantCount, 8);

  state.phase = 'playing';
  state.playerOrder = orderedPlayers.map((p) => p.playerId);
  state.albums = orderedPlayers.map((p) => ({
    ownerId: p.playerId,
    ownerName: p.name,
    ownerAvatar: p.avatar,
    ownerColor: p.color,
    steps: [],
  }));
  state.stepIndex = 0;
  state.totalSteps = totalSteps;
  state.stepSubmissions = {};
  state.phaseStartedAtMs = nowMs;
  state.phaseEndsAtMs = nowMs + getStepDurationMs(state, 0);
  state.showcaseAlbumIdx = 0;
  state.showcaseStepIdx = 0;

  pushSystemChat(`📞 «Сломанный телефон» начался! Участников: ${participantCount}, шагов: ${totalSteps}.`);
  announceStep(state, pushSystemChat);
}

function finalizeCurrentStep(
  state: GarticState,
  players: readonly PartyPlayer[],
  nowMs: number,
  pushSystemChat: (text: string, kind?: PartyChatMsg['kind']) => void,
): void {
  if (state.phase !== 'playing') return;

  const playersById = new Map<string, PartyPlayer>();
  for (const p of players) playersById.set(p.playerId, p);

  const stepType = getStepType(state.stepIndex);
  const totalParticipants = state.playerOrder.length;

  for (let i = 0; i < totalParticipants; i++) {
    const participantId = state.playerOrder[i];
    if (!participantId) continue;

    const albumIdx = getAlbumIndexForPlayer(i, state.stepIndex, totalParticipants);
    const album = state.albums[albumIdx];
    if (!album) continue;

    const submitted = state.stepSubmissions[participantId];
    if (submitted) {
      album.steps.push(submitted);
      continue;
    }

    const livePlayer = playersById.get(participantId);
    const ownerFallback = state.albums[i];
    const authorName = livePlayer?.name ?? ownerFallback?.ownerName ?? 'Игрок';
    const authorAvatar = livePlayer?.avatar ?? ownerFallback?.ownerAvatar ?? '🦊';
    const authorColor = livePlayer?.color ?? ownerFallback?.ownerColor ?? '#38bdf8';

    const placeholder: GarticAlbumStep = {
      stepIndex: state.stepIndex,
      stepType,
      authorId: participantId,
      authorName,
      authorAvatar,
      authorColor,
      text:
        stepType === 'write'
          ? pickRandom(FALLBACK_INITIAL_PROMPTS)
          : stepType === 'guess'
            ? '🤷 (время вышло — без догадки)'
            : null,
      strokes: stepType === 'draw' ? [] : null,
      timedOut: true,
      submittedAtMs: nowMs,
    };
    album.steps.push(placeholder);
  }

  state.stepSubmissions = {};
  state.stepIndex += 1;

  if (state.stepIndex >= state.totalSteps) {
    state.phase = 'showcase';
    state.showcaseAlbumIdx = 0;
    state.showcaseStepIdx = 0;
    state.phaseStartedAtMs = nowMs;
    state.phaseEndsAtMs = 0;
    pushSystemChat('🎬 Все цепочки готовы! Начинаем кинопоказ альбомов — хост листает слайды!');
    return;
  }

  state.phaseStartedAtMs = nowMs;
  state.phaseEndsAtMs = nowMs + getStepDurationMs(state, state.stepIndex);
  announceStep(state, pushSystemChat);
}

function resetToLobby(state: GarticState): void {
  state.phase = 'lobby';
  state.playerOrder = [];
  state.albums = [];
  state.stepIndex = 0;
  state.totalSteps = 0;
  state.stepSubmissions = {};
  state.phaseStartedAtMs = 0;
  state.phaseEndsAtMs = 0;
  state.showcaseAlbumIdx = 0;
  state.showcaseStepIdx = 0;
}

export const garticEngine: PartyGameEngine<GarticState> = {
  gameId: 'gartic',

  createInitialState(): GarticState {
    return {
      phase: 'lobby',
      config: {
        writeSeconds: 45,
        drawSeconds: 80,
      },
      playerOrder: [],
      albums: [],
      stepIndex: 0,
      totalSteps: 0,
      stepSubmissions: {},
      phaseStartedAtMs: 0,
      phaseEndsAtMs: 0,
      showcaseAlbumIdx: 0,
      showcaseStepIdx: 0,
    };
  },

  handleAction(state, ctx) {
    const { playerId, isHost, players, action, payload, nowMs, pushSystemChat } = ctx;

    switch (action) {
      case 'config':
      case 'set_config': {
        if (!isHost) {
          return { ok: false, error: 'Менять настройки может только хост комнаты.', status: 403 };
        }
        if (state.phase !== 'lobby') {
          return { ok: false, error: 'Настройки доступны только в лобби.', status: 400 };
        }

        if (payload['writeSeconds'] !== undefined) {
          const secs = Number(payload['writeSeconds']);
          if (!VALID_WRITE_SECONDS.has(secs)) {
            return { ok: false, error: 'Время на фразу/догадку: 35, 45 или 60 секунд.', status: 400 };
          }
          state.config.writeSeconds = secs as 35 | 45 | 60;
        }

        if (payload['drawSeconds'] !== undefined) {
          const secs = Number(payload['drawSeconds']);
          if (!VALID_DRAW_SECONDS.has(secs)) {
            return { ok: false, error: 'Время на рисунок: 60, 80 или 100 секунд.', status: 400 };
          }
          state.config.drawSeconds = secs as 60 | 80 | 100;
        }

        return { ok: true };
      }

      case 'start': {
        if (!isHost) {
          return { ok: false, error: 'Запустить игру может только хост комнаты.', status: 403 };
        }
        if (state.phase !== 'lobby') {
          return { ok: false, error: 'Игра уже запущена.', status: 400 };
        }
        if (players.length < 2) {
          return { ok: false, error: 'Для «Сломанного телефона» нужно минимум 2 игрока!', status: 400 };
        }
        startNewGame(state, players, nowMs, pushSystemChat);
        return { ok: true };
      }

      case 'submit_step': {
        if (state.phase !== 'playing') {
          return { ok: false, error: 'Сейчас нельзя отправить шаг.', status: 400 };
        }
        const playerIdx = state.playerOrder.indexOf(playerId);
        if (playerIdx === -1) {
          return {
            ok: false,
            error: 'Ты подключился во время партии — сможешь участвовать со следующего раунда.',
            status: 403,
          };
        }
        if (Object.prototype.hasOwnProperty.call(state.stepSubmissions, playerId)) {
          return { ok: false, error: 'Ты уже отправил этот шаг!', status: 400 };
        }

        const stepType = getStepType(state.stepIndex);
        const player = players.find((p) => p.playerId === playerId);
        const ownerFallback = state.albums[playerIdx];
        const authorName = player?.name ?? ownerFallback?.ownerName ?? 'Игрок';
        const authorAvatar = player?.avatar ?? ownerFallback?.ownerAvatar ?? '🦊';
        const authorColor = player?.color ?? ownerFallback?.ownerColor ?? '#38bdf8';

        if (stepType === 'write' || stepType === 'guess') {
          const rawText = payload['text'];
          if (typeof rawText !== 'string') {
            return { ok: false, error: 'Введи текст фразы.', status: 400 };
          }
          const cleaned = rawText.replace(/[\r\n\t]+/g, ' ').replace(/\s+/g, ' ').trim();
          if (!cleaned) {
            return { ok: false, error: 'Фраза не может быть пустой!', status: 400 };
          }
          if (cleaned.length > MAX_TEXT_LENGTH) {
            return {
              ok: false,
              error: `Слишком длинная фраза — максимум ${MAX_TEXT_LENGTH} символов.`,
              status: 400,
            };
          }

          state.stepSubmissions[playerId] = {
            stepIndex: state.stepIndex,
            stepType,
            authorId: playerId,
            authorName,
            authorAvatar,
            authorColor,
            text: cleaned,
            strokes: null,
            timedOut: false,
            submittedAtMs: nowMs,
          };
        } else {
          const parsed = parseStrokesPayload(payload['strokes']);
          if (!parsed.ok) {
            return { ok: false, error: parsed.error, status: 400 };
          }

          state.stepSubmissions[playerId] = {
            stepIndex: state.stepIndex,
            stepType: 'draw',
            authorId: playerId,
            authorName,
            authorAvatar,
            authorColor,
            text: null,
            strokes: parsed.strokes,
            timedOut: false,
            submittedAtMs: nowMs,
          };
        }

        if (haveAllActiveSubmitted(state, players)) {
          finalizeCurrentStep(state, players, nowMs, pushSystemChat);
        }

        return { ok: true };
      }

      case 'showcase_next': {
        if (!isHost) {
          return { ok: false, error: 'Управлять кинопоказом может только хост.', status: 403 };
        }
        if (state.phase !== 'showcase') {
          return { ok: false, error: 'Кинопоказ сейчас не активен.', status: 400 };
        }
        const curAlbum = state.albums[state.showcaseAlbumIdx];
        if (!curAlbum) return { ok: true };

        if (state.showcaseStepIdx + 1 < curAlbum.steps.length) {
          state.showcaseStepIdx += 1;
        } else if (state.showcaseAlbumIdx + 1 < state.albums.length) {
          state.showcaseAlbumIdx += 1;
          state.showcaseStepIdx = 0;
        }
        return { ok: true };
      }

      case 'showcase_prev': {
        if (!isHost) {
          return { ok: false, error: 'Управлять кинопоказом может только хост.', status: 403 };
        }
        if (state.phase !== 'showcase') {
          return { ok: false, error: 'Кинопоказ сейчас не активен.', status: 400 };
        }

        if (state.showcaseStepIdx > 0) {
          state.showcaseStepIdx -= 1;
        } else if (state.showcaseAlbumIdx > 0) {
          state.showcaseAlbumIdx -= 1;
          const prevAlbum = state.albums[state.showcaseAlbumIdx];
          state.showcaseStepIdx = prevAlbum && prevAlbum.steps.length > 0 ? prevAlbum.steps.length - 1 : 0;
        }
        return { ok: true };
      }

      case 'showcase_album': {
        if (!isHost) {
          return { ok: false, error: 'Выбирать альбом может только хост.', status: 403 };
        }
        if (state.phase !== 'showcase') {
          return { ok: false, error: 'Кинопоказ сейчас не активен.', status: 400 };
        }
        const rawIdx = payload['albumIdx'];
        if (
          typeof rawIdx !== 'number' ||
          !Number.isInteger(rawIdx) ||
          rawIdx < 0 ||
          rawIdx >= state.albums.length
        ) {
          return { ok: false, error: 'Некорректный индекс альбома.', status: 400 };
        }
        state.showcaseAlbumIdx = rawIdx;

        const targetAlbum = state.albums[rawIdx];
        const rawStep = payload['stepIdx'];
        if (
          typeof rawStep === 'number' &&
          Number.isInteger(rawStep) &&
          targetAlbum &&
          rawStep >= 0 &&
          rawStep < targetAlbum.steps.length
        ) {
          state.showcaseStepIdx = rawStep;
        } else {
          state.showcaseStepIdx = 0;
        }
        return { ok: true };
      }

      case 'rematch': {
        if (!isHost) {
          return { ok: false, error: 'Начать новую партию может только хост.', status: 403 };
        }
        if (state.phase !== 'showcase') {
          return { ok: false, error: 'Реванш доступен на экране кинопоказа.', status: 400 };
        }
        if (players.length < 2) {
          return { ok: false, error: 'Для реванша нужно минимум 2 игрока!', status: 400 };
        }
        startNewGame(state, players, nowMs, pushSystemChat);
        return { ok: true };
      }

      case 'to_lobby': {
        if (!isHost) {
          return { ok: false, error: 'Вернуться в лобби может только хост.', status: 403 };
        }
        resetToLobby(state);
        pushSystemChat('🔄 Хост вернул комнату в лобби.');
        return { ok: true };
      }

      default:
        return { ok: false, error: `Неизвестное действие: ${action}`, status: 400 };
    }
  },

  onTick(state, ctx) {
    if (state.phase !== 'playing') return false;
    if (state.phaseEndsAtMs > 0 && ctx.nowMs >= state.phaseEndsAtMs) {
      finalizeCurrentStep(state, ctx.players, ctx.nowMs, ctx.pushSystemChat);
      return true;
    }
    return false;
  },

  sanitizeForPlayer(state, playerId): GarticSanitizedState {
    const isPlaying = state.phase === 'playing';
    const isShowcase = state.phase === 'showcase';
    const stepType = isPlaying ? getStepType(state.stepIndex) : null;

    const myIdx = playerId !== null ? state.playerOrder.indexOf(playerId) : -1;
    const isParticipant = myIdx !== -1;

    let currentTask: GarticCurrentTask | null = null;
    if (isPlaying && playerId !== null && isParticipant && stepType !== null) {
      const mySub = state.stepSubmissions[playerId];
      const alreadySubmitted = mySub !== undefined;

      let previousText: string | null = null;
      let previousStrokes: GarticStroke[] | null = null;

      if (state.stepIndex > 0) {
        const albumIdx = getAlbumIndexForPlayer(myIdx, state.stepIndex, state.playerOrder.length);
        const prevStep = state.albums[albumIdx]?.steps[state.stepIndex - 1];
        if (stepType === 'draw') {
          previousText = prevStep?.text ?? null;
        } else if (stepType === 'guess') {
          previousStrokes = prevStep?.strokes ? prevStep.strokes.map(cloneStroke) : [];
        }
      }

      currentTask = {
        stepType,
        previousText,
        previousStrokes,
        alreadySubmitted,
        mySubmittedText: mySub?.text ?? null,
        mySubmittedStrokesCount: mySub?.strokes ? mySub.strokes.length : 0,
      };
    }

    const curShowcaseAlbum = isShowcase ? state.albums[state.showcaseAlbumIdx] : undefined;
    const hasPrevSlide = isShowcase && (state.showcaseAlbumIdx > 0 || state.showcaseStepIdx > 0);
    const hasNextSlide =
      isShowcase &&
      curShowcaseAlbum !== undefined &&
      (state.showcaseStepIdx + 1 < curShowcaseAlbum.steps.length ||
        state.showcaseAlbumIdx + 1 < state.albums.length);

    return {
      phase: state.phase,
      config: { ...state.config },
      stepIndex: state.stepIndex,
      totalSteps: state.totalSteps,
      stepType,
      phaseStartedAtMs: state.phaseStartedAtMs,
      phaseEndsAtMs: state.phaseEndsAtMs,
      submittedIds: isPlaying ? Object.keys(state.stepSubmissions) : [],
      expectedIds: isPlaying ? [...state.playerOrder] : [],
      isParticipant,
      currentTask,
      showcaseAlbumIdx: isShowcase ? state.showcaseAlbumIdx : 0,
      showcaseStepIdx: isShowcase ? state.showcaseStepIdx : 0,
      hasPrevSlide,
      hasNextSlide,
      albums: isShowcase ? state.albums.map(cloneAlbum) : [],
    };
  },
};
