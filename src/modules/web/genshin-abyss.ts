import type { FastifyInstance } from 'fastify';
import type { Database } from '../../core/db/client.js';
import { SERVER_CREDIT } from './art.js';
import type { SwrCacheLike } from './deadlock-stats.js';
import {
  DPS_ASSUMPTIONS_NOTE,
  solveAbyssTwoTeams,
  type AbyssTeamSolution,
  type AbyssTwoTeamResult,
} from './genshin-dps.js';
import {
  createGoodImportStore,
  loadMergedEnkaRoster,
  type GoodImportStore,
} from './genshin-good.js';
import { renderGenshinShell } from './genshin-pages.js';
import {
  createGenshinStatsService,
  parseGenshinUid,
  type GenshinCharacterBuild,
  type GenshinStatsService,
} from './genshin-stats.js';
import { escape } from './render.js';

function fmtInt(v: number): string {
  return Math.round(v).toLocaleString('en-US').replaceAll(',', ' ');
}

function clip(text: string, max: number): string {
  const s = text.replace(/\s+/g, ' ').trim();
  return s.length <= max ? s : `${s.slice(0, Math.max(1, max - 1))}…`;
}

const ABYSS_STYLE = `
.ab2-head { display: flex; align-items: flex-end; justify-content: space-between; gap: 1rem; flex-wrap: wrap; margin-top: 0.65rem; }
.ab2-note { margin: 0.4rem 0 0; font-family: var(--mono); font-size: 0.61rem; color: var(--faint); max-width: 80ch; }
.ab2-controls {
  margin-top: 0.95rem; padding: 0.9rem 1.08rem; border-radius: 18px;
  border: 1px solid var(--line); background: var(--card);
  display: flex; align-items: flex-end; gap: 0.65rem; flex-wrap: wrap;
}
.ab2-field { display: grid; gap: 0.24rem; }
.ab2-field label { font-family: var(--mono); font-size: 0.55rem; letter-spacing: 0.1em; text-transform: uppercase; color: var(--faint); }
.ab2-field select, .ab2-field input {
  padding: 0.48rem 0.78rem; border-radius: 11px; border: 1px solid var(--line-hi);
  background: #091020; color: var(--ink); font-size: 0.8rem; min-width: 175px;
}
.ab2-total {
  margin-top: 1rem; padding: 1.05rem 1.3rem; border-radius: 20px;
  border: 1px solid rgba(245, 196, 81, 0.45);
  background: linear-gradient(120deg, rgba(245, 196, 81, 0.14), rgba(8, 13, 25, 0.9) 55%, rgba(79, 195, 255, 0.14));
  display: flex; align-items: center; justify-content: space-between; gap: 1rem; flex-wrap: wrap;
}
.ab2-total b { font-family: var(--display); font-size: clamp(1.5rem, 2.8vw, 2.2rem); color: var(--gold); }
.ab2-grid { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 0.95rem; margin-top: 0.95rem; }
.ab2-half {
  padding: 1.15rem 1.22rem; border-radius: 22px; border: 1px solid var(--line-hi);
  background: var(--card); border-top: 3px solid var(--hc, var(--gold)); display: grid; gap: 0.82rem;
}
.ab2-half-top { display: flex; align-items: center; justify-content: space-between; gap: 0.8rem; }
.ab2-carry { display: flex; align-items: center; gap: 0.75rem; min-width: 0; }
.ab2-av { width: 54px; height: 54px; border-radius: 14px; overflow: hidden; border: 1.5px solid var(--hc, var(--gold)); background: rgba(255,255,255,0.05); flex-shrink: 0; }
.ab2-av img { width: 100%; height: 100%; object-fit: cover; display: block; }
.ab2-carry b { display: block; font-family: var(--display); font-size: 1.05rem; }
.ab2-carry span { display: block; font-family: var(--mono); font-size: 0.6rem; color: var(--muted); }
.ab2-dps { text-align: right; }
.ab2-dps strong { display: block; font-family: var(--display); font-size: 1.3rem; color: var(--hc, var(--gold)); }
.ab2-dps small { font-family: var(--mono); font-size: 0.58rem; color: var(--faint); }
.ab2-mates { display: grid; gap: 0.45rem; }
.ab2-mate {
  display: flex; align-items: center; justify-content: space-between; gap: 0.6rem;
  padding: 0.48rem 0.7rem; border-radius: 13px; border: 1px solid var(--line); background: rgba(255,255,255,0.028);
}
.ab2-mate-l { display: flex; align-items: center; gap: 0.52rem; min-width: 0; }
.ab2-mate-l img { width: 30px; height: 30px; border-radius: 8px; object-fit: cover; }
.ab2-src {
  padding: 0.08rem 0.4rem; border-radius: 999px; font-family: var(--mono); font-size: 0.53rem;
  border: 1px solid rgba(245,196,81,0.45); color: var(--gold);
}
.ab2-src.f2p { border-color: rgba(94,234,212,0.45); color: #5eead4; }
@media (max-width: 920px) { .ab2-grid { grid-template-columns: 1fr; } }
`;

function renderHalfCard(
  title: string,
  accent: string,
  side: AbyssTeamSolution | null,
  uid: string | null,
): string {
  if (!side) {
    return `<section class="ab2-half" style="--hc:${accent}">
  <span class="eyebrow" style="margin:0">${escape(title)}</span>
  <div class="empty-box">Недостаточно персонажей для этой половины.</div>
</section>`;
  }
  const mates = side.teammates.length
    ? side.teammates
        .map(
          (m) => `<div class="ab2-mate">
  <div class="ab2-mate-l">
    ${m.iconUrl ? `<img src="${escape(m.iconUrl)}" alt="" loading="lazy">` : ''}
    <div><b style="color:${m.elementColor};font-size:0.84rem">${escape(m.name)}</b> <small style="font-family:var(--mono);font-size:0.6rem;color:var(--muted)">C${m.cons}</small>
    <div style="font-family:var(--mono);font-size:0.56rem;color:var(--faint)">${escape(clip(m.summary, 38))}</div></div>
  </div>
  <span class="ab2-src${m.source === 'f2p' ? ' f2p' : ''}">${m.source === 'f2p' ? 'F2P' : 'мой'}</span>
</div>`,
        )
        .join('')
    : '<div class="ab2-mate"><span style="color:var(--muted);font-size:0.78rem">Соло (остальные саппорты ушли в другую половину)</span></div>';
  return `<section class="ab2-half" style="--hc:${accent}">
  <div class="ab2-half-top">
    <div class="ab2-carry">
      <span class="ab2-av">${side.iconUrl ? `<img src="${escape(side.iconUrl)}" alt="${escape(side.carryName)}">` : ''}</span>
      <div>
        <span style="color:${accent};text-transform:uppercase;letter-spacing:0.14em">${escape(title)}</span>
        <b style="color:${side.elementColor}">${escape(side.carryName)} C${side.carryCons}${side.hasSignature ? ' <small style="color:var(--gold);font-size:0.68rem">★</small>' : ''}</b>
        <span>Керри · C0 F2P: ${fmtInt(side.fairC0Dps)}/с</span>
      </div>
    </div>
    <div class="ab2-dps">
      <strong>${fmtInt(side.dps)}/с</strong>
      <small>ротационный DPS</small>
    </div>
  </div>
  <div class="ab2-mates">${mates}</div>
  ${uid ? `<div class="nav-row"><a class="chip" href="/genshin/builder/${escape(uid)}?char=${side.carryAvatarId}">🧩 Открыть в конструкторе</a></div>` : ''}
</section>`;
}

export function renderGenshinAbyssPage(options: {
  titleLabel?: string;
  uid?: string | null;
  importToken?: string | null;
  characters?: readonly GenshinCharacterBuild[];
  result?: AbyssTwoTeamResult | null;
  mode?: 'hybrid' | 'roster-only';
  lockCarryA?: number | null;
  lockCarryB?: number | null;
  showcaseCount?: number;
  archivedCount?: number;
  queryUid?: string;
  error?: string | null;
}): string {
  const mode = options.mode ?? 'hybrid';
  const uid = options.uid ?? null;
  const importToken = options.importToken ?? null;
  const chars = options.characters ?? [];
  const res = options.result ?? null;

  if (!res || options.error || chars.length === 0) {
    const body = `<div class="ab2-head">
  <div>
    <p class="eyebrow">Genshin Impact · Витая Бездна 2×4</p>
    <h1>Две пачки без дублей</h1>
    <p class="ab2-note">Подбирает две сильнейшие непересекающиеся четвёрки — ни один герой (включая Беннета, Фурину и F2P-шаблоны) не повторяется между половинами.</p>
  </div>
  <a class="chip" href="/genshin/builder">🧩 Загрузить GOOD JSON</a>
</div>
<form class="ab2-controls" action="/genshin/abyss" method="get">
  <div class="ab2-field">
    <label for="abUid">UID Genshin (9–10 цифр)</label>
    <input id="abUid" type="search" name="uid" value="${escape(options.queryUid ?? '')}" placeholder="710633922" inputmode="numeric" required>
  </div>
  <button class="chip hi" type="submit">Подобрать 2 пачки →</button>
</form>
${options.error ? `<div class="notice">${escape(options.error)}</div>` : '<section class="panel"><div class="empty-box">Введи UID (подтянутся витрина + архив Enka из БД) или загрузи полный <code>GOOD JSON</code> в <a class="chip" href="/genshin/builder">Конструкторе</a> и нажми «⚔ Бездна 2×4».</div></section>'}`;
    return renderGenshinShell('Бездна 2×4 — Две пачки без дублей', 'abyss', body, {
      extraStyle: ABYSS_STYLE,
      credit: SERVER_CREDIT,
    });
  }

  const actionUrl = uid ? `/genshin/abyss/${encodeURIComponent(uid)}` : '/genshin/abyss';
  const carryOpts = (selected: number | null | undefined) =>
    [
      `<option value=""${!selected ? ' selected' : ''}>Авто (лучший)</option>`,
      ...chars.map(
        (c) => `<option value="${c.avatarId}"${selected === c.avatarId ? ' selected' : ''}>${escape(c.name)} (C${c.constellationsUnlocked} · ур.${c.level})</option>`,
      ),
    ].join('');

  const buildLink = (aId: number, bId: number) => {
    const params = new URLSearchParams();
    if (importToken) params.set('import', importToken);
    params.set('mode', mode);
    params.set('a', String(aId));
    params.set('b', String(bId));
    return `${actionUrl}?${params.toString()}`;
  };

  const altRows = res.alternatives
    .map(
      (alt, i) => `<tr>
  <td class="num">${i + 1}</td>
  <td><b>${escape(alt.carryA)}</b> <small style="display:block;font-family:var(--mono);font-size:0.56rem;color:var(--faint)">${escape(alt.teamA)}</small></td>
  <td class="num" style="color:var(--gold)">${fmtInt(alt.dpsA)}/с</td>
  <td><b>${escape(alt.carryB)}</b> <small style="display:block;font-family:var(--mono);font-size:0.56rem;color:var(--faint)">${escape(alt.teamB)}</small></td>
  <td class="num" style="color:var(--el)">${fmtInt(alt.dpsB)}/с</td>
  <td class="num"><b>${fmtInt(alt.totalDps)}/с</b></td>
  <td class="num"><a class="chip" href="${escape(buildLink(alt.carryAId, alt.carryBId))}">Выбрать</a></td>
</tr>`,
    )
    .join('');

  const subMeta = importToken
    ? `Импорт GOOD JSON · ${chars.length} героев`
    : `Стенд: ${options.showcaseCount ?? chars.length}${(options.archivedCount ?? 0) > 0 ? ` · архив Enka: ${options.archivedCount}` : ''} · всего ${chars.length}`;

  const body = `<div class="ab2-head">
  <div>
    <p class="eyebrow">Genshin Impact · ${escape(options.titleLabel ?? 'Бездна 2×4')} · ${escape(subMeta)}</p>
    <h1>Две пачки без дублей</h1>
    <p class="ab2-note">${escape(DPS_ASSUMPTIONS_NOTE)} 8 слотов строго без повторений между 1-й и 2-й половиной.</p>
  </div>
  <div class="nav-row">
    ${uid ? `<a class="chip" href="/genshin/dps/${escape(uid)}">⚡ Топ DPS</a><a class="chip" href="/genshin/builder/${escape(uid)}">🧩 Конструктор</a>` : '<a class="chip" href="/genshin/builder">← Конструктор</a>'}
  </div>
</div>

<form class="ab2-controls" action="${escape(actionUrl)}" method="get">
  ${importToken ? `<input type="hidden" name="import" value="${escape(importToken)}">` : ''}
  <div class="ab2-field">
    <label for="abMode">Пул саппортов</label>
    <select id="abMode" name="mode">
      <option value="hybrid"${mode === 'hybrid' ? ' selected' : ''}>F2P 4★ + мои герои</option>
      <option value="roster-only"${mode === 'roster-only' ? ' selected' : ''}>Только мой ростер</option>
    </select>
  </div>
  <div class="ab2-field">
    <label for="abLockA">Керри 1-й половины</label>
    <select id="abLockA" name="a">${carryOpts(options.lockCarryA)}</select>
  </div>
  <div class="ab2-field">
    <label for="abLockB">Керри 2-й половины</label>
    <select id="abLockB" name="b">${carryOpts(options.lockCarryB)}</select>
  </div>
  <button class="chip hi" type="submit">Пересчитать</button>
</form>

<section class="ab2-total">
  <div>
    <div style="font-family:var(--mono);font-size:0.6rem;letter-spacing:0.16em;text-transform:uppercase;color:var(--muted)">Суммарный DPS двух половин · 0 пересечений</div>
    <b>${fmtInt(res.totalDps)}/с</b>
  </div>
  <span class="chip" style="cursor:default">${mode === 'hybrid' ? 'Режим: F2P 4★ → свои прем' : 'Режим: строго мой ростер'}</span>
</section>

<div class="ab2-grid">
  ${renderHalfCard('Первая половина', '#f5c451', res.sideA, uid)}
  ${renderHalfCard('Вторая половина', '#4fc3ff', res.sideB, uid)}
</div>

${
  altRows
    ? `<section class="panel" style="margin-top:1rem">
  <div class="panel-head"><h2>Альтернативные пары керри</h2><span class="ph-sub">топ-${res.alternatives.length} комбинаций без дубликатов</span></div>
  <div class="scroll-x"><table>
    <thead><tr><th class="num">#</th><th>1-я половина</th><th class="num">DPS 1</th><th>2-я половина</th><th class="num">DPS 2</th><th class="num">Сумма</th><th></th></tr></thead>
    <tbody>${altRows}</tbody>
  </table></div>
</section>`
    : ''
}`;

  return renderGenshinShell(`${options.titleLabel ?? 'Бездна 2×4'} — Две пачки`, 'abyss', body, {
    extraStyle: ABYSS_STYLE,
    credit: SERVER_CREDIT,
  });
}

function parseOptInt(raw: string | undefined): number | null {
  if (!raw) return null;
  const n = Number.parseInt(raw, 10);
  return Number.isInteger(n) && n > 0 ? n : null;
}

export function registerGenshinAbyssRoutes(
  server: FastifyInstance,
  options: {
    db?: Database;
    cache?: SwrCacheLike;
    service?: GenshinStatsService;
    importStore?: GoodImportStore;
    hoyolabCookie?: string;
  } = {},
): void {
  const service =
    options.service ??
    createGenshinStatsService({
      ...(options.cache ? { cache: options.cache } : {}),
      ...(options.hoyolabCookie ? { hoyolabCookie: options.hoyolabCookie } : {}),
    });
  const importStore = options.importStore ?? createGoodImportStore();

  server.get<{ Querystring: { uid?: string; import?: string; mode?: string; a?: string; b?: string } }>(
    '/genshin/abyss',
    async (request, reply) => {
      const mode: 'hybrid' | 'roster-only' = request.query.mode === 'roster-only' ? 'roster-only' : 'hybrid';
      const lockCarryA = parseOptInt(request.query.a);
      const lockCarryB = parseOptInt(request.query.b);
      const rawUid = (request.query.uid ?? '').trim();
      if (rawUid) {
        const uid = parseGenshinUid(rawUid);
        if (uid) return reply.redirect(`/genshin/abyss/${uid}?mode=${mode}`);
        return reply
          .code(400)
          .type('text/html; charset=utf-8')
          .send(renderGenshinAbyssPage({ queryUid: rawUid, error: 'Некорректный UID Genshin (9–10 цифр).' }));
      }
      const token = (request.query.import ?? '').trim();
      if (token) {
        const session = importStore.get(token);
        if (!session) {
          return reply
            .code(410)
            .type('text/html; charset=utf-8')
            .send(renderGenshinAbyssPage({ error: 'Сессия импорта GOOD JSON истекла — загрузи файл заново в Конструкторе.' }));
        }
        const result = solveAbyssTwoTeams(session.characters, { mode, lockCarryA, lockCarryB });
        return reply
          .header('cache-control', 'no-store')
          .type('text/html; charset=utf-8')
          .send(
            renderGenshinAbyssPage({
              titleLabel: session.label,
              importToken: token,
              characters: session.characters,
              result,
              mode,
              lockCarryA,
              lockCarryB,
            }),
          );
      }
      return reply.type('text/html; charset=utf-8').send(renderGenshinAbyssPage({}));
    },
  );

  server.get<{ Params: { uid: string }; Querystring: { mode?: string; a?: string; b?: string } }>(
    '/genshin/abyss/:uid',
    async (request, reply) => {
      const uid = parseGenshinUid(request.params.uid);
      if (!uid) {
        return reply
          .code(400)
          .type('text/html; charset=utf-8')
          .send(renderGenshinAbyssPage({ queryUid: request.params.uid, error: 'Некорректный UID Genshin (9–10 цифр).' }));
      }
      const mode: 'hybrid' | 'roster-only' = request.query.mode === 'roster-only' ? 'roster-only' : 'hybrid';
      const lockCarryA = parseOptInt(request.query.a);
      const lockCarryB = parseOptInt(request.query.b);
      try {
        const { card } = await service.getPlayerCard(uid);
        const merged = await loadMergedEnkaRoster(options.db, card, { saveCurrent: true });
        if (merged.card.characters.length === 0) {
          return reply
            .type('text/html; charset=utf-8')
            .send(renderGenshinAbyssPage({ queryUid: uid, error: 'На витрине нет открытых персонажей.' }));
        }
        const result = solveAbyssTwoTeams(merged.card.characters, { mode, lockCarryA, lockCarryB });
        return reply
          .header('cache-control', 'private, max-age=30')
          .type('text/html; charset=utf-8')
          .send(
            renderGenshinAbyssPage({
              titleLabel: `${card.nickname} · UID ${uid}`,
              uid,
              characters: merged.card.characters,
              result,
              mode,
              lockCarryA,
              lockCarryB,
              showcaseCount: merged.showcaseCount,
              archivedCount: merged.archivedCount,
            }),
          );
      } catch (err) {
        return reply
          .code(502)
          .type('text/html; charset=utf-8')
          .send(renderGenshinAbyssPage({ queryUid: uid, error: err instanceof Error ? err.message : 'Ошибка загрузки Enka.Network.' }));
      }
    },
  );
}
