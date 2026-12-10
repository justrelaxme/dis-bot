import type { FastifyInstance } from 'fastify';
import type { Database } from '../../core/db/client.js';
import { SERVER_CREDIT } from './art.js';
import type { SwrCacheLike } from './deadlock-stats.js';
import { renderGenshinShell } from './genshin-pages.js';
import {
  createGenshinStatsService,
  loadGenshinClubCards,
  type GenshinCharacterBuild,
  type GenshinPlayerCard,
  type GenshinStatsService,
} from './genshin-stats.js';
import { escape } from './render.js';

export const KING_UID = '710633922';
export const KING_AVATAR_ID = 10000136;

export interface KingSubjectRow {
  uid: string;
  owner: string;
  isRetinue: boolean;
  avatarId: number;
  name: string;
  elementColor: string;
  elementLabel: string;
  iconUrl: string | null;
  level: number;
  cons: number;
  weaponName: string;
  totalCv: number;
  totalCvFull: number;
  critRate: number;
  critDmg: number;
  em: number;
  avgRvPct: number;
  buildScore: number;
  buildGrade: GenshinCharacterBuild['buildGrade'];
  sssCount: number;
  verdict: string;
  verdictTone: 'dust' | 'low' | 'mid' | 'close' | 'challenger';
}

export interface KingThroneData {
  owner: string;
  uid: string;
  ar: number;
  king: GenshinCharacterBuild;
  subjects: KingSubjectRow[];
  otherPlayerCount: number;
  kneels: number;
}

function fmtInt(v: number): string {
  return Math.round(v).toLocaleString('en-US').replaceAll(',', ' ');
}

function clip(text: string, max: number): string {
  const s = text.replace(/\s+/g, ' ').trim();
  return s.length <= max ? s : `${s.slice(0, Math.max(1, max - 1))}…`;
}

/** Ироничный RPG-титул строго по разрыву статов билда относительно трона. */
export function subjectVerdictForGap(fullCvGap: number): { label: string; tone: KingSubjectRow['verdictTone'] } {
  if (fullCvGap <= 0) return { label: 'Дерзкий претендент', tone: 'challenger' };
  if (fullCvGap < 45) return { label: 'Допущен к ковру', tone: 'close' };
  if (fullCvGap < 105) return { label: 'Оруженосец трона', tone: 'mid' };
  if (fullCvGap < 165) return { label: 'Ещё год в данжах', tone: 'low' };
  if (fullCvGap < 225) return { label: 'Статист массовки', tone: 'dust' };
  return { label: 'Пыль под сапогом', tone: 'dust' };
}

export function buildKingThroneData(options: {
  kingCard: GenshinPlayerCard;
  clubCards: readonly { userId: string; card: GenshinPlayerCard }[];
  kneels?: number;
}): KingThroneData | null {
  const { kingCard } = options;
  const king =
    kingCard.characters.find((c) => c.avatarId === KING_AVATAR_ID) ??
    kingCard.characters.find((c) => c.name.trim().toLowerCase() === 'митя') ??
    null;
  if (!king) return null;

  const seen = new Set<string>([`${kingCard.uid}:${king.avatarId}`]);
  const otherUids = new Set<string>();
  const subjects: KingSubjectRow[] = [];

  const pushCard = (card: GenshinPlayerCard) => {
    const isRetinue = card.uid === kingCard.uid;
    if (!isRetinue) otherUids.add(card.uid);
    for (const ch of card.characters) {
      const key = `${card.uid}:${ch.avatarId}`;
      if (seen.has(key)) continue;
      seen.add(key);
      const gap = king.totalCvFull - ch.totalCvFull;
      const verdict = subjectVerdictForGap(gap);
      subjects.push({
        uid: card.uid,
        owner: card.nickname,
        isRetinue,
        avatarId: ch.avatarId,
        name: ch.name,
        elementColor: ch.element.color,
        elementLabel: ch.element.label,
        iconUrl: ch.iconUrl,
        level: ch.level,
        cons: ch.constellationsUnlocked,
        weaponName: ch.weapon?.name ?? '—',
        totalCv: ch.totalCv,
        totalCvFull: ch.totalCvFull,
        critRate: ch.stats.critRate,
        critDmg: ch.stats.critDmg,
        em: ch.stats.em,
        avgRvPct: ch.avgRvPct,
        buildScore: ch.buildScore,
        buildGrade: ch.buildGrade,
        sssCount: ch.artifacts.filter((a) => a.grade === 'SSS').length,
        verdict: verdict.label,
        verdictTone: verdict.tone,
      });
    }
  };

  for (const entry of options.clubCards) pushCard(entry.card);
  pushCard(kingCard);

  subjects.sort((a, b) => b.totalCvFull - a.totalCvFull || b.totalCv - a.totalCv || b.avgRvPct - a.avgRvPct);

  return {
    owner: kingCard.nickname,
    uid: kingCard.uid,
    ar: kingCard.ar,
    king,
    subjects,
    otherPlayerCount: otherUids.size,
    kneels: Math.max(0, Math.trunc(options.kneels ?? 0)),
  };
}

const KING_STYLE = `
[hidden] { display: none !important; }
html, body {
  background:
    radial-gradient(68% 48% at 50% 0%, rgba(255, 210, 76, 0.24), transparent 62%),
    radial-gradient(52% 46% at 72% 16%, rgba(176, 108, 255, 0.28), transparent 64%),
    radial-gradient(46% 36% at 22% 18%, rgba(212, 160, 23, 0.16), transparent 62%),
    linear-gradient(180deg, #090512 0%, #050308 46%, #030407 100%) !important;
}
@keyframes kingHaloSpin { from { transform: translate(-50%, -50%) rotate(0deg); } to { transform: translate(-50%, -50%) rotate(360deg); } }
@keyframes kingFloat { 0%, 100% { transform: translateY(0); } 50% { transform: translateY(-7px); } }
@keyframes kingShimmer { 0% { background-position: 0% 50%; } 100% { background-position: 200% 50%; } }
@keyframes kingSpark {
  0% { opacity: 1; transform: translate(-50%, -50%) scale(0.7); }
  100% { opacity: 0; transform: translate(calc(-50% + var(--dx)), calc(-50% + var(--dy))) scale(1.35); }
}
@keyframes kingPulse {
  0% { box-shadow: 0 0 0 0 rgba(255, 220, 94, 0.65), 0 34px 120px rgba(0, 0, 0, 0.85); }
  100% { box-shadow: 0 0 0 28px rgba(255, 220, 94, 0), 0 34px 120px rgba(0, 0, 0, 0.85); }
}

.throne {
  position: relative; overflow: hidden; margin-top: 0.7rem;
  border-radius: 30px;
  border: 1.5px solid rgba(255, 220, 94, 0.56);
  background:
    radial-gradient(60% 70% at 74% 48%, rgba(188, 122, 255, 0.34), transparent 68%),
    radial-gradient(50% 55% at 74% 38%, rgba(255, 220, 94, 0.22), transparent 60%),
    linear-gradient(135deg, rgba(22, 14, 34, 0.94), rgba(8, 6, 14, 0.96) 58%, rgba(24, 17, 9, 0.94));
  box-shadow: 0 0 70px rgba(245, 196, 81, 0.14), 0 34px 120px rgba(0, 0, 0, 0.85);
}
.throne.kneel-hit { animation: kingPulse 0.8s ease-out; }
.throne::before {
  content: ''; position: absolute; inset: 10px; border-radius: 22px; pointer-events: none; z-index: 1;
  border: 1px solid rgba(255, 220, 94, 0.18);
}
.throne-halo {
  position: absolute; left: 73%; top: 48%; width: 680px; height: 680px; pointer-events: none; z-index: 0;
  border-radius: 50%;
  background: repeating-conic-gradient(from 0deg, rgba(255, 220, 94, 0.085) 0deg 8deg, transparent 8deg 22.5deg);
  mask-image: radial-gradient(circle, rgba(0,0,0,0.9) 18%, transparent 70%);
  -webkit-mask-image: radial-gradient(circle, rgba(0,0,0,0.9) 18%, transparent 70%);
  animation: kingHaloSpin 64s linear infinite;
}
.throne-grid {
  position: relative; z-index: 2;
  display: grid; grid-template-columns: minmax(0, 1.08fr) minmax(320px, 0.92fr);
  min-height: 610px; align-items: stretch;
}
.throne-copy {
  padding: clamp(28px, 4.4vw, 54px);
  display: flex; flex-direction: column; justify-content: center; gap: 1.15rem;
}
.throne-decree {
  display: inline-flex; align-items: center; gap: 0.55rem; align-self: flex-start;
  padding: 0.36rem 0.86rem; border-radius: 999px;
  border: 1px solid rgba(255, 220, 94, 0.55); background: rgba(255, 220, 94, 0.1);
  font-family: var(--mono); font-size: 0.62rem; letter-spacing: 0.2em; text-transform: uppercase; color: #ffdc5e;
}
.throne-title {
  margin: 0; font-family: var(--display); font-weight: 700; text-transform: uppercase;
  font-size: clamp(2.15rem, 4.7vw, 4rem); line-height: 0.96; letter-spacing: -0.04em;
  background: linear-gradient(96deg, #fff6cf 0%, #ffdc5e 28%, #f3a935 50%, #e4c2ff 74%, #fff6cf 100%);
  background-size: 200% auto;
  -webkit-background-clip: text; background-clip: text; color: transparent;
  filter: drop-shadow(0 6px 28px rgba(255, 210, 76, 0.26));
  animation: kingShimmer 9s linear infinite;
}
.throne-sub {
  margin: 0; font-size: clamp(0.95rem, 1.4vw, 1.12rem); color: rgba(248, 243, 232, 0.88);
  max-width: 48ch; line-height: 1.5;
}
.throne-sub strong { color: #ffdc5e; font-weight: 600; }
.throne-namebar {
  display: flex; align-items: center; gap: 0.6rem; flex-wrap: wrap;
  font-family: var(--mono); font-size: 0.68rem;
}
.king-badge {
  display: inline-flex; align-items: center; gap: 0.34rem;
  padding: 0.28rem 0.68rem; border-radius: 999px;
  border: 1px solid rgba(255, 220, 94, 0.45); background: rgba(255, 220, 94, 0.12); color: #ffdc5e; font-weight: 600;
}
.king-badge.el { border-color: rgba(196, 139, 255, 0.55); background: rgba(196, 139, 255, 0.14); color: #e2c2ff; }
.king-badge.dim { border-color: rgba(255, 255, 255, 0.16); background: rgba(255, 255, 255, 0.05); color: rgba(248, 243, 232, 0.82); font-weight: 400; }

.king-stats {
  display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 0.62rem;
}
.king-stat {
  padding: 0.82rem 0.92rem; border-radius: 16px;
  border: 1px solid rgba(255, 220, 94, 0.26);
  background: linear-gradient(180deg, rgba(255, 220, 94, 0.075), rgba(6, 5, 11, 0.72));
}
.king-stat span { display: block; font-family: var(--mono); font-size: 0.53rem; letter-spacing: 0.13em; text-transform: uppercase; color: rgba(255, 232, 158, 0.68); }
.king-stat b { display: block; margin-top: 0.18rem; font-family: var(--display); font-size: clamp(1.08rem, 1.9vw, 1.48rem); color: #fff8df; letter-spacing: -0.03em; }
.king-stat b.gold { color: #ffdc5e; }
.king-stat b.vio { color: #d8b4fe; }
.king-stat small { display: block; margin-top: 0.08rem; font-family: var(--mono); font-size: 0.56rem; color: rgba(244, 240, 232, 0.58); }

.throne-actions { display: flex; align-items: center; gap: 0.6rem; flex-wrap: wrap; padding-top: 0.2rem; }
.kneel-btn {
  position: relative; display: inline-flex; align-items: center; gap: 0.55rem;
  padding: 0.82rem 1.48rem; border-radius: 999px;
  background: linear-gradient(135deg, #ffe57f, #f5b935 55%, #d98c1a);
  color: #120b02; font-family: var(--display); font-size: 0.76rem; font-weight: 700; letter-spacing: 0.02em; text-transform: uppercase;
  box-shadow: 0 10px 34px rgba(245, 196, 81, 0.36), inset 0 1px 0 rgba(255, 255, 255, 0.65);
  transition: transform 0.16s ease, box-shadow 0.16s ease;
}
.kneel-btn:hover { transform: translateY(-2px) scale(1.015); box-shadow: 0 14px 42px rgba(245, 196, 81, 0.52); }
.kneel-btn:active { transform: translateY(1px) scale(0.985); }
.kneel-count {
  padding: 0.18rem 0.54rem; border-radius: 999px; background: rgba(18, 11, 2, 0.18);
  font-family: var(--mono); font-size: 0.68rem; font-weight: 700;
}
.king-spark {
  position: fixed; pointer-events: none; z-index: 99; font-size: 1rem; color: #ffdc5e;
  text-shadow: 0 0 12px rgba(255, 220, 94, 0.9);
  animation: kingSpark 0.78s cubic-bezier(0.16, 1, 0.3, 1) forwards;
}

.throne-stage {
  position: relative; display: flex; align-items: flex-end; justify-content: center;
  min-height: 520px; overflow: hidden;
}
.throne-crown-mark {
  position: absolute; top: 20px; left: 50%; transform: translateX(-50%); z-index: 2;
  font-size: 2.3rem; line-height: 1; color: #ffdc5e;
  filter: drop-shadow(0 0 24px rgba(255, 220, 94, 0.85));
  animation: kingFloat 4.2s ease-in-out infinite;
}
.throne-splash {
  position: relative; z-index: 3; width: 132%; max-width: none; height: 104%; object-fit: cover; object-position: center 18%;
  filter: drop-shadow(0 0 42px rgba(196, 139, 255, 0.45)) drop-shadow(0 28px 34px rgba(0, 0, 0, 0.9));
  mask-image: linear-gradient(180deg, #000 76%, transparent 100%);
  -webkit-mask-image: linear-gradient(180deg, #000 76%, transparent 100%);
  pointer-events: none; user-select: none;
}
.throne-consts {
  position: absolute; right: 18px; top: 50%; transform: translateY(-50%); z-index: 4;
  display: grid; gap: 0.46rem;
}
.throne-c {
  width: 40px; height: 40px; border-radius: 50%; display: grid; place-items: center;
  border: 1.5px solid rgba(255, 220, 94, 0.75);
  background: radial-gradient(circle, rgba(196, 139, 255, 0.38), rgba(10, 6, 18, 0.92));
  box-shadow: 0 0 18px rgba(255, 220, 94, 0.28);
}
.throne-c img { width: 26px; height: 26px; object-fit: contain; }
.throne-weapon {
  position: absolute; left: 16px; bottom: 18px; z-index: 4;
  display: inline-flex; align-items: center; gap: 0.65rem;
  padding: 0.56rem 0.9rem; border-radius: 16px;
  border: 1px solid rgba(255, 220, 94, 0.5); background: rgba(9, 6, 15, 0.88); backdrop-filter: blur(14px);
}
.throne-weapon img { width: 42px; height: 42px; object-fit: contain; }
.throne-weapon b { display: block; font-size: 0.82rem; color: #fff6cf; }
.throne-weapon small { display: block; font-family: var(--mono); font-size: 0.6rem; color: #ffdc5e; }

.king-relics {
  position: relative; z-index: 3;
  display: grid; grid-template-columns: repeat(5, minmax(0, 1fr)); gap: 0.55rem;
  padding: 0.9rem clamp(18px, 3vw, 34px) 1.25rem;
  border-top: 1px solid rgba(255, 220, 94, 0.22);
  background: rgba(5, 3, 10, 0.64);
}
.king-relic {
  display: flex; align-items: center; gap: 0.58rem; min-width: 0;
  padding: 0.56rem 0.7rem; border-radius: 14px;
  border: 1px solid rgba(255, 220, 94, 0.24); background: rgba(255, 220, 94, 0.045);
}
.king-relic img { width: 38px; height: 38px; flex-shrink: 0; object-fit: contain; }
.king-relic-info { min-width: 0; flex: 1; }
.king-relic-top { display: flex; justify-content: space-between; gap: 0.3rem; font-family: var(--mono); font-size: 0.64rem; }
.king-relic-top b { color: #ffdc5e; }
.king-relic-sub { font-family: var(--mono); font-size: 0.56rem; color: rgba(244, 240, 232, 0.62); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }

/* ── Abyss Divider & Mortals Section ─────────────────────────────────────────────── */
.abyss-drop {
  padding: 3.1rem 0 1.45rem; text-align: center;
  display: flex; flex-direction: column; align-items: center; gap: 0.55rem;
}
.abyss-line { width: 1px; height: 54px; background: linear-gradient(180deg, rgba(255, 220, 94, 0.72), rgba(148, 163, 184, 0.14)); }
.abyss-label {
  font-family: var(--mono); font-size: 0.64rem; letter-spacing: 0.28em; text-transform: uppercase;
  color: rgba(148, 163, 184, 0.62);
}
.abyss-heading {
  margin: 0; font-family: var(--display); font-size: clamp(1.1rem, 2.2vw, 1.55rem);
  color: rgba(203, 213, 225, 0.72); letter-spacing: -0.02em;
}
.mortals-summary {
  display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 0.55rem; margin-bottom: 0.9rem;
}
.m-kpi {
  padding: 0.72rem 0.9rem; border-radius: 14px;
  border: 1px solid rgba(148, 163, 184, 0.12); background: rgba(10, 12, 18, 0.62);
  text-align: center;
}
.m-kpi span { display: block; font-family: var(--mono); font-size: 0.52rem; letter-spacing: 0.14em; text-transform: uppercase; color: rgba(148, 163, 184, 0.5); }
.m-kpi b { display: block; margin-top: 0.16rem; font-family: var(--mono); font-size: 1rem; color: rgba(203, 213, 225, 0.78); }
.m-kpi b.crush { color: #ef6c66; }

.mortals-panel {
  border-radius: 20px; border: 1px solid rgba(148, 163, 184, 0.13);
  background: rgba(7, 8, 13, 0.76); overflow: hidden;
}
.mortals-head {
  padding: 0.9rem 1.1rem; border-bottom: 1px solid rgba(148, 163, 184, 0.11);
  display: flex; align-items: center; justify-content: space-between; gap: 0.7rem; flex-wrap: wrap;
}
.mortals-head h2 { font-size: 0.82rem; color: rgba(203, 213, 225, 0.7); text-transform: uppercase; letter-spacing: 0.06em; }
.mortal-row {
  color: rgba(190, 198, 212, 0.68); font-size: 0.74rem;
  filter: saturate(0.42) brightness(0.86);
  transition: filter 0.18s ease, background 0.18s ease;
}
.mortal-row:hover { filter: saturate(0.88) brightness(1); background: rgba(255, 255, 255, 0.025); }
.mortal-row td { padding: 0.44rem 0.65rem; border-bottom: 1px solid rgba(148, 163, 184, 0.06); }
.mortal-hero { display: inline-flex; align-items: center; gap: 0.48rem; }
.mortal-hero img {
  width: 28px; height: 28px; border-radius: 8px; object-fit: cover;
  border: 1px solid rgba(148, 163, 184, 0.22); background: rgba(255, 255, 255, 0.04);
}
.gap-wrap { display: grid; gap: 3px; min-width: 118px; }
.gap-track { height: 6px; border-radius: 999px; background: rgba(239, 108, 102, 0.16); overflow: hidden; }
.gap-track i { display: block; height: 100%; border-radius: 999px; background: rgba(148, 163, 184, 0.58); }
.gap-pct { font-family: var(--mono); font-size: 0.54rem; color: rgba(148, 163, 184, 0.55); }
.delta-bad { color: #f87171; font-family: var(--mono); font-size: 0.69rem; font-weight: 600; }
.delta-ok { color: #ffdc5e; font-family: var(--mono); font-size: 0.69rem; font-weight: 700; }
.v-tag {
  display: inline-block; padding: 0.14rem 0.48rem; border-radius: 999px;
  font-family: var(--mono); font-size: 0.54rem; letter-spacing: 0.04em;
  border: 1px solid rgba(148, 163, 184, 0.2); color: rgba(148, 163, 184, 0.68); background: rgba(148, 163, 184, 0.06);
}
.v-tag.dust { border-color: rgba(239, 108, 102, 0.28); color: rgba(248, 113, 113, 0.78); background: rgba(239, 108, 102, 0.07); }
.v-tag.low { border-color: rgba(248, 113, 113, 0.2); color: rgba(226, 178, 178, 0.72); }
.v-tag.close { border-color: rgba(255, 220, 94, 0.34); color: rgba(255, 220, 94, 0.86); }
.v-tag.challenger { border-color: rgba(74, 222, 128, 0.55); color: #4ade80; background: rgba(74, 222, 128, 0.1); }

@media (max-width: 1020px) {
  .throne-grid { grid-template-columns: 1fr; }
  .throne-stage { min-height: 400px; order: -1; }
  .throne-halo { left: 50%; top: 24%; width: 520px; height: 520px; }
  .throne-splash { width: 104%; }
  .king-relics { grid-template-columns: repeat(2, minmax(0, 1fr)); }
}
@media (max-width: 680px) {
  .king-stats, .mortals-summary { grid-template-columns: repeat(2, minmax(0, 1fr)); }
  .king-relics { grid-template-columns: 1fr; }
}
`;

export const GENSHIN_KING_CLIENT_SCRIPT = String.raw`(function () {
  var throne = document.getElementById('kingThrone');
  var kneelBtn = document.getElementById('kingKneelBtn');
  var kneelCount = document.getElementById('kingKneelCount');
  var kneelTxt = document.getElementById('kingKneelTxt');
  if (kneelBtn) {
    kneelBtn.addEventListener('click', function (ev) {
      var cx = ev.clientX || window.innerWidth / 2;
      var cy = ev.clientY || window.innerHeight / 2;
      var glyphs = ['♛', '✦', '★', '❖'];
      for (var i = 0; i < 12; i += 1) {
        var sp = document.createElement('span');
        sp.className = 'king-spark';
        sp.textContent = glyphs[i % glyphs.length];
        var angle = (Math.PI * 2 * i) / 12 + (Math.random() - 0.5) * 0.25;
        var dist = 56 + Math.random() * 72;
        sp.style.left = cx + 'px';
        sp.style.top = cy + 'px';
        sp.style.setProperty('--dx', Math.round(Math.cos(angle) * dist) + 'px');
        sp.style.setProperty('--dy', Math.round(Math.sin(angle) * dist - 24) + 'px');
        document.body.appendChild(sp);
        setTimeout(function (node) { return function () { node.remove(); }; }(sp), 820);
      }
      if (throne) {
        throne.classList.remove('kneel-hit');
        void throne.offsetWidth;
        throne.classList.add('kneel-hit');
      }
      fetch('/api/genshin/king/kneel', { method: 'POST' })
        .then(function (r) { return r.ok ? r.json() : null; })
        .then(function (data) {
          if (data && typeof data.kneels === 'number' && kneelCount) {
            kneelCount.textContent = String(data.kneels);
          }
          if (kneelTxt) kneelTxt.textContent = 'Колено преклонено';
        })
        .catch(function () {});
    });
  }

  var copyBtn = document.getElementById('kingCopyBtn');
  if (copyBtn && navigator.clipboard) {
    copyBtn.addEventListener('click', function () {
      navigator.clipboard.writeText(copyBtn.getAttribute('data-copy') || '').then(function () {
        var prev = copyBtn.textContent;
        copyBtn.textContent = 'Указ скопирован ✓';
        setTimeout(function () { copyBtn.textContent = prev; }, 1600);
      });
    });
  }

  var tbody = document.getElementById('kingSubjectsBody');
  var emptyEl = document.getElementById('kingSubjectsEmpty');
  var scopeBtns = Array.prototype.slice.call(document.querySelectorAll('[data-kscope]'));
  var sortBtns = Array.prototype.slice.call(document.querySelectorAll('[data-ksort]'));
  var metricTh = document.getElementById('kingMetricTh');
  if (!tbody) return;
  var rows = Array.prototype.slice.call(tbody.querySelectorAll('tr'));
  var kingRef = {
    fullcv: parseFloat(tbody.getAttribute('data-k-fullcv') || '1') || 1,
    cv: parseFloat(tbody.getAttribute('data-k-cv') || '1') || 1,
    rv: parseFloat(tbody.getAttribute('data-k-rv') || '1') || 1,
    em: parseFloat(tbody.getAttribute('data-k-em') || '1') || 1,
    score: parseFloat(tbody.getAttribute('data-k-score') || '1') || 1,
  };
  var metaMap = {
    fullcv: { attr: 'data-fullcv', th: 'Общий CV vs Король', unit: ' CV', dec: 1 },
    cv: { attr: 'data-cv', th: 'CV саб. vs Король', unit: ' CV', dec: 1 },
    rv: { attr: 'data-rv', th: 'Средн. RV vs Король', unit: '%', dec: 0 },
    em: { attr: 'data-em', th: 'МС vs Король', unit: ' МС', dec: 0 },
    score: { attr: 'data-score', th: 'Оценка vs Король', unit: '', dec: 0 },
  };
  var curScope = 'all';
  var curSort = 'fullcv';

  function apply() {
    scopeBtns.forEach(function (b) { b.classList.toggle('active', b.getAttribute('data-kscope') === curScope); });
    sortBtns.forEach(function (b) { b.classList.toggle('active', b.getAttribute('data-ksort') === curSort); });
    var cfg = metaMap[curSort] || metaMap.fullcv;
    var refVal = kingRef[curSort] || 1;
    if (metricTh) metricTh.textContent = cfg.th;
    var visible = rows.filter(function (tr) {
      var ret = tr.getAttribute('data-ret') === '1';
      if (curScope === 'others') return !ret;
      if (curScope === 'retinue') return ret;
      return true;
    });
    visible.sort(function (a, b) {
      return (parseFloat(b.getAttribute(cfg.attr) || '0') - parseFloat(a.getAttribute(cfg.attr) || '0')) ||
        (parseFloat(b.getAttribute('data-fullcv') || '0') - parseFloat(a.getAttribute('data-fullcv') || '0'));
    });
    var set = new Set(visible);
    rows.forEach(function (tr) { tr.hidden = !set.has(tr); });
    visible.forEach(function (tr, i) {
      var rankEl = tr.querySelector('[data-k-rank]');
      var barEl = tr.querySelector('[data-k-bar]');
      var pctEl = tr.querySelector('[data-k-pct]');
      var valEl = tr.querySelector('[data-k-val]');
      var val = parseFloat(tr.getAttribute(cfg.attr) || '0');
      var diff = val - refVal;
      var pct = Math.max(2, Math.min(100, Math.round((val / Math.max(1, refVal)) * 100)));
      if (rankEl) rankEl.textContent = '#' + (i + 2);
      if (barEl) barEl.style.width = pct + '%';
      if (pctEl) pctEl.textContent = pct + '% от Короля';
      if (valEl) {
        valEl.className = diff >= 0 ? 'delta-ok' : 'delta-bad';
        valEl.textContent = (diff >= 0 ? '+' : '−') + Math.abs(diff).toFixed(cfg.dec) + cfg.unit;
      }
      tbody.appendChild(tr);
    });
    if (emptyEl) emptyEl.hidden = visible.length > 0;
  }

  scopeBtns.forEach(function (b) { b.addEventListener('click', function () { curScope = b.getAttribute('data-kscope') || 'all'; apply(); }); });
  sortBtns.forEach(function (b) { b.addEventListener('click', function () { curSort = b.getAttribute('data-ksort') || 'fullcv'; apply(); }); });
  apply();
})();`;

export function renderGenshinKingPage(options: {
  data?: KingThroneData | null;
  error?: string | null;
  publicBaseUrl?: string | null;
}): string {
  const data = options.data ?? null;
  if (!data || options.error) {
    const body = `<section class="throne" style="padding:3rem 1.8rem;text-align:center">
  <div class="throne-decree" style="margin:0 auto 1rem">♛ Зал трона · UID ${KING_UID}</div>
  <h1 class="throne-title" style="font-size:clamp(1.6rem,3.4vw,2.6rem)">На колени перед королём</h1>
  <p class="throne-sub" style="margin:1rem auto 1.4rem">${escape(options.error ?? 'Митя временно снят с витрины Enka.Network.')}</p>
  <div class="throne-actions" style="justify-content:center">
    <a class="chip hi" href="/genshin/king">↻ Повторить</a>
    <a class="chip" href="/genshin/club">★ Клуб Тейвата</a>
  </div>
</section>`;
    return renderGenshinShell('На колени перед королём — Митя', 'king', body, {
      extraStyle: KING_STYLE,
      credit: SERVER_CREDIT,
    });
  }

  const { king, subjects } = data;
  const sssCount = king.artifacts.filter((a) => a.grade === 'SSS').length;
  const talentsTxt = king.talents.map((t) => t.total).join(' / ');
  const runnerUp = subjects[0] ?? null;
  const leadFullCv = runnerUp ? king.totalCvFull - runnerUp.totalCvFull : 0;
  const othersOnly = subjects.filter((s) => !s.isRetinue);
  const retinueOnly = subjects.filter((s) => s.isRetinue);
  const avgMortalFull = subjects.length > 0 ? subjects.reduce((s, r) => s + r.totalCvFull, 0) / subjects.length : 0;
  const avgMortalRv = subjects.length > 0 ? Math.round(subjects.reduce((s, r) => s + r.avgRvPct, 0) / subjects.length) : 0;
  const crushedCount = subjects.filter((s) => s.totalCvFull < king.totalCvFull).length;

  const cleanBase = (options.publicBaseUrl ?? '').trim().replace(/\/+$/, '');
  const shareUrl = /^https?:\/\//i.test(cleanBase) ? `${cleanBase}/genshin/king` : '';
  const discordCopy = [
    `♛ **НА КОЛЕНИ ПЕРЕД КОРОЛЁМ — ${king.name} (${data.owner})**`,
    `C${king.constellationsUnlocked} · Ур. ${king.level} · Таланты **${talentsTxt}** · ${king.weapon?.name ?? '—'}${king.weapon ? ` R${king.weapon.refinement}` : ''}`,
    `Общий CV: **${king.totalCvFull.toFixed(1)}** · Сабстаты: **${king.totalCv.toFixed(1)} CV** · **${king.stats.critRate.toFixed(1)}% / ${king.stats.critDmg.toFixed(1)}%** · **${fmtInt(king.stats.em)} МС** · RV **${king.avgRvPct}%** (${sssCount}/${king.artifacts.length} SSS)`,
    runnerUp
      ? `Отрыв от #2 (${runnerUp.name} · ${runnerUp.owner}): **${leadFullCv >= 0 ? `+${leadFullCv.toFixed(1)}` : leadFullCv.toFixed(1)} CV** · Повержено билдов: **${crushedCount}/${subjects.length}**`
      : '',
    shareUrl,
  ]
    .filter(Boolean)
    .join('\n');

  const constsHtml = king.constellations
    .filter((c) => c.unlocked)
    .map(
      (c) =>
        `<span class="throne-c" title="Созвездие C${c.index}">${c.iconUrl ? `<img src="${escape(c.iconUrl)}" alt="C${c.index}" loading="lazy">` : `C${c.index}`}</span>`,
    )
    .join('');

  const relicsHtml = king.artifacts
    .map(
      (ar) => `<div class="king-relic">
  ${ar.iconUrl ? `<img src="${escape(ar.iconUrl)}" alt="${escape(ar.slotShort)}" loading="lazy">` : ''}
  <div class="king-relic-info">
    <div class="king-relic-top"><span>${escape(ar.slotShort)}</span><b>${ar.cv.toFixed(1)} CV</b></div>
    <div class="king-relic-sub">${escape(ar.mainLabel)} ${escape(ar.mainText)} · RV ${ar.rvPct}% · ${ar.grade}</div>
  </div>
</div>`,
    )
    .join('');

  const heroArt = king.splashUrl ?? king.iconUrl;
  const rowsHtml = subjects
    .map((s, i) => {
      const pct = Math.max(2, Math.min(100, Math.round((s.totalCvFull / Math.max(1, king.totalCvFull)) * 100)));
      const diff = s.totalCvFull - king.totalCvFull;
      return `<tr class="mortal-row" data-ret="${s.isRetinue ? '1' : '0'}" data-fullcv="${s.totalCvFull}" data-cv="${s.totalCv}" data-rv="${s.avgRvPct}" data-em="${s.em}" data-score="${s.buildScore}">
  <td class="num" data-k-rank>#${i + 2}</td>
  <td><span class="mortal-hero">${s.iconUrl ? `<img src="${escape(s.iconUrl)}" alt="${escape(s.name)}" loading="lazy">` : ''}<span><b style="color:${s.elementColor}">${escape(s.name)}</b> <small>C${s.cons} · ${s.level}</small></span></span></td>
  <td><a href="/genshin/player/${escape(s.uid)}">${escape(s.owner)}</a>${s.isRetinue ? ' <small style="opacity:.55">(свита)</small>' : ''}</td>
  <td>${escape(clip(s.weaponName, 20))}</td>
  <td class="num">${s.critRate.toFixed(0)}/${s.critDmg.toFixed(0)}</td>
  <td class="num">${s.totalCv.toFixed(1)} / <b>${s.totalCvFull.toFixed(1)}</b></td>
  <td class="num">${s.avgRvPct}%</td>
  <td><div class="gap-wrap"><div class="gap-track"><i data-k-bar style="width:${pct}%"></i></div><span class="gap-pct" data-k-pct>${pct}% от Короля</span></div></td>
  <td class="num"><span data-k-val class="${diff >= 0 ? 'delta-ok' : 'delta-bad'}">${diff >= 0 ? '+' : '−'}${Math.abs(diff).toFixed(1)} CV</span></td>
  <td><span class="v-tag ${s.verdictTone}">${escape(s.verdict)}</span></td>
</tr>`;
    })
    .join('');

  const setsTxt = king.sets.map((s) => `${s.count}× ${s.name}`).join(' + ');
  const ogDesc = `${king.name} C${king.constellationsUnlocked} · ${king.totalCvFull.toFixed(1)} общ. CV (${king.totalCv.toFixed(1)} саб.) · ${king.stats.critRate.toFixed(1)}/${king.stats.critDmg.toFixed(1)} · ${fmtInt(king.stats.em)} МС · RV ${king.avgRvPct}% (${sssCount}/${king.artifacts.length} SSS). Владелец: ${data.owner}.`;
  const ogTags = `<meta property="og:title" content="♛ НА КОЛЕНИ ПЕРЕД КОРОЛЁМ — ${escape(king.name)} (${escape(data.owner)})">
<meta property="og:description" content="${escape(ogDesc)}">
${heroArt ? `<meta property="og:image" content="${escape(heroArt)}"><meta name="twitter:card" content="summary_large_image">` : ''}`;

  const body = `<section id="kingThrone" class="throne">
  <div class="throne-halo" aria-hidden="true"></div>
  <div class="throne-grid">
    <div class="throne-copy">
      <div class="throne-decree">♛ Императорский трон · ${escape(data.owner)} · AR ${data.ar}</div>
      <h1 class="throne-title">На колени перед королём</h1>
      <p class="throne-sub">Абсолютный эталон сервера — <strong>${escape(king.name)}</strong>. ${king.circletMainCv === 0 ? `<strong>${king.totalCv.toFixed(1)} CV</strong> одними сабстатами без крит-короны и ` : ''}<strong>${sssCount} из ${king.artifacts.length}</strong> артефактов ранга <strong>SSS</strong>. Всё, что ниже, — просто фон.</p>
      <div class="throne-namebar">
        <span class="king-badge">C${king.constellationsUnlocked} · Ур. ${king.level}</span>
        <span class="king-badge el">${escape(king.element.label)} · ${escape(talentsTxt)}</span>
        ${setsTxt ? `<span class="king-badge dim">${escape(setsTxt)}</span>` : ''}
      </div>
      <div class="king-stats">
        <div class="king-stat"><span>Общий CV</span><b class="gold">${king.totalCvFull.toFixed(1)}</b><small>2×КШ + КУ (весь герой)</small></div>
        <div class="king-stat"><span>CV сабстатов ★</span><b>${king.totalCv.toFixed(1)}</b><small>${king.circletMainCv === 0 ? 'корона на МС!' : 'как на Akasha.cv'}</small></div>
        <div class="king-stat"><span>Криты</span><b class="vio">${king.stats.critRate.toFixed(1)} / ${king.stats.critDmg.toFixed(1)}</b><small>шанс / урон %</small></div>
        <div class="king-stat"><span>Мастерство</span><b>${fmtInt(king.stats.em)}</b><small>элементальная мощь</small></div>
        <div class="king-stat"><span>Средний RV</span><b class="gold">${king.avgRvPct}%</b><small>${sssCount}/${king.artifacts.length} кусков SSS</small></div>
        <div class="king-stat"><span>Отрыв от #2</span><b class="gold">${runnerUp ? `${leadFullCv >= 0 ? `+${leadFullCv.toFixed(1)}` : leadFullCv.toFixed(1)}` : '∞'}</b><small>${runnerUp ? `vs ${escape(clip(`${runnerUp.name} (${runnerUp.owner})`, 20))}` : 'конкурентов нет'}</small></div>
      </div>
      <div class="throne-actions">
        <button type="button" id="kingKneelBtn" class="kneel-btn"><span>♛</span><span id="kingKneelTxt">Преклонить колено</span><span id="kingKneelCount" class="kneel-count">${data.kneels}</span></button>
        <button type="button" id="kingCopyBtn" class="chip" data-copy="${escape(discordCopy)}">Скопировать указ</button>
        <a class="chip" href="/genshin/player/${escape(data.uid)}">Витрина Римки ↗</a>
      </div>
    </div>
    <div class="throne-stage">
      <div class="throne-crown-mark" aria-hidden="true">♛</div>
      ${heroArt ? `<img class="throne-splash" src="${escape(heroArt)}" alt="${escape(king.name)}">` : ''}
      ${constsHtml ? `<div class="throne-consts" aria-label="Созвездия">${constsHtml}</div>` : ''}
      ${
        king.weapon
          ? `<div class="throne-weapon">
        ${king.weapon.iconUrl ? `<img src="${escape(king.weapon.iconUrl)}" alt="${escape(king.weapon.name)}">` : ''}
        <div><b>${escape(king.weapon.name)}</b><small>R${king.weapon.refinement} · Ур. ${king.weapon.level}${king.weapon.subLabel && king.weapon.subText ? ` · ${escape(king.weapon.subLabel)} ${escape(king.weapon.subText)}` : ''}</small></div>
      </div>`
          : ''
      }
    </div>
  </div>
  ${relicsHtml ? `<div class="king-relics">${relicsHtml}</div>` : ''}
</section>

<div class="abyss-drop">
  <div class="abyss-line" aria-hidden="true"></div>
  <div class="abyss-label">↓ Ниже — подданные трона · серые будни сервера ↓</div>
  <h2 class="abyss-heading">Все остальные персонажи (${subjects.length})</h2>
</div>

<section class="mortals-summary">
  <div class="m-kpi"><span>Ниже Короля по CV</span><b class="crush">${crushedCount} / ${subjects.length}</b></div>
  <div class="m-kpi"><span>Средний общ. CV смертных</span><b>${avgMortalFull.toFixed(1)} CV</b></div>
  <div class="m-kpi"><span>Средняя пропасть</span><b class="crush">−${Math.max(0, king.totalCvFull - avgMortalFull).toFixed(1)} CV</b></div>
  <div class="m-kpi"><span>Средний RV смертных</span><b>${avgMortalRv}% vs ${king.avgRvPct}%</b></div>
</section>

<section class="mortals-panel">
  <div class="mortals-head">
    <h2>Очередь в подземелье артефактов</h2>
    <div class="nav-row">
      <button type="button" class="chip active" data-kscope="all">Все (${subjects.length})</button>
      <button type="button" class="chip" data-kscope="others">Чужие (${othersOnly.length})</button>
      <button type="button" class="chip" data-kscope="retinue">Свита Римки (${retinueOnly.length})</button>
      <span style="width:1px;height:18px;background:rgba(148,163,184,0.2);margin:0 0.12rem"></span>
      <button type="button" class="chip active" data-ksort="fullcv">Общий CV</button>
      <button type="button" class="chip" data-ksort="cv">CV саб.</button>
      <button type="button" class="chip" data-ksort="rv">RV%</button>
      <button type="button" class="chip" data-ksort="em">МС</button>
      <button type="button" class="chip" data-ksort="score">Оценка</button>
    </div>
  </div>
  ${
    subjects.length > 0
      ? `<div class="scroll-x"><table>
    <thead><tr><th class="num">#</th><th>Персонаж</th><th>Владелец</th><th>Оружие</th><th class="num">КШ/КУ</th><th class="num">CV (саб./общ.)</th><th class="num">RV</th><th>Доля от Короля</th><th id="kingMetricTh" class="num">Общий CV vs Король</th><th>Приговор билду</th></tr></thead>
    <tbody id="kingSubjectsBody" data-k-fullcv="${king.totalCvFull}" data-k-cv="${king.totalCv}" data-k-rv="${king.avgRvPct}" data-k-em="${king.stats.em}" data-k-score="${king.buildScore}">${rowsHtml}</tbody>
  </table></div><div id="kingSubjectsEmpty" class="empty-box" hidden>В этой выборке пока никого — все попрятались.</div>`
      : '<div class="empty-box">Других открытых персонажей на сервере пока нет — на троне полное одиночество.</div>'
  }
</section>`;

  return renderGenshinShell(`♛ На колени перед королём — ${king.name}`, 'king', body, {
    ogTags,
    elementStyle: '--el:#ffdc5e;--glow:rgba(255,210,76,0.34);--soft:rgba(255,220,94,0.16)',
    extraStyle: KING_STYLE,
    credit: SERVER_CREDIT,
    script: `<script>${GENSHIN_KING_CLIENT_SCRIPT}</script>`,
  });
}

export function registerGenshinKingRoutes(
  server: FastifyInstance,
  options: {
    db?: Database;
    guildId?: string;
    cache?: SwrCacheLike;
    service?: GenshinStatsService;
    hoyolabCookie?: string;
    publicBaseUrl?: string;
  } = {},
): void {
  const service =
    options.service ??
    createGenshinStatsService({
      ...(options.cache ? { cache: options.cache } : {}),
      ...(options.hoyolabCookie ? { hoyolabCookie: options.hoyolabCookie } : {}),
    });

  let kneelCounter = 0;
  const lastKneelByIp = new Map<string, number>();

  const loadThrone = async (forceRefresh: boolean): Promise<KingThroneData | null> => {
    const build = async (): Promise<KingThroneData | null> => {
      const [kingRes, clubCards] = await Promise.all([
        service.getPlayerCard(KING_UID, { forceRefresh }),
        options.db ? loadGenshinClubCards({ db: options.db, service }) : Promise.resolve([]),
      ]);
      return buildKingThroneData({ kingCard: kingRes.card, clubCards, kneels: kneelCounter });
    };
    if (!options.cache) return build();
    const res = await options.cache.swr<KingThroneData | null>(`genshin:king:v2:${options.guildId ?? 'default'}`, {
      ttlMs: forceRefresh ? 0 : 6 * 60_000,
      staleMs: forceRefresh ? 0 : 18 * 60_000,
      load: build,
    });
    return res.value ? { ...res.value, kneels: kneelCounter } : null;
  };

  server.get<{ Querystring: { refresh?: string } }>('/genshin/king', async (request, reply) => {
    try {
      const data = await loadThrone(request.query.refresh === '1');
      return reply
        .header('cache-control', 'private, max-age=30')
        .type('text/html; charset=utf-8')
        .send(
          renderGenshinKingPage({
            data,
            ...(options.publicBaseUrl ? { publicBaseUrl: options.publicBaseUrl } : {}),
          }),
        );
    } catch (err) {
      return reply
        .code(502)
        .type('text/html; charset=utf-8')
        .send(
          renderGenshinKingPage({
            error: err instanceof Error ? err.message : 'Enka.Network временно не отвечает.',
          }),
        );
    }
  });

  server.get('/genshin/mitya', async (_request, reply) => reply.redirect('/genshin/king'));

  server.post('/api/genshin/king/kneel', async (request, reply) => {
    const ip = request.ip || 'unknown';
    const now = Date.now();
    const prev = lastKneelByIp.get(ip) ?? 0;
    if (now - prev >= 350) {
      lastKneelByIp.set(ip, now);
      if (lastKneelByIp.size > 500) {
        const first = lastKneelByIp.keys().next().value;
        if (first) lastKneelByIp.delete(first);
      }
      kneelCounter += 1;
    }
    return reply.header('cache-control', 'no-store').send({ kneels: kneelCounter });
  });
}
