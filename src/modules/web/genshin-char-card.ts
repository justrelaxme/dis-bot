import type { GenshinBuildGrade, GenshinCharacterBuild, GenshinPlayerCard } from './genshin-stats.js';
import { escape } from './render.js';

export interface CharCardRollPriority {
  label: string;
  rollText: string;
  pctGain: number;
}

export interface GenshinCharCardOptions {
  card: GenshinPlayerCard;
  ch: GenshinCharacterBuild;
  dpsEval: {
    hasSignatureWeapon: boolean;
    signatureName: string | null;
    weaponRefinement: number | null;
    reactionLabel: string;
    recommendedEr?: number | undefined;
    erDeficit?: number | undefined;
    fairC0: { dps: number; teamLabel: string };
    accountAbs: { dps: number; teamLabel: string; effectiveCr: number; effectiveCd: number };
  };
  priorities: readonly CharCardRollPriority[];
  publicBaseUrl?: string | null | undefined;
}

const FONT_SANS = 'DejaVu Sans,Segoe UI,Inter,sans-serif';
const FONT_MONO = 'DejaVu Sans Mono,ui-monospace,Consolas,monospace';
const DEFAULT_HOST = 'vichesuki.bothost.tech';
const HEX_COLOR_RE = /^#[0-9a-fA-F]{3,8}$/;

const ARTIFACT_SLOTS: readonly { key: string; short: string }[] = [
  { key: 'EQUIP_BRACER', short: 'Цветок' },
  { key: 'EQUIP_NECKLACE', short: 'Перо' },
  { key: 'EQUIP_SHOES', short: 'Часы' },
  { key: 'EQUIP_RING', short: 'Кубок' },
  { key: 'EQUIP_DRESS', short: 'Корона' },
];

const FALLBACK_RADAR_LABELS: readonly string[] = ['Крит-масса', 'Баланс 1:2', 'Артефакты', 'Таланты', 'Оружие', 'База / Ур.'];

function clamp(v: number, min: number, max: number): number {
  if (!Number.isFinite(v)) return min;
  return Math.max(min, Math.min(max, v));
}

function fmtInt(v: number): string {
  const safe = Number.isFinite(v) ? Math.round(v) : 0;
  return safe.toLocaleString('en-US').replaceAll(',', ' ');
}

function fmtFixed(v: number, digits: number): string {
  return (Number.isFinite(v) ? v : 0).toFixed(digits);
}

function clip(text: string, max: number): string {
  const normalized = text.replace(/\s+/g, ' ').trim();
  return normalized.length <= max ? normalized : `${normalized.slice(0, Math.max(1, max - 1))}…`;
}

function safeColor(color: string, fallback = '#f5c451'): string {
  return HEX_COLOR_RE.test(color) ? color : fallback;
}

function gradeColor(g: GenshinBuildGrade): string {
  if (g === 'SSS') return '#ffdc5e';
  if (g === 'SS') return '#ff9f43';
  if (g === 'S') return '#c8ff2e';
  if (g === 'A') return '#5eead4';
  if (g === 'B') return '#60a5fa';
  if (g === 'C') return '#cbd5e1';
  return '#ef6c66';
}

function substatColor(tier: 'crit' | 'useful' | 'flat'): string {
  if (tier === 'crit') return '#ffdc5e';
  if (tier === 'useful') return '#7dd3fc';
  return 'rgba(244,240,232,0.48)';
}

function extractHost(publicBaseUrl?: string | null): string {
  const raw = publicBaseUrl?.trim();
  if (!raw) return DEFAULT_HOST;
  try {
    const parsed = new URL(raw.includes('://') ? raw : `https://${raw}`);
    return parsed.host || DEFAULT_HOST;
  } catch {
    return raw.replace(/^https?:\/\//i, '').replace(/\/.*$/, '') || DEFAULT_HOST;
  }
}

function formatSetsMarkup(sets: readonly { name: string; count: number }[], elCol: string): string {
  const first = sets[0];
  if (!first) {
    return `<text x="26" y="207" fill="rgba(244,240,232,0.44)" font-family="${FONT_SANS}" font-size="11">Без активного бонуса сета</text>`;
  }
  if (first.count >= 4) {
    return `<text x="26" y="207" fill="rgba(244,240,232,0.82)" font-family="${FONT_SANS}" font-size="11"><tspan fill="${elCol}" font-family="${FONT_MONO}" font-weight="700">4×</tspan> ${escape(clip(first.name, 42))}</text>`;
  }
  const second = sets[1];
  if (second) {
    return `<text x="26" y="207" fill="rgba(244,240,232,0.82)" font-family="${FONT_SANS}" font-size="11"><tspan fill="${elCol}" font-family="${FONT_MONO}" font-weight="700">2×</tspan> ${escape(clip(first.name, 19))} <tspan fill="rgba(244,240,232,0.4)">+</tspan> <tspan fill="${elCol}" font-family="${FONT_MONO}" font-weight="700">2×</tspan> ${escape(clip(second.name, 19))}</text>`;
  }
  return `<text x="26" y="207" fill="rgba(244,240,232,0.82)" font-family="${FONT_SANS}" font-size="11"><tspan fill="${elCol}" font-family="${FONT_MONO}" font-weight="700">2×</tspan> ${escape(clip(first.name, 42))}</text>`;
}

function renderRadarPanel(ch: GenshinCharacterBuild, elCol: string): string {
  const cx = 174;
  const cy = 123;
  const radius = 60;
  const axisCount = 6;
  const axes = Array.from({ length: axisCount }, (_, i) => {
    const raw = ch.radar[i];
    const fallback = FALLBACK_RADAR_LABELS[i] ?? '—';
    return {
      label: clip(raw?.label || fallback, 12),
      score: Math.round(clamp(raw?.score ?? 0, 0, 100)),
    };
  });

  const pointAt = (index: number, ratio: number): [number, number] => {
    const angle = -Math.PI / 2 + (index * Math.PI * 2) / axisCount;
    return [cx + Math.cos(angle) * radius * ratio, cy + Math.sin(angle) * radius * ratio];
  };

  const toPointsAttr = (pts: readonly [number, number][]): string =>
    pts.map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`).join(' ');

  const rings = [0.25, 0.5, 0.75, 1]
    .map((ratio) => {
      const pts = Array.from({ length: axisCount }, (_, i) => pointAt(i, ratio));
      const isOuter = ratio === 1;
      return `<polygon points="${toPointsAttr(pts)}" fill="${isOuter ? 'rgba(255,255,255,0.022)' : 'none'}" stroke="rgba(255,255,255,${isOuter ? '0.18' : '0.08'})" stroke-width="${isOuter ? '1' : '0.8'}"/>`;
    })
    .join('');

  const spokes = Array.from({ length: axisCount }, (_, i) => {
    const [x, y] = pointAt(i, 1);
    return `<line x1="${cx}" y1="${cy}" x2="${x.toFixed(1)}" y2="${y.toFixed(1)}" stroke="rgba(255,255,255,0.09)" stroke-width="0.8"/>`;
  }).join('');

  const valuePts = axes.map((axis, i) => pointAt(i, axis.score / 100));
  const valueAttr = toPointsAttr(valuePts);

  const dots = valuePts
    .map(
      ([x, y]) =>
        `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="4.8" fill="${elCol}" fill-opacity="0.26"/><circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="2.8" fill="${elCol}" stroke="#050914" stroke-width="1"/>`,
    )
    .join('');

  const labelAnchors: readonly { x: number; y: number; scoreY: number; anchor: 'start' | 'middle' | 'end' }[] = [
    { x: cx, y: 43, scoreY: 55, anchor: 'middle' },
    { x: 237, y: 89, scoreY: 101, anchor: 'start' },
    { x: 237, y: 151, scoreY: 163, anchor: 'start' },
    { x: cx, y: 199, scoreY: 212, anchor: 'middle' },
    { x: 111, y: 151, scoreY: 163, anchor: 'end' },
    { x: 111, y: 89, scoreY: 101, anchor: 'end' },
  ];

  const labels = axes
    .map((axis, i) => {
      const pos = labelAnchors[i];
      if (!pos) return '';
      const scoreFill = axis.score >= 85 ? '#ffdc5e' : axis.score >= 55 ? elCol : 'rgba(244,240,232,0.62)';
      return `<text x="${pos.x}" y="${pos.y}" text-anchor="${pos.anchor}" fill="rgba(244,240,232,0.78)" font-family="${FONT_SANS}" font-size="10.5">${escape(axis.label)}</text><text x="${pos.x}" y="${pos.scoreY}" text-anchor="${pos.anchor}" fill="${scoreFill}" font-family="${FONT_MONO}" font-size="10.5" font-weight="700">${axis.score}</text>`;
    })
    .join('');

  return `<g transform="translate(884,136)">
    <rect width="348" height="226" rx="18" fill="rgba(255,255,255,0.036)" stroke="rgba(255,255,255,0.11)"/>
    <line x1="18" y1="0.6" x2="330" y2="0.6" stroke="rgba(255,255,255,0.16)" stroke-width="0.8"/>
    <text x="18" y="24" fill="rgba(244,240,232,0.46)" font-family="${FONT_MONO}" font-size="10" letter-spacing="1.5">ПРОФИЛЬ БИЛДА</text>
    <text x="330" y="24" text-anchor="end" fill="${elCol}" fill-opacity="0.86" font-family="${FONT_MONO}" font-size="10">${escape(clip(ch.scalingLabel, 14))}</text>
    ${rings}
    ${spokes}
    <polygon points="${valueAttr}" fill="none" stroke="${elCol}" stroke-width="6" stroke-opacity="0.2" stroke-linejoin="round"/>
    <polygon points="${valueAttr}" fill="${elCol}" fill-opacity="0.26" stroke="${elCol}" stroke-width="2" stroke-linejoin="round"/>
    ${dots}
    ${labels}
  </g>`;
}

function renderArtifactCards(ch: GenshinCharacterBuild): string {
  const bySlot = new Map(ch.artifacts.map((art) => [art.slotKey, art] as const));

  return ARTIFACT_SLOTS.map((slot, index) => {
    const x = 48 + index * 240;
    const ar = bySlot.get(slot.key);
    if (!ar) {
      return `<g transform="translate(${x},382)">
    <rect width="224" height="180" rx="15" fill="rgba(255,255,255,0.016)" stroke="rgba(255,255,255,0.14)" stroke-dasharray="6 5"/>
    <text x="14" y="25" fill="rgba(244,240,232,0.36)" font-family="${FONT_SANS}" font-size="11.5" font-weight="700">${escape(slot.short)}</text>
    <polygon points="112,72 121,81 112,90 103,81" fill="none" stroke="rgba(244,240,232,0.22)" stroke-width="1.2"/>
    <text x="112" y="109" text-anchor="middle" fill="rgba(244,240,232,0.36)" font-family="${FONT_SANS}" font-size="12">Пустой слот</text>
  </g>`;
    }

    const gCol = gradeColor(ar.grade);
    const slotTitle = clip(ar.slotShort || slot.short, 10);
    const mainLine = clip(`${ar.mainLabel} ${ar.mainText}`, 20);
    const cvText = `${fmtFixed(ar.cv, 1)} CV${ar.exactCv ? '★' : ''}`;
    const barRatio = clamp(Math.max(ar.cv / 50, ar.rvPct / 750), 0, 1);
    const barWidth = barRatio > 0 ? Math.max(4, Math.round(barRatio * 196)) : 0;

    const subsMarkup = ar.substats
      .slice(0, 4)
      .map((sub, subIdx) => {
        const rowY = 103 + subIdx * 19.5;
        const col = substatColor(sub.tier);
        const weight = sub.tier === 'crit' ? ' font-weight="700"' : '';
        const pips = Math.max(1, Math.min(6, Math.round(Number.isFinite(sub.rollUnits) ? sub.rollUnits : 1)));
        const dots = Array.from({ length: 6 }, (_, dotIdx) => {
          const dotX = 172 + dotIdx * 7;
          const active = dotIdx < pips;
          const fill = active ? col : 'rgba(255,255,255,0.09)';
          const opacity = active && sub.tier === 'flat' ? ' fill-opacity="0.62"' : '';
          return `<circle cx="${dotX}" cy="${(rowY - 3.8).toFixed(1)}" r="2.1" fill="${fill}"${opacity}/>`;
        }).join('');
        return `<text x="14" y="${rowY.toFixed(1)}" fill="${col}" font-family="${FONT_SANS}" font-size="11.5"${weight}>${escape(clip(sub.label, 8))}</text><text x="162" y="${rowY.toFixed(1)}" text-anchor="end" fill="${col}" font-family="${FONT_MONO}" font-size="11.5"${weight}>${escape(clip(sub.text, 8))}</text>${dots}`;
      })
      .join('');

    return `<g transform="translate(${x},382)">
    <rect width="224" height="180" rx="15" fill="rgba(255,255,255,0.036)" stroke="${gCol}" stroke-opacity="0.34"/>
    <rect x="14" y="0.5" width="44" height="2.5" rx="1.25" fill="${gCol}"/>
    <text x="14" y="25" fill="rgba(244,240,232,0.88)" font-family="${FONT_SANS}" font-size="11.5" font-weight="700">${escape(slotTitle)}<tspan fill="rgba(244,240,232,0.48)" font-family="${FONT_MONO}" font-size="10.5" font-weight="400"> +${Math.max(0, Math.trunc(ar.level))}</tspan></text>
    <rect x="172" y="11" width="38" height="20" rx="6" fill="${gCol}" fill-opacity="0.16" stroke="${gCol}" stroke-opacity="0.58"/>
    <text x="191" y="24.5" text-anchor="middle" fill="${gCol}" font-family="${FONT_MONO}" font-size="10.5" font-weight="700">${escape(ar.grade)}</text>
    <text x="14" y="49" fill="#f7f4ec" font-family="${FONT_SANS}" font-size="13.5" font-weight="700">${escape(mainLine)}</text>
    <text x="14" y="66" fill="rgba(244,240,232,0.68)" font-family="${FONT_MONO}" font-size="10"><tspan fill="${ar.cv >= 30 ? '#ffdc5e' : 'rgba(244,240,232,0.86)'}">${escape(cvText)}</tspan> · RV ${Math.round(ar.rvPct)}%</text>
    <rect x="14" y="73" width="196" height="4" rx="2" fill="rgba(255,255,255,0.08)"/>
    ${barWidth > 0 ? `<rect x="14" y="73" width="${barWidth}" height="4" rx="2" fill="${gCol}"/>` : ''}
    <line x1="14" y1="85" x2="210" y2="85" stroke="rgba(255,255,255,0.07)"/>
    ${subsMarkup}
  </g>`;
  }).join('');
}

/** Векторная карточка сборки персонажа Genshin Impact 1280×620 (совместима с `@resvg/resvg-js@2.6.2`). */
export function renderGenshinCharCardSvg(options: GenshinCharCardOptions): string {
  const { card, ch, dpsEval, priorities, publicBaseUrl } = options;
  const elCol = safeColor(ch.element.color, '#f5c451');
  const gCol = gradeColor(ch.buildGrade);
  const score = Math.round(clamp(ch.buildScore, 0, 100));
  const unlocked = Math.round(clamp(ch.constellationsUnlocked, 0, 6));
  const ringR = 39;
  const ringCirc = 2 * Math.PI * ringR;
  const ringDash = ((score / 100) * ringCirc).toFixed(1);

  const eyebrowLeft = `${ch.element.label.toUpperCase()} · ${clip(dpsEval.reactionLabel, 26).toUpperCase()}`;
  const eyebrowRight = ` · ${clip(card.nickname, 24)} · AR ${Math.max(0, Math.trunc(card.ar))}`;
  const charName = clip(ch.name, 26);

  const constLabel = `C${unlocked}`;
  const levelLabel = `Ур. ${Math.max(1, Math.trunc(ch.level))}`;
  const talentJoined = ch.talents.length > 0 ? ch.talents.slice(0, 3).map((t) => String(t.total)).join('/') : '—';
  const talentLabel = `Тал. ${talentJoined}`;
  const constW = 42;
  const levelW = Math.max(66, Math.round(levelLabel.length * 7.2) + 20);
  const talentW = Math.max(82, Math.round(talentLabel.length * 7.2) + 22);
  const levelX = 68 + constW + 8;
  const talentX = levelX + levelW + 8;
  const pipsStartX = talentX + talentW + 25.5;

  const constPips = Array.from({ length: 6 }, (_, i) => {
    const cx = pipsStartX + i * 27;
    const isUnlocked = ch.constellations[i]?.unlocked ?? i < unlocked;
    if (isUnlocked) {
      return `<circle cx="${cx.toFixed(1)}" cy="107" r="13.5" fill="${elCol}" fill-opacity="0.16"/><circle cx="${cx.toFixed(1)}" cy="107" r="11.2" fill="${elCol}"/><text x="${cx.toFixed(1)}" y="110.2" text-anchor="middle" fill="#050914" font-family="${FONT_MONO}" font-size="9" font-weight="700">C${i + 1}</text>`;
    }
    return `<circle cx="${cx.toFixed(1)}" cy="107" r="11.2" fill="rgba(255,255,255,0.035)" stroke="rgba(255,255,255,0.16)"/><text x="${cx.toFixed(1)}" y="110.2" text-anchor="middle" fill="rgba(244,240,232,0.34)" font-family="${FONT_MONO}" font-size="9">C${i + 1}</text>`;
  }).join('');

  const weapon = ch.weapon;
  const weaponAccent = dpsEval.hasSignatureWeapon || (weapon?.rarity ?? 0) >= 5 ? '#f5c451' : (weapon?.rarity ?? 0) === 4 ? '#c48bff' : '#60a5fa';
  const weaponBox = weapon
    ? (() => {
        const ref = Math.round(clamp(dpsEval.weaponRefinement ?? weapon.refinement, 1, 5));
        const subPart = weapon.subLabel && weapon.subText ? ` · ${weapon.subLabel} ${weapon.subText}` : '';
        const metaLine = clip(`R${ref} · Ур. ${Math.max(1, Math.trunc(weapon.level))} · База ${fmtInt(weapon.baseAtk)}${subPart}`, 48);
        const titlePrefix = dpsEval.hasSignatureWeapon ? '<tspan fill="#f5c451">★ </tspan>' : '';
        const titleText = escape(clip(weapon.name, dpsEval.hasSignatureWeapon ? 27 : 30));
        const badge = dpsEval.hasSignatureWeapon
          ? `<text x="382" y="37" text-anchor="end" fill="#f5c451" font-family="${FONT_MONO}" font-size="9.5" font-weight="700" letter-spacing="0.8">СИГНА</text>`
          : `<text x="382" y="37" text-anchor="end" fill="${weaponAccent}" fill-opacity="0.82" font-family="${FONT_MONO}" font-size="10.5" font-weight="700">${Math.max(1, Math.trunc(weapon.rarity))}★</text>`;
        return `<rect x="16" y="14" width="378" height="58" rx="12" fill="${dpsEval.hasSignatureWeapon ? 'rgba(245,196,81,0.085)' : 'rgba(255,255,255,0.04)'}" stroke="${dpsEval.hasSignatureWeapon ? 'rgba(245,196,81,0.42)' : 'rgba(255,255,255,0.11)'}"/>
    <rect x="24" y="24" width="3.5" height="38" rx="1.75" fill="${weaponAccent}"/>
    <text x="36" y="38" fill="#f7f4ec" font-family="${FONT_SANS}" font-size="14" font-weight="700">${titlePrefix}${titleText}</text>
    ${badge}
    <text x="36" y="58" fill="rgba(244,240,232,0.66)" font-family="${FONT_MONO}" font-size="10.5">${escape(metaLine)}</text>`;
      })()
    : `<rect x="16" y="14" width="378" height="58" rx="12" fill="rgba(255,255,255,0.025)" stroke="rgba(255,255,255,0.1)" stroke-dasharray="5 4"/>
    <text x="205" y="47" text-anchor="middle" fill="rgba(244,240,232,0.42)" font-family="${FONT_SANS}" font-size="12.5">Оружие не экипировано</text>`;

  const leftStats: readonly { label: string; value: string; color: string }[] = [
    { label: 'HP', value: fmtInt(ch.stats.hp), color: ch.scaling === 'hp' ? elCol : '#f7f4ec' },
    { label: 'АТК', value: fmtInt(ch.stats.atk), color: ch.scaling === 'atk' ? elCol : '#f7f4ec' },
    { label: 'ЗАЩ', value: fmtInt(ch.stats.def), color: ch.scaling === 'def' ? elCol : '#f7f4ec' },
    { label: 'МС', value: fmtInt(ch.stats.em), color: ch.scaling === 'em' ? elCol : '#f7f4ec' },
  ];

  const erDeficit = dpsEval.erDeficit ?? 0;
  const erValueMarkup =
    erDeficit > 0
      ? `${fmtFixed(ch.stats.er, 1)}%<tspan fill="#fbbf24" font-size="10"> (−${Math.round(erDeficit)}%)</tspan>`
      : `${fmtFixed(ch.stats.er, 1)}%`;

  const rightStats: readonly { label: string; valueMarkup: string; color: string }[] = [
    { label: 'КШ', valueMarkup: `${fmtFixed(ch.stats.critRate, 1)}%`, color: '#ffdc5e' },
    { label: 'КУ', valueMarkup: `${fmtFixed(ch.stats.critDmg, 1)}%`, color: '#ffdc5e' },
    { label: 'ВЭ', valueMarkup: erValueMarkup, color: erDeficit > 0 ? '#fde68a' : '#f7f4ec' },
    {
      label: clip(ch.stats.dmgBonusLabel, 14),
      valueMarkup: `${fmtFixed(ch.stats.dmgBonus, 1)}%`,
      color: ch.stats.dmgBonus > 0 ? elCol : 'rgba(244,240,232,0.72)',
    },
  ];

  const statsMarkup = [0, 1, 2, 3]
    .map((idx) => {
      const y = 100 + idx * 25;
      const left = leftStats[idx];
      const right = rightStats[idx];
      const divider = idx < 3 ? `<line x1="18" y1="${y + 8}" x2="194" y2="${y + 8}" stroke="rgba(255,255,255,0.055)"/><line x1="216" y1="${y + 8}" x2="392" y2="${y + 8}" stroke="rgba(255,255,255,0.055)"/>` : '';
      return `${
        left
          ? `<text x="18" y="${y}" fill="rgba(244,240,232,0.6)" font-family="${FONT_SANS}" font-size="12">${escape(left.label)}</text><text x="194" y="${y}" text-anchor="end" fill="${left.color}" font-family="${FONT_MONO}" font-size="12.5" font-weight="700">${escape(left.value)}</text>`
          : ''
      }${
        right
          ? `<text x="216" y="${y}" fill="rgba(244,240,232,0.6)" font-family="${FONT_SANS}" font-size="12">${escape(right.label)}</text><text x="392" y="${y}" text-anchor="end" fill="${right.color}" font-family="${FONT_MONO}" font-size="12.5" font-weight="700">${right.valueMarkup}</text>`
          : ''
      }${divider}`;
    })
    .join('');

  const absDpsSize = dpsEval.accountAbs.dps >= 1_000_000 ? 19 : 22;
  const fairDpsSize = dpsEval.fairC0.dps >= 1_000_000 ? 19 : 22;
  const topPriorities = priorities.slice(0, 5);
  const maxGain = Math.max(...topPriorities.map((p) => (Number.isFinite(p.pctGain) ? Math.max(0, p.pctGain) : 0)), 0.01);

  const prioritiesMarkup = topPriorities.length
    ? topPriorities
        .map((p, i) => {
          const rowY = 150 + i * 15.8;
          const gain = Number.isFinite(p.pctGain) ? p.pctGain : 0;
          const fillW = gain > 0 ? Math.max(6, Math.min(182, Math.round((gain / maxGain) * 182))) : 0;
          const barColor = i === 0 ? '#f5c451' : i === 1 ? elCol : '#7dd3fc';
          const barOpacity = i <= 1 ? '1' : i === 2 ? '0.84' : i === 3 ? '0.68' : '0.52';
          const rowLabel = clip(`${p.label} ${p.rollText}`, 15);
          const pctText = `${gain >= 0 ? '+' : '−'}${Math.abs(gain).toFixed(2)}%`;
          return `<text x="16" y="${rowY.toFixed(1)}" fill="rgba(244,240,232,0.84)" font-family="${FONT_MONO}" font-size="10.2">${escape(rowLabel)}</text><rect x="128" y="${(rowY - 8).toFixed(1)}" width="182" height="7" rx="3.5" fill="rgba(255,255,255,0.075)"/>${fillW > 0 ? `<rect x="128" y="${(rowY - 8).toFixed(1)}" width="${fillW}" height="7" rx="3.5" fill="${barColor}" fill-opacity="${barOpacity}"/>` : ''}<text x="374" y="${rowY.toFixed(1)}" text-anchor="end" fill="${i === 0 ? '#f5c451' : 'rgba(244,240,232,0.88)'}" font-family="${FONT_MONO}" font-size="10.2" font-weight="700">${escape(pctText)}</text>`;
        })
        .join('')
    : `<text x="195" y="179" text-anchor="middle" fill="rgba(244,240,232,0.42)" font-family="${FONT_SANS}" font-size="11.5">Недостаточно данных для оценки роллов</text>`;

  const host = clip(extractHost(publicBaseUrl), 48);
  const safeUid = escape(card.uid);
  const gradeFontSize = ch.buildGrade.length > 2 ? 19 : 24;

  return `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" width="1280" height="620" viewBox="0 0 1280 620" role="img" aria-label="Карточка персонажа ${escape(ch.name)} (${escape(card.nickname)})">
  <defs>
    <linearGradient id="cbg" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#050914"/>
      <stop offset="54%" stop-color="#080e1f"/>
      <stop offset="100%" stop-color="#0d1328"/>
    </linearGradient>
    <radialGradient id="cgEl" cx="15%" cy="10%" r="54%">
      <stop offset="0%" stop-color="${elCol}" stop-opacity="0.32"/>
      <stop offset="52%" stop-color="${elCol}" stop-opacity="0.08"/>
      <stop offset="100%" stop-color="${elCol}" stop-opacity="0"/>
    </radialGradient>
    <radialGradient id="cgGold" cx="88%" cy="12%" r="45%">
      <stop offset="0%" stop-color="#f5c451" stop-opacity="0.21"/>
      <stop offset="55%" stop-color="#f5c451" stop-opacity="0.05"/>
      <stop offset="100%" stop-color="#f5c451" stop-opacity="0"/>
    </radialGradient>
    <radialGradient id="cgBot" cx="50%" cy="100%" r="56%">
      <stop offset="0%" stop-color="${elCol}" stop-opacity="0.08"/>
      <stop offset="100%" stop-color="${elCol}" stop-opacity="0"/>
    </radialGradient>
    <clipPath id="cardFrame">
      <rect x="20" y="14" width="1240" height="594" rx="26"/>
    </clipPath>
  </defs>
  <rect width="1280" height="620" fill="url(#cbg)"/>
  <g clip-path="url(#cardFrame)">
    <rect x="20" y="14" width="1240" height="594" fill="url(#cgEl)"/>
    <rect x="20" y="14" width="1240" height="594" fill="url(#cgGold)"/>
    <rect x="20" y="14" width="1240" height="594" fill="url(#cgBot)"/>
    <circle cx="1184" cy="75" r="138" fill="none" stroke="rgba(255,255,255,0.032)" stroke-width="1"/>
    <circle cx="1184" cy="75" r="204" fill="none" stroke="rgba(255,255,255,0.022)" stroke-width="1"/>
  </g>
  <rect x="20" y="14" width="1240" height="594" rx="26" fill="none" stroke="rgba(255,255,255,0.13)" stroke-width="1.25"/>
  <line x1="66" y1="14.6" x2="348" y2="14.6" stroke="${elCol}" stroke-opacity="0.65" stroke-width="1.5"/>

  <rect x="46" y="34" width="9" height="84" rx="4.5" fill="${elCol}" fill-opacity="0.2"/>
  <rect x="48" y="36" width="5" height="80" rx="2.5" fill="${elCol}"/>
  <text x="68" y="47" fill="${elCol}" font-family="${FONT_MONO}" font-size="11.5" letter-spacing="1.4">${escape(eyebrowLeft)}<tspan fill="rgba(244,240,232,0.68)">${escape(eyebrowRight)}</tspan></text>
  <text x="68" y="82" fill="#f7f4ec" font-family="${FONT_SANS}" font-size="34" font-weight="700">${escape(charName)}</text>
  <rect x="68" y="95" width="${constW}" height="24" rx="12" fill="${elCol}" fill-opacity="0.18" stroke="${elCol}" stroke-opacity="0.6"/>
  <text x="${68 + constW / 2}" y="111.1" text-anchor="middle" fill="${elCol}" font-family="${FONT_MONO}" font-size="11.5" font-weight="700">${escape(constLabel)}</text>
  <rect x="${levelX}" y="95" width="${levelW}" height="24" rx="12" fill="rgba(255,255,255,0.06)" stroke="rgba(255,255,255,0.15)"/>
  <text x="${levelX + levelW / 2}" y="111.1" text-anchor="middle" fill="#f7f4ec" font-family="${FONT_MONO}" font-size="11.5" font-weight="700">${escape(levelLabel)}</text>
  <rect x="${talentX}" y="95" width="${talentW}" height="24" rx="12" fill="${ch.crowns > 0 ? 'rgba(245,196,81,0.1)' : 'rgba(255,255,255,0.06)'}" stroke="${ch.crowns > 0 ? 'rgba(245,196,81,0.42)' : 'rgba(255,255,255,0.15)'}"/>
  <text x="${talentX + talentW / 2}" y="111.1" text-anchor="middle" fill="${ch.crowns > 0 ? '#ffdc5e' : '#f7f4ec'}" font-family="${FONT_MONO}" font-size="11.5" font-weight="700">${escape(talentLabel)}</text>
  ${constPips}

  <g transform="translate(1184,75)">
    <circle r="${ringR}" fill="rgba(5,9,20,0.58)" stroke="rgba(255,255,255,0.11)" stroke-width="7.5"/>
    <circle r="${ringR}" fill="none" stroke="${gCol}" stroke-width="12" stroke-opacity="0.16" stroke-linecap="round" stroke-dasharray="${ringDash} ${ringCirc.toFixed(1)}" transform="rotate(-90)"/>
    <circle r="${ringR}" fill="none" stroke="${gCol}" stroke-width="7.5" stroke-linecap="round" stroke-dasharray="${ringDash} ${ringCirc.toFixed(1)}" transform="rotate(-90)"/>
    <text y="4" text-anchor="middle" fill="${gCol}" font-family="${FONT_SANS}" font-size="${gradeFontSize}" font-weight="700">${escape(ch.buildGrade)}</text>
    <text y="21" text-anchor="middle" fill="rgba(244,240,232,0.74)" font-family="${FONT_MONO}" font-size="10.5">${score}/100</text>
  </g>

  <g transform="translate(48,136)">
    <rect width="410" height="226" rx="18" fill="rgba(255,255,255,0.036)" stroke="rgba(255,255,255,0.11)"/>
    <line x1="18" y1="0.6" x2="392" y2="0.6" stroke="rgba(255,255,255,0.16)" stroke-width="0.8"/>
    ${weaponBox}
    <line x1="205" y1="84" x2="205" y2="181" stroke="rgba(255,255,255,0.08)"/>
    ${statsMarkup}
    <rect x="16" y="191" width="378" height="24" rx="8" fill="rgba(255,255,255,0.035)" stroke="rgba(255,255,255,0.08)"/>
    ${formatSetsMarkup(ch.sets, elCol)}
  </g>

  <g transform="translate(476,136)">
    <rect width="390" height="226" rx="18" fill="rgba(255,255,255,0.036)" stroke="rgba(255,255,255,0.11)"/>
    <line x1="18" y1="0.6" x2="372" y2="0.6" stroke="rgba(255,255,255,0.16)" stroke-width="0.8"/>
    <rect x="16" y="14" width="174" height="72" rx="12" fill="rgba(245,196,81,0.085)" stroke="rgba(245,196,81,0.38)"/>
    <text x="28" y="32" fill="rgba(245,196,81,0.88)" font-family="${FONT_MONO}" font-size="9.5" font-weight="700" letter-spacing="1.1">F2P → ПРЕМ</text>
    <text x="28" y="59" fill="#f5c451" font-family="${FONT_SANS}" font-size="${absDpsSize}" font-weight="700">${escape(fmtInt(dpsEval.accountAbs.dps))}<tspan font-family="${FONT_MONO}" font-size="11.5" font-weight="400" fill="rgba(245,196,81,0.78)">/с</tspan></text>
    <text x="28" y="76" fill="rgba(244,240,232,0.6)" font-family="${FONT_SANS}" font-size="10.2">${escape(clip(dpsEval.accountAbs.teamLabel, 24))}</text>
    <rect x="200" y="14" width="174" height="72" rx="12" fill="rgba(94,234,212,0.075)" stroke="rgba(94,234,212,0.34)"/>
    <text x="212" y="32" fill="rgba(94,234,212,0.88)" font-family="${FONT_MONO}" font-size="9.5" font-weight="700" letter-spacing="0.8">ЧЕСТНЫЙ C0 · F2P</text>
    <text x="212" y="59" fill="#5eead4" font-family="${FONT_SANS}" font-size="${fairDpsSize}" font-weight="700">${escape(fmtInt(dpsEval.fairC0.dps))}<tspan font-family="${FONT_MONO}" font-size="11.5" font-weight="400" fill="rgba(94,234,212,0.78)">/с</tspan></text>
    <text x="212" y="76" fill="rgba(244,240,232,0.6)" font-family="${FONT_SANS}" font-size="10.2">${escape(clip(dpsEval.fairC0.teamLabel, 24))}</text>
    <rect x="16" y="94" width="358" height="23" rx="7" fill="rgba(255,255,255,0.04)" stroke="rgba(255,255,255,0.08)"/>
    <text x="195" y="109.2" text-anchor="middle" fill="rgba(244,240,232,0.84)" font-family="${FONT_MONO}" font-size="10.2"><tspan fill="#ffdc5e" font-weight="700">${fmtFixed(ch.totalCv, 1)}</tspan> саб. / ${fmtFixed(ch.totalCvFull, 1)} общ. CV${ch.exactRollCv ? ' ★' : ''} · <tspan fill="#7dd3fc">RV ${Math.round(ch.avgRvPct)}%</tspan></text>
    <text x="16" y="134" fill="rgba(244,240,232,0.46)" font-family="${FONT_MONO}" font-size="9.2" letter-spacing="1.1">+1 СР. РОЛЛ → ПРИРОСТ DPS</text>
    <text x="374" y="134" text-anchor="end" fill="rgba(244,240,232,0.46)" font-family="${FONT_MONO}" font-size="9.2">эфф. ${fmtFixed(dpsEval.accountAbs.effectiveCr, 0)}/${fmtFixed(dpsEval.accountAbs.effectiveCd, 0)}%</text>
    ${prioritiesMarkup}
  </g>

  ${renderRadarPanel(ch, elCol)}
  ${renderArtifactCards(ch)}

  <line x1="48" y1="575" x2="1232" y2="575" stroke="rgba(255,255,255,0.09)"/>
  <text x="48" y="594" fill="rgba(244,240,232,0.44)" font-family="${FONT_MONO}" font-size="12">${escape(host)} · /genshin/player/${safeUid}</text>
  <text x="1232" y="594" text-anchor="end" fill="rgba(244,240,232,0.44)" font-family="${FONT_MONO}" font-size="12">Enka.Network · UID ${safeUid} · оценочный DPS</text>
</svg>`;
}
