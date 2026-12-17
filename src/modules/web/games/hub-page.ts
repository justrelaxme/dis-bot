import { SERVER_CREDIT } from '../art.js';
import { escape } from '../render.js';
import { PARTY_GAME_CATALOG } from './hub-core.js';

const FONT_LINKS = `<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin><link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800&family=JetBrains+Mono:wght@500;700&family=Unbounded:wght@600;700;800&display=swap" rel="stylesheet">`;

const FAVICON = `data:image/svg+xml,${encodeURIComponent(
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#ff4d6d"/><stop offset="1" stop-color="#38bdf8"/></linearGradient></defs><rect width="32" height="32" rx="8" fill="#0b1020"/><rect x="3" y="3" width="26" height="26" rx="6" fill="url(#g)" opacity="0.22"/><text x="16" y="22" font-size="16" text-anchor="middle">🎮</text></svg>`,
)}`;

const HUB_STYLE = `
:root {
  --bg: #070b17;
  --ink: #f5f7ff;
  --muted: #9eb0cc;
  --glass: rgba(15, 22, 42, 0.72);
  --line: rgba(255, 255, 255, 0.11);
  --display: 'Unbounded', 'Inter', sans-serif;
  --body: 'Inter', system-ui, sans-serif;
  --mono: 'JetBrains Mono', monospace;
}
*, *::before, *::after { box-sizing: border-box; }
html, body {
  margin: 0; padding: 0; min-height: 100%;
  background: var(--bg);
  color: var(--ink);
  font-family: var(--body);
  overflow-x: hidden;
}
a { color: inherit; text-decoration: none; }
button, input { font: inherit; color: inherit; }

/* ── Живой красочный неоновый фон ── */
.hub-bg {
  position: fixed; inset: 0; z-index: 0; pointer-events: none; overflow: hidden;
  background:
    radial-gradient(65% 55% at 12% 10%, rgba(255, 77, 109, 0.22), transparent 65%),
    radial-gradient(55% 50% at 88% 18%, rgba(56, 189, 248, 0.22), transparent 65%),
    radial-gradient(55% 55% at 50% 92%, rgba(168, 85, 247, 0.22), transparent 68%),
    #070b17;
}
.hub-grid-fx {
  position: fixed; inset: 0; z-index: 0; pointer-events: none; opacity: 0.18;
  background-image:
    linear-gradient(rgba(255,255,255,0.06) 1px, transparent 1px),
    linear-gradient(90deg, rgba(255,255,255,0.06) 1px, transparent 1px);
  background-size: 46px 46px;
  mask-image: radial-gradient(85% 75% at 50% 35%, #000, transparent 90%);
}

/* ── Шапка ── */
.hub-top {
  position: sticky; top: 0; z-index: 30;
  display: flex; align-items: center; justify-content: space-between; gap: 12px; flex-wrap: wrap;
  padding: 14px clamp(16px, 3.5vw, 44px);
  background: rgba(7, 11, 23, 0.78);
  backdrop-filter: blur(16px);
  border-bottom: 1px solid var(--line);
}
.hub-brand {
  display: inline-flex; align-items: center; gap: 10px;
  font-family: var(--display); font-size: 14px; font-weight: 800; letter-spacing: 0.04em;
}
.hub-brand-dot {
  width: 28px; height: 28px; border-radius: 9px;
  display: grid; place-items: center; font-size: 15px;
  background: linear-gradient(135deg, #ff4d6d, #a855f7, #38bdf8);
  box-shadow: 0 0 22px rgba(168, 85, 247, 0.5);
}
.hub-nav { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; }
.hub-chip {
  padding: 7px 13px; border-radius: 999px;
  border: 1px solid var(--line); background: rgba(255,255,255,0.05);
  font-size: 12px; font-weight: 600; color: #dbe6ff;
  transition: border-color 0.18s, transform 0.12s, background 0.18s;
}
.hub-chip:hover { border-color: #38bdf8; background: rgba(56,189,248,0.14); transform: translateY(-1px); }

/* ── Контент ── */
.hub-wrap {
  position: relative; z-index: 5;
  max-width: 1260px; margin: 0 auto;
  padding: clamp(24px, 4vw, 46px) clamp(16px, 3vw, 36px) 64px;
}

.hub-hero {
  text-align: center;
  max-width: 820px;
  margin: 0 auto 28px;
}
.hub-eyebrow {
  display: inline-flex; align-items: center; gap: 8px;
  padding: 6px 14px; border-radius: 999px;
  background: linear-gradient(90deg, rgba(255,77,109,0.2), rgba(56,189,248,0.2));
  border: 1px solid rgba(255,255,255,0.18);
  font-family: var(--mono); font-size: 11px; font-weight: 700; letter-spacing: 0.12em; text-transform: uppercase;
  color: #e6f4ff;
}
.hub-hero h1 {
  margin: 14px 0 10px;
  font-family: var(--display);
  font-size: clamp(28px, 5vw, 52px);
  line-height: 1.08;
  letter-spacing: -0.03em;
  background: linear-gradient(95deg, #ffffff 0%, #bae6fd 42%, #f9a8d4 76%, #fde047 100%);
  -webkit-background-clip: text;
  background-clip: text;
  color: transparent;
}
.hub-hero p {
  margin: 0 auto;
  max-width: 620px;
  font-size: clamp(14px, 1.8vw, 16px);
  line-height: 1.55;
  color: var(--muted);
}

/* ── Панель быстрого входа по коду + фильтры ── */
.hub-toolbar {
  display: flex; align-items: center; justify-content: space-between; gap: 14px; flex-wrap: wrap;
  padding: 14px 16px; margin-bottom: 24px;
  border-radius: 18px;
  background: var(--glass);
  border: 1px solid var(--line);
  backdrop-filter: blur(18px);
}
.hub-join {
  display: flex; align-items: center; gap: 8px; flex: 1; min-width: 260px; max-width: 440px;
}
.hub-join input {
  flex: 1; padding: 10px 14px; border-radius: 12px;
  border: 1.5px solid rgba(255,255,255,0.15);
  background: rgba(5, 10, 22, 0.8);
  font-family: var(--mono); font-size: 13px; font-weight: 700;
  outline: none;
}
.hub-join input:focus { border-color: #38bdf8; box-shadow: 0 0 0 3px rgba(56,189,248,0.22); }
.hub-join button {
  padding: 10px 16px; border-radius: 12px; border: 0; cursor: pointer;
  background: linear-gradient(135deg, #38bdf8, #818cf8);
  color: #061326; font-weight: 800; font-size: 13px;
  transition: transform 0.12s, filter 0.15s;
}
.hub-join button:hover { transform: translateY(-1px); filter: brightness(1.08); }

.hub-tabs { display: flex; gap: 6px; flex-wrap: wrap; }
.hub-tab {
  padding: 8px 14px; border-radius: 999px;
  border: 1px solid var(--line); background: rgba(255,255,255,0.04);
  color: var(--muted); font-size: 12px; font-weight: 700; cursor: pointer;
  transition: all 0.16s;
}
.hub-tab:hover { color: #fff; border-color: rgba(255,255,255,0.26); }
.hub-tab.active {
  background: #ffffff; color: #091020; border-color: transparent;
}

/* ── Сетка красочных карточек игр ── */
.hub-cards {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(320px, 1fr));
  gap: 18px;
}
.g-card {
  position: relative; overflow: hidden;
  display: flex; flex-direction: column; justify-content: space-between; gap: 14px;
  padding: 20px; border-radius: 22px;
  background: var(--grad);
  border: 1.5px solid color-mix(in srgb, var(--ac) 38%, rgba(255,255,255,0.12));
  box-shadow: 0 14px 36px rgba(0, 0, 0, 0.36);
  transition: transform 0.22s cubic-bezier(0.22, 1, 0.36, 1), border-color 0.2s, box-shadow 0.22s;
}
.g-card::before {
  content: ''; position: absolute; right: -42px; top: -42px;
  width: 150px; height: 150px; border-radius: 50%;
  background: radial-gradient(circle, color-mix(in srgb, var(--ac) 45%, transparent), transparent 70%);
  pointer-events: none;
}
.g-card:hover {
  transform: translateY(-5px);
  border-color: var(--ac);
  box-shadow: 0 22px 46px rgba(0, 0, 0, 0.5), 0 0 30px color-mix(in srgb, var(--ac) 26%, transparent);
}
.g-card-top {
  display: flex; align-items: flex-start; justify-content: space-between; gap: 12px;
}
.g-ico {
  width: 56px; height: 56px; border-radius: 16px;
  display: grid; place-items: center; font-size: 30px;
  background: rgba(255, 255, 255, 0.1);
  border: 1px solid rgba(255, 255, 255, 0.2);
  box-shadow: 0 8px 20px rgba(0, 0, 0, 0.3);
}
.g-badges { display: flex; flex-direction: column; align-items: flex-end; gap: 5px; }
.g-badge {
  padding: 4px 10px; border-radius: 999px;
  font-family: var(--mono); font-size: 10px; font-weight: 700; text-transform: uppercase; letter-spacing: 0.08em;
  background: color-mix(in srgb, var(--ac) 24%, rgba(7,11,23,0.7));
  border: 1px solid color-mix(in srgb, var(--ac) 60%, transparent);
  color: #fff;
}
.g-live {
  display: none; align-items: center; gap: 5px;
  padding: 3px 9px; border-radius: 999px;
  background: rgba(16, 185, 129, 0.2); border: 1px solid rgba(16, 185, 129, 0.55);
  color: #6ee7b7; font-family: var(--mono); font-size: 10px; font-weight: 700;
}
.g-live.on { display: inline-flex; }
.g-live i { width: 6px; height: 6px; border-radius: 50%; background: #34d399; box-shadow: 0 0 8px #34d399; }

.g-title {
  margin: 0; font-family: var(--display); font-size: 20px; font-weight: 700; letter-spacing: -0.02em;
}
.g-sub {
  margin: 3px 0 8px; font-family: var(--mono); font-size: 11px; color: var(--ac); font-weight: 700;
}
.g-desc {
  margin: 0; font-size: 13px; line-height: 1.5; color: #cbd7ec;
}
.g-meta {
  display: flex; gap: 12px; flex-wrap: wrap;
  font-family: var(--mono); font-size: 11px; color: #9db2d1;
}
.g-actions {
  display: flex; gap: 8px; margin-top: 2px;
}
.g-btn {
  flex: 1; display: inline-flex; align-items: center; justify-content: center; gap: 6px;
  padding: 11px 14px; border-radius: 13px; border: 0; cursor: pointer;
  font-weight: 800; font-size: 13px;
  background: linear-gradient(135deg, var(--ac), var(--ac2));
  color: #07101f;
  box-shadow: 0 8px 20px color-mix(in srgb, var(--ac) 32%, transparent);
  transition: transform 0.12s, filter 0.14s;
}
.g-btn:hover { transform: translateY(-1px); filter: brightness(1.08); }
.g-btn-sec {
  padding: 11px 13px; border-radius: 13px;
  border: 1px solid rgba(255,255,255,0.18); background: rgba(255,255,255,0.06);
  color: #e2ecff; font-weight: 700; font-size: 12px; cursor: pointer;
}
.g-btn-sec:hover { border-color: var(--ac); background: rgba(255,255,255,0.12); }

.hub-foot {
  margin-top: 40px; padding-top: 18px; border-top: 1px solid var(--line);
  display: flex; justify-content: space-between; flex-wrap: wrap; gap: 10px;
  font-family: var(--mono); font-size: 11px; color: #6e81a0;
}

.hub-toast {
  position: fixed; bottom: 22px; left: 50%; transform: translate(-50%, 16px); z-index: 90;
  padding: 10px 18px; border-radius: 12px;
  background: #0d162d; border: 1.5px solid #38bdf8; color: #fff;
  font-size: 13px; font-weight: 700; opacity: 0; pointer-events: none; transition: 0.2s;
}
.hub-toast.on { opacity: 1; transform: translate(-50%, 0); }

.hidden { display: none !important; }
`;

export const GAMES_HUB_CLIENT_SCRIPT = String.raw`(function () {
  var toastEl = document.getElementById('hubToast');
  var tTimer = 0;
  function toast(m) {
    if (!toastEl) return;
    toastEl.textContent = m;
    toastEl.classList.add('on');
    clearTimeout(tTimer);
    tTimer = setTimeout(function () { toastEl.classList.remove('on'); }, 2400);
  }

  // Filter tabs
  var cards = Array.prototype.slice.call(document.querySelectorAll('.g-card'));
  document.querySelectorAll('[data-hub-filter]').forEach(function (btn) {
    btn.addEventListener('click', function () {
      document.querySelectorAll('[data-hub-filter]').forEach(function (b) { b.classList.remove('active'); });
      btn.classList.add('active');
      var f = btn.getAttribute('data-hub-filter');
      cards.forEach(function (c) {
        var tags = c.getAttribute('data-tags') || '';
        c.classList.toggle('hidden', f !== 'all' && tags.indexOf(f) === -1);
      });
    });
  });

  // Universal join by room code or pasted invite link
  var PREFIX_MAP = {
    CDN: '/games/codenames/room/',
    BNK: '/games/bunker/room/',
    MAF: '/games/mafia/room/',
    SPY: '/games/spy/room/',
    DRW: '/games/draw/room/',
    BLF: '/games/bluff/room/',
    WAV: '/games/wavelength/room/',
    QIZ: '/games/quiz/room/',
    SIG: '/games/sigame/room/',
    MUS: '/games/music/room/',
    GAR: '/games/gartic/room/',
    BMB: '/games/bomb/room/',
    UNO: '/games/uno/room/',
    DRK: '/games/durak/room/',
    AVL: '/games/avalon/room/',
    WHO: '/games/whoami/room/',
    ALS: '/games/alias/room/',
    WRD: '/games/wordle/room/',
    SHP: '/games/battleship/room/',
    KRL: '/krillion/room/',
  };
  var codeInp = document.getElementById('hubCodeInput');
  function goCode() {
    var raw = (codeInp && codeInp.value || '').trim();
    if (!raw) { toast('Вставь код комнаты (например BNK-7X4M или ссылку)'); return; }
    var urlMatch = raw.match(/(\/(?:games\/[a-z]+\/room|krillion\/room)\/[A-Za-z0-9-]+)/i);
    if (urlMatch) { window.location.href = urlMatch[1]; return; }
    var code = raw.toUpperCase().replace(/[^A-Z0-9-]/g, '');
    var pref = code.slice(0, 3);
    if (PREFIX_MAP[pref]) {
      window.location.href = PREFIX_MAP[pref] + encodeURIComponent(code);
      return;
    }
    toast('Неизвестный префикс кода. Используй полную ссылку или код вида CDN-XXXX / BNK-XXXX / MAF-XXXX.');
  }
  var goBtn = document.getElementById('hubCodeBtn');
  if (goBtn) goBtn.addEventListener('click', goCode);
  if (codeInp) codeInp.addEventListener('keydown', function (e) { if (e.key === 'Enter') goCode(); });

  // Instant room creation from card CTA
  document.querySelectorAll('[data-create-game]').forEach(function (btn) {
    btn.addEventListener('click', function () {
      var gid = btn.getAttribute('data-create-game');
      if (!gid) return;
      btn.disabled = true;
      fetch('/api/games/' + encodeURIComponent(gid) + '/rooms', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: '{}',
      })
        .then(function (r) { return r.json(); })
        .then(function (d) {
          if (d && d.invitePath) {
            window.location.href = d.invitePath;
          } else {
            btn.disabled = false;
            toast('Не удалось создать комнату');
          }
        })
        .catch(function () {
          btn.disabled = false;
          toast('Ошибка сети при создании комнаты');
        });
    });
  });

  // Live active rooms counters
  fetch('/api/games/active')
    .then(function (r) { return r.json(); })
    .then(function (data) {
      if (!data || !data.stats) return;
      Object.keys(data.stats).forEach(function (gid) {
        var st = data.stats[gid];
        var el = document.querySelector('[data-live-id="' + gid + '"]');
        if (el && st && st.rooms > 0) {
          el.classList.add('on');
          el.innerHTML = '<i></i>' + st.players + ' в игре (' + st.rooms + ')';
        }
      });
    })
    .catch(function () {});
})();
`;

const GAME_FILTER_TAGS: Record<string, string> = {
  codenames: 'social team',
  bunker: 'social voice',
  mafia: 'social voice',
  spy: 'social voice',
  avalon: 'social voice',
  whoami: 'social voice',
  alias: 'social team',
  draw: 'fun creative',
  gartic: 'fun creative',
  bluff: 'fun voice',
  wavelength: 'fun voice',
  bomb: 'fun words',
  wordle: 'fun words quiz',
  uno: 'cards duel',
  durak: 'cards duel',
  battleship: 'cards duel',
  quiz: 'quiz',
  sigame: 'quiz',
  music: 'quiz fun',
  krillion: 'quiz fun',
  craft: 'fun sandbox',
};

export function renderGamesHubPage(options?: { publicBaseUrl?: string | null }): string {
  const baseUrl = options?.publicBaseUrl?.replace(/\/$/, '') ?? '';
  const totalGames = PARTY_GAME_CATALOG.length;
  const cardsHtml = PARTY_GAME_CATALOG.map((g) => {
    const isDirect = g.id === 'krillion' || g.id === 'craft';
    const ctaBtn =
      g.id === 'krillion'
        ? `<a class="g-btn" href="/krillion">🦐 Играть сейчас →</a>`
        : g.id === 'craft'
          ? `<a class="g-btn" href="/games/craft">⛏️ Войти в 3D-мир 24/7 →</a>`
          : `<button type="button" class="g-btn" data-create-game="${escape(g.id)}">⚡ Создать комнату</button>`;
    const secBtn = isDirect
      ? ''
      : `<a class="g-btn-sec" href="${escape(g.href)}">Открыть</a>`;
    return `<article class="g-card" data-tags="${GAME_FILTER_TAGS[g.id] ?? 'all'}" style="--ac:${g.accent};--ac2:${g.accent2};--grad:${g.gradient}">
      <div>
        <div class="g-card-top">
          <div class="g-ico">${g.emoji}</div>
          <div class="g-badges">
            <span class="g-badge">${escape(g.badge)}</span>
            <span class="g-live" data-live-id="${escape(g.id)}"></span>
          </div>
        </div>
        <h2 class="g-title" style="margin-top:14px">${escape(g.title)}</h2>
        <div class="g-sub">${escape(g.subtitle)}</div>
        <p class="g-desc">${escape(g.tagline)}</p>
      </div>
      <div>
        <div class="g-meta" style="margin-bottom:12px">
          <span>👥 ${escape(g.players)}</span>
          <span>⏱ ${escape(g.duration)}</span>
          <span>🔗 По ссылке</span>
        </div>
        <div class="g-actions">${ctaBtn}${secBtn}</div>
      </div>
    </article>`;
  }).join('\n');

  return `<!doctype html>
<html lang="ru">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="color-scheme" content="dark">
<title>Игровой клуб — ${totalGames} мультиплеерных игр по ссылке (SIGame, Codenames, Бункер, Мафия, UNO, Дурак, GigaCraft 3D)</title>
<meta name="description" content="${totalGames} бесплатных мультиплеерных игр для компании в Discord по одной ссылке — без регистрации и скачивания.">
<meta property="og:title" content="🎮 Игровой клуб сервера — ${totalGames} игр по одной ссылке">
<meta property="og:description" content="Своя Игра (.siq), Угадай мелодию, Кодовые имена, Бункер, Мафия, Авалон, Шпион, UNO, Дурак, Сломанный телефон, Бомба, Крокодил, Krillion и 3D-мир GigaCraft!">
${baseUrl ? `<meta property="og:url" content="${escape(`${baseUrl}/games`)}">` : ''}
<meta name="theme-color" content="#0b1020">
<link rel="icon" href="${FAVICON}">
${FONT_LINKS}
<style>${HUB_STYLE}</style>
</head>
<body>
<div class="hub-bg" aria-hidden="true"></div>
<div class="hub-grid-fx" aria-hidden="true"></div>

<header class="hub-top">
  <a class="hub-brand" href="/games">
    <span class="hub-brand-dot">🎮</span>
    <span>ИГРОВОЙ КЛУБ</span>
  </a>
  <nav class="hub-nav">
    <a class="hub-chip" href="/worlds">← Миры</a>
    <a class="hub-chip" href="/krillion">🦐 Krillion</a>
    <a class="hub-chip" href="/apps">⬇ Софт</a>
    <a class="hub-chip" href="/hall">Зал славы</a>
  </nav>
</header>

<main class="hub-wrap">
  <section class="hub-hero">
    <span class="hub-eyebrow">⚡ ${totalGames} МУЛЬТИПЛЕЕРНЫХ ИГР · БЕЗ РЕГИСТРАЦИИ · РЕАЛЬНОЕ ВРЕМЯ</span>
    <h1>Собирай друзей в один клик</h1>
    <p>Создай комнату, кинь ссылку в Discord — и играйте вместе прямо в браузере с телефона или ПК. Тайные роли защищены сервером, музыка и паки SIGame работают прямо в браузере.</p>
  </section>

  <section class="hub-toolbar">
    <div class="hub-join">
      <input id="hubCodeInput" placeholder="Код комнаты (SIG-..., UNO-..., BNK-...) или ссылка" autocomplete="off">
      <button type="button" id="hubCodeBtn">Войти →</button>
    </div>
    <div class="hub-tabs">
      <button type="button" class="hub-tab active" data-hub-filter="all">Все игры (${totalGames})</button>
      <button type="button" class="hub-tab" data-hub-filter="social">🗣️ Роли и голос</button>
      <button type="button" class="hub-tab" data-hub-filter="quiz">🧠 Квизы и музыка</button>
      <button type="button" class="hub-tab" data-hub-filter="cards">🃏 Карты и 1v1</button>
      <button type="button" class="hub-tab" data-hub-filter="fun">🎨 Угар и 3D</button>
    </div>
  </section>

  <section class="hub-cards" id="hubCards">
    ${cardsHtml}
  </section>

  <section style="margin-top:42px">
    <div style="display:flex;align-items:baseline;justify-content:space-between;gap:12px;flex-wrap:wrap;margin-bottom:16px">
      <div>
        <span class="hub-eyebrow" style="font-size:10px">🌐 OPEN-SOURCE ЗАЛ · 0 МБ НАГРУЗКИ НА ХОСТИНГ · БЕСПЛАТНО</span>
        <h2 style="margin:8px 0 4px;font-family:var(--display);font-size:clamp(20px,3vw,28px)">Крупные открытые браузерные хиты</h2>
        <p style="margin:0;font-size:13px;color:var(--muted)">Официальные бесплатные open-source мультиплеерные миры прямо в браузере — без скачивания и регистрации.</p>
      </div>
    </div>
    <div class="hub-cards">
      <article class="g-card" style="--ac:#22d3ee;--ac2:#3b82f6;--grad:linear-gradient(135deg,#072538 0%,#0f1a3e 100%)">
        <div>
          <div class="g-card-top"><div class="g-ico">🌍</div><div class="g-badges"><span class="g-badge">RTS · Open Source</span></div></div>
          <h3 class="g-title" style="margin-top:12px">OpenFront.io</h3>
          <div class="g-sub">Глобальная стратегия · 20–100 игроков</div>
          <p class="g-desc">Захват стран на карте мира, альянсы, флот, ядерные удары и приватные лобби с друзьями по коду!</p>
        </div>
        <div class="g-actions"><a class="g-btn" href="https://openfront.io" target="_blank" rel="noopener noreferrer">🌍 Открыть лобби ↗</a></div>
      </article>
      <article class="g-card" style="--ac:#f97316;--ac2:#ef4444;--grad:linear-gradient(135deg,#331407 0%,#350c12 100%)">
        <div>
          <div class="g-card-top"><div class="g-ico">🔫</div><div class="g-badges"><span class="g-badge">Battle Royale · MIT</span></div></div>
          <h3 class="g-title" style="margin-top:12px">Suroi</h3>
          <div class="g-sub">2D Королевская битва · Сквады</div>
          <p class="g-desc">Открытый наследник surviv.io: лут, здания, десятки пушек, сужающаяся зона и игра отрядом по ссылке!</p>
        </div>
        <div class="g-actions"><a class="g-btn" href="https://suroi.io" target="_blank" rel="noopener noreferrer">🔫 В бой сквадом ↗</a></div>
      </article>
      <article class="g-card" style="--ac:#84cc16;--ac2:#10b981;--grad:linear-gradient(135deg,#152e09 0%,#072b21 100%)">
        <div>
          <div class="g-card-top"><div class="g-ico">🧱</div><div class="g-badges"><span class="g-badge">Minecraft Classic · WASM</span></div></div>
          <h3 class="g-title" style="margin-top:12px">ClassiCube</h3>
          <div class="g-sub">60 FPS WebGL · Серверы 24/7</div>
          <p class="g-desc">Легендарный открытый движок Minecraft Classic в браузере с сотнями 24/7 серверов, паркуром и стройкой!</p>
        </div>
        <div class="g-actions"><a class="g-btn" href="https://www.classicube.net/server/play/" target="_blank" rel="noopener noreferrer">🧱 Запустить в браузере ↗</a></div>
      </article>
      <article class="g-card" style="--ac:#38bdf8;--ac2:#6366f1;--grad:linear-gradient(135deg,#07243b 0%,#181744 100%)">
        <div>
          <div class="g-card-top"><div class="g-ico">🚢</div><div class="g-badges"><span class="g-badge">Rust + WASM</span></div></div>
          <h3 class="g-title" style="margin-top:12px">mk48.io</h3>
          <div class="g-sub">Морские баталии · Подлодки и линкоры</div>
          <p class="g-desc">Open-source морской экшен от катера до авианосца и атомной подлодки в одной живой акватории!</p>
        </div>
        <div class="g-actions"><a class="g-btn" href="https://mk48.io" target="_blank" rel="noopener noreferrer">🚢 Выйти в море ↗</a></div>
      </article>
      <article class="g-card" style="--ac:#a855f7;--ac2:#ec4899;--grad:linear-gradient(135deg,#250d3f 0%,#350b24 100%)">
        <div>
          <div class="g-card-top"><div class="g-ico">⚔️</div><div class="g-badges"><span class="g-badge">RTS · Rust + WASM</span></div></div>
          <h3 class="g-title" style="margin-top:12px">Kiomet</h3>
          <div class="g-sub">Быстрая RTS · Захват башен</div>
          <p class="g-desc">Защищай короля, захватывай башни снабжения и дави соперников армиями в реальном времени.</p>
        </div>
        <div class="g-actions"><a class="g-btn" href="https://kiomet.com" target="_blank" rel="noopener noreferrer">⚔️ Начать захват ↗</a></div>
      </article>
      <article class="g-card" style="--ac:#facc15;--ac2:#f97316;--grad:linear-gradient(135deg,#302205 0%,#341406 100%)">
        <div>
          <div class="g-card-top"><div class="g-ico">🏛️</div><div class="g-badges"><span class="g-badge">4X Strategy · GPL</span></div></div>
          <h3 class="g-title" style="margin-top:12px">Freeciv Web</h3>
          <div class="g-sub">Цивилизация в браузере</div>
          <p class="g-desc">Полноценная открытая 4X-стратегия от каменного века до космоса — можно играть с друзьями по сети!</p>
        </div>
        <div class="g-actions"><a class="g-btn" href="https://www.freecivweb.org" target="_blank" rel="noopener noreferrer">🏛️ Основать империю ↗</a></div>
      </article>
    </div>
  </section>

  <footer class="hub-foot">
    <span>${escape(SERVER_CREDIT)}</span>
    <span>Реальное время (SSE) · Античит на сервере · 8-bit звук</span>
  </footer>
</main>

<div class="hub-toast" id="hubToast" role="status"></div>
<script>${GAMES_HUB_CLIENT_SCRIPT}</script>
</body>
</html>`;
}
