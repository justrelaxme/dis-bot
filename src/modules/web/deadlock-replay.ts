import { DEFAULT_DEADLOCK_MAP, type DeadlockMatchDetail } from './deadlock-meta.js';
import { renderDeadlockExtraShell } from './deadlock-pages-extra.js';
import { escape } from './render.js';

export type ReplaySide = 'amber' | 'sapphire';
export type ReplayDeathGrade = 'good' | 'trade' | 'mistake' | 'feed';
export type ReplayEpisodeKind = 'mistake' | 'highlight' | 'objective' | 'swing';

export interface ReplayPlayer {
  slot: number;
  accountId: number;
  name: string;
  heroId: number;
  heroName: string;
  side: ReplaySide;
  kills: number;
  deaths: number;
  assists: number;
  netWorth: number;
  level: number;
}

export interface ReplayToken {
  s: number;
  x: number;
  y: number;
  hp: number;
  mhp: number;
  a: number;
  nw: number;
  un: number;
  lv: number;
}

export interface ReplayFrame {
  t: number;
  tick: number;
  p: ReplayToken[];
}

export interface ReplayDeath {
  sec: number;
  tick: number;
  label: string;
  victimSlot: number;
  victimName: string;
  victimHero: string;
  victimSide: ReplaySide;
  killerSlot: number | null;
  killerName: string;
  killerHero: string;
  dx: number | null;
  dy: number | null;
  kx: number | null;
  ky: number | null;
  ttkSec: number | null;
  unspentSouls: number | null;
  nearestAllyDist: number | null;
  readyAbilities: string[];
  grade: ReplayDeathGrade;
  reason: string;
}

export interface ReplayLeadPoint {
  sec: number;
  label: string;
  lead: number;
}

export interface ReplayEpisode {
  id: string;
  kind: ReplayEpisodeKind;
  severity: number;
  startSec: number;
  pauseSec: number;
  endSec: number;
  tick: number;
  timeLabel: string;
  demoCommand: string;
  title: string;
  detail: string;
  advice: string;
  focusSlot: number | null;
  pos: { x: number; y: number } | null;
}

export interface ReplaySummary {
  coachRating: number;
  grade: 'S' | 'A' | 'B' | 'C' | 'D';
  focusSlot: number | null;
  deathsGraded: { good: number; trade: number; mistake: number; feed: number };
  topLeak: string;
  avgUnspentOnDeath: number | null;
  isolatedDeaths: number;
  totalFrames: number;
}

export interface ReplayFilm {
  schemaVersion: 1;
  source: 'metadata' | 'dem';
  matchId: number;
  durationSec: number;
  tickRate: number;
  stepSec: number;
  mapRadius: number;
  mapImageUrl: string;
  winner: ReplaySide | null;
  players: ReplayPlayer[];
  frames: ReplayFrame[];
  deaths: ReplayDeath[];
  timeline: ReplayLeadPoint[];
  episodes: ReplayEpisode[];
  summary: ReplaySummary;
}

export interface DeadlockMatchSalts {
  matchId: number;
  metadataSalt: number | null;
  replaySalt: number | null;
  demoUrl: string | null;
}

const TICK_RATE = 64;

function fmtTime(sec: number): string {
  const s = Math.max(0, Math.round(sec));
  return `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;
}

function fmtCompact(v: number): string {
  const abs = Math.abs(v);
  if (abs >= 1000) return `${(v / 1000).toFixed(1)}k`;
  return String(Math.round(v));
}

function toGotoTick(sec: number, preRollSec: number): number {
  return Math.max(0, Math.round((sec - preRollSec) * TICK_RATE));
}

function gradeFromScore(score: number): 'S' | 'A' | 'B' | 'C' | 'D' {
  if (score >= 88) return 'S';
  if (score >= 76) return 'A';
  if (score >= 62) return 'B';
  if (score >= 46) return 'C';
  return 'D';
}

/**
 * Детерминированно собирает режиссёрский 2D-фильм по метаданным матча:
 * оценивает каждую смерть, находит ключевые стычки, Мид-Босса и свинги душ.
 */
export function buildMetadataReplayFilm(
  match: DeadlockMatchDetail,
  focusAccountId?: number | null,
): ReplayFilm {
  const allPlayers = [...match.amber, ...match.sapphire];
  const players: ReplayPlayer[] = allPlayers.map((p) => ({
    slot: p.slot,
    accountId: p.accountId,
    name: p.name,
    heroId: p.heroId,
    heroName: p.heroName,
    side: p.side,
    kills: p.kills,
    deaths: p.deaths,
    assists: p.assists,
    netWorth: p.netWorth,
    level: p.level,
  }));

  const focusPlayer = focusAccountId
    ? players.find((p) => p.accountId === focusAccountId) ?? players[0] ?? null
    : players[0] ?? null;
  const focusSlot = focusPlayer?.slot ?? null;
  const durationSec = Math.max(60, Math.round(match.durationSec));
  const sortedRawDeaths = [...match.deathEvents].sort((a, b) => a.sec - b.sec);

  const lastDeathByVictim = new Map<number, number>();
  const killerCountsByVictim = new Map<string, number>();
  const deathsGraded = { good: 0, trade: 0, mistake: 0, feed: 0 };
  const episodes: ReplayEpisode[] = [];
  let earlyDeaths = 0;
  let burstDeaths = 0;
  let loopDeaths = 0;

  const deaths: ReplayDeath[] = sortedRawDeaths.map((d, idx) => {
    const prevSec = lastDeathByVictim.get(d.victimSlot);
    lastDeathByVictim.set(d.victimSlot, d.sec);
    const nemKey = d.killerSlot !== null ? `${d.victimSlot}:${d.killerSlot}` : '';
    const nemCount = nemKey ? (killerCountsByVictim.get(nemKey) ?? 0) + 1 : 0;
    if (nemKey) killerCountsByVictim.set(nemKey, nemCount);

    const traded = sortedRawDeaths.some(
      (other, j) =>
        j !== idx &&
        other.victimSide !== d.victimSide &&
        Math.abs(other.sec - d.sec) <= 8 &&
        (d.killerSlot === other.victimSlot || Math.abs(other.sec - d.sec) <= 4.5),
    );
    const isBurst = d.ttkSec !== null && d.ttkSec > 0 && d.ttkSec <= 2.6;
    const isEarly = d.sec < 540;
    const isLoop = prevSec !== undefined && d.sec - prevSec - Math.max(0, d.respawnSec) <= 55;
    const isNemesis = nemCount >= 3;
    const isFocus = focusSlot === null || d.victimSlot === focusSlot;

    let grade: ReplayDeathGrade = 'good';
    let reason = 'Смерть в равной драке';
    let advice = 'Проверь вход команды и позиционирование перед фокусом врага.';
    let severity = 1;

    if (traded && !isLoop && !isNemesis) {
      grade = 'trade';
      reason = 'Размен в окне 8с';
      advice = 'Темповый размен — следи, чтобы пачка крипов не сгорела под стражем.';
      severity = 1;
    } else if ((isLoop && isBurst) || isNemesis) {
      grade = 'feed';
      reason = isNemesis
        ? `${nemCount}-я смерть от ${d.killerHero ?? d.killerName}`
        : `Быстрый повтор после респавна (TTK ${d.ttkSec?.toFixed(1)}s)`;
      advice = isNemesis
        ? `Купи защитный слот против ${d.killerHero ?? 'этого героя'} и не выходи с ним 1v1.`
        : 'Не беги сразу в ту же линию после возрождения — сними безопасный фарм и дождись кулдаунов.';
      severity = 3;
    } else if (isLoop) {
      grade = 'mistake';
      reason = 'Повторная смерть сразу после респавна';
      advice = 'После смерти смени темп: запушь ближайшую волну или сгруппируйся с тиммейтом.';
      severity = 2;
    } else if (isBurst) {
      grade = 'mistake';
      reason = `Мгновенный фокус · TTK ${d.ttkSec?.toFixed(1)}s`;
      advice = 'Смерть за 2.6с и быстрее — ранний выход без обзора или нехватка защитного слота.';
      severity = 2;
    } else if (isEarly) {
      grade = 'mistake';
      reason = 'Ранняя смерть на лайне (< 9:00)';
      advice = 'Береги рывки для отката к стражу и контролируй хелсбар до разменного дайва.';
      severity = 2;
    }

    if (isFocus) {
      deathsGraded[grade] += 1;
      if (isEarly) earlyDeaths += 1;
      if (isBurst) burstDeaths += 1;
      if (isLoop) loopDeaths += 1;
    }

    const pos = d.dx !== null && d.dy !== null ? { x: Math.round(d.dx), y: Math.round(d.dy) } : null;
    if (severity >= 2 && (isFocus || grade === 'feed')) {
      const gotoTick = toGotoTick(d.sec, 6);
      episodes.push({
        id: `m-${idx}`,
        kind: 'mistake',
        severity: severity + (isFocus ? 2 : 0),
        startSec: Math.max(0, d.sec - 8),
        pauseSec: d.sec,
        endSec: Math.min(durationSec, d.sec + 4),
        tick: gotoTick,
        timeLabel: d.label || fmtTime(d.sec),
        demoCommand: `demo_gototick ${gotoTick}`,
        title: `${grade === 'feed' ? 'Крит. ошибка' : 'Ошибка'} · ${d.victimHero}`,
        detail: `${d.killerHero ?? d.killerName} → ${d.victimHero} · ${reason}`,
        advice,
        focusSlot: d.victimSlot,
        pos,
      });
    }

    return {
      sec: Math.round(d.sec * 10) / 10,
      tick: Math.round(d.sec * TICK_RATE),
      label: d.label || fmtTime(d.sec),
      victimSlot: d.victimSlot,
      victimName: d.victimName,
      victimHero: d.victimHero,
      victimSide: d.victimSide,
      killerSlot: d.killerSlot,
      killerName: d.killerName,
      killerHero: d.killerHero ?? d.killerName,
      dx: d.dx !== null ? Math.round(d.dx) : null,
      dy: d.dy !== null ? Math.round(d.dy) : null,
      kx: d.kx !== null ? Math.round(d.kx) : null,
      ky: d.ky !== null ? Math.round(d.ky) : null,
      ttkSec: d.ttkSec !== null ? Math.round(d.ttkSec * 10) / 10 : null,
      unspentSouls: null,
      nearestAllyDist: null,
      readyAbilities: [],
      grade,
      reason,
    };
  });

  // Мульти-киллы одного героя (2+ фрага в окне 14с)
  const killsByKiller = new Map<number, ReplayDeath[]>();
  for (const d of deaths) {
    if (d.killerSlot === null) continue;
    const list = killsByKiller.get(d.killerSlot) ?? [];
    list.push(d);
    killsByKiller.set(d.killerSlot, list);
  }
  for (const [kSlot, list] of killsByKiller.entries()) {
    let i = 0;
    while (i < list.length) {
      let j = i + 1;
      while (j < list.length && list[j]!.sec - list[i]!.sec <= 14) j += 1;
      const streak = j - i;
      if (streak >= 2) {
        const last = list[j - 1]!;
        const isFocusKiller = focusSlot !== null && kSlot === focusSlot;
        const gotoTick = toGotoTick(list[i]!.sec, 5);
        episodes.push({
          id: `mk-${kSlot}-${i}`,
          kind: 'highlight',
          severity: Math.min(5, streak + (isFocusKiller ? 2 : 0)),
          startSec: Math.max(0, list[i]!.sec - 6),
          pauseSec: last.sec,
          endSec: Math.min(durationSec, last.sec + 4),
          tick: gotoTick,
          timeLabel: last.label,
          demoCommand: `demo_gototick ${gotoTick}`,
          title: `${streak}× серия · ${last.killerHero}`,
          detail: `${last.killerName} забрал ${streak} целей за ${Math.max(1, Math.round(last.sec - list[i]!.sec))}с`,
          advice: isFocusKiller
            ? 'Сильный отрезок — запомни тайминг входа и конвертируй такие фраги в обджективы.'
            : 'Оцени позицию керри врага и чем команда могла сбить его серию.',
          focusSlot: kSlot,
          pos: last.dx !== null && last.dy !== null ? { x: last.dx, y: last.dy } : null,
        });
        i = j;
      } else {
        i += 1;
      }
    }
  }

  // Кластеры тимфайтов (3+ смертей в окне 16с)
  let tfIdx = 0;
  while (tfIdx < deaths.length) {
    let endIdx = tfIdx + 1;
    while (endIdx < deaths.length && deaths[endIdx]!.sec - deaths[tfIdx]!.sec <= 16) endIdx += 1;
    const count = endIdx - tfIdx;
    if (count >= 3) {
      const slice = deaths.slice(tfIdx, endIdx);
      const mid = slice[Math.floor(count / 2)]!;
      const ambLost = slice.filter((d) => d.victimSide === 'amber').length;
      const sapLost = count - ambLost;
      const pts = slice.filter((d) => d.dx !== null && d.dy !== null);
      const pos = pts.length
        ? {
            x: Math.round(pts.reduce((acc, p) => acc + (p.dx ?? 0), 0) / pts.length),
            y: Math.round(pts.reduce((acc, p) => acc + (p.dy ?? 0), 0) / pts.length),
          }
        : null;
      const gotoTick = toGotoTick(slice[0]!.sec, 6);
      episodes.push({
        id: `tf-${tfIdx}`,
        kind: 'highlight',
        severity: Math.min(5, count),
        startSec: Math.max(0, slice[0]!.sec - 7),
        pauseSec: mid.sec,
        endSec: Math.min(durationSec, slice[count - 1]!.sec + 4),
        tick: gotoTick,
        timeLabel: mid.label,
        demoCommand: `demo_gototick ${gotoTick}`,
        title: `Тимфайт · ${count} смертей`,
        detail: `Amber −${ambLost} / Sapphire −${sapLost} за ${Math.max(1, Math.round(slice[count - 1]!.sec - slice[0]!.sec))}с`,
        advice: 'Ключевая драка отрезка — проверь, кто упал первым и с какой стороны зашёл инициатор.',
        focusSlot: mid.victimSlot,
        pos,
      });
      tfIdx = endIdx;
    } else {
      tfIdx += 1;
    }
  }

  // Мид-Боссы
  match.midBosses.forEach((mb, i) => {
    const gotoTick = toGotoTick(mb.sec, 10);
    const sideLabel = mb.side === 'amber' ? 'Amber Hand' : mb.side === 'sapphire' ? 'Sapphire Flame' : 'Неизвестно';
    episodes.push({
      id: `mb-${i}`,
      kind: 'objective',
      severity: 5,
      startSec: Math.max(0, mb.sec - 10),
      pauseSec: mb.sec,
      endSec: Math.min(durationSec, mb.sec + 5),
      tick: gotoTick,
      timeLabel: mb.label || fmtTime(mb.sec),
      demoCommand: `demo_gototick ${gotoTick}`,
      title: `Мид-Босс · ${sideLabel}`,
      detail: `Реювенатор забран на ${mb.label || fmtTime(mb.sec)}`,
      advice: 'Сверь расстановку волн за 20с до босса и готовность контролей на пике кристалла.',
      focusSlot: null,
      pos: { x: 0, y: 0 },
    });
  });

  // Резкие свинги по душам (>= 3500 между соседними точками графика)
  const timeline: ReplayLeadPoint[] = match.timeline.map((p) => ({
    sec: p.sec,
    label: p.label,
    lead: Math.round(p.lead),
  }));
  let bestSwings: { idx: number; delta: number; sec: number; label: string }[] = [];
  for (let i = 1; i < timeline.length; i += 1) {
    const delta = timeline[i]!.lead - timeline[i - 1]!.lead;
    if (Math.abs(delta) >= 3500) {
      bestSwings.push({ idx: i, delta, sec: timeline[i]!.sec, label: timeline[i]!.label });
    }
  }
  bestSwings = bestSwings.sort((a, b) => Math.abs(b.delta) - Math.abs(a.delta)).slice(0, 2);
  for (const sw of bestSwings) {
    const who = sw.delta > 0 ? 'Amber Hand' : 'Sapphire Flame';
    const gotoTick = toGotoTick(sw.sec, 12);
    episodes.push({
      id: `sw-${sw.idx}`,
      kind: 'swing',
      severity: Math.abs(sw.delta) >= 6500 ? 4 : 3,
      startSec: Math.max(0, sw.sec - 12),
      pauseSec: sw.sec,
      endSec: Math.min(durationSec, sw.sec + 4),
      tick: gotoTick,
      timeLabel: sw.label,
      demoCommand: `demo_gototick ${gotoTick}`,
      title: `Свинг ${who} +${fmtCompact(Math.abs(sw.delta))}`,
      detail: `Перевес сместился на ${sw.delta > 0 ? '+' : '−'}${fmtCompact(Math.abs(sw.delta))} душ к ${sw.label}`,
      advice: 'Разбери отрезок до этой минуты — здесь решился темп экономики на следующую фазу.',
      focusSlot: null,
      pos: { x: 0, y: 0 },
    });
  }

  // Дедупликация близких эпизодов одного типа (внутри 10с)
  const prioritized = [...episodes].sort((a, b) => b.severity - a.severity || a.pauseSec - b.pauseSec);
  const picked: ReplayEpisode[] = [];
  for (const ep of prioritized) {
    const duplicate = picked.some((p) => p.kind === ep.kind && Math.abs(p.pauseSec - ep.pauseSec) < 10);
    if (!duplicate) picked.push(ep);
    if (picked.length >= 10) break;
  }
  picked.sort((a, b) => a.pauseSec - b.pauseSec);

  const rawScore = 88 - deathsGraded.feed * 16 - deathsGraded.mistake * 8 + deathsGraded.trade * 3 + (focusPlayer && match.winner === focusPlayer.side ? 5 : 0);
  const coachRating = Math.max(18, Math.min(99, rawScore));

  let topLeak = 'Ровный матч без критических провалов по таймингам смертей.';
  if (loopDeaths >= 2) {
    topLeak = `Повторы после респавна (${loopDeaths}×): делай паузу на безопасный фарм перед новым файтом.`;
  } else if (burstDeaths >= 2) {
    topLeak = `Быстрые фокусы (${burstDeaths}× с TTK ≤ 2.6с): не заходи первым без вижена и сейв-слота.`;
  } else if (earlyDeaths >= 2) {
    topLeak = `Тяжёлый лайн (${earlyDeaths} ранние смерти до 9:00): играй ближе к стражу и экономь стамину.`;
  } else if (deathsGraded.mistake + deathsGraded.feed > 0) {
    topLeak = `Убери ${deathsGraded.mistake + deathsGraded.feed} необязательных смертей — это сразу поднимет темп душ.`;
  }

  return {
    schemaVersion: 1,
    source: 'metadata',
    matchId: match.matchId,
    durationSec,
    tickRate: TICK_RATE,
    stepSec: 1,
    mapRadius: match.mapRadius || DEFAULT_DEADLOCK_MAP.radius,
    mapImageUrl: match.mapImageUrl ?? DEFAULT_DEADLOCK_MAP.imageUrl ?? '',
    winner: match.winner,
    players,
    frames: [],
    deaths,
    timeline,
    episodes: picked,
    summary: {
      coachRating,
      grade: gradeFromScore(coachRating),
      focusSlot,
      deathsGraded,
      topLeak,
      avgUnspentOnDeath: null,
      isolatedDeaths: 0,
      totalFrames: 0,
    },
  };
}

const REPLAY_STYLE = `
[hidden] { display: none !important; }
.rp-head { display: flex; align-items: flex-end; justify-content: space-between; gap: 0.9rem; flex-wrap: wrap; margin-bottom: 0.9rem; }
.rp-head h1 { margin: 0.15rem 0 0; font-size: clamp(1.25rem, 2.4vw, 1.85rem); }
.rp-badges { display: flex; align-items: center; gap: 0.45rem; flex-wrap: wrap; }
.rp-mode-pill { display: inline-flex; align-items: center; gap: 0.35rem; padding: 0.28rem 0.7rem; border-radius: 999px; font-family: var(--mono); font-size: 0.62rem; letter-spacing: 0.06em; border: 1px solid var(--line-hi); background: rgba(94,178,255,0.12); color: #8ec9ff; }
.rp-mode-pill.dem { background: rgba(200,255,46,0.16); border-color: rgba(200,255,46,0.55); color: #c8ff2e; }
.rp-kpis { display: grid; grid-template-columns: repeat(auto-fit, minmax(170px, 1fr)); gap: 0.65rem; margin-bottom: 0.95rem; }
.rp-kpi { padding: 0.72rem 0.92rem; border-radius: 14px; border: 1px solid var(--line); background: var(--card); }
.rp-kpi span { display: block; font-family: var(--mono); font-size: 0.54rem; letter-spacing: 0.12em; text-transform: uppercase; color: var(--faint); }
.rp-kpi b { display: block; margin-top: 0.16rem; font-family: var(--display); font-size: 1.08rem; }
.rp-kpi small { display: block; margin-top: 0.1rem; font-family: var(--mono); font-size: 0.58rem; color: var(--muted); }
.rp-grid { display: grid; grid-template-columns: minmax(0, 1.25fr) minmax(300px, 0.75fr); gap: 1rem; align-items: start; }
@media (max-width: 980px) { .rp-grid { grid-template-columns: 1fr; } }
.rp-theater { border-radius: 18px; border: 1px solid var(--line-hi); background: var(--card); overflow: hidden; }
.rp-stage-wrap { position: relative; aspect-ratio: 1 / 1; max-height: 640px; width: 100%; margin: 0 auto; background: radial-gradient(circle at 50% 50%, #10192b, #050912); overflow: hidden; }
.rp-stage-wrap canvas { width: 100%; height: 100%; display: block; }
.rp-hud-top { position: absolute; left: 12px; right: 12px; top: 12px; display: flex; justify-content: space-between; align-items: center; gap: 0.5rem; pointer-events: none; z-index: 3; }
.rp-clock { padding: 0.28rem 0.64rem; border-radius: 999px; background: rgba(4,7,15,0.84); border: 1px solid rgba(255,255,255,0.16); font-family: var(--mono); font-size: 0.72rem; color: var(--ink); backdrop-filter: blur(8px); }
.rp-dir-tag { padding: 0.26rem 0.62rem; border-radius: 999px; background: rgba(200,255,46,0.18); border: 1px solid rgba(200,255,46,0.55); font-family: var(--mono); font-size: 0.58rem; letter-spacing: 0.1em; text-transform: uppercase; color: #d7ff68; }
.rp-callout { position: absolute; left: 14px; right: 14px; bottom: 14px; z-index: 4; padding: 0.82rem 0.96rem; border-radius: 14px; background: rgba(6,10,20,0.92); border: 1px solid rgba(255,255,255,0.2); backdrop-filter: blur(12px); box-shadow: 0 14px 36px rgba(0,0,0,0.55); transition: opacity 0.22s ease, transform 0.22s ease; }
.rp-callout.k-mistake { border-color: rgba(239,108,102,0.72); }
.rp-callout.k-highlight { border-color: rgba(110,224,196,0.72); }
.rp-callout.k-objective { border-color: rgba(245,166,35,0.78); }
.rp-callout.k-swing { border-color: rgba(94,178,255,0.72); }
.rp-co-row { display: flex; align-items: center; justify-content: space-between; gap: 0.5rem; flex-wrap: wrap; }
.rp-co-title { font-family: var(--display); font-size: 0.88rem; color: var(--ink); }
.rp-co-detail { margin-top: 0.22rem; font-size: 0.78rem; color: #d6e0f0; }
.rp-co-advice { margin-top: 0.28rem; font-family: var(--mono); font-size: 0.62rem; color: var(--accent); }
.rp-hold-track { margin-top: 0.5rem; height: 3px; border-radius: 999px; background: rgba(255,255,255,0.12); overflow: hidden; }
.rp-hold-fill { height: 100%; width: 0%; background: var(--accent); transition: width 0.06s linear; }
.rp-controls { padding: 0.85rem 1rem 0.95rem; border-top: 1px solid var(--line); display: grid; gap: 0.68rem; background: rgba(4,7,15,0.72); }
.rp-scrub-wrap { position: relative; padding: 8px 0 4px; }
.rp-pins { position: relative; height: 14px; margin-bottom: 4px; }
.rp-pin { position: absolute; top: 1px; width: 10px; height: 10px; border-radius: 50%; transform: translateX(-50%); border: 1.5px solid #050912; cursor: pointer; padding: 0; }
.rp-pin.k-mistake { background: #ef6c66; }
.rp-pin.k-highlight { background: #6ee0c4; }
.rp-pin.k-objective { background: #f5a623; }
.rp-pin.k-swing { background: #5eb2ff; }
.rp-pin.active { transform: translateX(-50%) scale(1.45); box-shadow: 0 0 0 3px rgba(255,255,255,0.22); }
.rp-range { width: 100%; accent-color: var(--accent); cursor: pointer; margin: 0; }
.rp-lead-mini { width: 100%; height: 28px; display: block; margin-top: 2px; border-radius: 6px; background: rgba(255,255,255,0.03); }
.rp-bar { display: flex; align-items: center; justify-content: space-between; gap: 0.5rem; flex-wrap: wrap; }
.rp-btns { display: flex; align-items: center; gap: 0.38rem; flex-wrap: wrap; }
.rp-btn { padding: 0.38rem 0.72rem; border-radius: 10px; border: 1px solid var(--line-hi); background: rgba(255,255,255,0.05); color: var(--ink); font-family: var(--mono); font-size: 0.64rem; cursor: pointer; transition: background 0.14s, border-color 0.14s; }
.rp-btn:hover { background: rgba(255,255,255,0.11); }
.rp-btn.primary { background: rgba(200,255,46,0.2); border-color: rgba(200,255,46,0.65); color: #d8ff66; font-weight: 600; }
.rp-btn.on { background: rgba(94,178,255,0.2); border-color: rgba(94,178,255,0.65); color: #9cd0ff; }
.rp-side { display: grid; gap: 0.85rem; min-width: 0; }
.rp-card { border-radius: 16px; border: 1px solid var(--line); background: var(--card); overflow: hidden; }
.rp-card-head { padding: 0.72rem 0.92rem; border-bottom: 1px solid var(--line); display: flex; align-items: center; justify-content: space-between; gap: 0.5rem; flex-wrap: wrap; }
.rp-card-head h2 { margin: 0; font-size: 0.84rem; }
.rp-filters { display: flex; gap: 0.28rem; flex-wrap: wrap; padding: 0.58rem 0.82rem; border-bottom: 1px solid rgba(255,255,255,0.05); }
.rp-flt { padding: 0.22rem 0.52rem; border-radius: 999px; border: 1px solid var(--line); background: transparent; color: var(--muted); font-family: var(--mono); font-size: 0.56rem; cursor: pointer; }
.rp-flt.on { border-color: var(--accent); color: var(--accent); background: rgba(200,255,46,0.1); }
.rp-list { display: grid; gap: 0.36rem; padding: 0.68rem 0.78rem; max-height: 410px; overflow-y: auto; }
.rp-ep { text-align: left; width: 100%; padding: 0.56rem 0.68rem; border-radius: 11px; border: 1px solid rgba(255,255,255,0.07); background: rgba(255,255,255,0.025); color: var(--ink); cursor: pointer; border-left: 3px solid var(--muted); transition: background 0.14s, border-color 0.14s; }
.rp-ep:hover { background: rgba(255,255,255,0.06); }
.rp-ep.active { background: rgba(200,255,46,0.09); border-color: rgba(200,255,46,0.45); border-left-color: var(--accent); }
.rp-ep.k-mistake { border-left-color: #ef6c66; }
.rp-ep.k-highlight { border-left-color: #6ee0c4; }
.rp-ep.k-objective { border-left-color: #f5a623; }
.rp-ep.k-swing { border-left-color: #5eb2ff; }
.rp-ep-top { display: flex; justify-content: space-between; gap: 0.4rem; font-family: var(--mono); font-size: 0.58rem; color: var(--muted); }
.rp-ep-top b { color: var(--ink); font-family: var(--display); font-size: 0.7rem; font-weight: 600; }
.rp-ep-sub { margin-top: 0.18rem; font-size: 0.71rem; color: #c7d3e6; line-height: 1.32; }
.rp-drop { padding: 0.78rem 0.9rem; display: grid; gap: 0.5rem; }
.rp-dropzone { border: 1.5px dashed rgba(200,255,46,0.42); border-radius: 12px; padding: 0.78rem; text-align: center; background: rgba(200,255,46,0.04); cursor: pointer; transition: background 0.15s, border-color 0.15s; }
.rp-dropzone.over { background: rgba(200,255,46,0.14); border-color: #c8ff2e; }
.rp-dropzone strong { display: block; font-size: 0.76rem; color: var(--ink); }
.rp-dropzone small { display: block; margin-top: 0.18rem; font-family: var(--mono); font-size: 0.56rem; color: var(--muted); }
.rp-cmd { display: flex; align-items: center; justify-content: space-between; gap: 0.45rem; padding: 0.42rem 0.62rem; border-radius: 9px; background: rgba(3,6,14,0.88); border: 1px solid var(--line); font-family: var(--mono); font-size: 0.56rem; color: #c6d4ea; overflow-x: auto; }
.rp-cmd code { white-space: nowrap; }
.rp-roster { display: grid; gap: 0.24rem; padding: 0.58rem 0.78rem; font-family: var(--mono); font-size: 0.58rem; max-height: 220px; overflow-y: auto; }
.rp-prow { display: flex; align-items: center; justify-content: space-between; gap: 0.4rem; padding: 0.24rem 0.42rem; border-radius: 7px; }
.rp-prow.dead { opacity: 0.42; }
.rp-prow.focus { background: rgba(200,255,46,0.12); }
.rp-dot { display: inline-block; width: 7px; height: 7px; border-radius: 50%; margin-right: 5px; }
.rp-leak { padding: 0.58rem 0.85rem; border-radius: 12px; border: 1px solid rgba(200,255,46,0.28); background: rgba(200,255,46,0.06); font-size: 0.77rem; color: #e7f4bf; margin-bottom: 0.9rem; }
.rp-status { font-family: var(--mono); font-size: 0.58rem; color: #8ec9ff; }
.rp-status.err { color: #ff8e89; }
`;

export const REPLAY_CLIENT_SCRIPT = String.raw`(function () {
  var dataEl = document.getElementById('dlReplayData');
  var canvas = document.getElementById('rpCanvas');
  if (!dataEl || !canvas) return;
  var ctx = canvas.getContext('2d');
  if (!ctx) return;

  var film;
  try {
    film = JSON.parse(dataEl.textContent || '{}');
  } catch (_) {
    return;
  }

  var els = {
    clock: document.getElementById('rpClock'),
    dirTag: document.getElementById('rpDirTag'),
    modePill: document.getElementById('rpModePill'),
    callout: document.getElementById('rpCallout'),
    coTitle: document.getElementById('rpCoTitle'),
    coDetail: document.getElementById('rpCoDetail'),
    coAdvice: document.getElementById('rpCoAdvice'),
    coCopy: document.getElementById('rpCoCopy'),
    holdTrack: document.getElementById('rpHoldTrack'),
    holdFill: document.getElementById('rpHoldFill'),
    pins: document.getElementById('rpPins'),
    scrub: document.getElementById('rpScrub'),
    leadMini: document.getElementById('rpLeadMini'),
    btnDir: document.getElementById('rpBtnDir'),
    btnPlay: document.getElementById('rpBtnPlay'),
    btnPrev: document.getElementById('rpBtnPrev'),
    btnNext: document.getElementById('rpBtnNext'),
    list: document.getElementById('rpList'),
    epCount: document.getElementById('rpEpCount'),
    roster: document.getElementById('rpRoster'),
    dropzone: document.getElementById('rpDropzone'),
    fileInput: document.getElementById('rpFileInput'),
    status: document.getElementById('rpStatus'),
    focusSel: document.getElementById('rpFocusSel'),
    copyCli: document.getElementById('rpCopyCli'),
    cliCode: document.getElementById('rpCliCode'),
    kpiScore: document.getElementById('rpKpiScore'),
    kpiDeaths: document.getElementById('rpKpiDeaths'),
    kpiFrames: document.getElementById('rpKpiFrames'),
    kpiSource: document.getElementById('rpKpiSource'),
    leakBox: document.getElementById('rpLeakBox')
  };

  var HOLD_SEC = 2.6;
  var state = {
    t: 0,
    playing: true,
    director: false,
    speed: 1,
    filter: 'all',
    epIndex: -1,
    holdLeft: 0,
    heldEpId: null,
    lastTs: 0,
    lastRosterSec: -1,
    playerMap: {},
    mapImg: null,
    mapReady: false
  };

  function fmtTime(sec) {
    var s = Math.max(0, Math.round(sec));
    var m = Math.floor(s / 60);
    var r = s % 60;
    return (m < 10 ? '0' : '') + m + ':' + (r < 10 ? '0' : '') + r;
  }

  function clearEl(node) {
    while (node && node.firstChild) node.removeChild(node.firstChild);
  }

  function copyText(text, btn) {
    if (!text) return;
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(function () {
        if (!btn) return;
        var prev = btn.textContent;
        btn.textContent = 'Скопировано ✓';
        setTimeout(function () { btn.textContent = prev; }, 1200);
      }).catch(function () {});
    }
  }

  function loadMapImage(url) {
    state.mapReady = false;
    if (!url) return;
    var img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = function () { state.mapImg = img; state.mapReady = true; };
    img.onerror = function () { state.mapReady = false; };
    img.src = url;
  }

  function filteredEpisodes() {
    var eps = Array.isArray(film.episodes) ? film.episodes : [];
    if (state.filter === 'all') return eps;
    return eps.filter(function (e) { return e.kind === state.filter; });
  }

  function indexPlayers() {
    state.playerMap = {};
    (film.players || []).forEach(function (p) { state.playerMap[p.slot] = p; });
  }

  function worldToCanvas(x, y, size) {
    var r = film.mapRadius > 100 ? film.mapRadius : 10752;
    var nx = (x + r) / (2 * r);
    var ny = (r - y) / (2 * r);
    return [nx * size, ny * size];
  }

  function drawLeadMini() {
    var c = els.leadMini;
    if (!c) return;
    var dpr = window.devicePixelRatio || 1;
    var w = Math.max(120, c.clientWidth || 400);
    var h = 28;
    if (c.width !== w * dpr || c.height !== h * dpr) {
      c.width = w * dpr;
      c.height = h * dpr;
    }
    var g = c.getContext('2d');
    if (!g) return;
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    g.clearRect(0, 0, w, h);
    g.strokeStyle = 'rgba(255,255,255,0.12)';
    g.beginPath();
    g.moveTo(0, h / 2);
    g.lineTo(w, h / 2);
    g.stroke();

    var tl = film.timeline || [];
    var dur = Math.max(1, film.durationSec || 60);
    if (tl.length >= 2) {
      var maxAbs = 2000;
      tl.forEach(function (p) { if (Math.abs(p.lead) > maxAbs) maxAbs = Math.abs(p.lead); });
      g.lineWidth = 1.6;
      for (var i = 1; i < tl.length; i++) {
        var x1 = (tl[i - 1].sec / dur) * w;
        var y1 = h / 2 - (tl[i - 1].lead / maxAbs) * (h * 0.42);
        var x2 = (tl[i].sec / dur) * w;
        var y2 = h / 2 - (tl[i].lead / maxAbs) * (h * 0.42);
        g.strokeStyle = (tl[i].lead + tl[i - 1].lead) >= 0 ? '#f5a623' : '#5eb2ff';
        g.beginPath();
        g.moveTo(x1, y1);
        g.lineTo(x2, y2);
        g.stroke();
      }
    }
    var cx = (state.t / dur) * w;
    g.strokeStyle = '#c8ff2e';
    g.lineWidth = 1.5;
    g.beginPath();
    g.moveTo(cx, 0);
    g.lineTo(cx, h);
    g.stroke();
  }

  function updateHeaderMetrics() {
    var isDem = film.source === 'dem' && Array.isArray(film.frames) && film.frames.length > 1;
    if (els.modePill) {
      els.modePill.textContent = isDem
        ? '● FULL .DEM · ' + film.frames.length + ' кадров'
        : '◈ METADATA DIRECTOR';
      els.modePill.className = 'rp-mode-pill' + (isDem ? ' dem' : '');
    }
    var sum = film.summary || {};
    var dg = sum.deathsGraded || { good: 0, trade: 0, mistake: 0, feed: 0 };
    if (els.kpiScore) els.kpiScore.textContent = (sum.coachRating || 0) + ' / 100 · ' + (sum.grade || '—');
    if (els.kpiDeaths) els.kpiDeaths.textContent = dg.mistake + ' ош. · ' + dg.feed + ' фид · ' + dg.trade + ' разм.';
    if (els.kpiFrames) {
      els.kpiFrames.textContent = isDem
        ? film.frames.length + ' кадров (' + (film.stepSec || 1) + 'с)'
        : (film.deaths ? film.deaths.length : 0) + ' смертей';
    }
    if (els.kpiSource) {
      els.kpiSource.textContent = isDem
        ? (sum.avgUnspentOnDeath != null ? 'Ср. кэш: ' + sum.avgUnspentOnDeath : '12 героев в движении')
        : 'Загрузи .json для траекторий';
    }
    if (els.leakBox) els.leakBox.textContent = 'Главный лик: ' + (sum.topLeak || '—');
    if (els.scrub) {
      els.scrub.max = String(Math.max(1, film.durationSec || 60));
    }
  }

  function renderPinsAndList() {
    var eps = filteredEpisodes();
    var dur = Math.max(1, film.durationSec || 60);
    clearEl(els.pins);
    clearEl(els.list);
    if (els.epCount) els.epCount.textContent = eps.length + ' клип.';

    if (eps.length === 0) {
      var empty = document.createElement('div');
      empty.className = 'rp-status';
      empty.textContent = 'По этому фильтру эпизодов нет.';
      if (els.list) els.list.appendChild(empty);
      return;
    }

    eps.forEach(function (ep, idx) {
      if (els.pins) {
        var pin = document.createElement('button');
        pin.type = 'button';
        pin.className = 'rp-pin k-' + ep.kind + (idx === state.epIndex ? ' active' : '');
        pin.style.left = Math.max(1, Math.min(99, (ep.pauseSec / dur) * 100)) + '%';
        pin.title = ep.timeLabel + ' · ' + ep.title;
        pin.addEventListener('click', function () { jumpToEpisode(idx, true); });
        els.pins.appendChild(pin);
      }

      if (els.list) {
        var btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'rp-ep k-' + ep.kind + (idx === state.epIndex ? ' active' : '');
        var top = document.createElement('div');
        top.className = 'rp-ep-top';
        var title = document.createElement('b');
        title.textContent = ep.title;
        var tm = document.createElement('span');
        tm.textContent = ep.timeLabel;
        top.appendChild(title);
        top.appendChild(tm);
        var sub = document.createElement('div');
        sub.className = 'rp-ep-sub';
        sub.textContent = ep.detail;
        btn.appendChild(top);
        btn.appendChild(sub);
        btn.addEventListener('click', function () { jumpToEpisode(idx, true); });
        els.list.appendChild(btn);
      }
    });
  }

  function showCallout(ep, holdRatio) {
    if (!els.callout) return;
    if (!ep) {
      els.callout.hidden = true;
      return;
    }
    els.callout.hidden = false;
    els.callout.className = 'rp-callout k-' + ep.kind;
    if (els.coTitle) els.coTitle.textContent = ep.timeLabel + ' · ' + ep.title;
    if (els.coDetail) els.coDetail.textContent = ep.detail;
    if (els.coAdvice) els.coAdvice.textContent = 'Совет: ' + ep.advice;
    if (els.coCopy) {
      els.coCopy.textContent = ep.demoCommand;
      els.coCopy.setAttribute('data-cmd', ep.demoCommand);
    }
    if (els.holdTrack && els.holdFill) {
      els.holdTrack.hidden = !(holdRatio > 0);
      els.holdFill.style.width = Math.round(holdRatio * 100) + '%';
    }
  }

  function syncButtons() {
    if (els.btnDir) {
      els.btnDir.className = 'rp-btn' + (state.director ? ' primary' : '');
      els.btnDir.textContent = state.director ? '❚❚ Авто-разбор' : '▶ Авто-разбор';
    }
    if (els.btnPlay) {
      els.btnPlay.textContent = state.playing ? 'Пауза' : 'Играть';
      els.btnPlay.className = 'rp-btn' + (!state.director && state.playing ? ' on' : '');
    }
    if (els.dirTag) {
      var eps = filteredEpisodes();
      if (state.director && state.epIndex >= 0 && eps[state.epIndex]) {
        els.dirTag.hidden = false;
        els.dirTag.textContent = 'КЛИП ' + (state.epIndex + 1) + ' / ' + eps.length + (state.holdLeft > 0 ? ' · СТОП-КАДР' : '');
      } else {
        els.dirTag.hidden = true;
      }
    }
  }

  function jumpToEpisode(idx, enableDirector) {
    var eps = filteredEpisodes();
    if (!eps.length) return;
    var clamped = ((idx % eps.length) + eps.length) % eps.length;
    var ep = eps[clamped];
    state.epIndex = clamped;
    state.t = ep.startSec;
    state.holdLeft = 0;
    state.heldEpId = null;
    state.playing = true;
    state.director = Boolean(enableDirector);
    if (state.speed > 2 && state.director) setSpeed(1);
    renderPinsAndList();
    syncButtons();
    showCallout(ep, 0);
  }

  function setSpeed(sp) {
    state.speed = sp;
    document.querySelectorAll('[data-rspeed]').forEach(function (b) {
      var v = parseFloat(b.getAttribute('data-rspeed') || '1');
      b.className = 'rp-btn' + (v === sp ? ' on' : '');
    });
  }

  function sampleFrame(t) {
    var frames = film.frames;
    if (!Array.isArray(frames) || frames.length === 0) return null;
    if (t <= frames[0].t) return frames[0].p;
    var last = frames[frames.length - 1];
    if (t >= last.t) return last.p;
    var lo = 0;
    var hi = frames.length - 1;
    while (lo + 1 < hi) {
      var mid = (lo + hi) >> 1;
      if (frames[mid].t <= t) lo = mid; else hi = mid;
    }
    var f0 = frames[lo];
    var f1 = frames[hi];
    var span = Math.max(0.001, f1.t - f0.t);
    var alpha = Math.max(0, Math.min(1, (t - f0.t) / span));
    var map1 = {};
    f1.p.forEach(function (tok) { map1[tok.s] = tok; });
    return f0.p.map(function (a) {
      var b = map1[a.s];
      if (!b) return a;
      var teleport = Math.abs(b.x - a.x) > 3200 || Math.abs(b.y - a.y) > 3200;
      return {
        s: a.s,
        x: teleport ? b.x : a.x + (b.x - a.x) * alpha,
        y: teleport ? b.y : a.y + (b.y - a.y) * alpha,
        hp: Math.round(a.hp + (b.hp - a.hp) * alpha),
        mhp: b.mhp || a.mhp || 1,
        a: b.a,
        nw: Math.round(a.nw + (b.nw - a.nw) * alpha),
        un: Math.round(a.un + (b.un - a.un) * alpha),
        lv: b.lv
      };
    });
  }

  function renderRoster(tokens) {
    if (!els.roster) return;
    clearEl(els.roster);
    var focusSlot = film.summary ? film.summary.focusSlot : null;
    var bySlot = {};
    if (tokens) tokens.forEach(function (tk) { bySlot[tk.s] = tk; });
    (film.players || []).forEach(function (p) {
      var tk = bySlot[p.slot];
      var row = document.createElement('div');
      row.className = 'rp-prow' + (tk && !tk.a ? ' dead' : '') + (focusSlot === p.slot ? ' focus' : '');
      var left = document.createElement('span');
      var dot = document.createElement('span');
      dot.className = 'rp-dot';
      dot.style.background = p.side === 'amber' ? '#f5a623' : '#5eb2ff';
      left.appendChild(dot);
      left.appendChild(document.createTextNode(p.heroName + ' · ' + p.name));
      var right = document.createElement('span');
      if (tk) {
        right.textContent = (tk.a ? tk.hp + ' HP' : 'DEAD') + ' · ' + (tk.nw / 1000).toFixed(1) + 'k' + (tk.un >= 2000 ? ' ($' + (tk.un / 1000).toFixed(1) + 'k)' : '');
        if (tk.un >= 2200) right.style.color = '#f5a623';
      } else {
        right.textContent = p.kills + '/' + p.deaths + '/' + p.assists + ' · ' + (p.netWorth / 1000).toFixed(1) + 'k';
      }
      row.appendChild(left);
      row.appendChild(right);
      els.roster.appendChild(row);
    });
  }

  function drawArrow(x1, y1, x2, y2, color, alpha, width) {
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.strokeStyle = color;
    ctx.fillStyle = color;
    ctx.lineWidth = width;
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(x2, y2);
    ctx.stroke();
    var ang = Math.atan2(y2 - y1, x2 - x1);
    var hl = 8;
    ctx.beginPath();
    ctx.moveTo(x2, y2);
    ctx.lineTo(x2 - hl * Math.cos(ang - 0.42), y2 - hl * Math.sin(ang - 0.42));
    ctx.lineTo(x2 - hl * Math.cos(ang + 0.42), y2 - hl * Math.sin(ang + 0.42));
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  function drawFrame() {
    var dpr = window.devicePixelRatio || 1;
    var size = Math.max(260, Math.min(canvas.clientWidth || 560, canvas.clientHeight || 560));
    if (canvas.width !== Math.round(size * dpr) || canvas.height !== Math.round(size * dpr)) {
      canvas.width = Math.round(size * dpr);
      canvas.height = Math.round(size * dpr);
    }
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, size, size);

    // Background minimap or tactical grid
    if (state.mapReady && state.mapImg) {
      ctx.save();
      ctx.globalAlpha = 0.72;
      ctx.drawImage(state.mapImg, 0, 0, size, size);
      ctx.restore();
      ctx.fillStyle = 'rgba(4,8,16,0.34)';
      ctx.fillRect(0, 0, size, size);
    } else {
      ctx.fillStyle = '#070c17';
      ctx.fillRect(0, 0, size, size);
      ctx.strokeStyle = 'rgba(255,255,255,0.06)';
      ctx.lineWidth = 1;
      for (var g = 1; g < 8; g++) {
        var pos = (size * g) / 8;
        ctx.beginPath(); ctx.moveTo(pos, 0); ctx.lineTo(pos, size); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(0, pos); ctx.lineTo(size, pos); ctx.stroke();
      }
    }

    var focusSlot = film.summary ? film.summary.focusSlot : null;
    var isDem = Array.isArray(film.frames) && film.frames.length > 1;
    var tokens = isDem ? sampleFrame(state.t) : null;

    // Fading trails for .dem trajectories (last 5s)
    if (isDem && tokens) {
      var trailSteps = [4.5, 3.0, 1.5, 0];
      var samples = trailSteps.map(function (dt) { return sampleFrame(Math.max(0, state.t - dt)); });
      tokens.forEach(function (tk) {
        if (!tk.a) return;
        var pl = state.playerMap[tk.s];
        var col = pl && pl.side === 'amber' ? '#f5a623' : '#5eb2ff';
        ctx.save();
        ctx.strokeStyle = col;
        ctx.lineWidth = tk.s === focusSlot ? 2.8 : 1.6;
        ctx.globalAlpha = tk.s === focusSlot ? 0.55 : 0.28;
        ctx.beginPath();
        var started = false;
        samples.forEach(function (smp) {
          if (!smp) return;
          var found = smp.find(function (z) { return z.s === tk.s && z.a; });
          if (!found) return;
          var pt = worldToCanvas(found.x, found.y, size);
          if (!started) { ctx.moveTo(pt[0], pt[1]); started = true; }
          else ctx.lineTo(pt[0], pt[1]);
        });
        ctx.stroke();
        ctx.restore();
      });
    }

    // Death vectors & shockwaves
    var deaths = film.deaths || [];
    for (var i = 0; i < deaths.length; i++) {
      var d = deaths[i];
      if (d.dx == null || d.dy == null) continue;
      var age = state.t - d.sec;
      if (age < 0) continue;
      var vp = worldToCanvas(d.dx, d.dy, size);

      if (!isDem && age > 18) {
        ctx.save();
        ctx.globalAlpha = d.victimSlot === focusSlot ? 0.42 : 0.16;
        ctx.fillStyle = d.victimSide === 'amber' ? '#f5a623' : '#5eb2ff';
        ctx.beginPath();
        ctx.arc(vp[0], vp[1], d.victimSlot === focusSlot ? 4.5 : 2.8, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
        continue;
      }

      var windowSec = isDem ? 10 : 18;
      if (age <= windowSec) {
        var fade = 1 - age / windowSec;
        var vecCol = d.grade === 'feed' || d.grade === 'mistake' ? '#ef6c66' : d.grade === 'trade' ? '#e8be5a' : '#6ee0c4';
        if (d.kx != null && d.ky != null) {
          var kp = worldToCanvas(d.kx, d.ky, size);
          var prog = Math.min(1, age / 0.55);
          drawArrow(kp[0], kp[1], kp[0] + (vp[0] - kp[0]) * prog, kp[1] + (vp[1] - kp[1]) * prog, vecCol, fade * 0.9, d.victimSlot === focusSlot ? 2.6 : 1.7);
          ctx.save();
          ctx.globalAlpha = fade * 0.85;
          ctx.fillStyle = d.victimSide === 'amber' ? '#5eb2ff' : '#f5a623';
          ctx.beginPath();
          ctx.arc(kp[0], kp[1], 4.2, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        }
        if (age <= 2.4) {
          ctx.save();
          ctx.globalAlpha = (1 - age / 2.4) * 0.85;
          ctx.strokeStyle = vecCol;
          ctx.lineWidth = 2.2;
          ctx.beginPath();
          ctx.arc(vp[0], vp[1], 6 + age * 14, 0, Math.PI * 2);
          ctx.stroke();
          ctx.restore();
        }
        ctx.save();
        ctx.globalAlpha = Math.max(0.25, fade);
        ctx.strokeStyle = '#ff6b6b';
        ctx.lineWidth = 2;
        var xr = 4.5;
        ctx.beginPath();
        ctx.moveTo(vp[0] - xr, vp[1] - xr); ctx.lineTo(vp[0] + xr, vp[1] + xr);
        ctx.moveTo(vp[0] + xr, vp[1] - xr); ctx.lineTo(vp[0] - xr, vp[1] + xr);
        ctx.stroke();
        if (age <= 6 || d.victimSlot === focusSlot) {
          ctx.font = '600 10px "JetBrains Mono", monospace';
          ctx.fillStyle = '#f4f7fc';
          ctx.fillText(d.victimHero, vp[0] + 7, vp[1] + 3);
        }
        ctx.restore();
      }
    }

    // Hero tokens (.dem mode)
    if (tokens) {
      tokens.forEach(function (tk) {
        var pl = state.playerMap[tk.s] || { heroName: 'P' + tk.s, side: 'amber' };
        var pt = worldToCanvas(tk.x, tk.y, size);
        var rad = tk.s === focusSlot ? 11.5 : 9;
        var col = pl.side === 'amber' ? '#f5a623' : '#5eb2ff';
        ctx.save();
        if (!tk.a) {
          ctx.globalAlpha = 0.35;
          ctx.strokeStyle = col;
          ctx.lineWidth = 1.6;
          ctx.beginPath();
          ctx.arc(pt[0], pt[1], 6, 0, Math.PI * 2);
          ctx.stroke();
          ctx.restore();
          return;
        }
        // Unspent souls warning halo
        if (tk.un >= 2200) {
          ctx.strokeStyle = 'rgba(245,166,35,0.8)';
          ctx.lineWidth = 2;
          ctx.setLineDash([3, 2]);
          ctx.beginPath();
          ctx.arc(pt[0], pt[1], rad + 4.5, 0, Math.PI * 2);
          ctx.stroke();
          ctx.setLineDash([]);
        }
        if (tk.s === focusSlot) {
          ctx.strokeStyle = '#c8ff2e';
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.arc(pt[0], pt[1], rad + 2.5, 0, Math.PI * 2);
          ctx.stroke();
        }
        ctx.fillStyle = 'rgba(7,12,24,0.92)';
        ctx.beginPath();
        ctx.arc(pt[0], pt[1], rad, 0, Math.PI * 2);
        ctx.fill();
        var hpPct = Math.max(0, Math.min(1, tk.hp / Math.max(1, tk.mhp)));
        ctx.strokeStyle = col;
        ctx.lineWidth = 2.6;
        ctx.beginPath();
        ctx.arc(pt[0], pt[1], rad, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * hpPct);
        ctx.stroke();
        ctx.fillStyle = '#f3f7ff';
        ctx.font = '700 8px "JetBrains Mono", monospace';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText((pl.heroName || 'P').slice(0, 3).toUpperCase(), pt[0], pt[1] + 0.5);
        ctx.restore();
      });
    }

    // Active episode spotlight vignette during pause window
    var eps = filteredEpisodes();
    var activeEp = state.epIndex >= 0 ? eps[state.epIndex] : null;
    if (activeEp && Math.abs(state.t - activeEp.pauseSec) <= (state.holdLeft > 0 ? 1.5 : 3.0) && activeEp.pos) {
      var sp = worldToCanvas(activeEp.pos.x, activeEp.pos.y, size);
      var grad = ctx.createRadialGradient(sp[0], sp[1], 24, sp[0], sp[1], size * 0.55);
      grad.addColorStop(0, 'rgba(0,0,0,0)');
      grad.addColorStop(1, state.holdLeft > 0 ? 'rgba(2,5,12,0.72)' : 'rgba(2,5,12,0.34)');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, size, size);
      var ringCol = activeEp.kind === 'mistake' ? '#ef6c66' : activeEp.kind === 'highlight' ? '#6ee0c4' : activeEp.kind === 'objective' ? '#f5a623' : '#5eb2ff';
      ctx.save();
      ctx.strokeStyle = ringCol;
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(sp[0], sp[1], 24 + Math.sin(performance.now() / 160) * 4, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    var secInt = Math.floor(state.t);
    if (secInt !== state.lastRosterSec) {
      state.lastRosterSec = secInt;
      renderRoster(tokens);
    }
    if (els.clock) {
      els.clock.textContent = fmtTime(state.t) + ' / ' + fmtTime(film.durationSec || 0) + ' · ' + state.speed + '×';
    }
    if (els.scrub) els.scrub.value = String(state.t);
    drawLeadMini();
  }

  function loop(ts) {
    var dt = state.lastTs ? Math.min(0.1, (ts - state.lastTs) / 1000) : 0;
    state.lastTs = ts;
    var dur = Math.max(1, film.durationSec || 60);
    var eps = filteredEpisodes();

    if (state.playing) {
      if (state.director && state.epIndex >= 0 && eps[state.epIndex]) {
        var ep = eps[state.epIndex];
        if (state.holdLeft > 0) {
          state.holdLeft = Math.max(0, state.holdLeft - dt);
          showCallout(ep, state.holdLeft / HOLD_SEC);
          syncButtons();
        } else {
          state.t += dt * state.speed;
          if (state.heldEpId !== ep.id && state.t >= ep.pauseSec) {
            state.t = ep.pauseSec;
            state.holdLeft = HOLD_SEC;
            state.heldEpId = ep.id;
            showCallout(ep, 1);
            syncButtons();
          } else if (state.t >= ep.endSec) {
            if (state.epIndex + 1 < eps.length) {
              jumpToEpisode(state.epIndex + 1, true);
            } else {
              state.director = false;
              state.playing = false;
              showCallout(ep, 0);
              syncButtons();
            }
          }
        }
      } else {
        state.t += dt * state.speed;
        if (state.t >= dur) {
          state.t = dur;
          state.playing = false;
          syncButtons();
        }
        var near = eps.findIndex(function (e) { return Math.abs(e.pauseSec - state.t) <= 3.5; });
        if (near !== -1) showCallout(eps[near], 0);
        else showCallout(null, 0);
      }
    }

    drawFrame();
    requestAnimationFrame(loop);
  }

  function loadFilm(nextFilm, label) {
    if (!nextFilm || nextFilm.schemaVersion !== 1 || !Array.isArray(nextFilm.players) || !Array.isArray(nextFilm.episodes)) {
      if (els.status) {
        els.status.textContent = 'Ошибка: нужен JSON от gigalock-replay.exe (schemaVersion: 1).';
        els.status.className = 'rp-status err';
      }
      return;
    }
    film = nextFilm;
    state.filter = 'all';
    state.epIndex = -1;
    state.holdLeft = 0;
    state.heldEpId = null;
    state.lastRosterSec = -1;
    indexPlayers();
    loadMapImage(film.mapImageUrl);
    updateHeaderMetrics();
    renderPinsAndList();
    if (els.status && label) {
      els.status.textContent = label;
      els.status.className = 'rp-status';
    }
    if (film.episodes.length > 0) {
      jumpToEpisode(0, true);
    } else {
      state.t = 0;
      state.director = false;
      state.playing = true;
      setSpeed(film.source === 'dem' ? 4 : 16);
      showCallout(null, 0);
      syncButtons();
    }
  }

  function readUploadedFile(file) {
    if (!file) return;
    var reader = new FileReader();
    reader.onload = function () {
      try {
        var parsed = JSON.parse(String(reader.result || ''));
        loadFilm(parsed, 'Загружено: ' + file.name + ' (' + (parsed.frames ? parsed.frames.length : 0) + ' кадров)');
      } catch (_) {
        if (els.status) {
          els.status.textContent = 'Не удалось разобрать JSON-файл.';
          els.status.className = 'rp-status err';
        }
      }
    };
    reader.readAsText(file);
  }

  if (els.btnDir) {
    els.btnDir.addEventListener('click', function () {
      if (state.director) {
        state.director = false;
        state.holdLeft = 0;
        syncButtons();
        return;
      }
      var eps = filteredEpisodes();
      if (eps.length > 0) jumpToEpisode(state.epIndex >= 0 ? state.epIndex : 0, true);
    });
  }
  if (els.btnPlay) {
    els.btnPlay.addEventListener('click', function () {
      state.director = false;
      state.holdLeft = 0;
      if (state.t >= (film.durationSec || 60)) state.t = 0;
      state.playing = !state.playing;
      syncButtons();
    });
  }
  if (els.btnPrev) els.btnPrev.addEventListener('click', function () { jumpToEpisode((state.epIndex <= 0 ? filteredEpisodes().length : state.epIndex) - 1, true); });
  if (els.btnNext) els.btnNext.addEventListener('click', function () { jumpToEpisode(state.epIndex + 1, true); });
  if (els.scrub) {
    els.scrub.addEventListener('input', function () {
      state.director = false;
      state.holdLeft = 0;
      state.t = parseFloat(els.scrub.value || '0');
      syncButtons();
    });
  }
  document.querySelectorAll('[data-rspeed]').forEach(function (b) {
    b.addEventListener('click', function () { setSpeed(parseFloat(b.getAttribute('data-rspeed') || '1')); });
  });
  document.querySelectorAll('[data-rflt]').forEach(function (b) {
    b.addEventListener('click', function () {
      state.filter = b.getAttribute('data-rflt') || 'all';
      document.querySelectorAll('[data-rflt]').forEach(function (x) { x.className = 'rp-flt' + (x === b ? ' on' : ''); });
      state.epIndex = -1;
      state.holdLeft = 0;
      renderPinsAndList();
      if (filteredEpisodes().length > 0) jumpToEpisode(0, state.director);
      else showCallout(null, 0);
    });
  });
  if (els.coCopy) {
    els.coCopy.addEventListener('click', function () { copyText(els.coCopy.getAttribute('data-cmd') || '', els.coCopy); });
  }
  if (els.copyCli && els.cliCode) {
    els.copyCli.addEventListener('click', function () { copyText(els.cliCode.textContent || '', els.copyCli); });
  }
  if (els.focusSel) {
    els.focusSel.addEventListener('change', function () {
      var val = els.focusSel.value;
      var url = new URL(window.location.href);
      if (val) url.searchParams.set('focus', val); else url.searchParams.delete('focus');
      window.location.href = url.toString();
    });
  }
  if (els.dropzone && els.fileInput) {
    els.dropzone.addEventListener('click', function () { els.fileInput.click(); });
    els.fileInput.addEventListener('change', function () {
      if (els.fileInput.files && els.fileInput.files[0]) readUploadedFile(els.fileInput.files[0]);
    });
    ['dragenter', 'dragover'].forEach(function (ev) {
      els.dropzone.addEventListener(ev, function (e) { e.preventDefault(); els.dropzone.classList.add('over'); });
    });
    ['dragleave', 'drop'].forEach(function (ev) {
      els.dropzone.addEventListener(ev, function (e) { e.preventDefault(); els.dropzone.classList.remove('over'); });
    });
    els.dropzone.addEventListener('drop', function (e) {
      if (e.dataTransfer && e.dataTransfer.files && e.dataTransfer.files[0]) readUploadedFile(e.dataTransfer.files[0]);
    });
  }

  document.addEventListener('keydown', function (e) {
    if (e.target && (e.target.tagName === 'INPUT' || e.target.tagName === 'SELECT' || e.target.tagName === 'TEXTAREA')) return;
    if (e.code === 'Space') { e.preventDefault(); if (els.btnPlay) els.btnPlay.click(); }
    else if (e.code === 'ArrowRight') { state.director = false; state.t = Math.min(film.durationSec || 60, state.t + 10); syncButtons(); }
    else if (e.code === 'ArrowLeft') { state.director = false; state.t = Math.max(0, state.t - 10); syncButtons(); }
    else if (e.key === 'n' || e.key === 'N') { jumpToEpisode(state.epIndex + 1, true); }
    else if (e.key === 'p' || e.key === 'P') { jumpToEpisode((state.epIndex <= 0 ? filteredEpisodes().length : state.epIndex) - 1, true); }
  });

  loadFilm(film, '');
  requestAnimationFrame(loop);
})();`;

export function renderDeadlockReplayPage(options: {
  matchId: number;
  match?: DeadlockMatchDetail | null;
  film?: ReplayFilm | null;
  focusAccountId?: number | null;
  salts?: DeadlockMatchSalts | null;
  error?: string | null;
  draftUrl?: string | null;
}): string {
  const m = options.match;
  const film = options.film;
  if (!m || !film) {
    const body = `<style>${REPLAY_STYLE}</style>
<p class="eyebrow">Deadlock · 2D Авто-разбор #${options.matchId}</p>
<h1>Реплей недоступен</h1>
<div class="notice">${escape(options.error ?? 'Метаданные матча не найдены в deadlock-api.com.')}</div>
<div style="margin-top:0.8rem"><a class="chip" href="/deadlock/match/${options.matchId}">← К матчу</a></div>`;
    return renderDeadlockExtraShell(`2D Авто-разбор #${options.matchId} — Deadlock`, 'match', body, options.draftUrl);
  }

  const focusQuery = options.focusAccountId ? `?focus=${options.focusAccountId}` : '';
  const allPlayers = [...m.amber, ...m.sapphire];
  const focusSlot = film.summary.focusSlot;
  const playerOptions = allPlayers
    .map(
      (p) =>
        `<option value="${p.accountId}"${p.slot === focusSlot ? ' selected' : ''}>${escape(`${p.name} (${p.heroName}) · ${p.side === 'amber' ? 'Amber' : 'Sapphire'}`)}</option>`,
    )
    .join('');

  const cliCmd = `gigalock-replay.exe --match ${m.matchId}${options.focusAccountId ? ` --focus ${options.focusAccountId}` : ''} -o match_${m.matchId}.json`;
  const saltsHint = options.salts?.demoUrl
    ? 'Файл .dem.bz2 доступен на сервере Valve — команда скачает и разберёт его в JSON.'
    : 'Valve уже мог удалить .dem.bz2 (обычно хранится ~14 дней), либо передай локальный .dem файл.';
  const filmJson = JSON.stringify(film).replaceAll('<', '\\u003c');

  const dg = film.summary.deathsGraded;
  const body = `<style>${REPLAY_STYLE}</style>
<div class="rp-head">
  <div>
    <p class="eyebrow">Deadlock · Режиссёрский 2D-разбор · Матч #${m.matchId} (${m.amberKills}:${m.sapphireKills})</p>
    <h1>Авто-показ ошибок и хайлайтов</h1>
  </div>
  <div class="rp-badges">
    <span id="rpModePill" class="rp-mode-pill">◈ METADATA DIRECTOR</span>
    <select id="rpFocusSel" class="map-sel" aria-label="Игрок в фокусе разбора">${playerOptions}</select>
    <a class="chip" href="/deadlock/match/${m.matchId}${focusQuery}">← Таблица матча</a>
  </div>
</div>

<div id="rpLeakBox" class="rp-leak">Главный лик: ${escape(film.summary.topLeak)}</div>

<section class="rp-kpis">
  <div class="rp-kpi"><span>Coach Rating</span><b id="rpKpiScore">${film.summary.coachRating} / 100 · ${film.summary.grade}</b><small>оценка дисциплины</small></div>
  <div class="rp-kpi"><span>Разбор смертей</span><b id="rpKpiDeaths">${dg.mistake} ош. · ${dg.feed} фид · ${dg.trade} разм.</b><small>норма: ${dg.good}</small></div>
  <div class="rp-kpi"><span>События</span><b id="rpKpiFrames">${film.deaths.length} смертей</b><small>клипов режиссёра: ${film.episodes.length}</small></div>
  <div class="rp-kpi"><span>Режим карты</span><b id="rpKpiSource">Загрузи .json</b><small>клиентский 2D-движок</small></div>
</section>

<div class="rp-grid">
  <section class="rp-theater">
    <div class="rp-stage-wrap">
      <canvas id="rpCanvas" aria-label="Интерактивная 2D-карта реплея Deadlock"></canvas>
      <div class="rp-hud-top">
        <span id="rpClock" class="rp-clock">00:00 / ${fmtTime(film.durationSec)}</span>
        <span id="rpDirTag" class="rp-dir-tag" hidden>КЛИП</span>
      </div>
      <div id="rpCallout" class="rp-callout" hidden>
        <div class="rp-co-row">
          <div id="rpCoTitle" class="rp-co-title"></div>
          <button id="rpCoCopy" type="button" class="rp-btn" title="Копировать команду для консоли Deadlock">demo_gototick 0</button>
        </div>
        <div id="rpCoDetail" class="rp-co-detail"></div>
        <div id="rpCoAdvice" class="rp-co-advice"></div>
        <div id="rpHoldTrack" class="rp-hold-track" hidden><div id="rpHoldFill" class="rp-hold-fill"></div></div>
      </div>
    </div>
    <div class="rp-controls">
      <div class="rp-scrub-wrap">
        <div id="rpPins" class="rp-pins"></div>
        <input id="rpScrub" class="rp-range" type="range" min="0" max="${film.durationSec}" step="0.2" value="0" aria-label="Шкала времени матча">
        <canvas id="rpLeadMini" class="rp-lead-mini" aria-hidden="true"></canvas>
      </div>
      <div class="rp-bar">
        <div class="rp-btns">
          <button id="rpBtnDir" type="button" class="rp-btn primary">❚❚ Авто-разбор</button>
          <button id="rpBtnPlay" type="button" class="rp-btn">Пауза</button>
          <button id="rpBtnPrev" type="button" class="rp-btn" title="Предыдущий клип (P)">⏮</button>
          <button id="rpBtnNext" type="button" class="rp-btn" title="Следующий клип (N)">⏭</button>
        </div>
        <div class="rp-btns">
          <button type="button" class="rp-btn" data-rspeed="0.5">0.5×</button>
          <button type="button" class="rp-btn on" data-rspeed="1">1×</button>
          <button type="button" class="rp-btn" data-rspeed="2">2×</button>
          <button type="button" class="rp-btn" data-rspeed="4">4×</button>
          <button type="button" class="rp-btn" data-rspeed="8">8×</button>
        </div>
      </div>
    </div>
  </section>

  <aside class="rp-side">
    <section class="rp-card">
      <div class="rp-card-head">
        <h2>Плейлист режиссёра</h2>
        <span id="rpEpCount" class="ph-sub">${film.episodes.length} клип.</span>
      </div>
      <div class="rp-filters">
        <button type="button" class="rp-flt on" data-rflt="all">Все</button>
        <button type="button" class="rp-flt" data-rflt="mistake">Ошибки</button>
        <button type="button" class="rp-flt" data-rflt="highlight">Хайлайты</button>
        <button type="button" class="rp-flt" data-rflt="objective">Объекты</button>
        <button type="button" class="rp-flt" data-rflt="swing">Свинги</button>
      </div>
      <div id="rpList" class="rp-list"></div>
    </section>

    <section class="rp-card">
      <div class="rp-card-head">
        <h2>Полные траектории из .dem</h2>
        <span class="ph-sub">локально в браузере</span>
      </div>
      <div class="rp-drop">
        <div id="rpDropzone" class="rp-dropzone" role="button" tabindex="0">
          <strong>Перетащи .json от gigalock-replay.exe</strong>
          <small>или кликни, чтобы выбрать файл · 12 героев, HP и непотраченные души</small>
        </div>
        <input id="rpFileInput" type="file" accept="application/json,.json" hidden>
        <div class="rp-cmd">
          <code id="rpCliCode">${escape(cliCmd)}</code>
          <button id="rpCopyCli" type="button" class="rp-btn">Копировать</button>
        </div>
        <div id="rpStatus" class="rp-status">${escape(saltsHint)}</div>
      </div>
    </section>

    <section class="rp-card">
      <div class="rp-card-head">
        <h2>Состав на кадре</h2>
        <span class="ph-sub">Space · ←/→ · N/P</span>
      </div>
      <div id="rpRoster" class="rp-roster"></div>
    </section>
  </aside>
</div>`;

  return renderDeadlockExtraShell(
    `2D Авто-разбор #${m.matchId} — Deadlock`,
    'match',
    body,
    options.draftUrl,
    `<script id="dlReplayData" type="application/json">${filmJson}</script><script>${REPLAY_CLIENT_SCRIPT}</script>`,
  );
}
