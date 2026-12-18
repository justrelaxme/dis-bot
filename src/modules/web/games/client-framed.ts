/**
 * Клиентский скрипт для мультиплеерной игры «Кино / Аниме-Баттл (Framed)» (`framed`, `/games/framed`).
 *
 * Визуальный язык «35mm IMAX Projection Booth & Filmstrip Theater»:
 * - Палитра: обсидиан `#0a080d`, дымчатый бархат `#131018`, шлифованный металл `#1c1824`,
 *   Kodak amber-gold `#f59e0b` / `#fbbf24`, премьерный кармин `#dc2626` / `#e11d48`,
 *   тёплая кость `#faf6ee`, приглушённое серебро `#9e98a6`, волосяные рамки `rgba(255,246,232,0.11)`.
 * - Чистые inline SVG-иконки (`stroke-width="1.75"`), ноль эмодзи, ноль неоновых градиентов.
 * - 4 экрана: асимметричное 2-колоночное лобби проекторной, 35mm-кинозал (вмещается до 900px без прокрутки),
 *   контакт-лист из 6 кадров на раскрытии раунда и кинофестивальный пьедестал финала.
 * - Сохранение фокуса, текста и выпадающего автодополнения RU+EN при каждом SSE-тике через `lastSig`
 *   и точечный DOM-патчинг без перерисовки поля ввода.
 *
 * Vanilla ES2020, без внешних зависимостей.
 */

export const FRAMED_CLIENT_SCRIPT = String.raw`(function () {
  var API = window.PARTY_API;
  if (!API) return;

  // ── 1. Inject "35mm IMAX Projection Booth & Filmstrip Theater" CSS ──
  API.injectStyle('framedCinemaCss',
    'body[data-game="framed"]{' +
      '--frm-bg:#0a080d;--frm-surface:#131018;--frm-metal:#1c1824;--frm-metal-hi:#262131;' +
      '--frm-gold:#f59e0b;--frm-gold-hi:#fbbf24;--frm-gold-soft:rgba(245,158,11,0.14);' +
      '--frm-crimson:#dc2626;--frm-crimson-hi:#e11d48;--frm-crimson-deep:#881326;' +
      '--frm-ink:#faf6ee;--frm-muted:#9e98a6;--frm-dim:#6e6778;' +
      '--frm-ok:#22c55e;--frm-ok-hi:#4ade80;' +
      '--frm-hair:rgba(255,246,232,0.11);--frm-hair-hi:rgba(255,246,232,0.22)' +
    '}' +
    '.frm-wrap{display:flex;flex-direction:column;gap:14px;width:100%;max-width:1120px;margin:0 auto;padding-bottom:48px;color:var(--frm-ink,#faf6ee)}' +
    '.frm-svg{display:inline-block;vertical-align:middle;flex-shrink:0}' +
    '.frm-num{font-family:var(--mono);font-variant-numeric:tabular-nums}' +
    '.frm-hidden{display:none!important}' +

    /* Unified cinema buttons */
    '.frm-btn{display:inline-flex;align-items:center;justify-content:center;gap:7px;padding:9px 15px;' +
      'border-radius:9px;border:1px solid var(--frm-hair,rgba(255,246,232,0.11));' +
      'background:var(--frm-metal,#1c1824);color:var(--frm-ink,#faf6ee);' +
      'font-size:12.5px;font-weight:700;letter-spacing:0.01em;cursor:pointer;' +
      'transition:transform 0.08s,border-color 0.14s,background 0.14s,color 0.14s,box-shadow 0.14s}' +
    '.frm-btn:hover:not(:disabled){border-color:rgba(251,191,36,0.42);background:var(--frm-metal-hi,#262131);transform:translateY(-1px)}' +
    '.frm-btn:active:not(:disabled){transform:translateY(1px)}' +
    '.frm-btn:disabled{opacity:0.42;cursor:not-allowed}' +
    '.frm-btn-sm{padding:6px 11px;font-size:11.5px;border-radius:8px}' +
    '.frm-btn-gold{background:rgba(245,158,11,0.14);border-color:rgba(251,191,36,0.44);color:var(--frm-gold-hi,#fbbf24)}' +
    '.frm-btn-gold:hover:not(:disabled){background:rgba(245,158,11,0.22);border-color:rgba(251,191,36,0.72)}' +

    /* Sculpted Crimson-Amber Cinema Premiere CTA */
    '.frm-cta{position:relative;overflow:hidden;width:100%;display:inline-flex;align-items:center;justify-content:center;gap:9px;' +
      'padding:14px 22px;border-radius:11px;cursor:pointer;' +
      'background:linear-gradient(135deg,#e11d48 0%,#dc2626 54%,#d97706 100%);' +
      'border:1px solid rgba(254,243,199,0.28);color:#faf6ee;' +
      'font-family:var(--display);font-size:15px;font-weight:800;letter-spacing:0.09em;text-transform:uppercase;' +
      'text-shadow:0 1px 2px rgba(24,5,10,0.62);' +
      'box-shadow:inset 0 1px 0 rgba(255,246,232,0.34),0 4px 0 #6f111f,0 14px 30px rgba(220,38,38,0.32);' +
      'transition:transform 0.08s,box-shadow 0.14s,filter 0.14s}' +
    '.frm-cta:hover:not(:disabled){filter:brightness(1.07);transform:translateY(-1px);' +
      'box-shadow:inset 0 1px 0 rgba(255,246,232,0.44),0 5px 0 #6f111f,0 16px 36px rgba(225,29,72,0.4),0 0 22px rgba(245,158,11,0.22)}' +
    '.frm-cta:active:not(:disabled){transform:translateY(3px);box-shadow:inset 0 1px 0 rgba(255,246,232,0.22),0 1px 0 #6f111f}' +
    '.frm-cta:disabled{opacity:0.78;cursor:wait}' +
    '.frm-cta.preparing::after{content:"";position:absolute;left:0;right:0;bottom:0;height:4px;' +
      'background:repeating-linear-gradient(90deg,rgba(251,191,36,0.95) 0 14px,rgba(10,8,13,0.45) 14px 22px);' +
      'background-size:44px 4px;animation:frmReelSlide 0.65s linear infinite}' +
    '@keyframes frmReelSlide{from{background-position:0 0}to{background-position:44px 0}}' +
    '.frm-spin{display:inline-flex;animation:frmSpin 0.9s linear infinite}' +
    '@keyframes frmSpin{to{transform:rotate(360deg)}}' +

    /* ── SCREEN 1: LOBBY (Asymmetric 2-Column Projector Deck + Scoring & Crew) ── */
    '.frm-lobby-grid{display:grid;grid-template-columns:minmax(0,1.24fr) minmax(290px,0.76fr);gap:18px;align-items:start}' +
    '.frm-panel{background:linear-gradient(180deg,#16121d 0%,#100d15 100%);' +
      'border:1px solid var(--frm-hair,rgba(255,246,232,0.11));border-radius:14px;' +
      'box-shadow:0 22px 48px rgba(0,0,0,0.52),inset 0 1px 0 rgba(255,246,232,0.05);overflow:hidden}' +
    '.frm-deck-head{position:relative;padding:20px 22px 16px;' +
      'background:radial-gradient(ellipse at 12% 0%,rgba(245,158,11,0.11),transparent 62%),' +
        'radial-gradient(ellipse at 92% 0%,rgba(220,38,38,0.10),transparent 58%),#14101a;' +
      'border-bottom:1px solid var(--frm-hair,rgba(255,246,232,0.11))}' +
    '.frm-kicker{display:inline-flex;align-items:center;gap:6px;font-family:var(--mono);font-size:10px;font-weight:700;' +
      'letter-spacing:0.15em;text-transform:uppercase;color:var(--frm-gold-hi,#fbbf24)}' +
    '.frm-deck-title{margin:6px 0 0;font-family:var(--display);font-size:clamp(21px,2.5vw,27px);font-weight:800;' +
      'letter-spacing:0.01em;line-height:1.15;color:var(--frm-ink,#faf6ee)}' +
    '.frm-deck-sub{margin:5px 0 0;font-size:13px;line-height:1.45;color:var(--frm-muted,#9e98a6)}' +
    '.frm-deck-body{padding:18px 22px 22px;display:flex;flex-direction:column;gap:16px}' +
    '.frm-sec-lbl{display:flex;align-items:center;justify-content:space-between;gap:8px;' +
      'font-family:var(--mono);font-size:10px;font-weight:700;letter-spacing:0.13em;text-transform:uppercase;' +
      'color:var(--frm-muted,#9e98a6);margin-bottom:7px}' +

    /* Category 2x2 Plates */
    '.frm-cat-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:9px}' +
    '.frm-cat-btn{position:relative;display:flex;flex-direction:column;gap:3px;padding:12px 13px;border-radius:10px;' +
      'text-align:left;cursor:pointer;background:var(--frm-metal,#1c1824);' +
      'border:1px solid var(--frm-hair,rgba(255,246,232,0.11));color:var(--frm-ink,#faf6ee);' +
      'transition:border-color 0.14s,background 0.14s,transform 0.1s,box-shadow 0.14s}' +
    '.frm-cat-btn:hover:not(:disabled){border-color:rgba(251,191,36,0.42);background:var(--frm-metal-hi,#262131);transform:translateY(-1px)}' +
    '.frm-cat-btn.active{background:linear-gradient(150deg,rgba(245,158,11,0.16) 0%,rgba(220,38,38,0.10) 100%);' +
      'border-color:rgba(251,191,36,0.68);box-shadow:0 0 0 1px rgba(251,191,36,0.22),inset 0 1px 0 rgba(255,246,232,0.08)}' +
    '.frm-cat-btn:disabled{cursor:default;opacity:0.78}' +
    '.frm-cat-top{display:flex;align-items:center;justify-content:space-between;gap:8px}' +
    '.frm-cat-name{font-size:14px;font-weight:800;color:var(--frm-ink,#faf6ee)}' +
    '.frm-cat-idx{font-family:var(--mono);font-size:10px;font-weight:700;color:var(--frm-dim,#6e6778)}' +
    '.frm-cat-btn.active .frm-cat-idx{color:var(--frm-gold-hi,#fbbf24)}' +
    '.frm-cat-desc{font-size:11.5px;color:var(--frm-muted,#9e98a6);line-height:1.35}' +

    /* Hardware Segmented Controls */
    '.frm-mode-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px}' +
    '.frm-mode-btn{display:flex;flex-direction:column;gap:2px;padding:10px 12px;border-radius:9px;text-align:left;cursor:pointer;' +
      'background:#0f0c14;border:1px solid var(--frm-hair,rgba(255,246,232,0.11));color:var(--frm-ink,#faf6ee);' +
      'transition:border-color 0.14s,background 0.14s}' +
    '.frm-mode-btn:hover:not(:disabled){border-color:rgba(251,191,36,0.38);background:var(--frm-metal,#1c1824)}' +
    '.frm-mode-btn.active{background:var(--frm-metal-hi,#262131);border-color:rgba(251,191,36,0.62)}' +
    '.frm-mode-btn:disabled{cursor:default;opacity:0.78}' +
    '.frm-mode-t{font-size:13px;font-weight:800}' +
    '.frm-mode-d{font-size:11px;color:var(--frm-muted,#9e98a6)}' +
    '.frm-row-2{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:12px}' +
    '.frm-seg{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:3px;padding:3px;border-radius:9px;' +
      'background:#0c0910;border:1px solid var(--frm-hair,rgba(255,246,232,0.11))}' +
    '.frm-seg-btn{padding:8px 6px;border-radius:6px;border:1px solid transparent;background:transparent;' +
      'color:var(--frm-muted,#9e98a6);font-family:var(--mono);font-size:12px;font-weight:700;cursor:pointer;' +
      'transition:color 0.12s,background 0.12s,border-color 0.12s}' +
    '.frm-seg-btn:hover:not(:disabled){color:var(--frm-ink,#faf6ee);background:rgba(255,246,232,0.04)}' +
    '.frm-seg-btn.active{background:var(--frm-metal-hi,#262131);color:var(--frm-gold-hi,#fbbf24);' +
      'border-color:rgba(251,191,36,0.42)}' +
    '.frm-seg-btn:disabled{cursor:default;opacity:0.72}' +

    /* Guest waiting banner */
    '.frm-wait-box{display:flex;align-items:center;justify-content:center;gap:10px;padding:13px 16px;border-radius:10px;' +
      'background:rgba(245,158,11,0.07);border:1px solid rgba(251,191,36,0.28);' +
      'font-family:var(--mono);font-size:11.5px;font-weight:700;color:var(--frm-gold-hi,#fbbf24)}' +
    '.frm-wait-pulse{width:8px;height:8px;border-radius:50%;background:var(--frm-gold-hi,#fbbf24);' +
      'animation:frmPulse 1.1s ease-in-out infinite}' +
    '@keyframes frmPulse{0%,100%{opacity:0.35;transform:scale(0.84)}50%{opacity:1;transform:scale(1.16)}}' +

    /* Right Lobby Column: Scoring Scale, Crew, Briefing */
    '.frm-side-col{display:flex;flex-direction:column;gap:14px}' +
    '.frm-side-card{padding:16px 18px;display:flex;flex-direction:column;gap:11px}' +
    '.frm-side-head{display:flex;align-items:center;justify-content:space-between;gap:8px;' +
      'font-family:var(--mono);font-size:10.5px;font-weight:700;letter-spacing:0.12em;text-transform:uppercase;color:var(--frm-gold-hi,#fbbf24)}' +
    '.frm-scale-list{display:flex;flex-direction:column;gap:7px}' +
    '.frm-scale-row{display:grid;grid-template-columns:64px minmax(0,1fr) 50px;align-items:center;gap:9px;font-size:12px}' +
    '.frm-scale-k{font-family:var(--mono);font-size:11px;font-weight:700;color:var(--frm-muted,#9e98a6)}' +
    '.frm-scale-track{height:6px;border-radius:999px;background:rgba(255,246,232,0.06);overflow:hidden}' +
    '.frm-scale-fill{height:100%;border-radius:999px;background:linear-gradient(90deg,#dc2626,#f59e0b,#fbbf24)}' +
    '.frm-scale-v{font-family:var(--mono);font-size:11.5px;font-weight:800;color:var(--frm-ink,#faf6ee);text-align:right}' +
    '.frm-scale-note{display:flex;align-items:center;gap:6px;padding:7px 10px;border-radius:8px;' +
      'background:rgba(245,158,11,0.08);border:1px solid rgba(251,191,36,0.22);' +
      'font-size:11.5px;font-weight:600;color:var(--frm-gold-hi,#fbbf24)}' +
    '.frm-crew-list{display:flex;flex-wrap:wrap;gap:7px}' +
    '.frm-crew-chip{display:inline-flex;align-items:center;gap:7px;padding:5px 10px 5px 6px;border-radius:999px;' +
      'background:var(--frm-metal,#1c1824);border:1px solid var(--frm-hair,rgba(255,246,232,0.11));font-size:12px;font-weight:700}' +
    '.frm-crew-chip.me{border-color:rgba(251,191,36,0.52);background:rgba(245,158,11,0.10)}' +
    '.frm-crew-chip.off{opacity:0.46}' +
    '.frm-av{width:22px;height:22px;border-radius:50%;display:grid;place-items:center;font-size:12px;flex-shrink:0;' +
      'border:1px solid rgba(255,246,232,0.34)}' +
    '.frm-host-tag{font-family:var(--mono);font-size:9.5px;font-weight:800;letter-spacing:0.06em;text-transform:uppercase;' +
      'padding:1px 5px;border-radius:4px;background:rgba(245,158,11,0.16);color:var(--frm-gold-hi,#fbbf24)}' +
    '.frm-rules{display:flex;flex-direction:column;gap:6px;font-size:12px;line-height:1.45;color:var(--frm-muted,#9e98a6)}' +
    '.frm-rules b{color:var(--frm-ink,#faf6ee);font-family:var(--mono);font-size:11px;margin-right:4px}' +

    /* ── SCREEN 2: PLAYING STAGE (35mm IMAX Projection Booth, Above 900px Fold) ── */
    '.frm-stage{display:flex;flex-direction:column;gap:10px}' +
    '.frm-hud{display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap;' +
      'padding:8px 13px;border-radius:11px;background:#131018;' +
      'border:1px solid var(--frm-hair,rgba(255,246,232,0.11))}' +
    '.frm-hud-l{display:flex;align-items:center;gap:8px;flex-wrap:wrap}' +
    '.frm-hud-r{display:flex;align-items:center;gap:8px;flex-wrap:wrap}' +
    '.frm-pill{display:inline-flex;align-items:center;gap:6px;padding:4px 10px;border-radius:7px;' +
      'font-family:var(--mono);font-size:11px;font-weight:800;letter-spacing:0.08em;text-transform:uppercase;' +
      'background:var(--frm-metal,#1c1824);border:1px solid var(--frm-hair,rgba(255,246,232,0.11));color:var(--frm-ink,#faf6ee)}' +
    '.frm-pill-cat{background:rgba(220,38,38,0.14);border-color:rgba(225,29,72,0.42);color:#fecdd3}' +
    '.frm-pill-cat.anime{background:rgba(245,158,11,0.15);border-color:rgba(251,191,36,0.45);color:#fde68a}' +
    '.frm-pill-cat.series{background:rgba(255,246,232,0.08);border-color:rgba(255,246,232,0.24);color:#faf6ee}' +
    '.frm-pill-frame{color:var(--frm-gold-hi,#fbbf24);border-color:rgba(251,191,36,0.32)}' +
    '.frm-pill-view{cursor:pointer;background:rgba(245,158,11,0.16);border-color:rgba(251,191,36,0.52);color:var(--frm-gold-hi,#fbbf24)}' +
    '.frm-pill-view:hover{background:rgba(245,158,11,0.24)}' +

    /* Live Countdown Pill */
    '.frm-timer{display:inline-flex;align-items:center;gap:6px;padding:4px 11px;border-radius:7px;' +
      'font-family:var(--mono);font-size:13px;font-weight:800;font-variant-numeric:tabular-nums;' +
      'background:rgba(245,158,11,0.12);border:1px solid rgba(251,191,36,0.42);color:var(--frm-gold-hi,#fbbf24)}' +
    '.frm-timer.warn{background:rgba(245,158,11,0.22);border-color:#fbbf24;color:#fef3c7}' +
    '.frm-timer.danger{background:rgba(220,38,38,0.24);border-color:#e11d48;color:#fecdd3;animation:frmTimerPulse 0.45s ease-in-out infinite alternate}' +
    '@keyframes frmTimerPulse{from{transform:scale(1)}to{transform:scale(1.05)}}' +

    /* Main 16:9 35mm Film Gate Viewport */
    '.frm-screen-shell{position:relative;display:grid;grid-template-columns:22px minmax(0,1fr) 22px;' +
      'border-radius:13px;overflow:hidden;background:#07050a;' +
      'border:1px solid var(--frm-hair-hi,rgba(255,246,232,0.20));' +
      'box-shadow:0 24px 56px rgba(0,0,0,0.68),inset 0 1px 0 rgba(255,246,232,0.08)}' +
    '.frm-sprocket{position:relative;background:#100d15;border-right:1px solid rgba(255,246,232,0.07);' +
      'display:flex;flex-direction:column;justify-content:space-evenly;align-items:center;padding:8px 0;user-select:none}' +
    '.frm-sprocket.right{border-right:0;border-left:1px solid rgba(255,246,232,0.07)}' +
    '.frm-hole{width:9px;height:12px;border-radius:2px;background:#060409;' +
      'border:1px solid rgba(255,246,232,0.09);box-shadow:inset 0 1px 2px rgba(0,0,0,0.85)}' +
    '.frm-viewport{position:relative;width:100%;height:clamp(260px,46vh,430px);background:#050408;' +
      'display:flex;align-items:center;justify-content:center;overflow:hidden}' +
    '.frm-still{width:100%;height:100%;object-fit:contain;display:block;background:#050408;' +
      'transition:opacity 0.24s ease;opacity:1;user-select:none;-webkit-user-drag:none}' +
    '.frm-still.fading{opacity:0.12}' +
    '.frm-vignette{position:absolute;inset:0;pointer-events:none;' +
      'background:radial-gradient(ellipse at center,transparent 62%,rgba(5,4,8,0.52) 100%)}' +
    '.frm-progress-line{position:absolute;left:0;right:0;bottom:0;height:2px;background:rgba(255,246,232,0.08);z-index:4;pointer-events:none}' +
    '.frm-progress-fill{height:100%;width:100%;background:linear-gradient(90deg,#dc2626,#f59e0b,#fbbf24);transition:width 0.3s linear}' +
    '.frm-img-fallback{position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:10px;' +
      'background:radial-gradient(circle at 50% 45%,#1a1523 0%,#08060c 72%);color:var(--frm-muted,#9e98a6);' +
      'font-family:var(--mono);font-size:11.5px;z-index:2;padding:16px;text-align:center}' +

    /* Progressive Hint Chips Overlay (Top-Left) */
    '.frm-hints-overlay{position:absolute;top:12px;left:12px;right:12px;display:flex;flex-wrap:wrap;gap:7px;z-index:3;pointer-events:none}' +
    '.frm-hint-chip{display:inline-flex;align-items:center;gap:6px;padding:5px 10px;border-radius:7px;' +
      'background:rgba(10,8,13,0.82);backdrop-filter:blur(8px);' +
      'border:1px solid rgba(255,246,232,0.18);color:var(--frm-ink,#faf6ee);' +
      'font-size:12px;font-weight:700;max-width:100%;box-shadow:0 6px 18px rgba(0,0,0,0.45)}' +
    '.frm-hint-chip.extra{border-color:rgba(251,191,36,0.5);color:#fef3c7}' +

    /* Viewport Timecode + Quick Frame Nav (Bottom-Right) */
    '.frm-stage-nav{position:absolute;right:12px;bottom:12px;z-index:3;display:inline-flex;align-items:center;gap:5px;' +
      'padding:4px 7px;border-radius:7px;background:rgba(10,8,13,0.82);backdrop-filter:blur(8px);' +
      'border:1px solid rgba(255,246,232,0.16);font-family:var(--mono);font-size:10.5px;font-weight:700;color:var(--frm-muted,#9e98a6)}' +
    '.frm-nav-arrow{width:22px;height:22px;border-radius:5px;border:1px solid rgba(255,246,232,0.14);' +
      'background:rgba(28,24,36,0.85);color:var(--frm-ink,#faf6ee);display:grid;place-items:center;cursor:pointer;' +
      'font-family:var(--mono);font-size:12px;line-height:1;padding:0}' +
    '.frm-nav-arrow:hover:not(:disabled){border-color:rgba(251,191,36,0.55);color:var(--frm-gold-hi,#fbbf24)}' +
    '.frm-nav-arrow:disabled{opacity:0.32;cursor:default}' +

    /* Interactive 6-Frame Filmstrip Bar */
    '.frm-strip{display:grid;grid-template-columns:repeat(6,minmax(0,1fr));gap:8px;' +
      'padding:7px;border-radius:11px;background:#110e17;border:1px solid var(--frm-hair,rgba(255,246,232,0.11))}' +
    '.frm-cell{position:relative;aspect-ratio:16/9;border-radius:7px;overflow:hidden;padding:0;cursor:pointer;' +
      'background:#0c0911;border:1.5px solid rgba(255,246,232,0.12);' +
      'transition:border-color 0.14s,transform 0.12s,box-shadow 0.14s}' +
    '.frm-cell:hover:not(:disabled){border-color:rgba(251,191,36,0.56);transform:translateY(-1px)}' +
    '.frm-cell.active{border-color:#fbbf24;box-shadow:0 0 0 1px rgba(251,191,36,0.35),0 6px 16px rgba(245,158,11,0.22)}' +
    '.frm-cell img{width:100%;height:100%;object-fit:cover;display:block}' +
    '.frm-cell-num{position:absolute;left:5px;bottom:4px;padding:1px 5px;border-radius:4px;' +
      'background:rgba(10,8,13,0.82);border:1px solid rgba(255,246,232,0.16);' +
      'font-family:var(--mono);font-size:10px;font-weight:800;color:var(--frm-ink,#faf6ee);line-height:1.25}' +
    '.frm-cell.active .frm-cell-num{background:rgba(245,158,11,0.92);color:#0a080d;border-color:transparent}' +
    '.frm-cell-eye{position:absolute;right:5px;top:4px;width:18px;height:18px;border-radius:4px;' +
      'display:grid;place-items:center;background:rgba(10,8,13,0.82);color:var(--frm-gold-hi,#fbbf24)}' +
    '.frm-cell.locked{cursor:not-allowed;border-style:dashed;border-color:rgba(255,246,232,0.10);' +
      'background:repeating-linear-gradient(135deg,#120e18 0 6px,#0c0911 6px 12px);' +
      'display:flex;align-items:center;justify-content:center}' +
    '.frm-cell.locked.next-up{border-color:rgba(251,191,36,0.30)}' +
    '.frm-cell-lock-n{font-family:var(--mono);font-size:14px;font-weight:800;color:var(--frm-dim,#6e6778)}' +
    '.frm-cell.locked.next-up .frm-cell-lock-n{color:rgba(251,191,36,0.62)}' +

    /* Smart RU+EN Autocomplete Guess Console */
    '.frm-console{display:flex;flex-direction:column;gap:8px;padding:11px 12px;border-radius:12px;' +
      'background:#131018;border:1px solid var(--frm-hair,rgba(255,246,232,0.11))}' +
    '.frm-form-row{display:flex;align-items:stretch;gap:8px;flex-wrap:nowrap}' +
    '.frm-ac-wrap{position:relative;flex:1;min-width:0}' +
    '.frm-ac-ico{position:absolute;left:12px;top:50%;transform:translateY(-50%);color:var(--frm-muted,#9e98a6);pointer-events:none;display:flex}' +
    '.frm-input{width:100%;height:42px;padding:0 34px 0 38px;border-radius:9px;' +
      'border:1px solid var(--frm-hair-hi,rgba(255,246,232,0.20));' +
      'background:#0a080d;color:var(--frm-ink,#faf6ee);font-size:14px;font-weight:600;outline:none;' +
      'transition:border-color 0.14s,box-shadow 0.14s}' +
    '.frm-input::placeholder{color:var(--frm-dim,#6e6778);font-weight:500}' +
    '.frm-input:focus{border-color:var(--frm-gold-hi,#fbbf24);box-shadow:0 0 0 3px rgba(245,158,11,0.16)}' +
    '.frm-ac-clear{position:absolute;right:8px;top:50%;transform:translateY(-50%);width:24px;height:24px;border-radius:6px;' +
      'border:0;background:transparent;color:var(--frm-muted,#9e98a6);display:grid;place-items:center;cursor:pointer}' +
    '.frm-ac-clear:hover{color:var(--frm-ink,#faf6ee);background:rgba(255,246,232,0.08)}' +
    '.frm-ac-menu{position:absolute;left:0;right:0;top:calc(100% + 6px);z-index:45;' +
      'max-height:248px;overflow-y:auto;padding:4px;border-radius:10px;' +
      'background:#15111c;border:1px solid rgba(251,191,36,0.34);' +
      'box-shadow:0 18px 42px rgba(0,0,0,0.74)}' +
    '.frm-ac-menu.drop-up{top:auto;bottom:calc(100% + 6px)}' +
    '.frm-ac-item{width:100%;display:flex;align-items:center;justify-content:space-between;gap:10px;' +
      'padding:8px 10px;border-radius:7px;border:0;background:transparent;color:var(--frm-ink,#faf6ee);' +
      'text-align:left;cursor:pointer;transition:background 0.1s}' +
    '.frm-ac-item:hover,.frm-ac-item.active{background:rgba(245,158,11,0.16)}' +
    '.frm-ac-main{min-width:0;display:flex;flex-direction:column;gap:1px}' +
    '.frm-ac-ru{font-size:13px;font-weight:700;color:var(--frm-ink,#faf6ee);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}' +
    '.frm-ac-en{font-size:11px;color:var(--frm-muted,#9e98a6);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}' +
    '.frm-ac-meta{display:inline-flex;align-items:center;gap:6px;flex-shrink:0}' +
    '.frm-ac-yr{font-family:var(--mono);font-size:11px;font-weight:700;color:var(--frm-gold-hi,#fbbf24)}' +
    '.frm-ac-cat{font-family:var(--mono);font-size:9.5px;font-weight:700;text-transform:uppercase;padding:2px 5px;border-radius:4px;' +
      'background:rgba(255,246,232,0.07);color:var(--frm-muted,#9e98a6)}' +
    '.frm-ac-empty{padding:9px 11px;font-size:12px;color:var(--frm-muted,#9e98a6);text-align:center}' +
    '.frm-submit-btn{height:42px;padding:0 18px;border-radius:9px;border:1px solid rgba(254,243,199,0.24);' +
      'background:linear-gradient(135deg,#e11d48 0%,#dc2626 55%,#d97706 100%);color:#faf6ee;' +
      'font-size:13px;font-weight:800;white-space:nowrap;cursor:pointer;display:inline-flex;align-items:center;gap:7px;' +
      'transition:filter 0.12s,transform 0.08s}' +
    '.frm-submit-btn:hover:not(:disabled){filter:brightness(1.08);transform:translateY(-1px)}' +
    '.frm-submit-btn:disabled{opacity:0.45;cursor:not-allowed}' +
    '.frm-skip-btn{height:42px;padding:0 14px;border-radius:9px;white-space:nowrap}' +

    /* Solved & Failed Status Banners */
    '.frm-status-banner{display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap;' +
      'padding:11px 14px;border-radius:10px}' +
    '.frm-status-banner.solved{background:linear-gradient(135deg,rgba(245,158,11,0.18) 0%,rgba(34,197,94,0.12) 100%);' +
      'border:1px solid rgba(251,191,36,0.58);box-shadow:0 0 24px rgba(245,158,11,0.14)}' +
    '.frm-status-banner.failed{background:rgba(220,38,38,0.11);border:1px solid rgba(225,29,72,0.38)}' +
    '.frm-status-l{display:flex;align-items:center;gap:10px;min-width:0}' +
    '.frm-status-ico{width:34px;height:34px;border-radius:8px;display:grid;place-items:center;flex-shrink:0}' +
    '.frm-status-banner.solved .frm-status-ico{background:rgba(251,191,36,0.18);color:var(--frm-gold-hi,#fbbf24)}' +
    '.frm-status-banner.failed .frm-status-ico{background:rgba(225,29,72,0.18);color:#fda4af}' +
    '.frm-status-title{font-family:var(--display);font-size:15px;font-weight:800;color:var(--frm-ink,#faf6ee)}' +
    '.frm-status-sub{font-size:12px;color:var(--frm-muted,#9e98a6)}' +
    '.frm-pts-pill{font-family:var(--mono);font-size:13px;font-weight:800;padding:4px 10px;border-radius:7px;' +
      'background:rgba(251,191,36,0.18);border:1px solid rgba(251,191,36,0.48);color:var(--frm-gold-hi,#fbbf24)}' +

    /* Attempt History Pills */
    '.frm-attempts{display:flex;align-items:center;gap:6px;flex-wrap:wrap}' +
    '.frm-att-chip{display:inline-flex;align-items:center;gap:5px;padding:3px 9px;border-radius:6px;font-size:11.5px;font-weight:700}' +
    '.frm-att-chip.wrong{background:rgba(220,38,38,0.12);border:1px solid rgba(225,29,72,0.32);color:#fda4af}' +
    '.frm-att-chip.wrong span{text-decoration:line-through;text-decoration-color:rgba(253,164,175,0.65)}' +
    '.frm-att-chip.ok{background:rgba(34,197,94,0.14);border:1px solid rgba(74,222,128,0.42);color:#bbf7d0}' +

    /* Live Squad Progress Strip */
    '.frm-squad{display:flex;align-items:center;gap:7px;flex-wrap:wrap}' +
    '.frm-sq-chip{display:inline-flex;align-items:center;gap:7px;padding:5px 10px 5px 6px;border-radius:9px;' +
      'background:#131018;border:1px solid var(--frm-hair,rgba(255,246,232,0.11));font-size:12px;font-weight:700}' +
    '.frm-sq-chip.me{border-color:rgba(251,191,36,0.42)}' +
    '.frm-sq-chip.solved{background:rgba(34,197,94,0.10);border-color:rgba(74,222,128,0.38)}' +
    '.frm-sq-score{font-family:var(--mono);font-size:11px;font-weight:800;color:var(--frm-gold-hi,#fbbf24)}' +
    '.frm-sq-tag{display:inline-flex;align-items:center;gap:4px;font-family:var(--mono);font-size:10.5px;font-weight:700;' +
      'padding:1px 6px;border-radius:5px;background:rgba(34,197,94,0.18);color:#86efac}' +
    '.frm-sq-wait{width:6px;height:6px;border-radius:50%;background:var(--frm-dim,#6e6778)}' +

    /* ── SCREEN 3: ROUND REVEAL (6-Frame Contact Sheet + Answer Hero) ── */
    '.frm-reveal-grid{display:grid;grid-template-columns:minmax(0,1.25fr) minmax(300px,0.75fr);gap:16px;align-items:stretch}' +
    '.frm-rev-viewer{position:relative;border-radius:13px;overflow:hidden;background:#050408;' +
      'border:1px solid var(--frm-hair-hi,rgba(255,246,232,0.20));min-height:260px;height:clamp(260px,42vh,390px);' +
      'display:flex;align-items:center;justify-content:center}' +
    '.frm-rev-viewer img{width:100%;height:100%;object-fit:contain;display:block;transition:opacity 0.2s ease}' +
    '.frm-rev-viewer img.fading{opacity:0.15}' +
    '.frm-rev-badge{position:absolute;left:11px;bottom:10px;padding:3px 9px;border-radius:6px;' +
      'background:rgba(10,8,13,0.84);border:1px solid rgba(251,191,36,0.4);' +
      'font-family:var(--mono);font-size:11px;font-weight:800;color:var(--frm-gold-hi,#fbbf24)}' +
    '.frm-rev-card{padding:18px 20px;display:flex;flex-direction:column;gap:12px;justify-content:space-between}' +
    '.frm-rev-title{margin:4px 0 0;font-family:var(--display);font-size:clamp(20px,2.4vw,26px);font-weight:800;line-height:1.18;color:var(--frm-ink,#faf6ee)}' +
    '.frm-rev-en{font-size:13px;font-weight:600;color:var(--frm-muted,#9e98a6);margin-top:2px}' +
    '.frm-genre-row{display:flex;flex-wrap:wrap;gap:6px;margin-top:4px}' +
    '.frm-genre-pill{padding:3px 8px;border-radius:6px;font-size:11px;font-weight:700;' +
      'background:var(--frm-metal,#1c1824);border:1px solid var(--frm-hair,rgba(255,246,232,0.11));color:var(--frm-ink,#faf6ee)}' +
    '.frm-extra-note{display:flex;align-items:flex-start;gap:7px;padding:8px 10px;border-radius:8px;' +
      'background:rgba(245,158,11,0.08);border:1px solid rgba(251,191,36,0.24);' +
      'font-size:12px;line-height:1.4;color:#fef3c7}' +
    '.frm-solvers{display:flex;flex-direction:column;gap:6px}' +
    '.frm-solver-row{display:flex;align-items:center;justify-content:space-between;gap:8px;padding:7px 10px;border-radius:8px;' +
      'background:var(--frm-metal,#1c1824);border:1px solid var(--frm-hair,rgba(255,246,232,0.11));font-size:12.5px;font-weight:700}' +
    '.frm-solver-row.fastest{background:rgba(245,158,11,0.13);border-color:rgba(251,191,36,0.48)}' +
    '.frm-solver-l{display:flex;align-items:center;gap:8px;min-width:0}' +
    '.frm-solver-r{display:flex;align-items:center;gap:8px;flex-shrink:0}' +
    '.frm-fastest-tag{display:inline-flex;align-items:center;gap:4px;font-family:var(--mono);font-size:9.5px;font-weight:800;' +
      'text-transform:uppercase;padding:2px 6px;border-radius:4px;background:rgba(251,191,36,0.2);color:var(--frm-gold-hi,#fbbf24)}' +
    '.frm-contact-wrap{padding:12px 14px;display:flex;flex-direction:column;gap:9px}' +
    '.frm-contact-grid{display:grid;grid-template-columns:repeat(6,minmax(0,1fr));gap:9px}' +

    /* ── SCREEN 4: FINAL FILM FESTIVAL PODIUM ── */
    '.frm-res-hero{text-align:center;padding:22px 20px 18px;' +
      'background:radial-gradient(ellipse at 50% 0%,rgba(245,158,11,0.15),transparent 65%),#14101a;' +
      'border-bottom:1px solid var(--frm-hair,rgba(255,246,232,0.11))}' +
    '.frm-res-title{margin:6px 0 0;font-family:var(--display);font-size:clamp(24px,3vw,32px);font-weight:800;color:var(--frm-ink,#faf6ee)}' +
    '.frm-podium{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:14px;align-items:end;padding:20px 22px 16px}' +
    '.frm-podium.solo{grid-template-columns:minmax(220px,340px);justify-content:center}' +
    '.frm-podium.duo{grid-template-columns:repeat(2,minmax(200px,290px));justify-content:center}' +
    '.frm-pod-col{position:relative;display:flex;flex-direction:column;align-items:center;text-align:center;gap:8px;' +
      'padding:18px 14px 16px;border-radius:12px;background:var(--frm-metal,#1c1824);' +
      'border:1px solid var(--frm-hair,rgba(255,246,232,0.11))}' +
    '.frm-pod-col.rank-1{padding-top:26px;background:linear-gradient(180deg,rgba(245,158,11,0.20) 0%,#1a1522 100%);' +
      'border-color:rgba(251,191,36,0.68);box-shadow:0 16px 40px rgba(245,158,11,0.16)}' +
    '.frm-pod-col.rank-2{border-color:rgba(226,232,240,0.34);background:linear-gradient(180deg,rgba(226,232,240,0.09) 0%,#16121d 100%)}' +
    '.frm-pod-col.rank-3{border-color:rgba(217,119,6,0.38);background:linear-gradient(180deg,rgba(180,83,9,0.12) 0%,#16121d 100%)}' +
    '.frm-pod-rank{display:inline-flex;align-items:center;gap:5px;font-family:var(--mono);font-size:11px;font-weight:800;' +
      'letter-spacing:0.1em;text-transform:uppercase;padding:3px 9px;border-radius:999px;background:rgba(10,8,13,0.65)}' +
    '.frm-pod-col.rank-1 .frm-pod-rank{color:#fbbf24;border:1px solid rgba(251,191,36,0.52)}' +
    '.frm-pod-col.rank-2 .frm-pod-rank{color:#e5e7eb;border:1px solid rgba(229,231,235,0.35)}' +
    '.frm-pod-col.rank-3 .frm-pod-rank{color:#f59e0b;border:1px solid rgba(245,158,11,0.38)}' +
    '.frm-pod-av{width:46px;height:46px;border-radius:50%;display:grid;place-items:center;font-size:22px;' +
      'border:2px solid rgba(255,246,232,0.45)}' +
    '.frm-pod-name{font-size:15px;font-weight:800;color:var(--frm-ink,#faf6ee);max-width:100%;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}' +
    '.frm-pod-pts{font-family:var(--mono);font-size:24px;font-weight:800;color:var(--frm-gold-hi,#fbbf24);line-height:1}' +
    '.frm-pod-meta{display:flex;flex-wrap:wrap;justify-content:center;gap:6px;margin-top:2px}' +
    '.frm-pod-tag{font-family:var(--mono);font-size:10.5px;font-weight:700;padding:2px 7px;border-radius:5px;' +
      'background:rgba(10,8,13,0.6);border:1px solid rgba(255,246,232,0.12);color:var(--frm-muted,#9e98a6)}' +
    '.frm-pod-tag.best{color:#fde68a;border-color:rgba(251,191,36,0.42);background:rgba(245,158,11,0.14)}' +
    '.frm-standings{padding:0 22px 20px;display:flex;flex-direction:column;gap:7px}' +
    '.frm-st-row{display:grid;grid-template-columns:34px minmax(0,1fr) auto auto auto;align-items:center;gap:10px;' +
      'padding:9px 12px;border-radius:9px;background:#120f18;border:1px solid var(--frm-hair,rgba(255,246,232,0.11));font-size:13px}' +
    '.frm-st-row.me{border-color:rgba(251,191,36,0.44);background:rgba(245,158,11,0.07)}' +
    '.frm-res-actions{padding:0 22px 22px;display:flex;align-items:center;justify-content:center;gap:10px;flex-wrap:wrap}' +

    /* Responsive Breakpoints */
    '@media (max-width:900px){' +
      '.frm-lobby-grid,.frm-reveal-grid{grid-template-columns:1fr}' +
      '.frm-podium{grid-template-columns:1fr;align-items:stretch}' +
      '.frm-pod-col.rank-1{order:-1}' +
    '}' +
    '@media (max-width:680px){' +
      '.frm-cat-grid,.frm-mode-grid,.frm-row-2{grid-template-columns:1fr}' +
      '.frm-screen-shell{grid-template-columns:12px minmax(0,1fr) 12px}' +
      '.frm-hole{width:5px;height:9px}' +
      '.frm-strip,.frm-contact-grid{grid-template-columns:repeat(3,minmax(0,1fr))}' +
      '.frm-form-row{flex-wrap:wrap}' +
      '.frm-ac-wrap{flex:1 1 100%}' +
      '.frm-submit-btn,.frm-skip-btn{flex:1}' +
      '.frm-st-row{grid-template-columns:28px minmax(0,1fr) auto auto}' +
      '.frm-st-best{display:none}' +
    '}'
  );

  // ── 2. Crisp Inline 1.75px Stroke SVG Icon Map (ZERO EMOJIS!) ──
  function svg(paths, size) {
    var sz = size || 16;
    return '<svg class="frm-svg" width="' + sz + '" height="' + sz + '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + paths + '</svg>';
  }

  var ICO = {
    film: svg('<rect x="2" y="3" width="20" height="18" rx="2"/><line x1="7" y1="3" x2="7" y2="21"/><line x1="17" y1="3" x2="17" y2="21"/><line x1="2" y1="9" x2="7" y2="9"/><line x1="2" y1="15" x2="7" y2="15"/><line x1="17" y1="9" x2="22" y2="9"/><line x1="17" y1="15" x2="22" y2="15"/>', 16),
    play: svg('<polygon points="6 4 20 12 6 20 6 4"/>', 16),
    skip: svg('<polygon points="5 4 15 12 5 20 5 4"/><line x1="19" y1="5" x2="19" y2="19"/>', 15),
    check: svg('<polyline points="20 6 9 17 4 12"/>', 15),
    x: svg('<line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/>', 14),
    search: svg('<circle cx="11" cy="11" r="7.5"/><line x1="21" y1="21" x2="16.65" y2="16.65"/>', 15),
    clock: svg('<circle cx="12" cy="12" r="9"/><polyline points="12 7 12 12 15.5 14"/>', 15),
    trophy: svg('<path d="M6 9H4.5a2.5 2.5 0 0 1 0-5H6"/><path d="M18 9h1.5a2.5 2.5 0 0 0 0-5H18"/><path d="M4 22h16"/><path d="M10 14.66V17c0 .55-.47.98-.97 1.21C7.85 18.75 7 20.24 7 22"/><path d="M14 14.66V17c0 .55.47.98.97 1.21C16.15 18.75 17 20.24 17 22"/><path d="M18 2H6v7a6 6 0 0 0 12 0V2Z"/>', 16),
    eye: svg('<path d="M2 12s3.8-6.5 10-6.5S22 12 22 12s-3.8 6.5-10 6.5S2 12 2 12Z"/><circle cx="12" cy="12" r="2.75"/>', 13),
    sparkles: svg('<path d="M12 3l1.6 4.4L18 9l-4.4 1.6L12 15l-1.6-4.4L6 9l4.4-1.6L12 3Z"/><path d="M19 15l.8 2.2L22 18l-2.2.8L19 21l-.8-2.2L16 18l2.2-.8L19 15Z"/>', 14),
    users: svg('<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="3.5"/><path d="M22 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a3.5 3.5 0 0 1 0 6.75"/>', 15),
    repeat: svg('<polyline points="17 1 21 5 17 9"/><path d="M3 11V9a4 4 0 0 1 4-4h14"/><polyline points="7 23 3 19 7 15"/><path d="M21 13v2a4 4 0 0 1-4 4H3"/>', 15),
    arrowRight: svg('<line x1="5" y1="12" x2="19" y2="12"/><polyline points="13 6 19 12 13 18"/>', 15),
    link: svg('<path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71"/><path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71"/>', 13),
  };

  var CATEGORIES = [
    { id: 'all', idx: '01', label: 'Всё подряд', desc: 'Микс из аниме, фильмов и сериалов' },
    { id: 'anime', idx: '02', label: 'Аниме', desc: 'Культовые тайтлы, полнометражки и хиты' },
    { id: 'movies', idx: '03', label: 'Фильмы', desc: 'Классика кино, блокбастеры и культ' },
    { id: 'series', idx: '04', label: 'Сериалы', desc: 'Знаковые шоу и главные премьеры' },
  ];

  var MODES = [
    { id: 'race', label: 'На скорость', desc: 'Кадры сменяются по таймеру + бонус за быстроту' },
    { id: 'classic', label: 'Классика 6 кадров', desc: 'Пошаговый разбор с упором на точность' },
  ];

  var ROUND_OPTS = [6, 10, 15];
  var SPEED_OPTS = [12, 15, 20];
  var SCORE_STEPS = [
    { frame: 1, pts: 600, pct: 100 },
    { frame: 2, pts: 500, pct: 83 },
    { frame: 3, pts: 400, pct: 67 },
    { frame: 4, pts: 300, pct: 50 },
    { frame: 5, pts: 200, pct: 33 },
    { frame: 6, pts: 100, pct: 17 },
  ];

  // ── 3. Persistent Client State (Survives SSE Ticks & Chat Messages!) ──
  var lastSig = '';
  var lastPhase = '';
  var mountedKey = '';
  var isPreparing = false;
  var isSubmitting = false;
  var skipBusy = false;

  // Playing round local UI state
  var lastUnlockedCount = 0;
  var selectedFrameIdx = 0;
  var lastDisplayedUrl = '';
  var lastAttemptCount = 0;
  var lastMySolved = false;
  var lastFilmstripSig = '';
  var lastHintsSig = '';
  var lastAttemptsSig = '';
  var lastSquadSig = '';
  var lastFormStateSig = '';

  // Autocomplete local state
  var acTimer = 0;
  var acSeq = 0;
  var acOpen = false;
  var acItems = [];
  var acActiveIdx = -1;
  var acSelectedItem = null;

  // Round reveal selected frame index
  var revealRoundIdx = -1;
  var revealFrameIdx = 0;

  // Image URL preload cache
  var preloadedUrls = {};

  function preloadUrls(urls) {
    if (!Array.isArray(urls)) return;
    for (var i = 0; i < urls.length; i++) {
      var u = urls[i];
      if (u && !preloadedUrls[u]) {
        preloadedUrls[u] = true;
        var img = new Image();
        img.src = u;
      }
    }
  }

  function catLabel(cat) {
    if (cat === 'anime') return 'АНИМЕ';
    if (cat === 'movie' || cat === 'movies') return 'ФИЛЬМ';
    if (cat === 'series') return 'СЕРИАЛ';
    return 'КИНО / АНИМЕ';
  }

  function catShort(cat) {
    if (cat === 'anime') return 'Аниме';
    if (cat === 'movie' || cat === 'movies') return 'Фильм';
    if (cat === 'series') return 'Сериал';
    return 'Микс';
  }

  function pad2(n) {
    return n < 10 ? ('0' + n) : String(n);
  }

  function fmtClock(sec) {
    sec = Math.max(0, Math.floor(sec));
    var m = Math.floor(sec / 60);
    var s = sec % 60;
    return m + ':' + pad2(s);
  }

  function normConfig(cfg) {
    var c = cfg || {};
    var cat = c.category || 'all';
    if (cat === 'movie') cat = 'movies';
    return {
      category: cat,
      mode: c.mode === 'classic' ? 'classic' : 'race',
      rounds: Number(c.rounds) || 6,
      secPerFrame: Number(c.secPerFrame) || 15,
    };
  }

  function activeCountdownMs(g) {
    if (!g || !g.currentRound) return 0;
    var r = g.currentRound;
    if (g.phase === 'playing') {
      var total = Number(r.totalFrames) || 6;
      var unlocked = Number(r.unlockedFrameCount) || 1;
      if (unlocked < total && r.frameEndsAtMs && API.timeLeftSec(r.frameEndsAtMs) > 0) {
        return Number(r.frameEndsAtMs);
      }
      return Number(r.endsAtMs || r.frameEndsAtMs || 0);
    }
    if (g.phase === 'round_reveal') {
      return Number(r.endsAtMs || 0);
    }
    return 0;
  }

  function sprocketHtml(side) {
    var holes = '';
    for (var i = 0; i < 8; i++) {
      holes += '<span class="frm-hole" aria-hidden="true"></span>';
    }
    return '<div class="frm-sprocket' + (side === 'right' ? ' right' : '') + '" aria-hidden="true">' + holes + '</div>';
  }

  function prepareAndStart(cfg, btnEl, idleHtml) {
    if (isPreparing) return;
    isPreparing = true;
    var c = normConfig(cfg);
    if (btnEl) {
      btnEl.disabled = true;
      btnEl.classList.add('preparing');
      btnEl.innerHTML = '<span class="frm-spin">' + ICO.film + '</span> Подбираем кадры...';
    }
    if (API.sfx.clapper) API.sfx.clapper();
    else API.sfx.pop();

    var me = API.me();
    var url = '/api/games/framed/rooms/' + encodeURIComponent(API.boot.roomId) + '/prepare';
    fetch(url, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({
        playerId: me.playerId,
        category: c.category,
        mode: c.mode,
        rounds: c.rounds,
        secPerFrame: c.secPerFrame,
      }),
    })
      .then(function (r) {
        return r.json().catch(function () { return {}; }).then(function (d) {
          if (!r.ok || (d && d.ok === false)) {
            throw new Error((d && d.error) || ('Не удалось подобрать кадры (' + r.status + ')'));
          }
          return d;
        });
      })
      .then(function () {
        isPreparing = false;
        setTimeout(function () {
          if (btnEl && btnEl.isConnected && !isPreparing) {
            btnEl.disabled = false;
            btnEl.classList.remove('preparing');
            btnEl.innerHTML = idleHtml;
          }
        }, 1800);
      })
      .catch(function (err) {
        isPreparing = false;
        API.sfx.buzz();
        API.toast((err && err.message) || 'Не удалось запустить сеанс.');
        if (btnEl && btnEl.isConnected) {
          btnEl.disabled = false;
          btnEl.classList.remove('preparing');
          btnEl.innerHTML = idleHtml;
        }
      });
  }

  function normalizeLeaderboard(snap, g) {
    var pMap = {};
    var players = (snap && snap.players) || [];
    for (var i = 0; i < players.length; i++) {
      pMap[players[i].playerId] = players[i];
    }
    var scores = (g && g.scores) || {};
    var stats = (g && g.statsByPlayer) || {};
    var totalRounds = Number(g && g.totalRounds) || Number(g && g.config && g.config.rounds) || 6;

    if (g && Array.isArray(g.leaderboard) && g.leaderboard.length) {
      return g.leaderboard.map(function (row, idx) {
        var pid = row.playerId || row.id || ('p' + idx);
        var pl = pMap[pid] || {};
        var st = stats[pid] || {};
        var sc = row.score != null ? Number(row.score) : (row.points != null ? Number(row.points) : Number(scores[pid] || 0));
        var slv = row.solved != null
          ? Number(row.solved)
          : (row.solvedCount != null
            ? Number(row.solvedCount)
            : (row.roundsSolved != null
              ? Number(row.roundsSolved)
              : Number(st.solved != null ? st.solved : (st.solvedCount != null ? st.solvedCount : (st.roundsSolved || 0)))));
        var firstCount = row.firstFrameCount != null
          ? Number(row.firstFrameCount)
          : Number(st.firstFrameCount || 0);
        var avgFr = row.avgFrame != null
          ? Number(row.avgFrame)
          : (st.avgFrame != null ? Number(st.avgFrame) : null);
        var bf = row.bestFrame != null
          ? Number(row.bestFrame)
          : (firstCount > 0 ? 1 : (avgFr != null ? Math.max(1, Math.round(avgFr)) : null));
        return {
          rank: Number(row.rank) || (idx + 1),
          playerId: pid,
          name: row.name || pl.name || 'Игрок',
          avatar: row.avatar || pl.avatar || '',
          color: row.color || pl.color || '#f59e0b',
          score: sc,
          solved: slv,
          totalRounds: totalRounds,
          firstFrameCount: firstCount,
          avgFrame: avgFr,
          bestStreak: Number(row.bestStreak != null ? row.bestStreak : (st.bestStreak || 0)),
          bestFrame: bf && bf > 0 ? bf : null,
        };
      });
    }

    var built = players.map(function (pl) {
      var st = stats[pl.playerId] || {};
      var firstCount = Number(st.firstFrameCount || 0);
      var avgFr = st.avgFrame != null ? Number(st.avgFrame) : null;
      var bf = st.bestFrame != null ? Number(st.bestFrame) : (firstCount > 0 ? 1 : (avgFr != null ? Math.max(1, Math.round(avgFr)) : null));
      return {
        rank: 1,
        playerId: pl.playerId,
        name: pl.name,
        avatar: pl.avatar,
        color: pl.color,
        score: Number(scores[pl.playerId] || st.score || 0),
        solved: Number(st.solved != null ? st.solved : (st.solvedCount != null ? st.solvedCount : (st.roundsSolved || 0))),
        totalRounds: totalRounds,
        firstFrameCount: firstCount,
        avgFrame: avgFr,
        bestStreak: Number(st.bestStreak || 0),
        bestFrame: bf && bf > 0 ? bf : null,
      };
    });
    built.sort(function (a, b) {
      if (b.score !== a.score) return b.score - a.score;
      if (b.solved !== a.solved) return b.solved - a.solved;
      return (a.bestFrame || 99) - (b.bestFrame || 99);
    });
    for (var j = 0; j < built.length; j++) built[j].rank = j + 1;
    return built;
  }

  // ── 4. SCREEN 1: LOBBY ──
  function renderLobby(root, snap, g, isHost) {
    var cfg = normConfig(g.config);
    var me = API.me();
    var players = snap.players || [];

    var catHtml = CATEGORIES.map(function (c) {
      var active = cfg.category === c.id ? ' active' : '';
      return (
        '<button type="button" class="frm-cat-btn' + active + '" data-frm-cat="' + c.id + '"' + (isHost ? '' : ' disabled') + '>' +
          '<div class="frm-cat-top">' +
            '<span class="frm-cat-name">' + API.esc(c.label) + '</span>' +
            '<span class="frm-cat-idx">' + c.idx + '</span>' +
          '</div>' +
          '<span class="frm-cat-desc">' + API.esc(c.desc) + '</span>' +
        '</button>'
      );
    }).join('');

    var modeHtml = MODES.map(function (m) {
      var active = cfg.mode === m.id ? ' active' : '';
      return (
        '<button type="button" class="frm-mode-btn' + active + '" data-frm-mode="' + m.id + '"' + (isHost ? '' : ' disabled') + '>' +
          '<span class="frm-mode-t">' + API.esc(m.label) + '</span>' +
          '<span class="frm-mode-d">' + API.esc(m.desc) + '</span>' +
        '</button>'
      );
    }).join('');

    var roundsHtml = ROUND_OPTS.map(function (n) {
      var active = cfg.rounds === n ? ' active' : '';
      return '<button type="button" class="frm-seg-btn' + active + '" data-frm-rounds="' + n + '"' + (isHost ? '' : ' disabled') + '>' + n + '</button>';
    }).join('');

    var speedHtml = SPEED_OPTS.map(function (s) {
      var active = cfg.secPerFrame === s ? ' active' : '';
      return '<button type="button" class="frm-seg-btn' + active + '" data-frm-sec="' + s + '"' + (isHost ? '' : ' disabled') + '>' + s + 'с</button>';
    }).join('');

    var scaleHtml = SCORE_STEPS.map(function (st) {
      return (
        '<div class="frm-scale-row">' +
          '<span class="frm-scale-k">Кадр ' + st.frame + '</span>' +
          '<div class="frm-scale-track"><div class="frm-scale-fill" style="width:' + st.pct + '%"></div></div>' +
          '<span class="frm-scale-v">+' + st.pts + '</span>' +
        '</div>'
      );
    }).join('');

    var crewHtml = players.map(function (p) {
      var isMe = p.playerId === me.playerId;
      return (
        '<div class="frm-crew-chip' + (isMe ? ' me' : '') + (p.connected ? '' : ' off') + '">' +
          '<span class="frm-av" style="background:' + API.esc(p.color) + '">' + API.esc(p.avatar) + '</span>' +
          '<span>' + API.esc(p.name) + (isMe ? ' (ты)' : '') + '</span>' +
          (p.isHost ? '<span class="frm-host-tag">Режиссёр</span>' : '') +
        '</div>'
      );
    }).join('');

    var startIdleHtml = ICO.play + ' НАЧАТЬ СЕАНС';
    var ctaHtml = isHost
      ? '<button type="button" class="frm-cta' + (isPreparing ? ' preparing' : '') + '" id="frmStartBtn"' + (isPreparing ? ' disabled' : '') + '>' +
          (isPreparing ? ('<span class="frm-spin">' + ICO.film + '</span> Подбираем кадры...') : startIdleHtml) +
        '</button>'
      : '<div class="frm-wait-box"><span class="frm-wait-pulse" aria-hidden="true"></span><span>Ожидаем режиссёра — скоро начнётся сеанс</span></div>';

    root.innerHTML =
      '<div class="frm-wrap">' +
        '<div class="frm-lobby-grid">' +
          '<section class="frm-panel">' +
            '<div class="frm-deck-head">' +
              '<span class="frm-kicker">' + ICO.film + ' 35MM IMAX PROJECTION BOOTH</span>' +
              '<h1 class="frm-deck-title">Кино / Аниме-Баттл</h1>' +
              '<p class="frm-deck-sub">Шесть кадров, один тайтл. Узнай культовую сцену раньше остальных и забери максимум очков.</p>' +
            '</div>' +
            '<div class="frm-deck-body">' +
              '<div>' +
                '<div class="frm-sec-lbl"><span>Категория кинопоказа</span><span>' + API.esc(catShort(cfg.category)) + '</span></div>' +
                '<div class="frm-cat-grid">' + catHtml + '</div>' +
              '</div>' +
              '<div>' +
                '<div class="frm-sec-lbl"><span>Режим проектора</span></div>' +
                '<div class="frm-mode-grid">' + modeHtml + '</div>' +
              '</div>' +
              '<div class="frm-row-2">' +
                '<div>' +
                  '<div class="frm-sec-lbl"><span>Раундов</span></div>' +
                  '<div class="frm-seg">' + roundsHtml + '</div>' +
                '</div>' +
                '<div>' +
                  '<div class="frm-sec-lbl"><span>Темп кадра</span></div>' +
                  '<div class="frm-seg">' + speedHtml + '</div>' +
                '</div>' +
              '</div>' +
              ctaHtml +
            '</div>' +
          '</section>' +

          '<aside class="frm-side-col">' +
            '<div class="frm-panel frm-side-card">' +
              '<div class="frm-side-head"><span>' + ICO.trophy + ' Шкала начисления очков</span><span class="frm-num">6 КАДРОВ</span></div>' +
              '<div class="frm-scale-list">' + scaleHtml + '</div>' +
              '<div class="frm-scale-note">' + ICO.sparkles + '<span>+ бонус скорости за мгновенный ответ</span></div>' +
            '</div>' +
            '<div class="frm-panel frm-side-card">' +
              '<div class="frm-side-head"><span>' + ICO.users + ' Зрительный зал</span><span class="frm-num">' + players.length + '</span></div>' +
              '<div class="frm-crew-list">' + crewHtml + '</div>' +
            '</div>' +
            '<div class="frm-panel frm-side-card">' +
              '<div class="frm-side-head"><span>' + ICO.eye + ' Как проходит сеанс</span></div>' +
              '<div class="frm-rules">' +
                '<div><b>01</b>Начинаете с первого кадра. Чем раньше угадаете, тем выше награда.</div>' +
                '<div><b>02</b>На 3-м кадре откроются год и жанр, на 5-м — дополнительная подсказка.</div>' +
                '<div><b>03</b>Кликайте по кадрам в плёнке, чтобы сравнивать детали, и ищите по RU/EN названию.</div>' +
              '</div>' +
            '</div>' +
          '</aside>' +
        '</div>' +
      '</div>';

    if (isHost) {
      root.querySelectorAll('[data-frm-cat]').forEach(function (b) {
        b.addEventListener('click', function () {
          API.sfx.click();
          API.act('config', { category: b.getAttribute('data-frm-cat') });
        });
      });
      root.querySelectorAll('[data-frm-mode]').forEach(function (b) {
        b.addEventListener('click', function () {
          API.sfx.click();
          API.act('config', { mode: b.getAttribute('data-frm-mode') });
        });
      });
      root.querySelectorAll('[data-frm-rounds]').forEach(function (b) {
        b.addEventListener('click', function () {
          API.sfx.click();
          API.act('config', { rounds: Number(b.getAttribute('data-frm-rounds')) });
        });
      });
      root.querySelectorAll('[data-frm-sec]').forEach(function (b) {
        b.addEventListener('click', function () {
          API.sfx.click();
          API.act('config', { secPerFrame: Number(b.getAttribute('data-frm-sec')) });
        });
      });
      var startBtn = root.querySelector('#frmStartBtn');
      if (startBtn) {
        startBtn.addEventListener('click', function () {
          prepareAndStart(cfg, startBtn, startIdleHtml);
        });
      }
    }
  }

  // ── 5. SCREEN 2: PLAYING STAGE (Zero-Reset Targeted DOM Patching!) ──
  function buildHintsHtml(r) {
    var unlocked = Number(r.unlockedFrameCount) || 1;
    var chips = [];
    if (unlocked >= 3 && (r.yearHint || r.genreHint)) {
      var parts = [];
      if (r.yearHint) parts.push(String(r.yearHint));
      if (r.genreHint) parts.push(String(r.genreHint));
      chips.push('<span class="frm-hint-chip">' + ICO.film + '<span>' + API.esc(parts.join(' · ')) + '</span></span>');
    }
    if (unlocked >= 5 && r.extraHint) {
      chips.push('<span class="frm-hint-chip extra">' + ICO.sparkles + '<span>' + API.esc(r.extraHint) + '</span></span>');
    }
    return chips.join('');
  }

  function buildFilmstripHtml(r, activeIdx) {
    var total = Number(r.totalFrames) || 6;
    var unlocked = Math.max(1, Math.min(total, Number(r.unlockedFrameCount) || 1));
    var frames = Array.isArray(r.frames) ? r.frames : [];
    var html = '';
    for (var i = 0; i < total; i++) {
      var isUnlocked = i < unlocked && frames[i];
      if (isUnlocked) {
        var isAct = i === activeIdx;
        html +=
          '<button type="button" class="frm-cell' + (isAct ? ' active' : '') + '" data-frm-cell="' + i + '" aria-label="Кадр ' + (i + 1) + '">' +
            '<img src="' + API.esc(frames[i]) + '" alt="Кадр ' + (i + 1) + '" loading="eager" decoding="async">' +
            '<span class="frm-cell-num">' + (i + 1) + '</span>' +
            (isAct ? '<span class="frm-cell-eye">' + ICO.eye + '</span>' : '') +
          '</button>';
      } else {
        var isNext = i === unlocked;
        html +=
          '<button type="button" class="frm-cell locked' + (isNext ? ' next-up' : '') + '" disabled aria-label="Кадр ' + (i + 1) + ' закрыт">' +
            '<span class="frm-cell-lock-n">' + (i + 1) + '</span>' +
          '</button>';
      }
    }
    return html;
  }

  function buildAttemptsHtml(r) {
    var list = Array.isArray(r.myAttempts) ? r.myAttempts : [];
    if (!list.length) return '';
    return list.map(function (a) {
      if (a.correct) {
        return '<span class="frm-att-chip ok">' + ICO.check + '<span>' + API.esc(a.text || 'Верно') + '</span></span>';
      }
      var raw = String(a.text || '').trim();
      var isSkip = !raw || /пропуск кадра/i.test(raw);
      if (isSkip) {
        return '<span class="frm-att-chip wrong">' + ICO.skip + '<span>Пропуск кадра</span></span>';
      }
      return '<span class="frm-att-chip wrong">' + ICO.x + '<span>' + API.esc(raw) + '</span></span>';
    }).join('');
  }

  function buildSquadHtml(snap, g) {
    var me = API.me();
    var players = snap.players || [];
    var scores = (g && g.scores) || {};
    var solvedList = (g && g.currentRound && Array.isArray(g.currentRound.solvedPlayers)) ? g.currentRound.solvedPlayers : [];
    var solvedById = {};
    for (var i = 0; i < solvedList.length; i++) {
      solvedById[solvedList[i].playerId] = solvedList[i];
    }
    return players.map(function (p) {
      var sp = solvedById[p.playerId];
      var isMe = p.playerId === me.playerId;
      var pts = Number(scores[p.playerId] || 0);
      return (
        '<div class="frm-sq-chip' + (isMe ? ' me' : '') + (sp ? ' solved' : '') + '">' +
          '<span class="frm-av" style="background:' + API.esc(p.color) + '">' + API.esc(p.avatar) + '</span>' +
          '<span>' + API.esc(p.name) + '</span>' +
          '<span class="frm-sq-score">' + pts + '</span>' +
          (sp
            ? '<span class="frm-sq-tag">' + ICO.check + ' С ' + Number(sp.frameUsed || 1) + '-го кадра</span>'
            : '<span class="frm-sq-wait" title="Угадывает" aria-hidden="true"></span>') +
        '</div>'
      );
    }).join('');
  }

  function findMySolvedPoints(r) {
    var me = API.me();
    var list = (r && Array.isArray(r.solvedPlayers)) ? r.solvedPlayers : [];
    for (var i = 0; i < list.length; i++) {
      if (list[i].playerId === me.playerId) return Number(list[i].points || 0);
    }
    return 0;
  }

  function buildStatusBannerHtml(r) {
    if (r.mySolved) {
      var fr = Number(r.mySolvedFrame || 1);
      var pts = findMySolvedPoints(r);
      return (
        '<div class="frm-status-banner solved">' +
          '<div class="frm-status-l">' +
            '<span class="frm-status-ico">' + ICO.trophy + '</span>' +
            '<div>' +
              '<div class="frm-status-title">Угадано с ' + fr + '-го кадра!</div>' +
              '<div class="frm-status-sub">Ждём остальных игроков — открытые кадры можно пересматривать выше.</div>' +
            '</div>' +
          '</div>' +
          (pts > 0 ? '<span class="frm-pts-pill">+' + pts + '</span>' : '') +
        '</div>'
      );
    }
    if (r.myFailed) {
      return (
        '<div class="frm-status-banner failed">' +
          '<div class="frm-status-l">' +
            '<span class="frm-status-ico">' + ICO.x + '</span>' +
            '<div>' +
              '<div class="frm-status-title">Попытки в этом раунде закончились</div>' +
              '<div class="frm-status-sub">Ответ и все 6 кадров откроются сразу после окончания таймера.</div>' +
            '</div>' +
          '</div>' +
        '</div>'
      );
    }
    return '';
  }

  function setProjectionImage(root, url) {
    var img = root.querySelector('#frmMainImg');
    var fb = root.querySelector('#frmImgFallback');
    if (!img) return;
    if (!url) {
      img.classList.add('frm-hidden');
      if (fb) fb.classList.remove('frm-hidden');
      lastDisplayedUrl = '';
      return;
    }
    if (lastDisplayedUrl === url && !img.classList.contains('frm-hidden')) return;
    lastDisplayedUrl = url;
    if (fb) fb.classList.add('frm-hidden');
    img.classList.remove('frm-hidden');
    img.classList.add('fading');
    img.src = url;
    if (img.complete && img.naturalWidth > 0) {
      img.classList.remove('fading');
    }
  }

  function closeAcMenu(root) {
    acOpen = false;
    acActiveIdx = -1;
    var menu = root && root.querySelector('#frmAcMenu');
    if (menu) {
      menu.classList.add('frm-hidden');
      menu.innerHTML = '';
    }
  }

  function renderAcMenu(root) {
    var menu = root && root.querySelector('#frmAcMenu');
    var wrap = root && root.querySelector('.frm-ac-wrap');
    if (!menu) return;
    if (!acOpen || !acItems.length) {
      menu.classList.add('frm-hidden');
      menu.innerHTML = '';
      return;
    }
    if (wrap) {
      var rect = wrap.getBoundingClientRect();
      var spaceBelow = window.innerHeight - rect.bottom;
      menu.classList.toggle('drop-up', spaceBelow < 240);
    }
    menu.innerHTML = acItems.map(function (it, idx) {
      var ru = it.titleRu || it.label || it.titleEn || '';
      var en = (it.titleEn && it.titleEn !== ru) ? it.titleEn : '';
      var actCls = idx === acActiveIdx ? ' active' : '';
      return (
        '<button type="button" class="frm-ac-item' + actCls + '" data-ac-idx="' + idx + '">' +
          '<div class="frm-ac-main">' +
            '<span class="frm-ac-ru">' + API.esc(ru) + '</span>' +
            (en ? '<span class="frm-ac-en">' + API.esc(en) + '</span>' : '') +
          '</div>' +
          '<div class="frm-ac-meta">' +
            (it.year ? '<span class="frm-ac-yr">' + API.esc(it.year) + '</span>' : '') +
            (it.category ? '<span class="frm-ac-cat">' + API.esc(catShort(it.category)) + '</span>' : '') +
          '</div>' +
        '</button>'
      );
    }).join('');
    menu.classList.remove('frm-hidden');

    menu.querySelectorAll('[data-ac-idx]').forEach(function (btn) {
      btn.addEventListener('mousedown', function (e) {
        e.preventDefault();
        var i = Number(btn.getAttribute('data-ac-idx'));
        var chosen = acItems[i];
        if (!chosen) return;
        pickAcItemAndSubmit(root, chosen);
      });
    });

    if (acActiveIdx >= 0) {
      var actEl = menu.querySelector('[data-ac-idx="' + acActiveIdx + '"]');
      if (actEl && actEl.scrollIntoView) actEl.scrollIntoView({ block: 'nearest' });
    }
  }

  function submitGuess(root, text, titleId) {
    var clean = String(text || '').trim();
    if (!clean || isSubmitting) return;
    isSubmitting = true;
    closeAcMenu(root);
    var inp = root.querySelector('#frmGuessInput');
    var submitBtn = root.querySelector('#frmSubmitBtn');
    if (submitBtn) submitBtn.disabled = true;

    var payload = { text: clean };
    if (titleId) payload.titleId = titleId;

    API.act('guess', payload)
      .then(function () {
        isSubmitting = false;
        acSelectedItem = null;
        if (inp) {
          inp.value = '';
          var clr = root.querySelector('#frmAcClear');
          if (clr) clr.classList.add('frm-hidden');
        }
        if (submitBtn) submitBtn.disabled = false;
      })
      .catch(function () {
        isSubmitting = false;
        if (submitBtn) submitBtn.disabled = false;
      });
  }

  function pickAcItemAndSubmit(root, item) {
    var val = item.titleRu || item.label || item.titleEn || '';
    var inp = root.querySelector('#frmGuessInput');
    if (inp) inp.value = val;
    acSelectedItem = item;
    API.sfx.click();
    submitGuess(root, val, item.id);
  }

  function fetchSuggestions(root, query) {
    var q = String(query || '').trim();
    if (q.length < 1) {
      acItems = [];
      closeAcMenu(root);
      return;
    }
    var seq = ++acSeq;
    var snap = API.getSnap();
    var g = snap && snap.game;
    var rCat = (g && g.currentRound && g.currentRound.category) || (g && g.config && g.config.category) || 'all';
    if (rCat === 'movie') rCat = 'movies';

    function runQuery(cat) {
      var url = '/api/games/framed/suggest?q=' + encodeURIComponent(q) + '&cat=' + encodeURIComponent(cat);
      return fetch(url)
        .then(function (r) { return r.ok ? r.json() : { ok: false, items: [] }; })
        .then(function (d) { return (d && Array.isArray(d.items)) ? d.items : []; })
        .catch(function () { return []; });
    }

    runQuery(rCat).then(function (items) {
      if (seq !== acSeq) return;
      if (!items.length && rCat !== 'all') {
        return runQuery('all').then(function (fallbackItems) {
          if (seq !== acSeq) return;
          acItems = fallbackItems.slice(0, 8);
          acOpen = acItems.length > 0;
          acActiveIdx = acItems.length > 0 ? 0 : -1;
          renderAcMenu(root);
        });
      }
      acItems = items.slice(0, 8);
      acOpen = acItems.length > 0;
      acActiveIdx = acItems.length > 0 ? 0 : -1;
      renderAcMenu(root);
    });
  }

  function syncPlayingFrameSelection(root, g) {
    var r = g.currentRound || {};
    var total = Number(r.totalFrames) || 6;
    var unlocked = Math.max(1, Math.min(total, Number(r.unlockedFrameCount) || 1));
    var frames = Array.isArray(r.frames) ? r.frames : [];
    if (selectedFrameIdx >= unlocked) selectedFrameIdx = unlocked - 1;
    if (selectedFrameIdx < 0) selectedFrameIdx = 0;

    setProjectionImage(root, frames[selectedFrameIdx] || frames[unlocked - 1] || '');

    var hudFrame = root.querySelector('#frmHudFrame');
    if (hudFrame) hudFrame.innerHTML = ICO.film + ' КАДР ' + unlocked + ' / ' + total;

    var viewBadge = root.querySelector('#frmViewBadge');
    if (viewBadge) {
      if (selectedFrameIdx < unlocked - 1) {
        viewBadge.classList.remove('frm-hidden');
        viewBadge.innerHTML = ICO.eye + ' КАДР #' + (selectedFrameIdx + 1) + ' · К НОВОМУ';
      } else {
        viewBadge.classList.add('frm-hidden');
      }
    }

    var tc = root.querySelector('#frmTimecode');
    if (tc) tc.textContent = 'КАДР ' + pad2(selectedFrameIdx + 1) + ' / ' + pad2(total);

    var prevBtn = root.querySelector('#frmPrevFrameBtn');
    var nextBtn = root.querySelector('#frmNextFrameBtn');
    if (prevBtn) prevBtn.disabled = selectedFrameIdx <= 0;
    if (nextBtn) nextBtn.disabled = selectedFrameIdx >= unlocked - 1;

    var stripSig = unlocked + ':' + selectedFrameIdx + ':' + frames.slice(0, unlocked).join('|');
    if (stripSig !== lastFilmstripSig) {
      lastFilmstripSig = stripSig;
      var strip = root.querySelector('#frmFilmstrip');
      if (strip) {
        strip.innerHTML = buildFilmstripHtml(r, selectedFrameIdx);
        strip.querySelectorAll('[data-frm-cell]').forEach(function (btn) {
          btn.addEventListener('click', function () {
            var idx = Number(btn.getAttribute('data-frm-cell'));
            if (isNaN(idx) || idx === selectedFrameIdx) return;
            selectedFrameIdx = idx;
            API.sfx.click();
            var liveSnap = API.getSnap();
            if (liveSnap && liveSnap.game) syncPlayingFrameSelection(root, liveSnap.game);
          });
        });
      }
    }
  }

  function updatePlayingTimerDom(root, g) {
    var pill = root && root.querySelector('#frmTimerPill');
    var valEl = root && root.querySelector('#frmTimerVal');
    var bar = root && root.querySelector('#frmProgressFill');
    var targetMs = activeCountdownMs(g);
    if (!pill || !valEl) return;
    if (!targetMs) {
      valEl.textContent = '0:00';
      pill.classList.remove('warn', 'danger');
      if (bar) bar.style.width = '0%';
      return;
    }
    var sec = API.timeLeftSec(targetMs);
    valEl.textContent = fmtClock(sec);
    pill.classList.toggle('warn', sec <= 5 && sec > 3);
    pill.classList.toggle('danger', sec <= 3 && sec > 0);
    if (bar) {
      var r = g.currentRound || {};
      var secPer = Number(g.config && g.config.secPerFrame) || 15;
      var usingFrameTimer = g.phase === 'playing' && r.frameEndsAtMs && targetMs === Number(r.frameEndsAtMs);
      var maxSec = usingFrameTimer ? secPer : (g.phase === 'round_reveal' ? 9 : Math.max(90, 6 * secPer));
      var pct = Math.max(0, Math.min(100, (sec / Math.max(1, maxSec)) * 100));
      bar.style.width = pct.toFixed(1) + '%';
    }
  }

  function mountPlayingStage(root, snap, g) {
    var r = g.currentRound || {};
    var totalRounds = Number(g.totalRounds) || Number(g.config && g.config.rounds) || 6;
    var roundNum = Number(g.roundIndex || 0) + 1;
    var totalFrames = Number(r.totalFrames) || 6;
    var unlocked = Math.max(1, Math.min(totalFrames, Number(r.unlockedFrameCount) || 1));
    var rCat = r.category || (g.config && g.config.category) || 'all';
    if (rCat === 'movie') rCat = 'movies';

    lastUnlockedCount = unlocked;
    selectedFrameIdx = unlocked - 1;
    lastDisplayedUrl = '';
    lastAttemptCount = Array.isArray(r.myAttempts) ? r.myAttempts.length : 0;
    lastMySolved = !!r.mySolved;
    lastFilmstripSig = '';
    lastHintsSig = '';
    lastAttemptsSig = '';
    lastSquadSig = '';
    lastFormStateSig = '';
    skipBusy = false;
    acItems = [];
    acOpen = false;
    acActiveIdx = -1;
    acSelectedItem = null;
    preloadUrls(r.frames);

    var catCls = rCat === 'anime' ? ' anime' : (rCat === 'series' ? ' series' : '');
    var skipLabel = unlocked < totalFrames ? 'Пропустить (+кадр)' : 'Сдаться';

    root.innerHTML =
      '<div class="frm-wrap">' +
        '<div class="frm-stage" id="frmPlayStage">' +
          '<div class="frm-hud">' +
            '<div class="frm-hud-l">' +
              '<span class="frm-pill frm-num" id="frmHudRound">РАУНД ' + roundNum + ' / ' + totalRounds + '</span>' +
              '<span class="frm-pill frm-pill-cat' + catCls + '" id="frmHudCat">' + API.esc(catLabel(rCat)) + '</span>' +
              '<span class="frm-pill frm-pill-frame frm-num" id="frmHudFrame">' + ICO.film + ' КАДР ' + unlocked + ' / ' + totalFrames + '</span>' +
              '<button type="button" class="frm-pill frm-pill-view frm-hidden" id="frmViewBadge"></button>' +
            '</div>' +
            '<div class="frm-hud-r">' +
              '<span class="frm-timer" id="frmTimerPill">' + ICO.clock + '<span id="frmTimerVal">0:00</span></span>' +
            '</div>' +
          '</div>' +

          '<div class="frm-screen-shell">' +
            sprocketHtml('left') +
            '<div class="frm-viewport">' +
              '<img id="frmMainImg" class="frm-still" alt="Кадр из раунда" decoding="async">' +
              '<div class="frm-img-fallback frm-hidden" id="frmImgFallback">' +
                ICO.film +
                '<span>Не удалось загрузить кадр</span>' +
                '<button type="button" class="frm-btn frm-btn-sm" id="frmRetryImgBtn">' + ICO.repeat + ' Обновить</button>' +
              '</div>' +
              '<div class="frm-vignette" aria-hidden="true"></div>' +
              '<div class="frm-hints-overlay" id="frmHintsOverlay"></div>' +
              '<div class="frm-stage-nav">' +
                '<button type="button" class="frm-nav-arrow" id="frmPrevFrameBtn" aria-label="Предыдущий кадр">&lt;</button>' +
                '<span id="frmTimecode">КАДР ' + pad2(selectedFrameIdx + 1) + ' / ' + pad2(totalFrames) + '</span>' +
                '<button type="button" class="frm-nav-arrow" id="frmNextFrameBtn" aria-label="Следующий кадр">&gt;</button>' +
              '</div>' +
              '<div class="frm-progress-line"><div class="frm-progress-fill" id="frmProgressFill"></div></div>' +
            '</div>' +
            sprocketHtml('right') +
          '</div>' +

          '<div class="frm-strip" id="frmFilmstrip" role="group" aria-label="Кадры раунда"></div>' +

          '<div class="frm-console" id="frmConsole">' +
            '<div id="frmStatusHost" class="frm-hidden"></div>' +
            '<div id="frmFormWrap">' +
              '<form class="frm-form-row" id="frmGuessForm" autocomplete="off">' +
                '<div class="frm-ac-wrap">' +
                  '<span class="frm-ac-ico">' + ICO.search + '</span>' +
                  '<input id="frmGuessInput" class="frm-input" type="text" maxlength="120" autocomplete="off" spellcheck="false" placeholder="Введите название фильма или аниме...">' +
                  '<button type="button" class="frm-ac-clear frm-hidden" id="frmAcClear" aria-label="Очистить">' + ICO.x + '</button>' +
                  '<div class="frm-ac-menu frm-hidden" id="frmAcMenu" role="listbox"></div>' +
                '</div>' +
                '<button type="submit" class="frm-submit-btn" id="frmSubmitBtn">' + ICO.check + ' Ответить</button>' +
                '<button type="button" class="frm-btn frm-skip-btn" id="frmSkipBtn">' + ICO.skip + ' <span id="frmSkipLbl">' + skipLabel + '</span></button>' +
              '</form>' +
            '</div>' +
            '<div class="frm-attempts frm-hidden" id="frmAttemptsRow"></div>' +
          '</div>' +

          '<div class="frm-squad" id="frmSquadStrip"></div>' +
        '</div>' +
      '</div>';

    // Bind image fade-in & error fallback once per round
    var mainImg = root.querySelector('#frmMainImg');
    var fbEl = root.querySelector('#frmImgFallback');
    if (mainImg) {
      mainImg.addEventListener('load', function () {
        mainImg.classList.remove('fading');
        if (fbEl) fbEl.classList.add('frm-hidden');
      });
      mainImg.addEventListener('error', function () {
        mainImg.classList.add('frm-hidden');
        if (fbEl) fbEl.classList.remove('frm-hidden');
      });
    }
    var retryBtn = root.querySelector('#frmRetryImgBtn');
    if (retryBtn) {
      retryBtn.addEventListener('click', function () {
        var liveSnap = API.getSnap();
        var liveR = liveSnap && liveSnap.game && liveSnap.game.currentRound;
        var u = liveR && liveR.frames && liveR.frames[selectedFrameIdx];
        if (u && mainImg) {
          if (fbEl) fbEl.classList.add('frm-hidden');
          mainImg.classList.remove('frm-hidden');
          mainImg.src = u + (u.indexOf('?') >= 0 ? '&' : '?') + '_r=' + Date.now();
        }
      });
    }

    var viewBadge = root.querySelector('#frmViewBadge');
    if (viewBadge) {
      viewBadge.addEventListener('click', function () {
        var liveSnap = API.getSnap();
        if (!liveSnap || !liveSnap.game || !liveSnap.game.currentRound) return;
        selectedFrameIdx = Math.max(0, (Number(liveSnap.game.currentRound.unlockedFrameCount) || 1) - 1);
        API.sfx.click();
        syncPlayingFrameSelection(root, liveSnap.game);
      });
    }

    var prevBtn = root.querySelector('#frmPrevFrameBtn');
    var nextBtn = root.querySelector('#frmNextFrameBtn');
    if (prevBtn) {
      prevBtn.addEventListener('click', function () {
        if (selectedFrameIdx <= 0) return;
        selectedFrameIdx -= 1;
        API.sfx.click();
        var liveSnap = API.getSnap();
        if (liveSnap && liveSnap.game) syncPlayingFrameSelection(root, liveSnap.game);
      });
    }
    if (nextBtn) {
      nextBtn.addEventListener('click', function () {
        var liveSnap = API.getSnap();
        var unl = Number(liveSnap && liveSnap.game && liveSnap.game.currentRound && liveSnap.game.currentRound.unlockedFrameCount) || 1;
        if (selectedFrameIdx >= unl - 1) return;
        selectedFrameIdx += 1;
        API.sfx.click();
        if (liveSnap && liveSnap.game) syncPlayingFrameSelection(root, liveSnap.game);
      });
    }

    // Bind guess input & RU+EN debounced autocomplete (preserved across SSE ticks!)
    var inp = root.querySelector('#frmGuessInput');
    var clrBtn = root.querySelector('#frmAcClear');
    var form = root.querySelector('#frmGuessForm');
    var skipBtn = root.querySelector('#frmSkipBtn');

    if (inp) {
      inp.addEventListener('input', function () {
        acSelectedItem = null;
        var val = inp.value;
        if (clrBtn) clrBtn.classList.toggle('frm-hidden', !val);
        clearTimeout(acTimer);
        if (!val.trim()) {
          acItems = [];
          closeAcMenu(root);
          return;
        }
        acTimer = setTimeout(function () {
          fetchSuggestions(root, inp.value);
        }, 140);
      });

      inp.addEventListener('keydown', function (e) {
        if (e.key === 'ArrowDown') {
          if (acOpen && acItems.length) {
            e.preventDefault();
            acActiveIdx = (acActiveIdx + 1) % acItems.length;
            renderAcMenu(root);
          }
        } else if (e.key === 'ArrowUp') {
          if (acOpen && acItems.length) {
            e.preventDefault();
            acActiveIdx = acActiveIdx <= 0 ? (acItems.length - 1) : (acActiveIdx - 1);
            renderAcMenu(root);
          }
        } else if (e.key === 'Escape') {
          if (acOpen) {
            e.preventDefault();
            e.stopPropagation();
            closeAcMenu(root);
          }
        } else if (e.key === 'Enter') {
          if (acOpen && acItems.length && acActiveIdx >= 0 && acItems[acActiveIdx]) {
            e.preventDefault();
            pickAcItemAndSubmit(root, acItems[acActiveIdx]);
          }
        }
      });

      inp.addEventListener('focus', function () {
        if (acItems.length && inp.value.trim()) {
          acOpen = true;
          renderAcMenu(root);
        }
      });

      inp.addEventListener('blur', function () {
        setTimeout(function () { closeAcMenu(root); }, 130);
      });
    }

    if (clrBtn && inp) {
      clrBtn.addEventListener('click', function () {
        inp.value = '';
        acSelectedItem = null;
        acItems = [];
        clrBtn.classList.add('frm-hidden');
        closeAcMenu(root);
        inp.focus();
      });
    }

    if (form && inp) {
      form.addEventListener('submit', function (e) {
        e.preventDefault();
        var txt = (inp.value || '').trim();
        if (!txt) {
          API.toast('Введите название фильма или аниме');
          inp.focus();
          return;
        }
        var chosenId = acSelectedItem ? acSelectedItem.id : undefined;
        submitGuess(root, txt, chosenId);
      });
    }

    if (skipBtn) {
      skipBtn.addEventListener('click', function () {
        if (skipBusy || isSubmitting) return;
        skipBusy = true;
        skipBtn.disabled = true;
        API.sfx.click();
        closeAcMenu(root);
        API.act('skip_frame', {})
          .then(function () {
            setTimeout(function () {
              skipBusy = false;
              if (skipBtn && skipBtn.isConnected) skipBtn.disabled = false;
            }, 350);
          })
          .catch(function () {
            skipBusy = false;
            if (skipBtn && skipBtn.isConnected) skipBtn.disabled = false;
          });
      });
    }

    patchPlayingInPlace(root, snap, g);
  }

  function patchPlayingInPlace(root, snap, g) {
    var r = g.currentRound || {};
    var totalFrames = Number(r.totalFrames) || 6;
    var unlocked = Math.max(1, Math.min(totalFrames, Number(r.unlockedFrameCount) || 1));
    preloadUrls(r.frames);

    // Auto-advance view to newly unlocked frame when frame count grows
    if (unlocked > lastUnlockedCount) {
      selectedFrameIdx = unlocked - 1;
      lastUnlockedCount = unlocked;
      if (API.sfx.cardFlip) API.sfx.cardFlip();
      else API.sfx.click();
    }

    // Audio feedback on solved / wrong attempt
    var attempts = Array.isArray(r.myAttempts) ? r.myAttempts : [];
    if (r.mySolved && !lastMySolved) {
      API.sfx.win();
    } else if (attempts.length > lastAttemptCount) {
      var newest = attempts[attempts.length - 1];
      if (newest && !newest.correct && newest.text && !/пропуск кадра/i.test(String(newest.text))) {
        API.sfx.buzz();
      }
    }
    lastAttemptCount = attempts.length;
    lastMySolved = !!r.mySolved;

    // 1. Update projection image + filmstrip + HUD frame counter
    syncPlayingFrameSelection(root, g);

    // 2. Update progressive hints overlay ONLY when changed
    var hintsSig = unlocked + '|' + (r.yearHint || '') + '|' + (r.genreHint || '') + '|' + (r.extraHint || '');
    if (hintsSig !== lastHintsSig) {
      lastHintsSig = hintsSig;
      var hEl = root.querySelector('#frmHintsOverlay');
      if (hEl) hEl.innerHTML = buildHintsHtml(r);
    }

    // 3. Toggle form vs solved/failed banner ONLY when player status changes (NEVER touching #frmGuessInput while active!)
    var formSig = (r.mySolved ? ('S:' + (r.mySolvedFrame || 0) + ':' + findMySolvedPoints(r)) : (r.myFailed ? 'F' : ('O:' + unlocked)));
    if (formSig !== lastFormStateSig) {
      lastFormStateSig = formSig;
      var statusHost = root.querySelector('#frmStatusHost');
      var formWrap = root.querySelector('#frmFormWrap');
      var skipLbl = root.querySelector('#frmSkipLbl');
      if (r.mySolved || r.myFailed) {
        closeAcMenu(root);
        if (formWrap) formWrap.classList.add('frm-hidden');
        if (statusHost) {
          statusHost.innerHTML = buildStatusBannerHtml(r);
          statusHost.classList.remove('frm-hidden');
        }
      } else {
        if (statusHost) {
          statusHost.classList.add('frm-hidden');
          statusHost.innerHTML = '';
        }
        if (formWrap) formWrap.classList.remove('frm-hidden');
        if (skipLbl) {
          skipLbl.textContent = unlocked < totalFrames ? 'Пропустить (+кадр)' : 'Сдаться';
        }
      }
    }

    // 4. Update attempts history row ONLY when changed
    var attSig = JSON.stringify(attempts);
    if (attSig !== lastAttemptsSig) {
      lastAttemptsSig = attSig;
      var attRow = root.querySelector('#frmAttemptsRow');
      if (attRow) {
        attRow.innerHTML = buildAttemptsHtml(r);
        attRow.classList.toggle('frm-hidden', attempts.length === 0);
      }
    }

    // 5. Update live squad strip ONLY when changed
    var sqSig = JSON.stringify({
      pl: (snap.players || []).map(function (p) { return p.playerId + ':' + p.name + ':' + p.avatar; }),
      sc: g.scores || {},
      sp: (r.solvedPlayers || []).map(function (s) { return s.playerId + ':' + s.frameUsed + ':' + s.points; }),
    });
    if (sqSig !== lastSquadSig) {
      lastSquadSig = sqSig;
      var sqEl = root.querySelector('#frmSquadStrip');
      if (sqEl) sqEl.innerHTML = buildSquadHtml(snap, g);
    }

    // 6. Update timer immediately
    updatePlayingTimerDom(root, g);
  }

  // ── 6. SCREEN 3: ROUND REVEAL (Full 6-Frame Contact Sheet + Editorial Answer) ──
  function renderRoundReveal(root, snap, g, isHost) {
    var r = g.currentRound || {};
    var ans = r.answer || {};
    var totalRounds = Number(g.totalRounds) || Number(g.config && g.config.rounds) || 6;
    var roundNum = Number(g.roundIndex || 0) + 1;
    var isLastRound = roundNum >= totalRounds;
    var rCat = r.category || (g.config && g.config.category) || 'all';
    if (rCat === 'movie') rCat = 'movies';
    var frames = (Array.isArray(ans.allFrames) && ans.allFrames.length)
      ? ans.allFrames
      : (Array.isArray(r.frames) ? r.frames : []);
    preloadUrls(frames);

    if (revealRoundIdx !== Number(g.roundIndex || 0)) {
      revealRoundIdx = Number(g.roundIndex || 0);
      revealFrameIdx = r.mySolved && r.mySolvedFrame ? Math.max(0, Math.min(frames.length - 1, Number(r.mySolvedFrame) - 1)) : 0;
    }
    if (revealFrameIdx >= frames.length) revealFrameIdx = 0;

    var genres = [];
    if (Array.isArray(ans.genres)) {
      genres = ans.genres;
    } else if (typeof ans.genres === 'string' && ans.genres.trim()) {
      genres = ans.genres.split(',').map(function (x) { return x.trim(); }).filter(Boolean);
    } else if (r.genreHint) {
      genres = String(r.genreHint).split(',').map(function (x) { return x.trim(); }).filter(Boolean);
    }

    var solvers = (Array.isArray(r.solvedPlayers) ? r.solvedPlayers.slice() : []).sort(function (a, b) {
      if ((a.frameUsed || 9) !== (b.frameUsed || 9)) return (a.frameUsed || 9) - (b.frameUsed || 9);
      return Number(b.points || 0) - Number(a.points || 0);
    });

    var solversHtml = solvers.length
      ? solvers.map(function (sp, idx) {
          var isFast = idx === 0;
          return (
            '<div class="frm-solver-row' + (isFast ? ' fastest' : '') + '">' +
              '<div class="frm-solver-l">' +
                '<span class="frm-av" style="background:' + API.esc(sp.color || '#f59e0b') + '">' + API.esc(sp.avatar || '') + '</span>' +
                '<span>' + API.esc(sp.name || 'Игрок') + '</span>' +
                (isFast ? '<span class="frm-fastest-tag">' + ICO.trophy + ' Быстрее всех</span>' : '') +
              '</div>' +
              '<div class="frm-solver-r">' +
                '<span class="frm-num" style="font-size:11.5px;color:var(--frm-muted)">С ' + Number(sp.frameUsed || 1) + '-го кадра</span>' +
                '<span class="frm-num" style="font-size:12.5px;font-weight:800;color:var(--frm-gold-hi)">+' + Number(sp.points || 0) + '</span>' +
              '</div>' +
            '</div>'
          );
        }).join('')
      : '<div style="font-size:12.5px;color:var(--frm-muted);padding:6px 2px">В этом раунде никто не угадал тайтл.</div>';

    var contactHtml = frames.map(function (u, i) {
      var act = i === revealFrameIdx ? ' active' : '';
      return (
        '<button type="button" class="frm-cell' + act + '" data-rev-frame="' + i + '" aria-label="Кадр ' + (i + 1) + '">' +
          '<img src="' + API.esc(u) + '" alt="Кадр ' + (i + 1) + '" decoding="async">' +
          '<span class="frm-cell-num">' + pad2(i + 1) + '</span>' +
        '</button>'
      );
    }).join('');

    var titleRu = ans.titleRu || 'Ответ раунда';
    var titleEn = (ans.titleEn && ans.titleEn !== titleRu) ? ans.titleEn : '';
    var yr = ans.year || r.yearHint || '';
    var extra = ans.extraHint || r.extraHint || '';
    var catCls = rCat === 'anime' ? ' anime' : (rCat === 'series' ? ' series' : '');
    var myOutcomeHtml = r.mySolved
      ? '<span class="frm-att-chip ok">' + ICO.check + ' Угадано с ' + Number(r.mySolvedFrame || 1) + '-го кадра (+' + findMySolvedPoints(r) + ')</span>'
      : '<span class="frm-att-chip wrong">' + ICO.x + ' Не угадано в этом раунде</span>';

    root.innerHTML =
      '<div class="frm-wrap">' +
        '<div class="frm-hud">' +
          '<div class="frm-hud-l">' +
            '<span class="frm-pill frm-num">РАУНД ' + roundNum + ' / ' + totalRounds + ' · ОТВЕТ</span>' +
            '<span class="frm-pill frm-pill-cat' + catCls + '">' + API.esc(catLabel(rCat)) + '</span>' +
          '</div>' +
          '<div class="frm-hud-r">' +
            '<span class="frm-timer" id="frmTimerPill">' + ICO.clock + '<span id="frmTimerVal">0:00</span></span>' +
            (isHost
              ? '<button type="button" class="frm-btn frm-btn-gold" id="frmNextRoundBtn">' +
                  (isLastRound ? 'Итоги сеанса ' : 'Следующий раунд ') + ICO.arrowRight +
                '</button>'
              : '') +
          '</div>' +
        '</div>' +

        '<div class="frm-reveal-grid">' +
          '<div class="frm-rev-viewer">' +
            (frames[revealFrameIdx]
              ? '<img id="frmRevLargeImg" src="' + API.esc(frames[revealFrameIdx]) + '" alt="Выбранный кадр" decoding="async">'
              : '<div class="frm-img-fallback">' + ICO.film + '<span>Кадр недоступен</span></div>') +
            '<span class="frm-rev-badge" id="frmRevBadge">КАДР ' + pad2(revealFrameIdx + 1) + ' / ' + pad2(frames.length || 6) + '</span>' +
          '</div>' +

          '<div class="frm-panel frm-rev-card">' +
            '<div style="display:flex;flex-direction:column;gap:8px">' +
              '<span class="frm-kicker">' + API.esc(catLabel(rCat)) + (yr ? (' · ' + API.esc(yr)) : '') + '</span>' +
              '<h2 class="frm-rev-title">' + API.esc(titleRu) + '</h2>' +
              (titleEn ? '<div class="frm-rev-en">' + API.esc(titleEn) + '</div>' : '') +
              (genres.length
                ? '<div class="frm-genre-row">' + genres.map(function (gn) { return '<span class="frm-genre-pill">' + API.esc(gn) + '</span>'; }).join('') + '</div>'
                : '') +
              (extra ? '<div class="frm-extra-note">' + ICO.sparkles + '<span>' + API.esc(extra) + '</span></div>' : '') +
              '<div style="margin-top:2px">' + myOutcomeHtml + '</div>' +
            '</div>' +

            '<div style="display:flex;flex-direction:column;gap:8px;padding-top:10px;border-top:1px solid var(--frm-hair)">' +
              '<div class="frm-sec-lbl" style="margin:0"><span>Угадали в этом раунде</span><span class="frm-num">' + solvers.length + '</span></div>' +
              '<div class="frm-solvers">' + solversHtml + '</div>' +
            '</div>' +
          '</div>' +
        '</div>' +

        '<div class="frm-panel frm-contact-wrap">' +
          '<div class="frm-sec-lbl" style="margin:0"><span>' + ICO.film + ' Контакт-лист раунда (все 6 кадров)</span><span>Кликните для увеличения</span></div>' +
          '<div class="frm-contact-grid" id="frmContactSheet">' + contactHtml + '</div>' +
        '</div>' +
      '</div>';

    function selectRevealFrame(idx) {
      if (isNaN(idx) || idx < 0 || idx >= frames.length || !frames[idx]) return;
      revealFrameIdx = idx;
      API.sfx.click();
      var lg = root.querySelector('#frmRevLargeImg');
      var bd = root.querySelector('#frmRevBadge');
      if (lg) {
        lg.classList.add('fading');
        lg.src = frames[idx];
        if (lg.complete && lg.naturalWidth > 0) lg.classList.remove('fading');
      }
      if (bd) bd.textContent = 'КАДР ' + pad2(idx + 1) + ' / ' + pad2(frames.length || 6);
      root.querySelectorAll('[data-rev-frame]').forEach(function (c) {
        c.classList.toggle('active', Number(c.getAttribute('data-rev-frame')) === idx);
      });
    }

    var revImg = root.querySelector('#frmRevLargeImg');
    if (revImg) {
      revImg.addEventListener('load', function () { revImg.classList.remove('fading'); });
      revImg.addEventListener('error', function () { revImg.classList.remove('fading'); });
    }

    root.querySelectorAll('[data-rev-frame]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        selectRevealFrame(Number(btn.getAttribute('data-rev-frame')));
      });
    });

    var nextBtn = root.querySelector('#frmNextRoundBtn');
    if (nextBtn) {
      nextBtn.addEventListener('click', function () {
        API.sfx.click();
        nextBtn.disabled = true;
        API.act('next_round', {}).catch(function () {
          if (nextBtn && nextBtn.isConnected) nextBtn.disabled = false;
        });
      });
    }

    updatePlayingTimerDom(root, g);
  }

  // ── 7. SCREEN 4: FINAL FILM FESTIVAL PODIUM ──
  function renderResults(root, snap, g, isHost) {
    var cfg = normConfig(g.config);
    var me = API.me();
    var board = normalizeLeaderboard(snap, g);
    var totalRounds = Number(g.totalRounds) || cfg.rounds || 6;
    var winner = board[0] || null;

    var top3 = board.slice(0, 3);
    var orderedPodium = top3.length === 3 ? [top3[1], top3[0], top3[2]] : top3;
    var podCls = top3.length === 1 ? ' solo' : (top3.length === 2 ? ' duo' : '');

    var podiumHtml = orderedPodium.map(function (p) {
      var rCls = ' rank-' + p.rank;
      var bestText = p.firstFrameCount > 0
        ? (p.firstFrameCount > 1 ? ('С 1-го кадра x' + p.firstFrameCount + '!') : 'С 1-го кадра!')
        : (p.avgFrame != null ? ('Ср. кадр: ' + p.avgFrame) : '');
      var placeLabel = p.rank === 1 ? '1 МЕСТО' : (p.rank === 2 ? '2 МЕСТО' : '3 МЕСТО');
      return (
        '<div class="frm-pod-col' + rCls + '">' +
          '<span class="frm-pod-rank">' + (p.rank === 1 ? (ICO.trophy + ' ') : '') + placeLabel + '</span>' +
          '<span class="frm-pod-av" style="background:' + API.esc(p.color) + '">' + API.esc(p.avatar) + '</span>' +
          '<div class="frm-pod-name">' + API.esc(p.name) + (p.playerId === me.playerId ? ' (ты)' : '') + '</div>' +
          '<div class="frm-pod-pts">' + p.score + '</div>' +
          '<div class="frm-pod-meta">' +
            '<span class="frm-pod-tag">Угадано: ' + p.solved + '/' + totalRounds + '</span>' +
            (bestText ? '<span class="frm-pod-tag' + (p.firstFrameCount > 0 ? ' best' : '') + '">' + API.esc(bestText) + '</span>' : '') +
          '</div>' +
        '</div>'
      );
    }).join('');

    var rowsHtml = board.map(function (p) {
      var isMe = p.playerId === me.playerId;
      var bfText = p.firstFrameCount > 0
        ? (p.firstFrameCount > 1 ? ('С 1-го кадра x' + p.firstFrameCount + '!') : 'С 1-го кадра!')
        : (p.avgFrame != null ? ('Ср. ' + p.avgFrame + ' кадр') : '—');
      return (
        '<div class="frm-st-row' + (isMe ? ' me' : '') + '">' +
          '<span class="frm-num" style="font-weight:800;color:var(--frm-muted)">#' + p.rank + '</span>' +
          '<div style="display:flex;align-items:center;gap:8px;min-width:0">' +
            '<span class="frm-av" style="background:' + API.esc(p.color) + '">' + API.esc(p.avatar) + '</span>' +
            '<span style="font-weight:700;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">' + API.esc(p.name) + (isMe ? ' (ты)' : '') + '</span>' +
          '</div>' +
          '<span class="frm-pod-tag">' + p.solved + ' / ' + totalRounds + '</span>' +
          '<span class="frm-pod-tag frm-st-best' + (p.firstFrameCount > 0 ? ' best' : '') + '">' + API.esc(bfText) + '</span>' +
          '<strong class="frm-num" style="font-size:15px;color:var(--frm-gold-hi)">' + p.score + '</strong>' +
        '</div>'
      );
    }).join('');

    var replayIdleHtml = ICO.repeat + ' Сыграть ещё';
    var actionsHtml = isHost
      ? '<div class="frm-res-actions">' +
          '<button type="button" class="frm-cta' + (isPreparing ? ' preparing' : '') + '" id="frmReplayBtn" style="width:auto;min-width:220px"' + (isPreparing ? ' disabled' : '') + '>' +
            (isPreparing ? ('<span class="frm-spin">' + ICO.film + '</span> Подбираем кадры...') : replayIdleHtml) +
          '</button>' +
          '<button type="button" class="frm-btn" id="frmLobbyBtn" style="padding:13px 20px">' + ICO.film + ' В лобби</button>' +
        '</div>'
      : '<div class="frm-res-actions"><div class="frm-wait-box"><span class="frm-wait-pulse" aria-hidden="true"></span><span>Ожидаем решение режиссёра</span></div></div>';

    root.innerHTML =
      '<div class="frm-wrap">' +
        '<section class="frm-panel">' +
          '<div class="frm-res-hero">' +
            '<span class="frm-kicker">' + ICO.trophy + ' ФИНАЛ КИНОФЕСТИВАЛЯ · ' + totalRounds + ' РАУНДОВ</span>' +
            '<h1 class="frm-res-title">Итоги сеанса</h1>' +
            (winner
              ? '<p class="frm-deck-sub">Главный знаток экрана — <strong style="color:var(--frm-gold-hi)">' + API.esc(winner.name) + '</strong> (' + winner.score + ' очк.)</p>'
              : '') +
          '</div>' +
          '<div class="frm-podium' + podCls + '">' + podiumHtml + '</div>' +
          '<div class="frm-standings">' + rowsHtml + '</div>' +
          actionsHtml +
        '</section>' +
      '</div>';

    if (isHost) {
      var repBtn = root.querySelector('#frmReplayBtn');
      if (repBtn) {
        repBtn.addEventListener('click', function () {
          prepareAndStart(cfg, repBtn, replayIdleHtml);
        });
      }
      var lobBtn = root.querySelector('#frmLobbyBtn');
      if (lobBtn) {
        lobBtn.addEventListener('click', function () {
          API.sfx.click();
          API.act('back_to_lobby', {});
        });
      }
    }
  }

  // ── 8. Global Non-Input Keyboard Shortcuts (1–6 & Left/Right Frame Inspection) ──
  document.addEventListener('keydown', function (e) {
    if (e.metaKey || e.ctrlKey || e.altKey) return;
    var tag = document.activeElement && document.activeElement.tagName;
    if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
    var snap = API.getSnap();
    var g = snap && snap.game;
    var root = document.getElementById('prGameRoot');
    if (!g || !root || !g.currentRound) return;

    if (g.phase === 'playing') {
      var unl = Math.max(1, Number(g.currentRound.unlockedFrameCount) || 1);
      var target = -1;
      if (e.key === 'ArrowLeft' && selectedFrameIdx > 0) target = selectedFrameIdx - 1;
      else if (e.key === 'ArrowRight' && selectedFrameIdx < unl - 1) target = selectedFrameIdx + 1;
      else if (e.key >= '1' && e.key <= '6') {
        var n = Number(e.key) - 1;
        if (n < unl) target = n;
      }
      if (target >= 0 && target !== selectedFrameIdx) {
        e.preventDefault();
        selectedFrameIdx = target;
        API.sfx.click();
        syncPlayingFrameSelection(root, g);
      }
    } else if (g.phase === 'round_reveal') {
      var ansFrames = (g.currentRound.answer && g.currentRound.answer.allFrames) || g.currentRound.frames || [];
      var maxLen = ansFrames.length;
      if (!maxLen) return;
      var revTarget = -1;
      if (e.key === 'ArrowLeft' && revealFrameIdx > 0) revTarget = revealFrameIdx - 1;
      else if (e.key === 'ArrowRight' && revealFrameIdx < maxLen - 1) revTarget = revealFrameIdx + 1;
      else if (e.key >= '1' && e.key <= '6') {
        var rn = Number(e.key) - 1;
        if (rn < maxLen) revTarget = rn;
      }
      if (revTarget >= 0 && revTarget !== revealFrameIdx) {
        var btn = root.querySelector('[data-rev-frame="' + revTarget + '"]');
        if (btn) {
          e.preventDefault();
          btn.click();
        }
      }
    }
  });

  // ── 9. Main Renderer Lifecycle & SSE Deduplication ──
  API.registerRenderer('framed', {
    render: function (root, snap) {
      var g = snap && snap.game;
      if (!root || !g) return;
      var me = API.me();
      var isHost = snap.hostId === me.playerId;

      if (g.phase !== lastPhase) {
        skipBusy = false;
        if (g.phase === 'playing') {
          isPreparing = false;
          if (API.sfx.clapper) API.sfx.clapper();
          else API.sfx.pop();
        } else if (g.phase === 'round_reveal') {
          isPreparing = false;
          closeAcMenu(root);
          API.sfx.reveal();
        } else if (g.phase === 'results') {
          isPreparing = false;
          closeAcMenu(root);
          if (API.sfx.fanfare) API.sfx.fanfare();
          else API.sfx.win();
        } else if (g.phase === 'lobby') {
          isPreparing = false;
          closeAcMenu(root);
        }
        lastPhase = g.phase;
      }

      // PLAYING PHASE: mount once per roundIndex, then patch dynamic nodes in place so typing/focus NEVER resets!
      if (g.phase === 'playing') {
        var rKey = 'play:' + Number(g.roundIndex || 0);
        if (mountedKey === rKey && root.querySelector('#frmPlayStage')) {
          patchPlayingInPlace(root, snap, g);
          return;
        }
        mountedKey = rKey;
        lastSig = rKey;
        mountPlayingStage(root, snap, g);
        return;
      }

      mountedKey = '';

      // LOBBY / ROUND_REVEAL / RESULTS: clean signature excluding snap.chat & live timer ticks
      var sig = JSON.stringify({
        p: g.phase,
        h: isHost,
        prep: isPreparing,
        ri: g.roundIndex,
        tr: g.totalRounds,
        cfg: g.config,
        pl: (snap.players || []).map(function (p) { return p.playerId + ':' + p.name + ':' + p.avatar + ':' + (p.connected ? 1 : 0) + ':' + (p.isHost ? 1 : 0); }),
        sc: g.scores,
        sp: g.currentRound && g.currentRound.solvedPlayers,
        ms: g.currentRound && g.currentRound.mySolved,
        mf: g.currentRound && g.currentRound.mySolvedFrame,
        ans: g.currentRound && g.currentRound.answer && g.currentRound.answer.titleRu,
        lb: g.leaderboard,
      });

      if (sig === lastSig) return;
      lastSig = sig;

      if (g.phase === 'lobby') renderLobby(root, snap, g, isHost);
      else if (g.phase === 'round_reveal') renderRoundReveal(root, snap, g, isHost);
      else if (g.phase === 'results') renderResults(root, snap, g, isHost);
    },

    onTick: function (root, snap) {
      if (!root || !snap || !snap.game) return;
      var ph = snap.game.phase;
      if (ph === 'playing' || ph === 'round_reveal') {
        updatePlayingTimerDom(root, snap.game);
      }
    },
  });
})();
`;
