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
.g-art {
  height: 44px; border-radius: 12px; margin: 12px 0 4px; padding: 0 12px;
  display: flex; align-items: center; justify-content: space-between; gap: 8px;
  font-family: var(--mono); font-size: 10px; font-weight: 800; letter-spacing: 0.08em;
  overflow: hidden; position: relative;
  border: 1px solid rgba(255,255,255,0.16);
}
.g-art.art-light {
  color: #16181d; border-color: rgba(15,23,42,0.22);
  box-shadow: inset 0 1px 0 rgba(255,255,255,0.7);
}
.g-art.art-crt {
  background: repeating-linear-gradient(0deg, rgba(250,204,21,0.09) 0 2px, transparent 2px 4px), #0a0f06;
  color: #facc15; border-color: rgba(250,204,21,0.45);
}
.g-art.art-felt {
  background: radial-gradient(circle at 50% 40%, #146c43, #07331e);
  color: #fde68a; border-color: rgba(250,204,21,0.48);
}
.g-art.art-radar {
  background: radial-gradient(circle at 20% 50%, rgba(52,211,153,0.34), transparent 55%), #021714;
  color: #34d399; border-color: rgba(52,211,153,0.45);
}
.g-art.art-studio {
  background: repeating-linear-gradient(90deg, rgba(255,255,255,0.14) 0 6px, transparent 6px 14px) top/100% 4px no-repeat,
    repeating-linear-gradient(90deg, rgba(255,255,255,0.14) 0 6px, transparent 6px 14px) bottom/100% 4px no-repeat,
    linear-gradient(90deg, #21090f, #120c14);
  color: #fca5a5; border-color: rgba(239,68,68,0.55);
}
.g-art.art-sketch {
  background: linear-gradient(rgba(59,130,246,0.12) 1px, transparent 1px) 0 0/12px 12px,
    linear-gradient(90deg, rgba(59,130,246,0.12) 1px, transparent 1px) 0 0/12px 12px, #fffdf7;
  color: #1e293b; border: 2px solid #1e293b; box-shadow: 3px 3px 0 #1e293b;
}
.g-art.art-tier {
  background: linear-gradient(90deg, #ef4444 0 16%, #f97316 16% 32%, #facc15 32% 48%, #4ade80 48% 64%, #38bdf8 64% 80%, #a855f7 80% 100%);
  color: #09090b; border-color: rgba(255,255,255,0.35);
}
.g-art.art-krillion {
  background: linear-gradient(90deg, #7dd3fc 0%, #0284c7 45%, #1e1b4b 100%);
  color: #fff; border-color: rgba(56,217,240,0.55);
}
.g-art.art-pop {
  background: linear-gradient(135deg, #2b0a5e, #6d1064);
  color: #fde047; border: 2px solid #09090b; box-shadow: 3px 3px 0 #facc15;
}
.g-art.art-paper {
  background: linear-gradient(135deg, #f6eedc, #eadbc0);
  color: #2b1d12; border-color: #9a6b3e;
}
.g-art.art-monopoly {
  background: linear-gradient(90deg, #d62828 0 34%, #dceee0 34% 100%);
  color: #122117; border: 2px solid #122117;
}
.g-art.art-cork {
  background: linear-gradient(135deg, #e7cda2, #d5b27c);
  color: #291c0d; border-color: #9c7238;
}
.g-art.art-news {
  background: #f7f6f1; color: #111; border: 1.5px solid #222;
}
.g-art.art-velvet {
  background: linear-gradient(135deg, #2a0612, #12040a);
  color: #f6d379; border-color: rgba(246,211,121,0.48);
}
.g-art.art-tv {
  background: radial-gradient(ellipse at 50% 0%, rgba(250,204,21,0.35), transparent 65%), #071952;
  color: #fef08a; border-color: rgba(250,204,21,0.55);
}
.g-art.art-vinyl {
  background: linear-gradient(90deg, #1b0633, #3a0b3e);
  color: #f472b6; border-color: rgba(244,114,182,0.5);
}
.g-art.art-meme {
  background: linear-gradient(135deg, #121218, #1d2b0c);
  color: #bef264; border: 2px solid #a3e635; box-shadow: 3px 3px 0 #f43f5e;
}
.g-art.art-interrog {
  background: radial-gradient(circle at 50% 0%, rgba(148,163,184,0.3), transparent 70%), #0a0f16;
  color: #fda4af; border-color: rgba(244,63,94,0.5);
}
.g-art.art-stone {
  background: radial-gradient(circle at 20% 50%, rgba(251,146,60,0.28), transparent 60%), #1a120b;
  color: #fcd34d; border-color: rgba(251,191,36,0.45);
}
.g-art.art-retro70 {
  background: linear-gradient(90deg, #4a2c18 0 26%, #f4ebd9 26% 100%);
  color: #4a2c18; border-color: #8b5a2b;
}
.g-art.art-voxel {
  background: linear-gradient(90deg, #3f6212 0 50%, #0e7490 50% 100%);
  color: #ecfccb; border-color: rgba(163,230,53,0.5);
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
    DUB: '/games/dub/room/',
    MEM: '/games/meme/room/',
    IMP: '/games/imposter/room/',
    TIR: '/games/tierlist/room/',
    PKR: '/games/poker/room/',
    MON: '/games/monopoly/room/',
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
  dub: 'viral fun voice creative',
  meme: 'viral fun creative',
  imposter: 'viral social voice',
  tierlist: 'viral fun voice',
  poker: 'cards duel',
  monopoly: 'cards social',
  codenames: 'social team',
  bunker: 'social voice viral',
  mafia: 'social voice',
  spy: 'social voice',
  avalon: 'social voice',
  whoami: 'social voice',
  alias: 'social team',
  draw: 'fun creative',
  gartic: 'viral fun creative',
  bluff: 'fun voice',
  wavelength: 'fun voice viral',
  bomb: 'fun words',
  wordle: 'fun words quiz',
  uno: 'cards duel',
  durak: 'cards duel',
  battleship: 'cards duel',
  quiz: 'quiz',
  sigame: 'quiz viral',
  music: 'quiz fun viral',
  krillion: 'quiz fun viral',
  craft: 'fun sandbox',
};

const CARD_ART_PREVIEW: Record<string, { cls: string; left: string; right: string }> = {
  dub: { cls: 'art-studio', left: '● ON AIR · 35MM', right: '🎙️ МИКШЕР + SFX' },
  meme: { cls: 'art-meme', left: 'TOP TEXT / BOTTOM', right: '👍 😐 👎 ШОУ' },
  imposter: { cls: 'art-interrog', left: 'CLASSIFIED · ДОПРОС', right: '1 ПОДСКАЗКА' },
  tierlist: { cls: 'art-tier', left: 'S · A · B · C · D · F', right: '🔥 РАЗДОР' },
  poker: { cls: 'art-felt', left: '♠ ♥ ♦ ♣ VIP СТОЛ', right: 'ALL-IN' },
  monopoly: { cls: 'art-monopoly art-light', left: 'МОНОПОЛИЯ', right: '🎲 24 КЛЕТКИ · 🏨' },
  codenames: { cls: 'art-paper art-light', left: 'TOP SECRET DOSSIER', right: '5×5 АГЕНТЫ' },
  bunker: { cls: 'art-crt', left: 'VAULT-OS // CRT', right: '☢ РАДИАЦИЯ' },
  mafia: { cls: 'art-velvet', left: 'CHICAGO 1932 · NOIR', right: '🌙 НОЧЬ / ДЕНЬ' },
  spy: { cls: 'art-paper art-light', left: '✈ PASSPORT STAMP', right: '50+ ЛОКАЦИЙ' },
  draw: { cls: 'art-sketch art-light', left: '✏ СКЕТЧБУК', right: 'LIVE CANVAS' },
  gartic: { cls: 'art-sketch art-light', left: '🖍 СТИКЕРБУК', right: 'АЛЬБОМ-ШОУ' },
  bluff: { cls: 'art-pop', left: 'POP-ART TV SHOW', right: 'JACKBOX VIBE' },
  quiz: { cls: 'art-pop', left: '⚡ АРЕНА ШОУ', right: 'СТРИК ×2' },
  wavelength: { cls: 'art-retro70 art-light', left: 'FM 70s', right: '📡 ШКАЛА' },
  sigame: { cls: 'art-tv', left: '● В ЭФИРЕ · ТАБЛО', right: '10 ПАКОВ + .SIQ' },
  music: { cls: 'art-vinyl', left: '💿 ВИНИЛ-КЛУБ', right: '30с ITUNES' },
  bomb: { cls: 'art-studio', left: '💣 ФИТИЛЬ 8 СЕК', right: 'СЛОГ → СЛОВО' },
  uno: { cls: 'art-felt', left: '🃏 +2 / +4 СТЭКИНГ', right: 'КАРНАВАЛ' },
  durak: { cls: 'art-felt', left: '♣ ЗЕЛЁНОЕ СУКНО', right: '36 КАРТ' },
  avalon: { cls: 'art-stone', left: '⚔ КРУГЛЫЙ СТОЛ', right: 'СУРГУЧ' },
  whoami: { cls: 'art-cork art-light', left: '📌 ПРОБКОВАЯ ДОСКА', right: 'СТИКЕР' },
  alias: { cls: 'art-cork art-light', left: '⏳ 60 СЕК · КАРТЫ', right: 'КОМАНДЫ' },
  wordle: { cls: 'art-news art-light', left: 'THE DAILY 5×6', right: '🟩🟨⬜' },
  battleship: { cls: 'art-radar', left: '◎ СОНАР 10×10', right: 'ЗАЛП 1v1' },
  krillion: { cls: 'art-krillion', left: '📺 CRT · 1 900+ ТЕМ', right: '🦐 7 000М' },
  craft: { cls: 'art-voxel', left: '⛏ 60 FPS WEBGL', right: 'МИР 24/7' },
};

export interface EmbeddedArenaGame {
  readonly slug: string;
  readonly title: string;
  readonly subtitle: string;
  readonly desc: string;
  readonly emoji: string;
  readonly badge: string;
  readonly embedUrl: string;
  readonly accent: string;
  readonly accent2: string;
  readonly gradient: string;
  readonly cta: string;
}

/**
 * Только проверенные Open-Source браузерные хиты без X-Frame-Options/frame-ancestors,
 * которые запускаются прямо ВНУТРИ нашего сайта (`/games/arena/:slug`) без ухода на внешние сайты!
 */
export const EMBEDDED_ARENA_GAMES: readonly EmbeddedArenaGame[] = [
  {
    slug: 'suroi',
    title: 'Suroi',
    subtitle: '2D Королевская битва · Сквады',
    desc: 'Открытый наследник surviv.io: лут, здания, десятки пушек, сужающаяся зона и игра отрядом прямо внутри нашего сайта!',
    emoji: '🔫',
    badge: 'Battle Royale · MIT',
    embedUrl: 'https://suroi.io',
    accent: '#f97316',
    accent2: '#ef4444',
    gradient: 'linear-gradient(135deg,#331407 0%,#350c12 100%)',
    cta: '🔫 Играть внутри сайта',
  },
  {
    slug: 'classicube',
    title: 'ClassiCube',
    subtitle: 'Minecraft Classic · 60 FPS WebGL',
    desc: 'Легендарный открытый движок Minecraft Classic прямо в окне нашего сайта с 24/7 серверами, паркуром и стройкой!',
    emoji: '🧱',
    badge: 'Minecraft · WASM',
    embedUrl: 'https://www.classicube.net/server/play/',
    accent: '#84cc16',
    accent2: '#10b981',
    gradient: 'linear-gradient(135deg,#152e09 0%,#072b21 100%)',
    cta: '🧱 Играть внутри сайта',
  },
  {
    slug: 'mk48',
    title: 'mk48.io',
    subtitle: 'Морские баталии · Подлодки и линкоры',
    desc: 'Open-source морской экшен от катера до авианосца и атомной подлодки в одной живой акватории!',
    emoji: '🚢',
    badge: 'Rust + WASM',
    embedUrl: 'https://mk48.io',
    accent: '#38bdf8',
    accent2: '#6366f1',
    gradient: 'linear-gradient(135deg,#07243b 0%,#181744 100%)',
    cta: '🚢 Играть внутри сайта',
  },
  {
    slug: 'kiomet',
    title: 'Kiomet',
    subtitle: 'Быстрая RTS · Захват башен',
    desc: 'Защищай короля, захватывай башни снабжения и дави соперников армиями в реальном времени.',
    emoji: '⚔️',
    badge: 'RTS · Rust + WASM',
    embedUrl: 'https://kiomet.com',
    accent: '#a855f7',
    accent2: '#ec4899',
    gradient: 'linear-gradient(135deg,#250d3f 0%,#350b24 100%)',
    cta: '⚔️ Играть внутри сайта',
  },
  {
    slug: 'freeciv',
    title: 'Freeciv Web',
    subtitle: 'Цивилизация в браузере',
    desc: 'Полноценная открытая 4X-стратегия от каменного века до космоса — прямо внутри сайта!',
    emoji: '🏛️',
    badge: '4X Strategy · GPL',
    embedUrl: 'https://www.freecivweb.org',
    accent: '#facc15',
    accent2: '#f97316',
    gradient: 'linear-gradient(135deg,#302205 0%,#341406 100%)',
    cta: '🏛️ Играть внутри сайта',
  },
];

export const EMBEDDED_ARENA_BY_SLUG: ReadonlyMap<string, EmbeddedArenaGame> = new Map(
  EMBEDDED_ARENA_GAMES.map((g) => [g.slug, g]),
);

export function renderEmbeddedArenaPage(game: EmbeddedArenaGame): string {
  return `<!doctype html>
<html lang="ru">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="color-scheme" content="dark">
<title>${escape(game.title)} — Игровой клуб</title>
<link rel="icon" href="${FAVICON}">
${FONT_LINKS}
<style>
*,*::before,*::after{box-sizing:border-box}
html,body{margin:0;padding:0;height:100%;overflow:hidden;background:#050812;color:#f5f7ff;font-family:'Inter',system-ui,sans-serif;display:flex;flex-direction:column}
.ar-top{height:50px;flex:0 0 50px;display:flex;align-items:center;justify-content:space-between;gap:10px;padding:0 14px;background:rgba(7,11,23,0.95);border-bottom:1px solid rgba(255,255,255,0.12)}
.ar-l,.ar-r{display:flex;align-items:center;gap:8px}
.ar-btn{display:inline-flex;align-items:center;gap:6px;padding:6px 12px;border-radius:10px;border:1px solid rgba(255,255,255,0.16);background:rgba(255,255,255,0.06);color:#f1f5f9;font-size:12px;font-weight:700;text-decoration:none;cursor:pointer;transition:border-color 0.14s,background 0.14s}
.ar-btn:hover{border-color:${game.accent};background:rgba(255,255,255,0.12)}
.ar-title{display:inline-flex;align-items:center;gap:8px;font-family:'Unbounded','Inter',sans-serif;font-size:13px;font-weight:700}
.ar-badge{padding:3px 8px;border-radius:999px;font-family:'JetBrains Mono',monospace;font-size:10px;font-weight:700;background:color-mix(in srgb,${game.accent} 24%,rgba(0,0,0,0.5));border:1px solid ${game.accent};color:#fff}
.ar-frame-wrap{flex:1;position:relative;background:#000}
.ar-frame{width:100%;height:100%;border:0;display:block;background:#000}
</style>
</head>
<body>
<header class="ar-top">
  <div class="ar-l">
    <a class="ar-btn" href="/games">← Все игры</a>
    <span class="ar-title"><span>${game.emoji}</span><span>${escape(game.title)}</span></span>
    <span class="ar-badge">${escape(game.badge)}</span>
  </div>
  <div class="ar-r">
    <button type="button" class="ar-btn" id="arCopyBtn">🔗 Позвать друга</button>
    <button type="button" class="ar-btn" id="arFsBtn">⛶ Полный экран</button>
  </div>
</header>
<main class="ar-frame-wrap" id="arWrap">
  <iframe class="ar-frame" src="${escape(game.embedUrl)}" title="${escape(game.title)}" allow="fullscreen; gamepad; autoplay; clipboard-read; clipboard-write; pointer-lock" allowfullscreen></iframe>
</main>
<script>
(function(){
  var fsBtn = document.getElementById('arFsBtn');
  var wrap = document.getElementById('arWrap');
  if (fsBtn && wrap) {
    fsBtn.addEventListener('click', function(){
      if (!document.fullscreenElement && wrap.requestFullscreen) wrap.requestFullscreen().catch(function(){});
      else if (document.exitFullscreen) document.exitFullscreen().catch(function(){});
    });
  }
  var cp = document.getElementById('arCopyBtn');
  if (cp) {
    cp.addEventListener('click', function(){
      if (navigator.clipboard) navigator.clipboard.writeText(window.location.href).catch(function(){});
      cp.textContent = '✓ Ссылка скопирована';
      setTimeout(function(){ cp.textContent = '🔗 Позвать друга'; }, 1800);
    });
  }
})();
</script>
</body>
</html>`;
}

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
    const art = CARD_ART_PREVIEW[g.id];
    const artHtml = art
      ? `<div class="g-art ${art.cls}"><span>${escape(art.left)}</span><span>${escape(art.right)}</span></div>`
      : '';
    return `<article class="g-card" data-tags="${GAME_FILTER_TAGS[g.id] ?? 'all'}" style="--ac:${g.accent};--ac2:${g.accent2};--grad:${g.gradient}">
      <div>
        <div class="g-card-top">
          <div class="g-ico">${g.emoji}</div>
          <div class="g-badges">
            <span class="g-badge">${escape(g.badge)}</span>
            <span class="g-live" data-live-id="${escape(g.id)}"></span>
          </div>
        </div>
        ${artHtml}
        <h2 class="g-title" style="margin-top:8px">${escape(g.title)}</h2>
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

  const arenaCardsHtml = EMBEDDED_ARENA_GAMES.map(
    (g) => `<article class="g-card" style="--ac:${g.accent};--ac2:${g.accent2};--grad:${g.gradient}">
        <div>
          <div class="g-card-top"><div class="g-ico">${g.emoji}</div><div class="g-badges"><span class="g-badge">${escape(g.badge)}</span></div></div>
          <h3 class="g-title" style="margin-top:12px">${escape(g.title)}</h3>
          <div class="g-sub">${escape(g.subtitle)}</div>
          <p class="g-desc">${escape(g.desc)}</p>
        </div>
        <div class="g-actions"><a class="g-btn" href="/games/arena/${escape(g.slug)}">${escape(g.cta)}</a></div>
      </article>`,
  ).join('\n');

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
      <button type="button" class="hub-tab" data-hub-filter="viral">🔥 Тренды и Хиты</button>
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
        <span class="hub-eyebrow" style="font-size:10px">🌐 OPEN-SOURCE АРЕНА · ВНУТРИ НАШЕГО САЙТА · 0 МБ RAM</span>
        <h2 style="margin:8px 0 4px;font-family:var(--display);font-size:clamp(20px,3vw,28px)">Крупные открытые браузерные хиты</h2>
        <p style="margin:0;font-size:13px;color:var(--muted)">Запускаются прямо внутри нашего сайта без перехода на сторонние страницы и без установки.</p>
      </div>
    </div>
    <div class="hub-cards">
      ${arenaCardsHtml}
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
