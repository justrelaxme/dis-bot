import { escape } from './render.js';

export interface DeadlockCoachMatchInput {
  heroId: number;
  startTime: number;
  durationSec: number;
  win: boolean | null;
  abandoned: boolean;
  kills: number;
  deaths: number;
  assists: number;
  netWorth: number;
  lastHits: number;
}

export interface DeadlockCoachHeroInput {
  heroId: number;
  name: string;
  matches: number;
  wins: number;
  winrate: number;
  kda: number;
}

export interface DeadlockCoachMateInput {
  name: string;
  matches: number;
  wins: number;
  winrate: number;
}

export interface DeadlockCoachSideInput {
  matches: number;
  winrate: number;
}

export interface DeadlockCoachDurationInput {
  label: string;
  sublabel: string;
  matches: number;
  wins: number;
  losses: number;
  winrate: number;
}

export interface DeadlockCoachInsight {
  key: string;
  title: string;
  metric: string;
  tone: 'good' | 'high' | 'med';
  detail: string;
  advice?: string;
}

export interface DeadlockCoachWinLossRow {
  label: string;
  winVal: number;
  lossVal: number;
  winText: string;
  lossText: string;
  deltaText: string;
  better: 'higher' | 'lower';
}

export interface DeadlockCoachSessionSplit {
  label: string;
  matches: number;
  wins: number;
  losses: number;
  winrate: number;
}

export interface DeadlockCoachHeroPick {
  heroId: number;
  name: string;
  matches: number;
  winrate: number;
  kda: number;
}

export interface DeadlockCoachTarget {
  label: string;
  current: string;
  target: string;
}

export interface DeadlockCoachReport {
  summary: string;
  sampleSize: number;
  confidence: 'low' | 'med' | 'high';
  winLoss: {
    wins: number;
    losses: number;
    rows: DeadlockCoachWinLossRow[];
  };
  sessions: {
    count: number;
    maxInSession: number;
    afterWin: DeadlockCoachSessionSplit;
    afterLoss: DeadlockCoachSessionSplit;
    fresh: DeadlockCoachSessionSplit;
    fatigue: DeadlockCoachSessionSplit;
  };
  strengths: DeadlockCoachInsight[];
  focusAreas: DeadlockCoachInsight[];
  heroAdvice: {
    climb: DeadlockCoachHeroPick[];
    review: DeadlockCoachHeroPick[];
    test: DeadlockCoachHeroPick[];
  };
  actionPlan: DeadlockCoachTarget[];
}

export interface BuildCoachInput {
  totalMatches: number;
  winrate: number;
  recent20Winrate: number | null;
  recent20Delta: number | null;
  recent20Matches: number;
  avgKills: number;
  avgDeaths: number;
  avgAssists: number;
  kda: number;
  deathsPerMin: number | null;
  networthPerMin: number;
  damagePerMin: number;
  damagePerSoul: number | null;
  objDamagePerMin: number;
  lastHitsPerMin: number;
  deniesPerMatch: number;
  accuracyPct: number | null;
  critPct: number | null;
  mitigationSharePct: number | null;
  mvpPodiumPct: number | null;
  mvpRatedMatches: number;
  archetype: string;
  sides: { amber: DeadlockCoachSideInput; sapphire: DeadlockCoachSideInput };
  durations: readonly DeadlockCoachDurationInput[];
  heroes: readonly DeadlockCoachHeroInput[];
  mates: readonly DeadlockCoachMateInput[];
  /** Матчи отсортированы от новых к старым (`startTime` по убыванию). */
  history: readonly DeadlockCoachMatchInput[];
}

const SESSION_GAP_SEC = 90 * 60;

function r1(v: number): number {
  return Math.round(v * 10) / 10;
}

function fmtMin(sec: number): string {
  if (sec <= 0) return '—';
  const m = Math.floor(sec / 60);
  const s = Math.round(sec % 60);
  return `${m}:${String(s).padStart(2, '0')}`;
}

function wrTone(wr: number): string {
  if (wr >= 56) return '#b8d94e';
  if (wr >= 50) return '#6ee0c4';
  if (wr >= 45) return '#e8be5a';
  return '#ef6c66';
}

function makeSplit(label: string, wins: number, losses: number): DeadlockCoachSessionSplit {
  const matches = wins + losses;
  return { label, matches, wins, losses, winrate: matches > 0 ? r1((wins / matches) * 100) : 0 };
}

function computeWinLossRows(history: readonly DeadlockCoachMatchInput[]): DeadlockCoachReport['winLoss'] {
  const acc = {
    w: { n: 0, deaths: 0, ka: 0, nw: 0, lh: 0, dur: 0 },
    l: { n: 0, deaths: 0, ka: 0, nw: 0, lh: 0, dur: 0 },
  };
  for (const m of history) {
    if (m.win !== true && m.win !== false) continue;
    const b = m.win ? acc.w : acc.l;
    b.n += 1;
    b.deaths += m.deaths;
    b.ka += m.kills + m.assists;
    b.nw += m.netWorth;
    b.lh += m.lastHits;
    b.dur += m.durationSec;
  }
  if (acc.w.n === 0 || acc.l.n === 0) {
    return { wins: acc.w.n, losses: acc.l.n, rows: [] };
  }
  const wDeath = r1(acc.w.deaths / acc.w.n);
  const lDeath = r1(acc.l.deaths / acc.l.n);
  const wKa = r1(acc.w.ka / acc.w.n);
  const lKa = r1(acc.l.ka / acc.l.n);
  const wSpm = acc.w.dur > 0 ? Math.round((acc.w.nw * 60) / acc.w.dur) : 0;
  const lSpm = acc.l.dur > 0 ? Math.round((acc.l.nw * 60) / acc.l.dur) : 0;
  const wLh = acc.w.dur > 0 ? r1((acc.w.lh * 60) / acc.w.dur) : 0;
  const lLh = acc.l.dur > 0 ? r1((acc.l.lh * 60) / acc.l.dur) : 0;
  const wDur = Math.round(acc.w.dur / acc.w.n);
  const lDur = Math.round(acc.l.dur / acc.l.n);

  const fmtDiff = (d: number, digits = 0, suffix = ''): string => {
    const rounded = digits > 0 ? d.toFixed(digits) : String(Math.round(d));
    return `${d > 0 ? '+' : ''}${rounded}${suffix}`;
  };

  return {
    wins: acc.w.n,
    losses: acc.l.n,
    rows: [
      {
        label: 'Смертей / матч',
        winVal: wDeath,
        lossVal: lDeath,
        winText: wDeath.toFixed(1),
        lossText: lDeath.toFixed(1),
        deltaText: fmtDiff(lDeath - wDeath, 1),
        better: 'lower',
      },
      {
        label: 'Убийства + ассисты',
        winVal: wKa,
        lossVal: lKa,
        winText: wKa.toFixed(1),
        lossText: lKa.toFixed(1),
        deltaText: fmtDiff(wKa - lKa, 1),
        better: 'higher',
      },
      {
        label: 'Душ / мин',
        winVal: wSpm,
        lossVal: lSpm,
        winText: String(wSpm),
        lossText: String(lSpm),
        deltaText: fmtDiff(wSpm - lSpm),
        better: 'higher',
      },
      {
        label: 'Добивания / мин',
        winVal: wLh,
        lossVal: lLh,
        winText: wLh.toFixed(1),
        lossText: lLh.toFixed(1),
        deltaText: fmtDiff(wLh - lLh, 1),
        better: 'higher',
      },
      {
        label: 'Ср. длительность',
        winVal: wDur,
        lossVal: lDur,
        winText: fmtMin(wDur),
        lossText: fmtMin(lDur),
        deltaText: fmtDiff((wDur - lDur) / 60, 1, 'м'),
        better: 'lower',
      },
    ],
  };
}

function computeSessions(history: readonly DeadlockCoachMatchInput[]): DeadlockCoachReport['sessions'] {
  const chrono = [...history].filter((m) => m.startTime > 0 && m.win !== null).sort((a, b) => a.startTime - b.startTime);
  let sessions = 0;
  let maxInSession = 0;
  let curLen = 0;
  let prevEnd = 0;
  let prevWin: boolean | null = null;
  let awW = 0;
  let awL = 0;
  let alW = 0;
  let alL = 0;
  let frW = 0;
  let frL = 0;
  let faW = 0;
  let faL = 0;

  for (const m of chrono) {
    const newSession = curLen === 0 || m.startTime - prevEnd > SESSION_GAP_SEC;
    if (newSession) {
      sessions += 1;
      curLen = 1;
      prevWin = null;
    } else {
      curLen += 1;
      if (prevWin === true) {
        if (m.win) awW += 1;
        else awL += 1;
      } else if (prevWin === false) {
        if (m.win) alW += 1;
        else alL += 1;
      }
    }
    if (curLen > maxInSession) maxInSession = curLen;
    if (curLen <= 2) {
      if (m.win) frW += 1;
      else frL += 1;
    } else if (curLen >= 4) {
      if (m.win) faW += 1;
      else faL += 1;
    }
    prevWin = m.win;
    prevEnd = m.startTime + Math.max(600, m.durationSec);
  }

  return {
    count: sessions,
    maxInSession,
    afterWin: makeSplit('После победы', awW, awL),
    afterLoss: makeSplit('После поражения', alW, alL),
    fresh: makeSplit('1–2 игра сессии', frW, frL),
    fatigue: makeSplit('4+ игра подряд', faW, faL),
  };
}

/**
 * Формирует предметный разбор стиля игры, зон роста и числовых целей на 5 матчей
 * исключительно по реальным метрикам и истории матчей игрока (без выдуманных оценок).
 */
export function buildDeadlockCoachReport(input: BuildCoachInput): DeadlockCoachReport {
  const sampleSize = Math.max(input.totalMatches, input.history.length);
  const confidence: DeadlockCoachReport['confidence'] = sampleSize >= 40 ? 'high' : sampleSize >= 12 ? 'med' : 'low';
  const isSupportLike = input.avgAssists >= input.avgKills * 1.55;
  const winLoss = computeWinLossRows(input.history);
  const sessions = computeSessions(input.history);

  const toPick = (h: DeadlockCoachHeroInput): DeadlockCoachHeroPick => ({
    heroId: h.heroId,
    name: h.name,
    matches: h.matches,
    winrate: h.winrate,
    kda: h.kda,
  });

  const climb = [...input.heroes]
    .filter((h) => h.matches >= 8 && h.winrate >= 53)
    .sort((a, b) => b.matches * (b.winrate - 48) - a.matches * (a.winrate - 48))
    .slice(0, 3)
    .map(toPick);
  const review = [...input.heroes]
    .filter((h) => h.matches >= 8 && h.winrate <= 45)
    .sort((a, b) => b.matches * (50 - b.winrate) - a.matches * (50 - a.winrate))
    .slice(0, 2)
    .map(toPick);
  const test = [...input.heroes]
    .filter((h) => h.matches >= 3 && h.matches <= 7 && h.winrate >= 60)
    .sort((a, b) => b.winrate - a.winrate || b.matches - a.matches)
    .slice(0, 2)
    .map(toPick);

  const scoredStrengths: { score: number; item: DeadlockCoachInsight }[] = [];
  const scoredFocus: { score: number; item: DeadlockCoachInsight }[] = [];
  const targets: DeadlockCoachTarget[] = [];

  if (sampleSize === 0) {
    return {
      summary: 'Недостаточно сыгранных матчей для анализа стиля — сыграй или дождись индексации истории.',
      sampleSize: 0,
      confidence: 'low',
      winLoss,
      sessions,
      strengths: [],
      focusAreas: [],
      heroAdvice: { climb: [], review: [], test: [] },
      actionPlan: [],
    };
  }

  // ── Сильные стороны ──────────────────────────────────────────────────────────────
  if (input.kda >= 3.2) {
    scoredStrengths.push({
      score: 60 + input.kda * 8,
      item: {
        key: 'kda',
        title: isSupportLike ? 'Отличный импакт в командных драках' : 'Высокий боевой KDA',
        metric: `${input.kda.toFixed(2)} KDA`,
        tone: 'good',
        detail: `В среднем ${input.avgKills}/${input.avgDeaths}/${input.avgAssists} — ты участвуешь в ключевых фрагах и редко отдаёшься просто так.`,
      },
    });
  }
  if (input.deathsPerMin !== null && input.deathsPerMin <= 0.145) {
    scoredStrengths.push({
      score: 78 + (0.15 - input.deathsPerMin) * 300,
      item: {
        key: 'surv',
        title: 'Дисциплинированное позиционирование',
        metric: `${input.deathsPerMin.toFixed(2)} смерт./м`,
        tone: 'good',
        detail: `Всего ${input.avgDeaths} смертей за матч — соперник получает минимум халявных душ и темпа.`,
      },
    });
  }
  if (input.accuracyPct !== null && input.accuracyPct >= 46) {
    const critNote = input.critPct !== null ? ` (криты ${input.critPct.toFixed(1)}%)` : '';
    scoredStrengths.push({
      score: 72 + (input.accuracyPct - 46) * 1.9 + (input.critPct !== null && input.critPct >= 20 ? 12 : 0),
      item: {
        key: 'aim',
        title: 'Сильная механика стрельбы',
        metric: `${input.accuracyPct.toFixed(1)}% точн.`,
        tone: 'good',
        detail: `Стабильное попадание${critNote} даёт заметный перевес в разменах на линии и в добиваниях сфер.`,
      },
    });
  }
  if (input.networthPerMin >= 1270) {
    scoredStrengths.push({
      score: 70 + (input.networthPerMin - 1270) * 0.12,
      item: {
        key: 'farm',
        title: 'Уверенный темп экономики',
        metric: `${input.networthPerMin} душ/м`,
        tone: 'good',
        detail: 'Быстро выходишь на пики предметов — используй преимущество для раннего давления на уокеров.',
      },
    });
  }
  if (input.damagePerMin >= 860) {
    scoredStrengths.push({
      score: 70 + (input.damagePerMin - 860) * 0.08,
      item: {
        key: 'dmg',
        title: 'Высокий урон по героям',
        metric: `${input.damagePerMin} dmg/м`,
        tone: 'good',
        detail:
          input.damagePerSoul !== null
            ? `Эффективная конвертация слотов: ${input.damagePerSoul.toFixed(2)} урона на каждую душу.`
            : 'Регулярно навязываешь темп и выбиваешь ресурсы в тимфайтах.',
      },
    });
  }
  if (input.objDamagePerMin >= 155) {
    scoredStrengths.push({
      score: 74 + (input.objDamagePerMin - 155) * 0.18,
      item: {
        key: 'obj',
        title: 'Давление по стражам и боссам',
        metric: `${input.objDamagePerMin} obj/м`,
        tone: 'good',
        detail: 'Переводишь преимущество в реальные объекты и слоты команды, а не только в фраги.',
      },
    });
  }
  if (input.deniesPerMatch >= 4.2) {
    scoredStrengths.push({
      score: 64 + input.deniesPerMatch * 2.5,
      item: {
        key: 'denies',
        title: 'Плотный контроль сфер на линии',
        metric: `${input.deniesPerMatch.toFixed(1)} DN/матч`,
        tone: 'good',
        detail: 'Регулярные денаи душат экономику оппонента уже в первые 8 минут.',
      },
    });
  }
  if (input.mvpRatedMatches >= 8 && input.mvpPodiumPct !== null && input.mvpPodiumPct >= 24) {
    scoredStrengths.push({
      score: 73 + input.mvpPodiumPct * 0.6,
      item: {
        key: 'mvp',
        title: 'Частые попадания на подиум MVP',
        metric: `${input.mvpPodiumPct.toFixed(0)}% матчей`,
        tone: 'good',
        detail: `Оценено ${input.mvpRatedMatches} игр — ты стабильно входишь в топ-3 по вкладу в лобби.`,
      },
    });
  }
  if (input.recent20Matches >= 10 && input.recent20Winrate !== null && input.recent20Delta !== null && input.recent20Delta >= 5) {
    scoredStrengths.push({
      score: 82 + input.recent20Delta * 1.4,
      item: {
        key: 'momentum',
        title: 'Набираешь форму прямо сейчас',
        metric: `${input.recent20Winrate.toFixed(1)}% (+${input.recent20Delta.toFixed(1)}%)`,
        tone: 'good',
        detail: `За последние ${input.recent20Matches} матчей винрейт заметно выше твоего среднего за всё время.`,
      },
    });
  }
  const bestMate = input.mates.find((m) => m.matches >= 8 && m.winrate >= 58);
  if (bestMate) {
    scoredStrengths.push({
      score: 66 + (bestMate.winrate - 50),
      item: {
        key: 'mate',
        title: `Сильная связка с ${bestMate.name}`,
        metric: `${bestMate.winrate.toFixed(0)}% (${bestMate.matches} игр)`,
        tone: 'good',
        detail: 'В паре винрейт заметно стабильнее — отличный напарник для закрытия сложных матчей.',
      },
    });
  }

  // ── Зоны роста и конкретные советы ───────────────────────────────────────────────
  const anchor = review[0];
  if (anchor && anchor.matches >= 10) {
    const bestClimb = climb[0];
    const lostEdge = Math.max(1, Math.round((anchor.matches * (50 - anchor.winrate)) / 100));
    const altText = bestClimb
      ? `Для сравнения, на ${bestClimb.name} у тебя ${bestClimb.winrate.toFixed(0)}% за ${bestClimb.matches} игр — перенос части матчей мог дать около +${lostEdge}–${lostEdge * 2} побед.`
      : `Сейчас этот пик уводит общий винрейт примерно на −${lostEdge} побед ниже отметки 50%.`;
    scoredFocus.push({
      score: 96 + (45 - anchor.winrate) * 1.8 + Math.min(20, anchor.matches * 0.4),
      item: {
        key: 'hero-anchor',
        title: `Просадка на ${anchor.name}`,
        metric: `${anchor.winrate.toFixed(0)}% · ${anchor.matches} игр`,
        tone: anchor.winrate <= 40 ? 'high' : 'med',
        detail: altText,
        advice: bestClimb
          ? `Если цель — поднимать ранг, опирайся на ${bestClimb.name}${climb[1] ? ` и ${climb[1].name}` : ''}, а на ${anchor.name} разбери 1–2 свежих реплея и тайминги первых слотов.`
          : `Проверь билд на первые 10–15 минут и оставляй ${anchor.name} под комфортные матч-апы, а не в первый пик.`,
      },
    });
    if (bestClimb) {
      targets.push({
        label: 'Фокус пула героев',
        current: `${anchor.name} (${anchor.winrate.toFixed(0)}%)`,
        target: `${bestClimb.name}${climb[1] ? ` / ${climb[1].name}` : ''}`,
      });
    }
  }

  if (input.objDamagePerMin > 0 && input.objDamagePerMin < 118) {
    const goal = Math.min(180, Math.max(120, Math.round((input.objDamagePerMin + 35) / 5) * 5));
    scoredFocus.push({
      score: 86 + (118 - input.objDamagePerMin) * 0.65,
      item: {
        key: 'low-obj',
        title: 'Низкий урон по объектам и стражам',
        metric: `${input.objDamagePerMin} obj/м`,
        tone: input.objDamagePerMin < 95 ? 'high' : 'med',
        detail: 'Даже при удачных тимфайтах команды затягивают игры, если некому добивать уокеров и ускорять мид-босса.',
        advice: 'После каждого выигранного размена (2+ фрага) сразу толкай ближайшую волну в башню или колль мид-босса, вместо возврата в нейтральные лагеря.',
      },
    });
    targets.push({ label: 'Урон по объектам', current: `${input.objDamagePerMin}/м`, target: `${goal}+/м` });
  }

  if (input.networthPerMin > 0 && input.networthPerMin < 1200) {
    const goal = Math.round((input.networthPerMin + 100) / 10) * 10;
    const lhNote = input.lastHitsPerMin > 0 && input.lastHitsPerMin < 5.2 ? ` (${input.lastHitsPerMin} LH/м)` : '';
    scoredFocus.push({
      score: 80 + (1200 - input.networthPerMin) * 0.14 + (isSupportLike ? -8 : 6),
      item: {
        key: 'low-farm',
        title: 'Потеря темпа по душам',
        metric: `${input.networthPerMin} душ/м${lhNote}`,
        tone: input.networthPerMin < 1100 ? 'high' : 'med',
        detail: isSupportLike
          ? 'Даже на роли с высоким числом ассистов просадка экономики тормозит покупку ключевых активных предметов контроля.'
          : 'Отставание на 100–150 душ/мин превращается в целый пропущенный предмет T3 к 20-й минуте.',
        advice: 'Не застревай в пустых перестрелках по центру без цели: между ротациями забирай боковую волну, ящики и один попутный лагерь.',
      },
    });
    targets.push({ label: 'Темп экономики', current: `${input.networthPerMin} душ/м`, target: `${goal}+ душ/м` });
  }

  if (input.damagePerMin > 0 && input.damagePerSoul !== null && input.damagePerSoul < 0.58) {
    scoredFocus.push({
      score: isSupportLike ? 56 + (0.58 - input.damagePerSoul) * 90 : 84 + (0.58 - input.damagePerSoul) * 160,
      item: {
        key: 'low-dps',
        title: isSupportLike ? 'Узкий вклад по урону — зависимость от керри' : 'Слабая конвертация душ в урон',
        metric: `${input.damagePerSoul.toFixed(2)} dmg/душа`,
        tone: isSupportLike ? 'med' : 'high',
        detail: `${input.damagePerMin} урона/мин при ${input.networthPerMin} душ/мин — в соло-лобби тяжелее закрывать матчи самостоятельно.`,
        advice: isSupportLike
          ? `${input.accuracyPct !== null && input.accuracyPct >= 44 ? `У тебя сильный аим (${input.accuracyPct.toFixed(0)}%) — чаще` : 'Чаще'} вплетай автоатаки между кулдаунами способностей и бери 1 агрессивный слот при сноуболле.`
          : 'Смести 1 ранний защитный слот в сторону темпового урона и ищи боковые углы до начала основного фокуса.',
      },
    });
  }

  const deathRow = winLoss.rows[0];
  if ((deathRow && deathRow.lossVal - deathRow.winVal >= 2.2) || (input.deathsPerMin !== null && input.deathsPerMin >= 0.19)) {
    const gap = deathRow ? r1(deathRow.lossVal - deathRow.winVal) : 0;
    const isGap = deathRow && gap >= 2.2;
    scoredFocus.push({
      score: 79 + (isGap ? gap * 7 : ((input.deathsPerMin ?? 0.19) - 0.17) * 280),
      item: {
        key: 'deaths',
        title: isGap ? 'Резкий рост смертей в сложных играх' : 'Много лишних смертей',
        metric: isGap ? `${deathRow.winText} → ${deathRow.lossText}` : `${input.avgDeaths}/матч`,
        tone: (isGap && gap >= 3.2) || (input.deathsPerMin ?? 0) >= 0.22 ? 'high' : 'med',
        detail: isGap
          ? `В победах ты умираешь ${deathRow.winText} раза, а в поражениях — ${deathRow.lossText} (+${gap.toFixed(1)}). После 1–2 неудачных драк игра ускользает лавинообразно.`
          : `Высокая смертность (${input.deathsPerMin?.toFixed(2)}/м) выбивает тебя с карты на самых дорогих таймингах душ.`,
        advice: 'Когда команда отстаёт по душам, играй от зиплайнов и чужой ошибки на уокере — держи стамину на отход до входа в драку.',
      },
    });
    const cap = Math.max(3, Math.floor((deathRow?.lossVal ?? input.avgDeaths) - 1.5));
    targets.push({ label: 'Потолок смертей', current: `${deathRow ? deathRow.lossText : input.avgDeaths} в пор.`, target: `≤ ${cap} / матч` });
  }

  const weakDur = [...input.durations]
    .filter((b) => b.matches >= 8 && b.winrate <= 46)
    .sort((a, b) => a.winrate - b.winrate)[0];
  if (weakDur) {
    const adviceByLabel: Record<string, string> = {
      '< 25м': 'Сфокусируйся на первых 8 минутах: играй безопаснее на 3k-пике ультимейтов и не отдавай стража раньше оппонента.',
      '25–32м': 'Подбери чёткий второй ключевой слот к 18–20-й минуте — именно там решаются драки за вторых уокеров.',
      '32–40м': 'В мид-лейте не гуляй в одиночку по чужой половине: одна смерть на таймере 50+ сек стоит базы.',
      '40+м': 'Матчи затягиваются в лотерею — при преимуществе заранее сбивай уокеров и забирай реджувенатор, а в сборке держи один сейв-слот.',
    };
    scoredFocus.push({
      score: 75 + (48 - weakDur.winrate) * 1.4,
      item: {
        key: 'dur',
        title: `Слабый отрезок: ${weakDur.label} (${weakDur.sublabel})`,
        metric: `${weakDur.winrate.toFixed(0)}% · ${weakDur.wins}–${weakDur.losses}`,
        tone: weakDur.winrate <= 40 ? 'high' : 'med',
        detail: `Именно в матчах длительностью ${weakDur.label} теряется наибольшая доля очков.`,
        advice: adviceByLabel[weakDur.label] ?? 'Пересмотри распределение ролей и предметов на этом тайминге матча.',
      },
    });
  }

  if (sessions.afterLoss.matches >= 10 && sessions.afterWin.matches >= 8 && sessions.afterWin.winrate - sessions.afterLoss.winrate >= 8) {
    const drop = r1(sessions.afterWin.winrate - sessions.afterLoss.winrate);
    scoredFocus.push({
      score: 77 + drop * 1.2,
      item: {
        key: 'tilt',
        title: 'Просадка при мгновенном рематче после поражения',
        metric: `${sessions.afterLoss.winrate.toFixed(0)}% vs ${sessions.afterWin.winrate.toFixed(0)}%`,
        tone: drop >= 13 ? 'high' : 'med',
        detail: `После победы в той же сессии ты выигрываешь ${sessions.afterWin.winrate.toFixed(0)}%, а сразу после поражения — ${sessions.afterLoss.winrate.toFixed(0)}% (−${drop.toFixed(0)}%).`,
        advice: 'После тяжёлого поражения делай паузу 10–15 минут или стоп на день после 2 поражений подряд.',
      },
    });
    targets.push({ label: 'Правило анти-тильта', current: `${sessions.afterLoss.winrate.toFixed(0)}% после L`, target: 'пауза после 2L' });
  } else if (sessions.fatigue.matches >= 8 && sessions.fresh.matches >= 10 && sessions.fresh.winrate - sessions.fatigue.winrate >= 8) {
    const drop = r1(sessions.fresh.winrate - sessions.fatigue.winrate);
    scoredFocus.push({
      score: 74 + drop * 1.1,
      item: {
        key: 'fatigue',
        title: 'Усталость в длинных сессиях',
        metric: `${sessions.fatigue.winrate.toFixed(0)}% с 4-й игры`,
        tone: drop >= 13 ? 'high' : 'med',
        detail: `В первых двух матчах сессии винрейт ${sessions.fresh.winrate.toFixed(0)}%, а с 4-й игры подряд падает до ${sessions.fatigue.winrate.toFixed(0)}% (макс. марафон — ${sessions.maxInSession} игр).`,
        advice: 'Дели игру на блоки по 3 матча с коротким перерывом — сохранишь свежую концентрацию и аим.',
      },
    });
    targets.push({ label: 'Длина сессии', current: `макс. ${sessions.maxInSession} игр`, target: 'блоки по 2–3 игры' });
  }

  if (input.accuracyPct !== null && input.accuracyPct < 37) {
    scoredFocus.push({
      score: 72 + (37 - input.accuracyPct) * 1.5,
      item: {
        key: 'low-aim',
        title: 'Есть запас по точности стрельбы',
        metric: `${input.accuracyPct.toFixed(1)}% точн.`,
        tone: 'med',
        detail: 'Недобранные попадания снижают давление на линии и оставляют цели на лоу-ХП после прокастов.',
        advice: '5 минут разминки в полигоне на трекинге перед первой игрой заметно стабилизируют первые 10 минут.',
      },
    });
    targets.push({ label: 'Точность', current: `${input.accuracyPct.toFixed(1)}%`, target: `${Math.min(50, Math.round(input.accuracyPct + 4))}%+` });
  }

  const spmRow = winLoss.rows[2];
  if (spmRow && spmRow.winVal - spmRow.lossVal >= 190 && targets.length < 4) {
    targets.push({
      label: 'Фарм при отставании',
      current: `${spmRow.lossText} душ/м`,
      target: `${Math.round((spmRow.lossVal + 90) / 10) * 10}+ душ/м`,
    });
  }

  const strengths = scoredStrengths.sort((a, b) => b.score - a.score).slice(0, 3).map((x) => x.item);
  const focusAreas = scoredFocus.sort((a, b) => b.score - a.score).slice(0, 4).map((x) => x.item);
  const actionPlan = targets.slice(0, 4);

  if (strengths.length === 0) {
    strengths.push({
      key: 'base',
      title: `Профиль «${input.archetype}»`,
      metric: `${input.winrate.toFixed(1)}% WR`,
      tone: 'good',
      detail: 'Показатели распределены ровно без критических провалов — проще всего расти через сужение пула до 2–3 героев.',
    });
  }

  const topStr = strengths[0]?.title.toLowerCase() ?? 'ровный темп';
  const topFix = focusAreas[0]?.title.toLowerCase();
  const trendNote =
    input.recent20Matches >= 10 && input.recent20Delta !== null && Math.abs(input.recent20Delta) >= 4
      ? input.recent20Delta > 0
        ? ` За последние ${input.recent20Matches} матчей виден рост (+${input.recent20Delta.toFixed(1)}% к винрейту).`
        : ` За последние ${input.recent20Matches} матчей форма просела (${input.recent20Delta.toFixed(1)}% к среднему).`
      : '';
  const summary = topFix
    ? `Главный плюс — ${topStr}; самый быстрый резерв винрейта сейчас — ${topFix}.${trendNote}`
    : `Главный плюс — ${topStr}; явных критических утечек по доступным метрикам не найдено.${trendNote}`;

  return {
    summary,
    sampleSize,
    confidence,
    winLoss,
    sessions,
    strengths,
    focusAreas,
    heroAdvice: { climb, review, test },
    actionPlan,
  };
}

export const COACH_STYLE = `
.coach-panel {
  margin-top: 0.95rem;
  border: 1px solid rgba(184, 217, 78, 0.28);
  background: linear-gradient(150deg, rgba(184, 217, 78, 0.065), rgba(8, 13, 24, 0.86) 36%, rgba(10, 16, 30, 0.84));
}
.coach-head-txt { min-width: 0; }
.coach-summary { margin: 0.34rem 0 0; font-size: 0.84rem; color: rgba(246, 243, 235, 0.84); max-width: 74ch; }
.coach-grid {
  display: grid; grid-template-columns: 1fr 1.48fr; gap: 1rem; padding: 1.05rem 1.18rem;
}
.coach-col { display: grid; gap: 0.9rem; align-content: start; }
.coach-sub-title {
  margin: 0 0 0.5rem; font-family: var(--mono); font-size: 0.58rem;
  letter-spacing: 0.16em; text-transform: uppercase; color: var(--faint);
  display: flex; align-items: center; justify-content: space-between; gap: 0.5rem;
}
.wl-list { display: grid; gap: 0.56rem; }
.wl-row { padding: 0.52rem 0.68rem; border-radius: 12px; background: rgba(255,255,255,0.03); border: 1px solid rgba(255,255,255,0.06); }
.wl-top { display: flex; justify-content: space-between; align-items: baseline; gap: 0.5rem; font-size: 0.74rem; margin-bottom: 0.3rem; }
.wl-top span { color: var(--muted); }
.wl-nums { font-family: var(--mono); font-size: 0.68rem; display: inline-flex; gap: 0.42rem; align-items: baseline; }
.wl-nums b.w { color: var(--win); }
.wl-nums b.l { color: var(--loss); }
.wl-nums em { font-style: normal; font-size: 0.59rem; color: var(--faint); }
.wl-bars { display: grid; gap: 3px; }
.wl-bars i { display: block; height: 4px; border-radius: 999px; }
.wl-bars i.w { background: linear-gradient(90deg, rgba(155,224,90,0.45), #9be05a); }
.wl-bars i.l { background: linear-gradient(90deg, rgba(239,108,102,0.45), #ef6c66); }

.sess-grid { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 0.48rem; }
.sess-box { padding: 0.58rem 0.7rem; border-radius: 12px; background: rgba(255,255,255,0.03); border: 1px solid rgba(255,255,255,0.06); }
.sess-box span { display: block; font-family: var(--mono); font-size: 0.55rem; letter-spacing: 0.08em; text-transform: uppercase; color: var(--faint); }
.sess-box b { display: block; margin-top: 0.16rem; font-family: var(--display); font-size: 0.96rem; }
.sess-box small { display: block; font-family: var(--mono); font-size: 0.58rem; color: var(--muted); }

.pool-rec { display: grid; gap: 0.46rem; }
.pool-group { display: flex; align-items: center; gap: 0.4rem; flex-wrap: wrap; }
.pool-lbl { font-family: var(--mono); font-size: 0.56rem; letter-spacing: 0.08em; text-transform: uppercase; color: var(--faint); min-width: 96px; }
.pool-chip {
  display: inline-flex; align-items: center; gap: 0.34rem;
  padding: 0.24rem 0.62rem; border-radius: 999px; font-family: var(--mono); font-size: 0.61rem;
  border: 1px solid var(--line); background: rgba(255,255,255,0.04); transition: transform 0.16s, border-color 0.16s;
}
.pool-chip:hover { transform: translateY(-1px); }
.pool-chip.climb { border-color: rgba(155, 224, 90, 0.48); color: #ccf296; background: rgba(155, 224, 90, 0.1); }
.pool-chip.review { border-color: rgba(239, 108, 102, 0.48); color: #ffc2be; background: rgba(239, 108, 102, 0.1); }
.pool-chip.test { border-color: rgba(110, 224, 196, 0.48); color: #aef3e2; background: rgba(110, 224, 196, 0.1); }

.ins-list { display: grid; gap: 0.55rem; }
.ins-card {
  padding: 0.72rem 0.9rem; border-radius: 14px;
  background: rgba(255, 255, 255, 0.032);
  border: 1px solid rgba(255, 255, 255, 0.07);
  border-left: 3px solid var(--ic, var(--accent));
}
.ins-card.good { --ic: #9be05a; }
.ins-card.high { --ic: #ef6c66; }
.ins-card.med { --ic: #f5a623; }
.ins-top { display: flex; align-items: center; justify-content: space-between; gap: 0.6rem; flex-wrap: wrap; }
.ins-top b { font-size: 0.83rem; font-weight: 600; color: var(--ink); }
.ins-tags { display: inline-flex; align-items: center; gap: 0.36rem; }
.ins-metric {
  padding: 0.14rem 0.48rem; border-radius: 999px; font-family: var(--mono); font-size: 0.59rem; font-weight: 600;
  color: var(--ic); background: color-mix(in srgb, var(--ic) 14%, transparent);
  border: 1px solid color-mix(in srgb, var(--ic) 38%, transparent);
}
.ins-prio { font-family: var(--mono); font-size: 0.53rem; letter-spacing: 0.1em; text-transform: uppercase; color: var(--faint); }
.ins-card p { margin: 0.3rem 0 0; font-size: 0.77rem; line-height: 1.48; color: var(--muted); }
.ins-tip {
  margin-top: 0.42rem; padding: 0.4rem 0.6rem; border-radius: 9px;
  background: rgba(184, 217, 78, 0.07); border: 1px solid rgba(184, 217, 78, 0.18);
  font-size: 0.75rem; line-height: 1.45; color: #ebf2d2;
}

.plan-bar {
  display: grid; grid-template-columns: repeat(auto-fit, minmax(185px, 1fr)); gap: 0.6rem;
  padding: 0.85rem 1.18rem 1.05rem; border-top: 1px solid var(--line);
  background: rgba(4, 7, 15, 0.42);
}
.plan-item { padding: 0.58rem 0.78rem; border-radius: 12px; border: 1px solid var(--line); background: rgba(255,255,255,0.025); }
.plan-item span { display: block; font-family: var(--mono); font-size: 0.55rem; letter-spacing: 0.12em; text-transform: uppercase; color: var(--faint); }
.plan-item b { display: block; margin-top: 0.2rem; font-family: var(--mono); font-size: 0.74rem; color: var(--accent); font-weight: 600; }
.plan-item b small { color: var(--muted); font-weight: 400; }

@media (max-width: 1020px) {
  .coach-grid { grid-template-columns: 1fr; }
}
`;

export function renderDeadlockCoachSection(coach: DeadlockCoachReport): string {
  const confLabel =
    coach.confidence === 'high'
      ? `высокая точность · ${coach.sampleSize} игр`
      : coach.confidence === 'med'
        ? `средняя выборка · ${coach.sampleSize} игр`
        : `мало игр · ${coach.sampleSize}`;

  const wlHtml =
    coach.winLoss.rows.length > 0
      ? `<div>
          <p class="coach-sub-title"><span>Победы vs поражения</span><span>${coach.winLoss.wins}W · ${coach.winLoss.losses}L</span></p>
          <div class="wl-list">${coach.winLoss.rows
            .map((row) => {
              const peak = Math.max(row.winVal, row.lossVal, 0.01);
              const wp = Math.max(8, Math.round((row.winVal / peak) * 100));
              const lp = Math.max(8, Math.round((row.lossVal / peak) * 100));
              return `<div class="wl-row">
                <div class="wl-top">
                  <span>${escape(row.label)}</span>
                  <span class="wl-nums"><b class="w">${escape(row.winText)}</b> / <b class="l">${escape(row.lossText)}</b> <em>(${escape(row.deltaText)})</em></span>
                </div>
                <div class="wl-bars"><i class="w" style="width:${wp}%"></i><i class="l" style="width:${lp}%"></i></div>
              </div>`;
            })
            .join('')}</div>
        </div>`
      : '';

  const sessTiles = [coach.sessions.afterWin, coach.sessions.afterLoss, coach.sessions.fresh, coach.sessions.fatigue];
  const sessHtml =
    coach.sessions.count > 0
      ? `<div>
          <p class="coach-sub-title"><span>Сессии и тильт</span><span>${coach.sessions.count} сес. · макс. ${coach.sessions.maxInSession} подряд</span></p>
          <div class="sess-grid">${sessTiles
            .map((s) => {
              const tone = s.matches >= 4 ? wrTone(s.winrate) : 'var(--muted)';
              return `<div class="sess-box">
                <span>${escape(s.label)}</span>
                <b style="color:${tone}">${s.matches > 0 ? `${s.winrate.toFixed(0)}%` : '—'}</b>
                <small>${s.matches > 0 ? `${s.wins}–${s.losses} (${s.matches} игр)` : 'нет данных'}</small>
              </div>`;
            })
            .join('')}</div>
        </div>`
      : '';

  const chipList = (picks: readonly DeadlockCoachHeroPick[], cls: string): string =>
    picks
      .map(
        (h) =>
          `<button type="button" class="pool-chip ${cls}" data-hero-id="${h.heroId}" data-hero-name="${escape(h.name)}" title="Показать матчи на ${escape(h.name)}">${escape(h.name)} · ${h.winrate.toFixed(0)}% (${h.matches})</button>`,
      )
      .join('');

  const hasPoolRec = coach.heroAdvice.climb.length > 0 || coach.heroAdvice.review.length > 0 || coach.heroAdvice.test.length > 0;
  const poolRecHtml = hasPoolRec
    ? `<div>
        <p class="coach-sub-title"><span>Стратегия пула</span><span>клик → фильтр</span></p>
        <div class="pool-rec">
          ${coach.heroAdvice.climb.length ? `<div class="pool-group"><span class="pool-lbl">Пушить ранг</span>${chipList(coach.heroAdvice.climb, 'climb')}</div>` : ''}
          ${coach.heroAdvice.review.length ? `<div class="pool-group"><span class="pool-lbl">Разобрать</span>${chipList(coach.heroAdvice.review, 'review')}</div>` : ''}
          ${coach.heroAdvice.test.length ? `<div class="pool-group"><span class="pool-lbl">Проверить</span>${chipList(coach.heroAdvice.test, 'test')}</div>` : ''}
        </div>
      </div>`
    : '';

  const renderCard = (item: DeadlockCoachInsight): string => {
    const prio = item.tone === 'high' ? '<span class="ins-prio">приоритет</span>' : item.tone === 'med' ? '<span class="ins-prio">средний</span>' : '';
    return `<article class="ins-card ${item.tone}">
      <div class="ins-top">
        <b>${escape(item.title)}</b>
        <span class="ins-tags">${prio}<span class="ins-metric">${escape(item.metric)}</span></span>
      </div>
      <p>${escape(item.detail)}</p>
      ${item.advice ? `<div class="ins-tip"><b>Совет →</b> ${escape(item.advice)}</div>` : ''}
    </article>`;
  };

  const planHtml =
    coach.actionPlan.length > 0
      ? `<div class="plan-bar" aria-label="Цели на следующие 5 матчей">
          ${coach.actionPlan
            .map(
              (t) => `<div class="plan-item">
                <span>Цель · ${escape(t.label)}</span>
                <b><small>${escape(t.current)} → </small>${escape(t.target)}</b>
              </div>`,
            )
            .join('')}
        </div>`
      : '';

  return `<section class="panel coach-panel" id="dlCoachSec" aria-label="Разбор стиля игры и советы">
  <div class="panel-head">
    <div class="coach-head-txt">
      <h2>Разбор тренера · на что обратить внимание</h2>
      <p class="coach-summary">${escape(coach.summary)}</p>
    </div>
    <span class="ph-sub">${escape(confLabel)}</span>
  </div>
  ${
    coach.sampleSize > 0
      ? `<div class="coach-grid">
          <div class="coach-col">${wlHtml}${sessHtml}${poolRecHtml}</div>
          <div class="coach-col">
            ${coach.strengths.length ? `<div><p class="coach-sub-title"><span>Сильные стороны</span><span>держать темп</span></p><div class="ins-list">${coach.strengths.map(renderCard).join('')}</div></div>` : ''}
            ${coach.focusAreas.length ? `<div><p class="coach-sub-title"><span>Зоны роста и советы</span><span>где теряется WR</span></p><div class="ins-list">${coach.focusAreas.map(renderCard).join('')}</div></div>` : '<div class="empty-mini">Явных слабых зон не выявлено — поддерживай стабильный пул героев.</div>'}
          </div>
        </div>${planHtml}`
      : '<div class="empty-mini">После первых проиндексированных матчей здесь появится персональный разбор.</div>'
  }
</section>`;
}
