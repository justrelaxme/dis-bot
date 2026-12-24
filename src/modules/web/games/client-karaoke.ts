/**
 * Клиентский скрипт «Giga Music» (`karaoke`, `/games/karaoke`) — 1:1 визуальная и анимационная
 * реплика Яндекс Музыки с 60–120 FPS GPU-анимациями и полным сохранением всех караоке-механик:
 * - Pitch-black `#000000` + Яндекс Solar Yellow `#ffeb00` + `Manrope` (0 внешних шрифтов).
 * - Боковая панель Giga Music (`Поиск`, `Моя волна`, `Тренды и Чарты`, `Подборки`, `Коллекция`, `Режимы и Голос`)
 *   + нижняя бесшовная карточка профиля `Giga Plus` со статусом микрофона и сервера голоса.
 * - Экран «Моя волна»: дугообразное колесо настроений с векторными глифами и карточкой «В стиле артиста»,
 *   лёгкий 60 FPS GPU-канвас органической волны (`360×360` буфер, авто-пауза вне вкладки),
 *   обложка, стеклянная пилюля трека с живым прогрессом превью, кнопки транспорта и «Спеть сейчас».
 * - Полноэкранная сцена пения на `document.body` с матовым велюровым ambient-фоном, 2-фазным авто-синхроном
 *   старта (5-sample Min-RTT + пребуфер медиа в RAM), 2-колоночной сеткой, непрерывным Micro-PLL,
 *   сворачиванием `v` в мини-плеер без обрыва звука и компактной нижней капсулой со студийной шторкой.
 * - Полная поддержка Real-Time Auto-Tune + 9 Voice FX AudioWorklet, Discord-выбор голосового сервера
 *   (`Авто`/`РФ`/`EU`/`TURN`/`WSS`) + NetEQ + Soft PLC, синхронная пауза/перемотка, очередь комнаты, голосование и подиум.
 *
 * ES5-safe внутри String.raw, 0 внешних зависимостей, 0 Unicode-эмодзи на элементах UI.
 */

export const KARAOKE_CLIENT_SCRIPT = String.raw`(function () {
  var API = window.PARTY_API;
  if (!API) return;

  // ── 1. Inject Giga Music (1:1 Yandex Music) Pitch-Black & Solar-Yellow GPU CSS ──
  API.injectStyle('karKtvCss',
    '@keyframes gmSpin{to{transform:rotate(360deg)}}' +
    'body[data-game="karaoke"]{' +
      '--gm-bg:#000000;--gm-surf:#141418;--gm-elev:#1c1c22;--gm-elev-hi:#24242c;' +
      '--gm-yellow:#ffeb00;--gm-yellow-hi:#fff14d;--gm-yellow-soft:rgba(255,235,0,0.14);' +
      '--gm-ink:#ffffff;--gm-muted:#8a8a96;--gm-dim:#5c5c68;' +
      '--gm-hair:rgba(255,255,255,0.07);--gm-hair-hi:rgba(255,255,255,0.14);' +
      '--gm-green:#34d399;--gm-red:#ff4d6d;' +
      '--kar-bg:#000000;--kar-surface:#141418;--kar-metal:#1c1c22;--kar-metal-hi:#24242c;' +
      '--kar-ruby:#ff4d6d;--kar-ruby-hi:#ff6b86;--kar-brass:#ffeb00;' +
      '--kar-ink:#ffffff;--kar-muted:#8a8a96;--kar-dim:#5c5c68;' +
      '--kar-hair:rgba(255,255,255,0.07);--kar-hair-hi:rgba(255,255,255,0.14);--kar-sage:#34d399;' +
      'background:#000000!important;color:#ffffff' +
    '}' +
    'body[data-game="karaoke"] .pr-bg,body[data-game="karaoke"] #prWorldCanvas,body[data-game="karaoke"] .pr-scene,body[data-game="karaoke"] .pr-masthead{display:none!important}' +
    'body[data-game="karaoke"] .pr-layout{max-width:100%!important;padding:0!important;margin:0!important}' +
    'body[data-game="karaoke"] .pr-stage,body[data-game="karaoke"] .pr-main{gap:0!important;max-width:100%!important;min-width:0!important;overflow-x:clip!important}' +
    'body[data-game="karaoke"] .pr-top{' +
      'position:fixed;top:0;left:204px;right:60px;z-index:35;padding:10px 16px 0;' +
      'background:none!important;opacity:0.22;transition:opacity 0.18s ease' +
    '}' +
    'body[data-game="karaoke"] .pr-top:hover,body[data-game="karaoke"] .pr-top:focus-within{opacity:1}' +
    'html:has(body[data-game="karaoke"].gm-stage-open),body[data-game="karaoke"].gm-stage-open{overflow:hidden!important}' +
    'body[data-game="karaoke"].gm-stage-open .pr-top{display:none!important}' +
    'body[data-game="karaoke"].pr-drawer-open .pr-drawer-backdrop{z-index:210!important}' +
    'body[data-game="karaoke"] .pr-drawer{z-index:220!important}' +
    'body[data-game="karaoke"] .pr-title-pill,body[data-game="karaoke"] .pr-code-pill,body[data-game="karaoke"] .pr-chip{' +
      'background:rgba(255,255,255,0.04)!important;border-color:transparent!important;box-shadow:none!important;' +
      'color:rgba(255,255,255,0.82)!important;height:28px;font-family:var(--body),"Manrope",system-ui,sans-serif!important;font-size:11.5px!important' +
    '}' +
    'body[data-game="karaoke"] .pr-title-dot{background:#ffeb00!important;box-shadow:0 0 8px rgba(255,235,0,0.55)!important}' +
    '.kar-svg,.gm-svg{display:inline-block;vertical-align:middle;flex-shrink:0}' +
    '.hidden{display:none!important}' +

    /* ── APP SHELL & SEAMLESS 204px LEFT SIDEBAR (1:1 Ref 1) ── */
    '.gm-shell{position:relative;min-height:100vh;width:100%;max-width:100vw;box-sizing:border-box;overflow-x:clip;background:#000000;color:#ffffff}' +
    '.gm-sidebar{' +
      'position:fixed;top:0;left:0;bottom:0;width:204px;z-index:36;' +
      'display:flex;flex-direction:column;justify-content:space-between;' +
      'background:#000000;border-right:none;' +
      'padding:16px 14px 14px;user-select:none' +
    '}' +
    '.gm-brand{' +
      'display:flex;align-items:center;gap:10px;padding:2px 6px 20px;cursor:pointer;border:none;background:transparent;text-align:left;width:100%' +
    '}' +
    '.gm-brand-sun{width:34px;height:34px;color:#f2d935;flex-shrink:0;transition:transform 0.35s cubic-bezier(0.22,1,0.36,1)}' +
    '.gm-brand:hover .gm-brand-sun{transform:rotate(24deg) scale(1.06)}' +
    '.gm-brand-word{display:flex;flex-direction:column;line-height:1}' +
    '.gm-brand-top{font-family:var(--body),"Manrope",system-ui,sans-serif;font-size:11.5px;font-weight:600;letter-spacing:0.01em;color:rgba(255,228,60,0.78);margin-bottom:2px}' +
    '.gm-brand-main{font-family:var(--body),"Manrope",system-ui,sans-serif;font-size:20px;font-weight:800;letter-spacing:-0.03em;color:#ffeb00;line-height:0.98}' +
    '.gm-nav{display:flex;flex-direction:column;gap:2px;flex:1;overflow-y:auto;scrollbar-width:none}' +
    '.gm-nav::-webkit-scrollbar{display:none}' +
    '.gm-nav-item{' +
      'position:relative;display:flex;align-items:center;gap:14px;height:44px;padding:0 8px;border-radius:10px;' +
      'border:none;background:transparent;color:rgba(255,255,255,0.44);font-family:var(--body),"Manrope",system-ui,sans-serif;font-size:13.5px;font-weight:500;cursor:pointer;' +
      'text-align:left;width:100%;transition:color 0.14s' +
    '}' +
    '.gm-nav-item:hover{color:rgba(255,255,255,0.84);background:transparent}' +
    '.gm-nav-item.active{color:#ffffff;font-weight:700;background:transparent}' +
    '.gm-nav-item.active .gm-nav-ico{color:#ffffff}' +
    '.gm-nav-ico{width:20px;height:20px;display:grid;place-items:center;flex-shrink:0;color:inherit}' +
    '.gm-nav-lbl{flex:1;min-width:0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}' +
    '.gm-nav-badge{' +
      'font-family:var(--mono);font-size:10px;font-weight:800;padding:1px 6px;border-radius:999px;' +
      'background:#ffeb00;color:#000000;line-height:1.4' +
    '}' +
    '.gm-nav-badge.dim{background:rgba(255,255,255,0.10);color:#ffffff}' +

    /* Seamless Bottom-Left Profile Footer + Giga Plus + Room Voice Pills */
    '.gm-user-box{' +
      'display:flex;flex-direction:column;gap:9px;padding:6px 4px 2px;border-radius:0;' +
      'background:transparent;border:none;margin-top:10px' +
    '}' +
    '.gm-user-row{display:flex;align-items:center;gap:10px;min-width:0}' +
    '.gm-user-av{' +
      'width:36px;height:36px;border-radius:50%;display:grid;place-items:center;flex-shrink:0;' +
      'border:none;padding:2px;box-sizing:border-box;' +
      'background:linear-gradient(135deg,#c026d3 0%,#ec4899 52%,#6366f1 100%)' +
    '}' +
    '.gm-user-av-in{' +
      'width:100%;height:100%;border-radius:50%;background:#141418;color:#ffffff;' +
      'display:grid;place-items:center;font-family:var(--body),"Manrope",system-ui,sans-serif;font-size:13px;font-weight:800' +
    '}' +
    '.gm-user-info{flex:1;min-width:0;display:flex;flex-direction:column;gap:3px}' +
    '.gm-user-name{font-size:13px;font-weight:700;color:#ffffff;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}' +
    '.gm-user-sub{display:flex;align-items:center;gap:6px;flex-wrap:nowrap}' +
    '.gm-plus-pill{' +
      'display:inline-flex;align-items:center;height:18px;padding:0 8px;border-radius:999px;' +
      'background:linear-gradient(90deg,#ff5e7d 0%,#c026d3 50%,#6366f1 100%);' +
      'box-shadow:0 4px 14px rgba(192,38,211,0.32);' +
      'font-size:10px;font-weight:700;letter-spacing:0.01em;color:#ffffff;line-height:1;white-space:nowrap' +
    '}' +
    '.gm-room-cnt{font-family:var(--mono);font-size:10px;color:rgba(255,255,255,0.44);white-space:nowrap}' +
    '.gm-user-voice{display:flex;align-items:center;gap:6px}' +
    '.gm-side-mic{' +
      'width:26px;height:26px;border-radius:999px;border:none;' +
      'background:rgba(255,255,255,0.05);color:rgba(255,255,255,0.58);display:grid;place-items:center;cursor:pointer;flex-shrink:0;transition:all 0.14s' +
    '}' +
    '.gm-side-mic:hover{color:#ffffff;background:rgba(255,255,255,0.10)}' +
    '.gm-side-mic.on{background:rgba(255,235,0,0.16);color:#ffeb00}' +
    '.gm-side-mic.muted{background:rgba(255,77,109,0.18);color:#ff6b86}' +
    '.gm-side-srv{' +
      'flex:1;min-width:0;display:inline-flex;align-items:center;gap:6px;height:26px;padding:0 10px;border-radius:999px;' +
      'border:none;background:rgba(255,255,255,0.05);color:rgba(255,255,255,0.58);' +
      'font-family:var(--mono);font-size:10px;font-weight:600;cursor:pointer;transition:all 0.14s;overflow:hidden' +
    '}' +
    '.gm-side-srv span{white-space:nowrap;overflow:hidden;text-overflow:ellipsis}' +
    '.gm-side-srv:hover{background:rgba(255,255,255,0.10);color:#ffffff}' +

    /* Main Workspace Container */
    '.gm-main{margin-left:204px;width:calc(100% - 204px);max-width:calc(100vw - 204px);min-width:0;box-sizing:border-box;min-height:100vh;padding:0 clamp(16px,2.5vw,32px) 24px;position:relative;overflow-x:clip}' +
    '.gm-main.is-catalog{padding-top:46px;padding-bottom:88px}' +
    '.gm-main.has-mini{padding-bottom:100px}' +
    '.gm-viewport{width:100%;max-width:1320px;min-width:0;margin:0 auto}' +

    /* ── «МОЯ ВОЛНА» HERO VIEW (1:1 Ref 1 Precision!) ── */
    '.gm-wave-layout{' +
      'display:grid;grid-template-columns:296px minmax(0,1fr);gap:8px;align-items:center;' +
      'min-height:100vh;position:relative' +
    '}' +
    '.gm-mood-wheel{' +
      'position:relative;display:flex;flex-direction:column;gap:14px;' +
      'height:100vh;max-height:100vh;box-sizing:border-box;overflow-y:auto;overflow-x:visible;scrollbar-width:none;padding:26px 6px 32px;' +
      '-webkit-mask-image:linear-gradient(to bottom,transparent 0%,#000 12%,#000 88%,transparent 100%);' +
      'mask-image:linear-gradient(to bottom,transparent 0%,#000 12%,#000 88%,transparent 100%)' +
    '}' +
    '.gm-mood-wheel::-webkit-scrollbar{display:none}' +
    '.gm-mood-item{' +
      'display:flex;align-items:center;gap:18px;padding:4px 8px;border-radius:14px;border:none;background:transparent;' +
      'color:#ffffff;cursor:pointer;text-align:left;width:100%;opacity:0.86;' +
      'transform:translate3d(var(--arc-x,0px),0,0);will-change:transform;' +
      'transition:transform 0.18s cubic-bezier(0.22,1,0.36,1),opacity 0.16s,color 0.16s' +
    '}' +
    '.gm-mood-item:hover{opacity:1;transform:translate3d(calc(var(--arc-x,0px) + 4px),0,0) scale(1.03)}' +
    '.gm-mood-item.active{opacity:1;transform:translate3d(calc(var(--arc-x,0px) + 4px),0,0) scale(1.03)}' +
    '.gm-mood-item.active .gm-mood-title{color:#ffeb00}' +
    '.gm-mood-glyph{width:58px;height:58px;flex-shrink:0;display:grid;place-items:center;transition:transform 0.22s ease}' +
    '.gm-mood-item:hover .gm-mood-glyph{transform:scale(1.06)}' +
    '.gm-mood-artist-av{' +
      'width:58px;height:58px;border-radius:50%;overflow:hidden;flex-shrink:0;' +
      'border:none;background:#1a1a20;display:grid;place-items:center' +
    '}' +
    '.gm-mood-artist-av img{width:100%;height:100%;object-fit:cover;filter:grayscale(1) contrast(1.18) brightness(0.94);transition:filter 0.25s ease}' +
    '.gm-mood-item:hover .gm-mood-artist-av img,.gm-mood-item.active .gm-mood-artist-av img{filter:grayscale(0) contrast(1.04) brightness(1)}' +
    '.gm-mood-txt{' +
      'display:flex;flex-direction:column;gap:2px;min-width:0;flex:1;' +
      '-webkit-mask-image:linear-gradient(90deg,#000 0%,#000 84%,transparent 100%);' +
      'mask-image:linear-gradient(90deg,#000 0%,#000 84%,transparent 100%)' +
    '}' +
    '.gm-mood-sub{font-size:11.5px;font-weight:500;color:rgba(255,255,255,0.48);line-height:1.2;white-space:nowrap}' +
    '.gm-mood-title{font-family:var(--body),"Manrope",system-ui,sans-serif;font-size:15px;font-weight:700;color:#ffffff;line-height:1.24;white-space:nowrap;overflow:hidden}' +
    '.gm-mood-item[data-gm-mood="artist_style"] .gm-mood-title{font-size:14.5px;font-weight:800;text-transform:uppercase;letter-spacing:0.01em;color:#ffffff}' +
    '.gm-mood-item.is-shake .gm-mood-title{color:#a89e3c}' +
    '.gm-mood-item.is-shake:hover .gm-mood-title{color:#ffeb00}' +

    /* Wave Hero Right Column */
    '.gm-wave-hero{' +
      'position:relative;display:flex;flex-direction:column;align-items:center;justify-content:center;' +
      'min-height:100vh;padding:24px 12px 24px;box-sizing:border-box;text-align:center' +
    '}' +
    '.gm-wave-topr{position:absolute;top:14px;right:16px;display:flex;align-items:center;z-index:5}' +
    '.gm-badge-2026{' +
      'width:34px;height:38px;border-radius:9px;display:flex;flex-direction:column;align-items:center;justify-content:center;' +
      'background:linear-gradient(155deg,#ef4444 0%,#b91c1c 56%,#f59e0b 100%);' +
      'border:1px solid rgba(255,235,0,0.48);box-shadow:0 6px 18px rgba(239,68,68,0.26);' +
      'font-family:var(--body),"Manrope",system-ui,sans-serif;font-size:10.5px;font-weight:800;line-height:1.05;color:#fff7d6;user-select:none' +
    '}' +
    '.gm-wave-canvas{' +
      'position:absolute;left:50%;top:39%;transform:translate(-50%,-50%) translateZ(0);' +
      'width:min(680px,92vw);height:min(680px,92vw);pointer-events:none;z-index:1;will-change:transform' +
    '}' +
    '.gm-wave-fg{position:relative;z-index:3;display:flex;flex-direction:column;align-items:center;width:100%;max-width:620px}' +
    '.gm-wave-h1{' +
      'margin:0 0 clamp(88px,11.5vh,132px);font-family:var(--body),"Manrope",system-ui,sans-serif;font-size:clamp(54px,6.2vw,82px);font-weight:800;' +
      'letter-spacing:-0.036em;line-height:1;color:#ffeb00;' +
      'text-shadow:0 4px 24px rgba(0,0,0,0.28);user-select:none' +
    '}' +
    '.gm-wave-cover-wrap{' +
      'width:100px;height:100px;border-radius:10px;overflow:hidden;margin-bottom:18px;' +
      'background:#141418;border:none;' +
      'box-shadow:0 16px 42px rgba(0,0,0,0.68);cursor:pointer;' +
      'transition:transform 0.24s cubic-bezier(0.22,1,0.36,1),opacity 0.2s ease' +
    '}' +
    '.gm-wave-cover-wrap:hover{transform:scale(1.04)}' +
    '.gm-wave-cover-wrap.swapping{transform:scale(0.92);opacity:0.6}' +
    '.gm-wave-cover-wrap img{width:100%;height:100%;object-fit:cover;display:block}' +
    '.gm-wave-cover-ph{width:100%;height:100%;display:grid;place-items:center;color:#ffeb00;background:radial-gradient(circle at 30% 25%,rgba(255,235,0,0.16),#141418)}' +

    /* Signature Wave Track Control Row */
    '.gm-wave-pill-row{display:flex;align-items:center;justify-content:center;gap:10px;width:100%;margin-bottom:20px}' +
    '.gm-circ-btn{' +
      'width:42px;height:42px;border-radius:50%;border:none!important;' +
      'background:rgba(255,255,255,0.065);color:rgba(255,235,59,0.78);display:grid;place-items:center;cursor:pointer;flex-shrink:0;' +
      'transition:transform 0.14s,background 0.14s,color 0.14s' +
    '}' +
    '.gm-circ-btn:hover{transform:scale(1.07);background:rgba(255,255,255,0.13);color:#ffeb00}' +
    '.gm-circ-btn.active{background:rgba(255,235,0,0.15);color:#ffeb00}' +
    '.gm-wave-pill{' +
      'position:relative;flex:0 1 312px;min-width:180px;height:46px;border-radius:999px;overflow:hidden;' +
      'background:rgba(255,255,255,0.08);border:none;backdrop-filter:blur(12px);' +
      'display:flex;align-items:center;justify-content:center;padding:0 16px;gap:6px;cursor:pointer' +
    '}' +
    '.gm-wave-pill-prog{' +
      'position:absolute;inset:0;background:rgba(255,255,255,0.10);transform-origin:left center;' +
      'transform:scaleX(0);pointer-events:none;will-change:transform' +
    '}' +
    '.gm-wave-pill-txt{' +
      'position:relative;z-index:2;display:inline-flex;align-items:center;gap:6px;max-width:100%;padding:0 6px;' +
      'white-space:nowrap;overflow:hidden;font-size:13.5px;' +
      '-webkit-mask-image:linear-gradient(90deg,transparent 0%,#000 7%,#000 93%,transparent 100%);' +
      'mask-image:linear-gradient(90deg,transparent 0%,#000 7%,#000 93%,transparent 100%)' +
    '}' +
    '.gm-wp-artist{color:rgba(255,235,59,0.52);font-weight:600;cursor:pointer}' +
    '.gm-wp-artist:hover{color:#ffeb00;text-decoration:underline}' +
    '.gm-wp-sep{color:rgba(255,235,59,0.36)}' +
    '.gm-wp-title{color:#ffeb00;font-weight:700}' +
    '.gm-e-badge{' +
      'display:inline-grid;place-items:center;width:16px;height:16px;border-radius:50%;flex-shrink:0;' +
      'border:1px solid rgba(255,255,255,0.34);color:rgba(255,255,255,0.68);' +
      'font-family:var(--mono);font-size:9px;font-weight:800;line-height:1' +
    '}' +

    /* Big Yellow Transport Row + Quiet Borderless Glass Sing CTA */
    '.gm-wave-transport{display:flex;align-items:center;justify-content:center;gap:28px;margin-bottom:14px}' +
    '.gm-skip-btn{' +
      'width:40px;height:40px;border-radius:50%;border:none;background:transparent;color:#ffeb00;' +
      'display:grid;place-items:center;cursor:pointer;transition:transform 0.14s,color 0.14s' +
    '}' +
    '.gm-skip-btn:hover{transform:scale(1.12);color:#fff14d}' +
    '.gm-skip-btn:disabled{opacity:0.28;cursor:default;transform:none}' +
    '.gm-play-big{' +
      'width:62px;height:62px;border-radius:50%;border:none;background:#ffeb00;color:#000000;' +
      'display:grid;place-items:center;cursor:pointer;box-shadow:none;' +
      'transition:transform 0.15s cubic-bezier(0.22,1,0.36,1),background 0.14s' +
    '}' +
    '.gm-play-big .gm-play-tri{transform:translateX(2px)}' +
    '.gm-play-big:hover{transform:scale(1.06);background:#fff14d}' +
    '.gm-play-big:active{transform:scale(0.96)}' +
    '.gm-wave-actions{display:flex;align-items:center;justify-content:center;gap:10px;flex-wrap:wrap;margin-bottom:14px}' +
    '.gm-btn-sing{' +
      'display:inline-flex;align-items:center;justify-content:center;gap:7px;height:32px;padding:0 15px;border-radius:999px;' +
      'background:rgba(255,255,255,0.065);border:none;color:rgba(255,235,0,0.88);' +
      'font-family:var(--body),"Manrope",system-ui,sans-serif;font-size:12.5px;font-weight:700;cursor:pointer;' +
      'transition:transform 0.14s,background 0.14s,color 0.14s' +
    '}' +
    '.gm-btn-sing:hover:not(:disabled){background:#ffeb00;color:#000000;transform:translateY(-1px)}' +
    '.gm-btn-sing:disabled{opacity:0.55;cursor:wait}' +
    '.gm-btn-ghost{' +
      'display:inline-flex;align-items:center;justify-content:center;gap:7px;height:38px;padding:0 15px;border-radius:999px;' +
      'background:rgba(255,255,255,0.06);border:1px solid rgba(255,255,255,0.10);color:#ffffff;' +
      'font-size:12.5px;font-weight:700;cursor:pointer;transition:all 0.14s' +
    '}' +
    '.gm-btn-ghost:hover:not(:disabled){background:rgba(255,255,255,0.11);border-color:rgba(255,235,0,0.45);color:#ffeb00}' +
    '.gm-btn-ghost:disabled{opacity:0.4;cursor:default}' +
    '.gm-btn-yellow{' +
      'display:inline-flex;align-items:center;justify-content:center;gap:8px;height:40px;padding:0 20px;border-radius:999px;' +
      'background:#ffeb00;border:none;color:#000000;font-family:var(--body),"Manrope",system-ui,sans-serif;font-size:12.5px;font-weight:800;' +
      'cursor:pointer;transition:transform 0.14s,background 0.14s' +
    '}' +
    '.gm-btn-yellow:hover:not(:disabled){background:#fff14d;transform:translateY(-1px)}' +
    '.gm-btn-yellow:disabled{opacity:0.45;cursor:not-allowed}' +
    '.gm-wave-caption{display:flex;flex-direction:column;align-items:center;gap:4px;font-size:12.5px;font-weight:600;color:rgba(255,255,255,0.68);line-height:1.4;max-width:460px}' +
    '.gm-wave-cap-sub{display:inline-flex;align-items:center;gap:6px;font-size:11.5px;font-weight:500;color:rgba(255,255,255,0.44)}' +
    '.gm-wave-mode-link{' +
      'border:none;background:transparent;padding:1px 6px;border-radius:6px;color:rgba(255,255,255,0.62);' +
      'font-family:var(--body),"Manrope",system-ui,sans-serif;font-size:11.5px;font-weight:600;cursor:pointer;transition:color 0.14s,background 0.14s' +
    '}' +
    '.gm-wave-mode-link:hover{color:#ffeb00;background:rgba(255,255,255,0.06)}' +

    /* ── CATALOG VIEWS: SEARCH, TRENDS, VIBES, COLLECTION, ARTIST, STUDIO ── */
    '.gm-page-head{display:flex;align-items:flex-end;justify-content:space-between;gap:14px;flex-wrap:wrap;margin-bottom:20px}' +
    '.gm-page-title{margin:0;font-family:var(--body),"Manrope",system-ui,sans-serif;font-size:clamp(22px,2.8vw,32px);font-weight:800;letter-spacing:-0.025em;color:#ffffff}' +
    '.gm-page-sub{font-size:13px;color:#8a8a96;margin-top:4px}' +
    '.gm-subtabs{display:inline-flex;align-items:center;gap:6px;padding:4px;border-radius:12px;background:#141418;border:1px solid rgba(255,255,255,0.07);flex-wrap:wrap}' +
    '.gm-subtab{' +
      'padding:7px 14px;border-radius:8px;border:none;background:transparent;color:#8a8a96;' +
      'font-size:12.5px;font-weight:700;cursor:pointer;transition:all 0.14s;white-space:nowrap' +
    '}' +
    '.gm-subtab:hover{color:#ffffff}' +
    '.gm-subtab.active{background:#ffeb00;color:#000000}' +

    /* Search Bar */
    '.gm-search-box{' +
      'display:flex;align-items:center;gap:12px;padding:0 16px;height:52px;border-radius:14px;' +
      'background:#141418;border:1.5px solid rgba(255,255,255,0.09);margin-bottom:14px;transition:border-color 0.16s' +
    '}' +
    '.gm-search-box:focus-within{border-color:#ffeb00}' +
    '.gm-search-inp{flex:1;min-width:0;border:none;background:transparent;color:#ffffff;font-size:15px;font-weight:600;outline:none}' +
    '.gm-search-inp::placeholder{color:#5c5c68}' +
    '.gm-chips-row{display:flex;align-items:center;gap:7px;flex-wrap:wrap;margin-bottom:18px}' +
    '.gm-chip{' +
      'padding:6px 12px;border-radius:999px;border:1px solid rgba(255,255,255,0.09);background:#141418;' +
      'color:#b4b4c0;font-size:12px;font-weight:600;cursor:pointer;transition:all 0.13s' +
    '}' +
    '.gm-chip:hover{color:#ffffff;border-color:rgba(255,235,0,0.45)}' +
    '.gm-chip.active{background:#ffeb00;border-color:#ffeb00;color:#000000;font-weight:800}' +

    /* High-Performance Track List Rows */
    '.gm-track-list{display:flex;flex-direction:column;gap:2px}' +
    '.gm-track-row{' +
      'display:flex;align-items:center;gap:12px;padding:8px 12px;border-radius:12px;' +
      'content-visibility:auto;contain-intrinsic-size:64px;contain:layout paint style;' +
      'transition:background 0.12s' +
    '}' +
    '.gm-track-row:hover{background:#16161c}' +
    '.gm-track-row.is-playing{background:rgba(255,235,0,0.08)}' +
    '.gm-rank{font-family:var(--mono);font-size:13px;font-weight:800;color:#6c6c78;width:28px;text-align:center;flex-shrink:0}' +
    '.gm-rank.top3{color:#ffeb00}' +
    '.gm-art-btn{' +
      'position:relative;width:46px;height:46px;border-radius:8px;overflow:hidden;flex-shrink:0;padding:0;' +
      'border:1px solid rgba(255,255,255,0.08);background:#1c1c22;cursor:pointer;display:grid;place-items:center' +
    '}' +
    '.gm-art-btn img{width:100%;height:100%;object-fit:cover;display:block}' +
    '.gm-art-ov{' +
      'position:absolute;inset:0;display:grid;place-items:center;background:rgba(0,0,0,0.68);color:#ffeb00;' +
      'opacity:0;transition:opacity 0.13s' +
    '}' +
    '.gm-track-row:hover .gm-art-ov,.gm-art-btn.playing .gm-art-ov{opacity:1}' +
    '.gm-art-btn.playing .gm-art-ov{background:rgba(255,235,0,0.92);color:#000000}' +
    '.gm-row-info{flex:1;min-width:0;display:flex;flex-direction:column;gap:2px}' +
    '.gm-row-title-line{display:flex;align-items:center;gap:6px;min-width:0}' +
    '.gm-row-title{font-size:14px;font-weight:700;color:#ffffff;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}' +
    '.gm-track-row.is-playing .gm-row-title{color:#ffeb00}' +
    '.gm-row-artist{' +
      'font-size:12.5px;font-weight:500;color:#8a8a96;background:none;border:none;padding:0;text-align:left;' +
      'cursor:pointer;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:100%;width:fit-content' +
    '}' +
    '.gm-row-artist:hover{color:#ffffff;text-decoration:underline}' +
    '.gm-row-tags{display:flex;align-items:center;gap:6px;flex-shrink:0}' +
    '.gm-tag{font-family:var(--mono);font-size:10px;font-weight:700;padding:2px 6px;border-radius:5px;background:rgba(255,255,255,0.06);color:#b4b4c0}' +
    '.gm-tag.lrc{background:rgba(255,235,0,0.12);color:#ffeb00}' +
    '.gm-tag.hd{background:rgba(52,211,153,0.12);color:#34d399}' +
    '.gm-row-dur{font-family:var(--mono);font-size:11.5px;color:#6c6c78;min-width:38px;text-align:right;flex-shrink:0}' +
    '.gm-row-acts{display:flex;align-items:center;gap:6px;flex-shrink:0}' +
    '.gm-ico-btn{' +
      'width:34px;height:34px;border-radius:999px;border:1px solid transparent;background:transparent;' +
      'color:#8a8a96;display:grid;place-items:center;cursor:pointer;transition:all 0.13s' +
    '}' +
    '.gm-ico-btn:hover{color:#ffffff;background:rgba(255,255,255,0.07)}' +
    '.gm-ico-btn.liked,.gm-ico-btn.active{color:#ffeb00}' +
    '.gm-sing-sm{' +
      'display:inline-flex;align-items:center;gap:5px;height:32px;padding:0 12px;border-radius:999px;' +
      'background:rgba(255,235,0,0.12);border:1px solid rgba(255,235,0,0.42);color:#ffeb00;' +
      'font-size:11.5px;font-weight:800;cursor:pointer;white-space:nowrap;transition:all 0.13s' +
    '}' +
    '.gm-sing-sm:hover:not(:disabled){background:#ffeb00;color:#000000}' +
    '.gm-sing-sm:disabled{opacity:0.5;cursor:wait}' +

    /* Horizontal Carousel (World Hits) & Editorial Vibe Grid */
    '.gm-sec-head{display:flex;align-items:center;justify-content:space-between;gap:12px;margin:24px 0 12px}' +
    '.gm-sec-h2{margin:0;font-family:var(--body),"Manrope",system-ui,sans-serif;font-size:17px;font-weight:800;color:#ffffff}' +
    '.gm-hscroll{display:flex;gap:14px;overflow-x:auto;padding-bottom:8px;scrollbar-width:thin;scrollbar-color:#2c2c34 transparent}' +
    '.gm-sq-card{' +
      'width:162px;flex-shrink:0;display:flex;flex-direction:column;gap:8px;padding:10px;border-radius:14px;' +
      'background:#141418;border:1px solid rgba(255,255,255,0.06);contain:layout paint style;transition:background 0.14s,transform 0.14s' +
    '}' +
    '.gm-sq-card:hover{background:#1c1c22;transform:translateY(-2px)}' +
    '.gm-sq-art{position:relative;width:100%;aspect-ratio:1;border-radius:10px;overflow:hidden;background:#1e1e26;cursor:pointer}' +
    '.gm-sq-art img{width:100%;height:100%;object-fit:cover;display:block}' +
    '.gm-sq-play{' +
      'position:absolute;right:8px;bottom:8px;width:36px;height:36px;border-radius:50%;border:none;' +
      'background:#ffeb00;color:#000000;display:grid;place-items:center;cursor:pointer;' +
      'box-shadow:0 8px 20px rgba(0,0,0,0.55);opacity:0;transform:translateY(4px);transition:all 0.16s' +
    '}' +
    '.gm-sq-card:hover .gm-sq-play,.gm-sq-play.playing{opacity:1;transform:translateY(0)}' +
    '.gm-vibe-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(240px,1fr));gap:14px}' +
    '.gm-vibe-card{' +
      'position:relative;overflow:hidden;display:flex;flex-direction:column;justify-content:space-between;gap:14px;' +
      'min-height:132px;padding:18px;border-radius:16px;border:1px solid rgba(255,255,255,0.08);' +
      'background:#141418;cursor:pointer;text-align:left;contain:layout paint style;' +
      'transition:transform 0.16s cubic-bezier(0.22,1,0.36,1),border-color 0.16s' +
    '}' +
    '.gm-vibe-card:hover{transform:translateY(-3px);border-color:rgba(255,235,0,0.48)}' +
    '.gm-vibe-glow{position:absolute;right:-24px;top:-24px;width:130px;height:130px;border-radius:50%;filter:blur(34px);opacity:0.32;pointer-events:none}' +
    '.gm-vibe-card-title{position:relative;z-index:2;font-family:var(--body),"Manrope",system-ui,sans-serif;font-size:16px;font-weight:800;color:#ffffff;margin-bottom:3px}' +
    '.gm-vibe-card-sub{position:relative;z-index:2;font-size:12px;color:#a0a0ae;line-height:1.35}' +

    /* Artist Header */
    '.gm-artist-hero{' +
      'display:flex;align-items:center;gap:22px;flex-wrap:wrap;padding:22px 24px;border-radius:18px;' +
      'background:linear-gradient(135deg,#18181f 0%,#101014 100%);border:1px solid rgba(255,255,255,0.07);margin-bottom:20px' +
    '}' +
    '.gm-artist-pic{width:96px;height:96px;border-radius:50%;overflow:hidden;flex-shrink:0;background:#1e1e26;border:2px solid rgba(255,235,0,0.38)}' +
    '.gm-artist-pic img{width:100%;height:100%;object-fit:cover;display:block}' +

    /* Studio & Forms */
    '.gm-studio-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,380px),1fr));gap:16px;min-width:0;width:100%}' +
    '.gm-studio-card{' +
      'display:flex;flex-direction:column;gap:14px;padding:18px 20px;border-radius:16px;min-width:0;max-width:100%;box-sizing:border-box;' +
      'background:#141418;border:1px solid rgba(255,255,255,0.07);contain:layout paint style' +
    '}' +
    '.gm-card-h{display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap}' +
    '.gm-card-title{font-family:var(--body),"Manrope",system-ui,sans-serif;font-size:14px;font-weight:800;color:#ffffff}' +
    '.gm-pill-wrap{display:flex;flex-wrap:wrap;gap:6px}' +
    '.gm-pill-btn{' +
      'display:inline-flex;align-items:center;gap:6px;padding:7px 12px;border-radius:10px;cursor:pointer;' +
      'background:#1c1c22;border:1px solid rgba(255,255,255,0.08);color:#a0a0ae;' +
      'font-size:12px;font-weight:700;transition:all 0.13s;white-space:nowrap' +
    '}' +
    '.gm-pill-btn:hover:not(:disabled){color:#ffffff;border-color:rgba(255,235,0,0.4)}' +
    '.gm-pill-btn.active{background:rgba(255,235,0,0.16);border-color:#ffeb00;color:#ffeb00}' +
    '.gm-pill-btn.active.is-roulette{background:rgba(255,77,109,0.20);border-color:#ff4d6d;color:#ffe4e6}' +
    '.gm-pill-btn:disabled{opacity:0.42;cursor:default}' +
    '.kar-at-bar{display:flex;align-items:center;gap:7px;flex-wrap:wrap;padding:8px 10px;border-radius:10px;background:#0c0c10;border:1px solid rgba(255,235,0,0.26)}' +
    '.kar-at-lbl{font-family:var(--mono);font-size:10px;font-weight:800;letter-spacing:0.08em;text-transform:uppercase;color:#ffeb00}' +
    '.kar-at-sel{padding:5px 8px;border-radius:7px;background:#1c1c22;border:1px solid rgba(255,255,255,0.12);color:#ffffff;font-family:var(--mono);font-size:11.5px;font-weight:700;outline:none;cursor:pointer}' +
    '.kar-at-seg{display:inline-flex;gap:3px;padding:2px;border-radius:7px;background:#141418;border:1px solid rgba(255,255,255,0.08)}' +
    '.kar-at-btn{padding:4px 8px;border-radius:5px;border:none;background:transparent;color:#8a8a96;font-family:var(--mono);font-size:10.5px;font-weight:700;cursor:pointer}' +
    '.kar-at-btn.active{background:#ffeb00;color:#000000}' +
    '.kar-srv-dot{width:7px;height:7px;border-radius:50%;background:#5c5c68;flex-shrink:0;display:inline-block}' +
    '.kar-srv-dot.good{background:#34d399;box-shadow:0 0 8px rgba(52,211,153,0.5)}' +
    '.kar-srv-dot.warn{background:#ffeb00}' +
    '.kar-srv-dot.bad{background:#ff4d6d}' +
    '.gm-sync-health{font-family:var(--mono);font-size:11px;color:rgba(255,255,255,0.62);line-height:1.45}' +
    '.kar-mic-toggle{' +
      'display:inline-flex;align-items:center;justify-content:space-between;gap:10px;padding:9px 13px;border-radius:10px;' +
      'background:#1c1c22;border:1px solid rgba(255,255,255,0.10);color:#ffffff;font-size:12.5px;font-weight:700;cursor:pointer;transition:all 0.14s' +
    '}' +
    '.kar-mic-toggle:hover{border-color:rgba(255,235,0,0.45)}' +
    '.kar-mic-toggle.on{background:rgba(255,235,0,0.16);border-color:#ffeb00;color:#ffeb00}' +
    '.kar-mic-toggle.muted{background:rgba(255,77,109,0.14);border-color:rgba(255,77,109,0.45);color:#ff8fa3}' +
    '.kar-mic-left{display:inline-flex;align-items:center;gap:7px;min-width:0;white-space:nowrap}' +
    '.kar-mic-meter{width:44px;height:4px;border-radius:999px;background:rgba(255,255,255,0.12);overflow:hidden;flex-shrink:0}' +
    '.kar-mic-meter-fill{display:block;height:100%;width:0%;border-radius:999px;background:linear-gradient(90deg,#34d399,#ffeb00);transition:width 0.06s linear}' +
    '.gm-dropzone{' +
      'position:relative;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:8px;' +
      'padding:26px 16px;border-radius:14px;text-align:center;cursor:pointer;' +
      'border:1.5px dashed rgba(255,235,0,0.34);background:#101014;transition:border-color 0.15s,background 0.15s' +
    '}' +
    '.gm-dropzone:hover,.gm-dropzone.drag-over{border-color:#ffeb00;background:rgba(255,235,0,0.05)}' +
    '.gm-dropzone input[type=file]{position:absolute;inset:0;opacity:0;cursor:pointer;width:100%;height:100%}' +
    '.gm-field{width:100%;padding:10px 13px;border-radius:10px;border:1px solid rgba(255,255,255,0.11);background:#0d0d11;color:#ffffff;font-size:13px;outline:none}' +
    '.gm-field:focus{border-color:#ffeb00}' +
    '.gm-lrc-area{width:100%;min-height:110px;resize:vertical;padding:10px 13px;border-radius:10px;border:1px solid rgba(255,255,255,0.11);background:#0d0d11;color:#ffffff;font-family:var(--mono);font-size:11.5px;line-height:1.5;outline:none}' +
    '.gm-lrc-area:focus{border-color:#ffeb00}' +
    '.gm-empty{padding:42px 20px;text-align:center;color:#8a8a96;font-size:13.5px;line-height:1.5}' +
    '.gm-load-more-wrap{display:flex;justify-content:center;padding:18px 0 8px}' +

    /* Expandable Roles Preview inside Studio */
    '.gm-roles-list{display:flex;flex-direction:column;gap:4px;max-height:260px;overflow-y:auto}' +
    '.gm-role-row{display:flex;align-items:center;gap:10px;padding:6px 10px;border-radius:8px;font-size:12px;background:#0e0e12}' +
    '.gm-role-row.chorus{background:rgba(255,235,0,0.08)}' +
    '.gm-singer-dot{width:6px;height:6px;border-radius:50%;flex-shrink:0;display:inline-block}' +

    /* ── BOTTOM MINI-PLAYER BAR ── */
    '.gm-mini-bar{' +
      'position:fixed;left:204px;right:0;bottom:0;height:68px;z-index:39;' +
      'background:rgba(16,16,20,0.94);backdrop-filter:blur(18px);border-top:1px solid rgba(255,255,255,0.08);' +
      'display:flex;align-items:center;justify-content:space-between;gap:14px;padding:0 22px;' +
      'transition:transform 0.28s cubic-bezier(0.22,1,0.36,1)' +
    '}' +
    '.gm-mini-prog{position:absolute;top:0;left:0;right:0;height:2.5px;background:rgba(255,255,255,0.10)}' +
    '.gm-mini-prog-fill{height:100%;width:0%;background:#ffeb00;transition:width 0.12s linear}' +
    '.gm-mini-l{display:flex;align-items:center;gap:12px;min-width:0;flex:1;cursor:pointer}' +
    '.gm-mini-art{width:44px;height:44px;border-radius:8px;overflow:hidden;flex-shrink:0;background:#1c1c22}' +
    '.gm-mini-art img{width:100%;height:100%;object-fit:cover;display:block}' +
    '.gm-mini-r{display:flex;align-items:center;gap:10px;flex-shrink:0}' +

    /* ── FULLSCREEN LYRICS / SINGING STAGE (1:1 Ref 2 Precision — Mounted on document.body!) ── */
    '.gm-stage-overlay{' +
      'position:fixed;inset:0;z-index:160;display:flex;flex-direction:column;overflow:hidden;' +
      'background:radial-gradient(ellipse at 24% 22%,var(--gm-amb-glow,rgba(148,142,96,0.16)),transparent 56%),' +
        'linear-gradient(155deg,var(--gm-amb-1,#3f3d2b) 0%,var(--gm-amb-2,#302f22) 100%);' +
      'transform:translate3d(0,0,0);opacity:1;' +
      'transition:transform 0.36s cubic-bezier(0.22,1,0.36,1),opacity 0.28s ease' +
    '}' +
    '.gm-stage-overlay.minimized{transform:translate3d(0,100%,0);opacity:0;pointer-events:none}' +
    '.gm-stage-top{' +
      'position:relative;z-index:8;display:flex;align-items:center;justify-content:space-between;gap:12px;' +
      'padding:18px clamp(16px,2.8vw,32px) 6px' +
    '}' +
    '.gm-stage-ctx{' +
      'display:inline-flex;align-items:center;gap:8px;padding:5px 12px;border-radius:999px;' +
      'background:rgba(0,0,0,0.16);border:none;backdrop-filter:blur(10px);' +
      'font-family:var(--body),"Manrope",system-ui,sans-serif;font-size:11.5px;font-weight:600;color:rgba(255,255,255,0.62);opacity:0.72;max-width:72vw;overflow:hidden;transition:opacity 0.18s ease' +
    '}' +
    '.gm-stage-ctx:hover{opacity:0.96}' +
    '.gm-stage-ctx.my-turn{background:rgba(0,0,0,0.22);color:rgba(255,245,180,0.88);opacity:0.86}' +
    '.gm-stage-ctx.chorus{background:rgba(0,0,0,0.18);color:rgba(255,255,255,0.74)}' +
    '.gm-stage-ctx-mode{font-family:var(--body),"Manrope",system-ui,sans-serif;font-size:11px;font-weight:700;color:rgba(255,235,0,0.84);flex-shrink:0}' +
    '.gm-stage-ctx-sep{opacity:0.34}' +
    '.gm-stage-fx-tag{' +
      'font-family:var(--body),"Manrope",system-ui,sans-serif;font-size:10px;font-weight:700;' +
      'padding:1px 7px;border-radius:999px;background:#ffeb00;color:#000000;flex-shrink:0' +
    '}' +
    '.gm-stage-topr{display:flex;align-items:center;gap:8px}' +
    '.gm-stage-close{' +
      'width:38px;height:38px;border-radius:50%;border:none;' +
      'background:rgba(255,255,255,0.09);color:#ffffff;display:grid;place-items:center;cursor:pointer;' +
      'backdrop-filter:blur(8px);transition:background 0.15s,transform 0.15s' +
    '}' +
    '.gm-stage-close:hover{background:rgba(255,255,255,0.18);transform:scale(1.06)}' +
    '.gm-pause-banner{' +
      'position:absolute;top:18px;left:50%;transform:translateX(-50%);z-index:12;' +
      'display:inline-flex;align-items:center;gap:12px;padding:7px 14px;border-radius:999px;' +
      'background:rgba(12,12,16,0.86);border:1px solid rgba(255,235,0,0.42);backdrop-filter:blur(12px);' +
      'font-size:12px;font-weight:700;color:#ffeb00;box-shadow:0 12px 32px rgba(0,0,0,0.42)' +
    '}' +

    /* Two-Column Fullscreen Stage Grid */
    '.gm-stage-body{' +
      'flex:1;min-height:0;display:flex;align-items:center;justify-content:center;' +
      'padding:4px clamp(20px,4vw,56px) 66px' +
    '}' +
    '.gm-stage-grid{' +
      'display:grid;grid-template-columns:minmax(264px,368px) minmax(0,1fr);' +
      'align-items:center;gap:clamp(28px,5.2vw,88px);width:min(1260px,100%)' +
    '}' +
    '.gm-stage-left{display:flex;flex-direction:column;align-items:center;width:100%}' +
    '.gm-stage-cover{' +
      'position:relative;isolation:isolate;z-index:1;width:min(368px,31.5vw);max-width:100%;aspect-ratio:1;border-radius:6px;overflow:hidden;' +
      'background:rgba(0,0,0,0.32);box-shadow:0 24px 64px rgba(0,0,0,0.44);margin-bottom:18px' +
    '}' +
    '.gm-stage-cover-img{position:relative;z-index:2;width:100%;height:100%;object-fit:cover;display:block;transition:opacity 0.25s ease}' +
    '.gm-stage-cover-ph{display:grid;place-items:center;color:rgba(255,235,0,0.82);background:radial-gradient(circle at 32% 28%,rgba(255,255,255,0.10),rgba(0,0,0,0.52))}' +
    '.gm-stage-cover.show-video .gm-stage-cover-img{opacity:0;pointer-events:none}' +
    '.gm-stage-video-layer{position:fixed;left:-9999px;top:-9999px;width:220px;height:140px;z-index:-1;background:#000000;pointer-events:none}' +
    '.gm-stage-cover.show-video .gm-stage-video-layer{position:absolute;inset:0;left:0;top:0;width:100%;height:100%;z-index:3;pointer-events:auto}' +
    '.gm-stage-overlay.drawer-open .gm-stage-video-layer{position:fixed!important;left:-9999px!important;top:-9999px!important;width:220px!important;height:140px!important;z-index:-1!important;pointer-events:none!important}' +
    '.gm-stage-video-layer iframe,.gm-stage-video-layer > div{width:100%;height:100%;border:0;display:block}' +
    '.gm-video-toggle{' +
      'position:absolute;right:10px;bottom:10px;z-index:5;padding:5px 10px;border-radius:999px;' +
      'background:rgba(10,10,14,0.68);border:none;color:rgba(255,255,255,0.88);' +
      'font-size:11px;font-weight:700;cursor:pointer;backdrop-filter:blur(8px);opacity:0;transition:opacity 0.16s,color 0.14s' +
    '}' +
    '.gm-stage-cover:hover .gm-video-toggle,.gm-video-toggle.active{opacity:1;color:#ffeb00}' +
    '.gm-pip-hint{' +
      'position:absolute;left:10px;right:10px;top:10px;z-index:6;padding:6px 10px;border-radius:8px;' +
      'background:rgba(10,10,14,0.84);border:1px solid rgba(255,235,0,0.42);color:#ffeb00;' +
      'font-family:var(--mono);font-size:10.5px;text-align:center' +
    '}' +
    '.gm-prep-ov{' +
      'position:absolute;inset:0;z-index:8;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:10px;padding:18px;' +
      'background:rgba(0,0,0,0.58);backdrop-filter:blur(8px);text-align:center' +
    '}' +
    '.gm-prep-ring{' +
      'width:34px;height:34px;border-radius:50%;border:2px solid rgba(255,255,255,0.16);border-top-color:#ffeb00;' +
      'animation:gmSpin 0.85s linear infinite' +
    '}' +
    '.gm-prep-title{font-family:var(--body),"Manrope",system-ui,sans-serif;font-size:13px;font-weight:700;color:#ffffff;letter-spacing:-0.01em}' +
    '.gm-prep-players{display:flex;align-items:center;justify-content:center;gap:8px;flex-wrap:wrap;max-width:100%}' +
    '.gm-prep-pl{display:inline-flex;align-items:center;gap:5px;font-family:var(--body),"Manrope",system-ui,sans-serif;font-size:11.5px;font-weight:600;color:rgba(255,255,255,0.68)}' +
    '.gm-prep-pl.ready{color:#ffffff}' +
    '.gm-prep-dot{width:6px;height:6px;border-radius:50%;background:rgba(255,255,255,0.30);flex-shrink:0}' +
    '.gm-prep-pl.ready .gm-prep-dot{background:#34d399;box-shadow:0 0 8px rgba(52,211,153,0.65)}' +
    '.gm-countdown-ov{' +
      'position:absolute;inset:0;z-index:7;display:grid;place-items:center;' +
      'background:rgba(0,0,0,0.54);backdrop-filter:blur(4px);' +
      'font-family:var(--body),"Manrope",system-ui,sans-serif;font-size:72px;font-weight:800;color:#ffeb00;text-shadow:0 8px 32px rgba(0,0,0,0.55)' +
    '}' +
    '.gm-stage-meta{display:flex;flex-direction:column;align-items:center;gap:3px;text-align:center;width:100%;margin-bottom:10px}' +
    '.gm-stage-title{display:inline-flex;align-items:center;justify-content:center;gap:6px;font-family:var(--body),"Manrope",system-ui,sans-serif;font-size:15px;font-weight:700;color:#ffffff;line-height:1.25;max-width:100%}' +
    '.gm-stage-title span:first-child{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}' +
    '.gm-stage-artist{' +
      'font-size:13px;font-weight:500;color:rgba(255,255,255,0.52);background:none;border:none;padding:0;cursor:pointer' +
    '}' +
    '.gm-stage-artist:hover{color:#ffffff;text-decoration:underline}' +

    /* Signature Razor-Thin Seekable Progress Bar + Silence at Rest (Ref 2!) */
    '.gm-seek-hit{width:100%;padding:8px 0;cursor:pointer}' +
    '.gm-seek-track{position:relative;width:100%;height:3px;border-radius:999px;background:rgba(255,255,255,0.18);overflow:hidden;transition:height 0.14s ease}' +
    '.gm-seek-hit:hover .gm-seek-track{height:4px}' +
    '.gm-seek-fill{height:100%;width:0%;border-radius:999px;background:#ffffff;pointer-events:none;transition:width 0.08s linear}' +
    '.gm-stage-times{' +
      'width:100%;display:flex;justify-content:space-between;font-family:var(--mono);font-size:10.5px;color:rgba(255,255,255,0.48);margin-top:1px;' +
      'opacity:0;pointer-events:none;transform:translateY(4px);transition:opacity 0.2s ease,transform 0.2s ease' +
    '}' +
    '.gm-stage-ctrl{' +
      'display:flex;align-items:center;justify-content:center;gap:10px;margin-top:10px;flex-wrap:wrap;' +
      'opacity:0;pointer-events:none;transform:translateY(4px);transition:opacity 0.2s ease,transform 0.2s ease' +
    '}' +
    '.gm-stage-left:hover .gm-stage-times,.gm-stage-left:focus-within .gm-stage-times,.gm-stage-overlay.is-paused .gm-stage-times,' +
    '.gm-stage-left:hover .gm-stage-ctrl,.gm-stage-left:focus-within .gm-stage-ctrl,.gm-stage-overlay.is-paused .gm-stage-ctrl{' +
      'opacity:1;pointer-events:auto;transform:translateY(0)' +
    '}' +
    '@media(hover:none){.gm-stage-times,.gm-stage-ctrl{opacity:1;pointer-events:auto;transform:none}.gm-video-toggle{opacity:0.85}}' +
    '.gm-st-btn{' +
      'width:36px;height:36px;border-radius:50%;border:none;background:rgba(255,255,255,0.10);color:#ffffff;' +
      'display:grid;place-items:center;cursor:pointer;transition:background 0.14s,transform 0.14s,color 0.14s' +
    '}' +
    '.gm-st-btn:hover{background:rgba(255,255,255,0.20);transform:scale(1.07)}' +
    '.gm-st-btn.primary{width:42px;height:42px;background:#ffffff;color:#000000}' +
    '.gm-st-btn.primary:hover{background:#ffeb00}' +
    '.gm-vocal-mini{display:inline-flex;gap:2px;padding:3px;border-radius:999px;background:rgba(0,0,0,0.28);border:1px solid rgba(255,255,255,0.10)}' +
    '.gm-vocal-mini button{' +
      'padding:4px 10px;border-radius:999px;border:none;background:transparent;color:rgba(255,255,255,0.62);' +
      'font-size:11px;font-weight:700;cursor:pointer;transition:all 0.13s' +
    '}' +
    '.gm-vocal-mini button.active{background:rgba(255,255,255,0.18);color:#ffffff}' +

    /* Hero Multi-Line Synced Lyrics Column (1:1 Ref 2!) */
    '.gm-prompter{' +
      'position:relative;width:100%;height:min(76vh,640px);overflow:hidden;padding:0 12px;' +
      '-webkit-mask-image:linear-gradient(to bottom,transparent 0%,#000 22%,#000 80%,transparent 100%);' +
      'mask-image:linear-gradient(to bottom,transparent 0%,#000 22%,#000 80%,transparent 100%)' +
    '}' +
    '.gm-intro-bar{position:absolute;top:6px;left:50%;transform:translateX(-50%);width:min(220px,52%);height:3px;border-radius:999px;background:rgba(255,255,255,0.18);overflow:hidden;z-index:5;pointer-events:none}' +
    '.gm-intro-bar-fill{height:100%;width:0%;border-radius:999px;background:#ffeb00;transition:width 0.08s linear}' +
    '.gm-prompter-rail{' +
      'position:relative;display:flex;flex-direction:column;align-items:center;gap:32px;' +
      'width:100%;padding:48px 0 340px;transform:translate3d(0,0,0);' +
      'transition:transform 0.38s cubic-bezier(0.22,1,0.36,1);will-change:transform' +
    '}' +
    '.gm-prompter-rail.no-anim{transition:none}' +
    '.gm-lrow{' +
      'display:flex;flex-direction:column;align-items:center;gap:5px;width:100%;max-width:740px;' +
      'text-align:center;padding:4px 14px;border-radius:12px;cursor:pointer;' +
      'opacity:0.03;transform:scale(0.96);transform-origin:center center;color:#ffffff;' +
      'transition:opacity 0.32s ease,transform 0.32s ease' +
    '}' +
    '.gm-lrow:hover{opacity:0.62}' +
    '.gm-lrow.is-past{opacity:0.12;transform:scale(0.96)}' +
    '.gm-lrow.is-active{opacity:1;transform:scale(1);padding:6px 14px}' +
    '.gm-lrow.is-next-1{opacity:0.36;transform:scale(0.96)}' +
    '.gm-lrow.is-next-1.is-soon{opacity:0.54}' +
    '.gm-lrow.is-next-2{opacity:0.19;transform:scale(0.96)}' +
    '.gm-lrow.is-next-3{opacity:0.09;transform:scale(0.96)}' +
    '.gm-lrow.is-far{opacity:0.03;transform:scale(0.96)}' +
    '.gm-ltag{' +
      'display:inline-flex;align-items:center;gap:6px;font-family:var(--body),"Manrope",system-ui,sans-serif;font-size:11px;font-weight:600;' +
      'letter-spacing:0;text-transform:none;color:rgba(255,255,255,0.52)' +
    '}' +
    '.gm-ltag.mine{color:rgba(255,235,0,0.82)}' +
    '.gm-ltag.chorus{color:rgba(255,255,255,0.58)}' +
    '.gm-ltag-fx{padding:1px 7px;border-radius:999px;background:rgba(255,255,255,0.12);color:rgba(255,255,255,0.78);font-family:var(--body),"Manrope",system-ui,sans-serif;font-size:10px;font-weight:700;backdrop-filter:blur(6px)}' +
    '.gm-lrow.is-active .gm-ltag-fx{background:#ffeb00;color:#000000}' +
    '.gm-ltext{' +
      'font-family:var(--body),"Manrope",system-ui,sans-serif;font-size:clamp(26px,2.75vw,36px);font-weight:800;line-height:1.24;letter-spacing:-0.022em' +
    '}' +
    '.kar-word{display:inline-block;margin:0 0.11em;color:inherit;transition:transform 0.1s ease}' +
    '.gm-lrow.is-active .kar-word{color:rgba(255,255,255,0.40)}' +
    '.gm-lrow.is-active .kar-word.sweeping{' +
      'background-image:linear-gradient(90deg,#ffffff 0%,#ffffff var(--wfill,0%),rgba(255,255,255,0.40) calc(var(--wfill,0%) + 1.5%));' +
      '-webkit-background-clip:text;background-clip:text;color:transparent;-webkit-text-fill-color:transparent' +
    '}' +
    '.gm-lrow.is-active .kar-word.done{color:#ffffff}' +
    '.gm-lrow.is-active.is-mine .kar-word.done{color:#ffffff}' +
    '.gm-prompter-empty{height:100%;display:grid;place-items:center;text-align:center;font-family:var(--body),"Manrope",system-ui,sans-serif;font-size:clamp(20px,2.6vw,30px);font-weight:800;color:rgba(255,255,255,0.72)}' +
    '.gm-prompter-finale{margin-top:14px;font-family:var(--body),"Manrope",system-ui,sans-serif;font-size:24px;font-weight:800;color:#ffeb00;opacity:0.16;transition:opacity 0.35s}' +
    '.gm-prompter-finale.is-active{opacity:1}' +

    /* Autoplay Unlock Overlay inside Stage */
    '.kar-unlock-ov{position:absolute;inset:0;z-index:20;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:14px;background:rgba(0,0,0,0.82);backdrop-filter:blur(10px);text-align:center;padding:24px}' +

    /* Compact Bottom-Center ^ [users] Capsule & Frosted 3-Tab Drawer (1:1 Ref 2!) */
    '.gm-capsule{' +
      'position:fixed;bottom:18px;left:50%;transform:translateX(-50%);z-index:170;' +
      'display:inline-flex;align-items:center;gap:0;height:34px;padding:0 11px;border-radius:999px;' +
      'background:rgba(16,16,20,0.68);backdrop-filter:blur(16px);border:1px solid rgba(255,255,255,0.07);' +
      'box-shadow:0 10px 28px rgba(0,0,0,0.38);transition:background 0.2s ease,padding 0.22s ease' +
    '}' +
    '.gm-capsule:hover,.gm-capsule:focus-within,.gm-capsule.open{background:rgba(16,16,20,0.88);padding:0 9px 0 11px}' +
    '.gm-cap-main{' +
      'display:inline-flex;align-items:center;gap:7px;padding:3px 2px;border-radius:999px;' +
      'border:none;background:transparent;color:rgba(255,255,255,0.86);font-size:12px;font-weight:700;cursor:pointer;white-space:nowrap' +
    '}' +
    '.gm-cap-main:hover{color:#ffffff}' +
    '.gm-cap-dot{width:6px;height:6px;border-radius:50%;background:#34d399;flex-shrink:0;box-shadow:0 0 8px rgba(52,211,153,0.6)}' +
    '.gm-cap-dot.fx{background:#ffeb00;box-shadow:0 0 8px rgba(255,235,0,0.6)}' +
    '.gm-cap-dot.muted{background:#ff4d6d;box-shadow:0 0 8px rgba(255,77,109,0.55)}' +
    '.gm-cap-extra{' +
      'display:inline-flex;align-items:center;gap:6px;max-width:0;opacity:0;overflow:hidden;margin-left:0;pointer-events:none;' +
      'transition:max-width 0.26s cubic-bezier(0.22,1,0.36,1),opacity 0.2s ease,margin-left 0.22s ease' +
    '}' +
    '.gm-capsule:hover .gm-cap-extra,.gm-capsule:focus-within .gm-cap-extra,.gm-capsule.open .gm-cap-extra{' +
      'max-width:340px;opacity:1;margin-left:8px;pointer-events:auto' +
    '}' +
    '.gm-cap-chev{transition:transform 0.2s ease}' +
    '.gm-capsule.open .gm-cap-chev{transform:rotate(180deg)}' +
    '.gm-cap-div{width:1px;height:14px;background:rgba(255,255,255,0.12);flex-shrink:0}' +
    '.gm-cap-btn{' +
      'display:inline-flex;align-items:center;gap:5px;height:24px;padding:0 8px;border-radius:999px;white-space:nowrap;flex-shrink:0;' +
      'border:none;background:rgba(255,255,255,0.07);color:#ffffff;font-family:var(--mono);font-size:10.5px;font-weight:700;cursor:pointer;transition:all 0.13s' +
    '}' +
    '.gm-cap-btn:hover{background:rgba(255,255,255,0.14)}' +
    '.gm-cap-btn.on{background:rgba(255,235,0,0.20);color:#ffeb00}' +
    '.gm-cap-btn.muted{background:rgba(255,77,109,0.22);color:#ff8fa3}' +
    '.gm-stage-drawer{' +
      'position:fixed;bottom:62px;left:50%;transform:translateX(-50%);z-index:180;' +
      'width:min(700px,calc(100vw - 24px));max-height:min(62vh,460px);overflow-y:auto;' +
      'background:rgba(14,14,19,0.92);backdrop-filter:blur(22px);border:1px solid rgba(255,255,255,0.12);' +
      'border-radius:18px;padding:16px 18px;box-shadow:0 24px 64px rgba(0,0,0,0.62);' +
      'display:flex;flex-direction:column;gap:14px' +
    '}' +
    '.gm-singers-row{display:flex;align-items:center;gap:8px;flex-wrap:wrap}' +
    '.gm-singer-chip{' +
      'display:inline-flex;align-items:center;gap:8px;padding:4px 10px 4px 5px;border-radius:999px;' +
      'background:rgba(255,255,255,0.06);border:1px solid rgba(255,255,255,0.09);transition:border-color 0.15s' +
    '}' +
    '.gm-singer-chip.singing{border-color:#ffeb00;background:rgba(255,235,0,0.12)}' +
    '.kar-av-ring{' +
      'width:28px;height:28px;border-radius:50%;display:grid;place-items:center;font-size:13px;font-weight:800;color:#000000;' +
      'border:1.5px solid rgba(255,255,255,0.55);' +
      'box-shadow:0 0 calc(2px + var(--vlvl,0) * 20px) var(--ring-col,#ffeb00);' +
      'transform:scale(calc(1 + var(--vlvl,0) * 0.14));transition:transform 0.06s linear,box-shadow 0.06s linear' +
    '}' +
    '.kar-peer-fx{font-family:var(--mono);font-size:9px;font-weight:800;padding:1px 5px;border-radius:4px;background:rgba(255,235,0,0.16);color:#ffeb00}' +
    '.kar-peer-net{font-family:var(--mono);font-size:9.5px;font-weight:700;padding:1px 6px;border-radius:4px;background:rgba(255,255,255,0.08);color:#a0a0ae;white-space:nowrap}' +
    '.kar-peer-net.good{background:rgba(52,211,153,0.16);color:#34d399}' +
    '.kar-peer-net.warn{background:rgba(255,235,0,0.15);color:#ffeb00}' +
    '.kar-peer-net.bad{background:rgba(255,77,109,0.18);color:#ff8fa3}' +
    '.kar-peer-net-list{display:flex;align-items:center;gap:6px;flex-wrap:wrap}' +
    '.kar-peer-net-row{display:inline-flex;align-items:center;gap:6px;padding:3px 8px;border-radius:999px;background:rgba(255,255,255,0.05);border:1px solid rgba(255,255,255,0.08);font-size:11px;color:#e6e6ee}' +
    '.gm-nudge-group{display:inline-flex;align-items:center;gap:3px;padding:3px 6px;border-radius:10px;background:#0b0b0f;border:1px solid rgba(255,255,255,0.08)}' +
    '.gm-nudge-btn{padding:4px 7px;border-radius:6px;border:none;background:transparent;color:#a0a0ae;font-family:var(--mono);font-size:11px;font-weight:700;cursor:pointer}' +
    '.gm-nudge-btn:hover{background:rgba(255,255,255,0.08);color:#ffffff}' +
    '.gm-nudge-val{font-family:var(--mono);font-size:11.5px;font-weight:800;color:#ffeb00;min-width:44px;text-align:center;cursor:pointer}' +
    '.gm-slider-wrap{display:inline-flex;align-items:center;gap:8px;font-family:var(--mono);font-size:11px;color:#a0a0ae}' +
    '.gm-slider{width:92px;accent-color:#ffeb00;cursor:pointer}' +

    /* ── VOTING & RESULTS PODIUM (GIGA MUSIC #000000 + #ffeb00) ── */
    '.gm-panel{background:#141418;border:1px solid rgba(255,255,255,0.08);border-radius:20px;padding:24px 26px}' +
    '.gm-star-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(220px,1fr));gap:12px;margin-top:16px}' +
    '.gm-star-card{' +
      'display:flex;flex-direction:column;gap:10px;padding:16px;border-radius:14px;text-align:left;' +
      'background:#1a1a20;border:1px solid rgba(255,255,255,0.08);contain:layout paint style;transition:all 0.15s' +
    '}' +
    '.gm-star-card.clickable{cursor:pointer}' +
    '.gm-star-card.clickable:hover{transform:translateY(-2px);border-color:rgba(255,235,0,0.52);background:#202028}' +
    '.gm-star-card.picked,.gm-star-card.winner{border-color:#ffeb00;background:linear-gradient(180deg,rgba(255,235,0,0.12),#1a1a20)}' +
    '.gm-podium{display:grid;grid-template-columns:repeat(auto-fit,minmax(180px,1fr));gap:14px;align-items:end;margin-top:18px}' +
    '.gm-pod{padding:18px 14px;border-radius:16px;text-align:center;background:#1a1a20;border:1px solid rgba(255,255,255,0.08)}' +
    '.gm-pod.r1{padding-top:26px;border-color:#ffeb00;background:linear-gradient(180deg,rgba(255,235,0,0.15) 0%,#1a1a20 100%)}' +
    '.gm-energy-track{width:100%;height:4px;border-radius:999px;background:rgba(255,255,255,0.10);overflow:hidden}' +
    '.gm-energy-fill{height:100%;border-radius:999px;background:linear-gradient(90deg,#ffeb00,#34d399)}' +

    /* ── RESPONSIVE (< 1060px & Mobile < 840px) ── */
    '@media(max-width:1060px){' +
      '.gm-wave-layout{grid-template-columns:1fr;gap:12px;min-height:auto;padding-top:46px}' +
      '.gm-mood-wheel{flex-direction:row;overflow-x:auto;overflow-y:hidden;height:auto;max-height:none;padding:6px 4px 12px;-webkit-mask-image:none;mask-image:none;gap:8px}' +
      '.gm-mood-item{width:auto;flex-shrink:0;padding:8px 12px;background:#141418;border:1px solid rgba(255,255,255,0.07);transform:none!important}' +
      '.gm-mood-glyph,.gm-mood-artist-av{width:34px;height:34px}' +
      '.gm-mood-title{font-size:13px}' +
      '.gm-wave-hero{min-height:480px}' +
      '.gm-stage-grid{grid-template-columns:1fr;gap:18px;align-content:center}' +
      '.gm-stage-cover{width:min(210px,46vw);margin-bottom:12px}' +
      '.gm-prompter{height:min(44vh,340px)}' +
    '}' +
    '@media(max-width:840px){' +
      'body[data-game="karaoke"] .pr-top{left:0;right:0;padding:8px 12px 4px}' +
      '.gm-sidebar{' +
        'top:auto;left:0;right:0;bottom:0;width:100%;height:60px;flex-direction:row;align-items:center;' +
        'padding:0 6px;border-right:none;border-top:1px solid rgba(255,255,255,0.08);background:rgba(0,0,0,0.96);backdrop-filter:blur(16px)' +
      '}' +
      '.gm-brand,.gm-user-box{display:none!important}' +
      '.gm-nav{flex-direction:row;justify-content:space-around;align-items:center;gap:2px;overflow:visible}' +
      '.gm-nav-item{flex-direction:column;gap:3px;height:52px;padding:4px 6px;justify-content:center;align-items:center;width:auto;flex:1}' +
      '.gm-nav-lbl{font-size:10px;text-align:center}' +
      '.gm-nav-badge{position:absolute;top:4px;right:8px;font-size:9px;padding:0 4px}' +
      '.gm-main{margin-left:0;width:100%;max-width:100vw;padding:0 14px 86px}' +
      '.gm-main.is-catalog{padding-top:46px}' +
      '.gm-main.has-mini{padding-bottom:146px}' +
      '.gm-mini-bar{left:0;bottom:60px;padding:0 12px}' +
      '.gm-row-tags{display:none}' +
    '}'
  );

  // ── 2. Crisp Inline SVGs (Sunburst, Airbrush Organic Mood Wheel Glyphs, Thin 1.5px Icons — ZERO Emojis!) ──
  var ICONS = {
    sunburst: '<svg class="gm-svg" viewBox="0 0 32 32" fill="currentColor" aria-hidden="true"><path d="M16.2 1.8l1.6 10.6 7.8-6.4-5.1 8.8 10.1-1.3-9.1 4.8 7.5 6.8-9.6-3.7 1.1 9.4-4.5-8.9-6.6 7.4 3.5-9.4-10.3 1.8 9.1-5.2-7.1-6.5 9.3 3.9z"/></svg>',
    search: '<svg class="gm-svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><circle cx="11" cy="11" r="7.5"/><line x1="20.5" y1="20.5" x2="16.3" y2="16.3"/></svg>',
    waveNav: '<svg class="gm-svg" width="18" height="18" viewBox="0 0 32 32" fill="currentColor"><path d="M16.2 2.4l1.5 10.1 7.4-6-4.8 8.4 9.5-1.2-8.6 4.5 7 6.4-9-3.5 1 8.8-4.3-8.4-6.2 7 3.3-8.9-9.7 1.7 8.6-4.9-6.7-6.1 8.8 3.6z"/></svg>',
    trends: '<svg class="gm-svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M9 18V5l11-2v13"/><circle cx="6" cy="18" r="3"/><circle cx="17" cy="16" r="3"/></svg>',
    vibes: '<svg class="gm-svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="3" width="7" height="7" rx="1.8"/><rect x="14" y="3" width="7" height="7" rx="1.8"/><rect x="3" y="14" width="7" height="7" rx="1.8"/><rect x="14" y="14" width="7" height="7" rx="1.8"/></svg>',
    collection: '<svg class="gm-svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.7l-1-1.1a5.5 5.5 0 0 0-7.8 7.8l1 1.1L12 21.2l7.8-7.7 1-1.1a5.5 5.5 0 0 0 0-7.8z"/></svg>',
    heartFill: '<svg class="gm-svg" width="16" height="16" viewBox="0 0 24 24" fill="currentColor"><path d="M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.7l-1-1.1a5.5 5.5 0 0 0-7.8 7.8l1 1.1L12 21.2l7.8-7.7 1-1.1a5.5 5.5 0 0 0 0-7.8z"/></svg>',
    heart: '<svg class="gm-svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><path d="M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.7l-1-1.1a5.5 5.5 0 0 0-7.8 7.8l1 1.1L12 21.2l7.8-7.7 1-1.1a5.5 5.5 0 0 0 0-7.8z"/></svg>',
    studio: '<svg class="gm-svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><line x1="4" y1="21" x2="4" y2="14"/><line x1="4" y1="10" x2="4" y2="3"/><line x1="12" y1="21" x2="12" y2="12"/><line x1="12" y1="8" x2="12" y2="3"/><line x1="20" y1="21" x2="20" y2="16"/><line x1="20" y1="12" x2="20" y2="3"/><line x1="1" y1="14" x2="7" y2="14"/><line x1="9" y1="8" x2="15" y2="8"/><line x1="17" y1="16" x2="23" y2="16"/></svg>',
    mic: '<svg class="gm-svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M12 2a3 3 0 0 0-3 3v7a3 3 0 0 0 6 0V5a3 3 0 0 0-3-3Z"/><path d="M19 10v2a7 7 0 0 1-14 0v-2"/><line x1="12" y1="19" x2="12" y2="22"/></svg>',
    micOff: '<svg class="gm-svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><line x1="2" y1="2" x2="22" y2="22"/><path d="M18.89 13.23A7.12 7.12 0 0 0 19 12v-2"/><path d="M5 10v2a7 7 0 0 0 12 5"/><path d="M15 9.34V5a3 3 0 0 0-5.68-1.33"/><path d="M9 9v3a3 3 0 0 0 5.12 2.12"/><line x1="12" y1="19" x2="12" y2="22"/></svg>',
    play: '<svg class="gm-svg" width="16" height="16" viewBox="0 0 24 24" fill="currentColor"><polygon points="6 4 20 12 6 20 6 4"/></svg>',
    playBig: '<svg class="gm-svg gm-play-tri" width="23" height="23" viewBox="0 0 24 24" fill="currentColor"><polygon points="6 4 20 12 6 20 6 4"/></svg>',
    pause: '<svg class="gm-svg" width="16" height="16" viewBox="0 0 24 24" fill="currentColor"><rect x="6" y="4" width="4" height="16" rx="1"/><rect x="14" y="4" width="4" height="16" rx="1"/></svg>',
    pauseBig: '<svg class="gm-svg" width="23" height="23" viewBox="0 0 24 24" fill="currentColor"><rect x="5.5" y="4" width="4.5" height="16" rx="1.2"/><rect x="14" y="4" width="4.5" height="16" rx="1.2"/></svg>',
    prev: '<svg class="gm-svg" width="18" height="18" viewBox="0 0 24 24" fill="currentColor"><rect x="4" y="5" width="2.4" height="14" rx="1"/><polygon points="20 5 9 12 20 19 20 5"/></svg>',
    next: '<svg class="gm-svg" width="18" height="18" viewBox="0 0 24 24" fill="currentColor"><rect x="17.6" y="5" width="2.4" height="14" rx="1"/><polygon points="4 5 15 12 4 19 4 5"/></svg>',
    volume: '<svg class="gm-svg" width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/><path d="M15.54 8.46a5 5 0 0 1 0 7.07"/><path d="M18.8 5.2a9.5 9.5 0 0 1 0 13.6"/></svg>',
    volumeOff: '<svg class="gm-svg" width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/><line x1="22" y1="9" x2="16" y2="15"/><line x1="16" y1="9" x2="22" y2="15"/></svg>',
    skipBad: '<svg class="gm-svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><line x1="5.7" y1="5.7" x2="18.3" y2="18.3"/></svg>',
    plus: '<svg class="gm-svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>',
    check: '<svg class="gm-svg" width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"/></svg>',
    trash: '<svg class="gm-svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"/><path d="M10 11v6M14 11v6"/></svg>',
    chevDown: '<svg class="gm-svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="6 9 12 15 18 9"/></svg>',
    chevUp: '<svg class="gm-svg gm-cap-chev" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><polyline points="18 15 12 9 6 15"/></svg>',
    back: '<svg class="gm-svg" width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><polyline points="15 18 9 12 15 6"/></svg>',
    users: '<svg class="gm-svg" width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/></svg>',
    upload: '<svg class="gm-svg" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="17 8 12 3 7 8"/><line x1="12" y1="3" x2="12" y2="15"/></svg>',
    headphones: '<svg class="gm-svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 18v-6a9 9 0 0 1 18 0v6"/><path d="M21 19a2 2 0 0 1-2 2h-1a2 2 0 0 1-2-2v-3a2 2 0 0 1 2-2h3zM3 19a2 2 0 0 0 2 2h1a2 2 0 0 0 2-2v-3a2 2 0 0 0-2-2H3z"/></svg>',
    shuffle: '<svg class="gm-svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="16 3 21 3 21 8"/><line x1="4" y1="20" x2="21" y2="3"/><polyline points="21 16 21 21 16 21"/><line x1="15" y1="15" x2="21" y2="21"/><line x1="4" y1="4" x2="9" y2="9"/></svg>',
    repeat: '<svg class="gm-svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="17 1 21 5 17 9"/><path d="M3 11V9a4 4 0 0 1 4-4h14"/><polyline points="7 23 3 19 7 15"/><path d="M21 13v2a4 4 0 0 1-4 4H3"/></svg>',
    trophy: '<svg class="gm-svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M6 9H4.5a2.5 2.5 0 0 1 0-5H6"/><path d="M18 9h1.5a2.5 2.5 0 0 0 0-5H18"/><path d="M4 22h16"/><path d="M10 14.66V17c0 .55-.47.98-.97 1.21C7.85 18.75 7 20.24 7 22"/><path d="M14 14.66V17c0 .55.47.98.97 1.21C16.15 18.75 17 20.24 17 22"/><path d="M18 2H6v7a6 6 0 0 0 12 0V2Z"/></svg>',
    music: '<svg class="gm-svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M9 18V5l12-2v13"/><circle cx="6" cy="18" r="3"/><circle cx="18" cy="16" r="3"/></svg>',
    wave: '<svg class="gm-svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><line x1="4" y1="10" x2="4" y2="14"/><line x1="9" y1="6" x2="9" y2="18"/><line x1="14" y1="3" x2="14" y2="21"/><line x1="19" y1="8" x2="19" y2="16"/></svg>',
    link: '<svg class="gm-svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71"/><path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71"/></svg>',
    star: '<svg class="gm-svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/></svg>',
    starFill: '<svg class="gm-svg" width="16" height="16" viewBox="0 0 24 24" fill="currentColor"><polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/></svg>',
    chat: '<svg class="gm-svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/></svg>',
    server: '<svg class="gm-svg" width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="4" width="18" height="6" rx="1.5"/><rect x="3" y="14" width="18" height="6" rx="1.5"/><line x1="7" y1="7" x2="7.01" y2="7"/><line x1="7" y1="17" x2="7.01" y2="17"/></svg>',
    refresh: '<svg class="gm-svg" width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><polyline points="23 4 23 10 17 10"/><path d="M20.49 15a9 9 0 1 1-2.12-9.36L23 10"/></svg>',
    fxClean: '<svg class="gm-svg" width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="2.5"/></svg>',
    fxAutotune: '<svg class="gm-svg" width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M9 18V5l10-2v11"/><circle cx="6.5" cy="18" r="2.5"/><path d="M16.5 14a2.5 2.5 0 1 0 2.5 2.5"/><path d="M3 10h3M4.5 8.5v3"/></svg>',
    fxChipmunk: '<svg class="gm-svg" width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><polyline points="7 14 12 9 17 14"/><polyline points="7 19 12 14 17 19"/><line x1="12" y1="4" x2="12" y2="9"/></svg>',
    fxDemon: '<svg class="gm-svg" width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><polyline points="7 10 12 15 17 10"/><polyline points="7 5 12 10 17 5"/><line x1="12" y1="15" x2="12" y2="20"/></svg>',
    fxRobot: '<svg class="gm-svg" width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="4" y="7" width="16" height="12" rx="2"/><line x1="12" y1="3" x2="12" y2="7"/><circle cx="9" cy="12" r="1.2"/><circle cx="15" cy="12" r="1.2"/><line x1="9" y1="16" x2="15" y2="16"/></svg>',
    fxRadio: '<svg class="gm-svg" width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M4.9 19.1C1 15.2 1 8.8 4.9 4.9"/><path d="M7.8 16.2c-2.3-2.3-2.3-6.1 0-8.5"/><circle cx="12" cy="12" r="2"/><path d="M16.2 7.8c2.3 2.3 2.3 6.1 0 8.5"/><path d="M19.1 4.9C23 8.8 23 15.2 19.1 19.1"/></svg>',
    fxConcert: '<svg class="gm-svg" width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M3 12h2l2-5 3 10 3-14 3 12 2-3h3"/></svg>',
    fxDrunk: '<svg class="gm-svg" width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M2 12c2-5 4-5 6 0s4 5 6 0 4-5 6 0 2 2 2 0"/></svg>',
    fxBitcrush: '<svg class="gm-svg" width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><polyline points="3 16 7 16 7 9 12 9 12 18 17 18 17 6 21 6"/></svg>',
  };

  // Bespoke Yandex Music Soft-Glow Airbrush Vector Mood Glyphs (1:1 Ref 1!)
  var MOOD_GLYPHS = {
    shake: '<svg width="54" height="54" viewBox="0 0 60 60" fill="none"><defs><filter id="gmG-shake" x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation="2.8" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter></defs><g filter="url(#gmG-shake)"><path d="M14 46c0-11 7.5-17 13.5-13.5S38.5 31 43.5 16" stroke="#9c9220" stroke-width="4.4" stroke-linecap="round"/><path d="M34 14l11 1.5-2.5 11" stroke="#9c9220" stroke-width="4.4" stroke-linecap="round" stroke-linejoin="round"/></g></svg>',
    karaoke_ru: '<svg width="54" height="54" viewBox="0 0 60 60" fill="none"><defs><linearGradient id="gmL-kar" x1="10" y1="10" x2="50" y2="50" gradientUnits="userSpaceOnUse"><stop offset="0%" stop-color="#67e8f9"/><stop offset="55%" stop-color="#1cc9e8"/><stop offset="100%" stop-color="#0284c7"/></linearGradient><filter id="gmG-kar" x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation="2.8" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter></defs><g filter="url(#gmG-kar)"><path d="M13 18l22-6c5-1.2 10 2.5 10 7.5v22c0 6-6 9.5-12 7.2L16 42c-3.8-1.4-6-4.8-6-8.6V24c0-3.4 1.2-5 3-6z" fill="url(#gmL-kar)"/><path d="M38 14l8 2.5v27l-8 2.5z" fill="#a5f3fc" opacity="0.58"/></g></svg>',
    nostalgia: '<svg width="54" height="54" viewBox="0 0 60 60" fill="none"><defs><filter id="gmG-nost" x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation="2.8" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter></defs><g filter="url(#gmG-nost)"><path d="M15 41h20c8 0 13-5.4 13-12.5S43 16 35 16H20" stroke="#f5e424" stroke-width="4.6" stroke-linecap="round"/><path d="M27 9l-8.5 7 8.5 7" stroke="#f5e424" stroke-width="4.6" stroke-linecap="round" stroke-linejoin="round"/></g></svg>',
    rock: '<svg width="54" height="54" viewBox="0 0 60 60" fill="none"><defs><linearGradient id="gmL-rock" x1="12" y1="10" x2="48" y2="50" gradientUnits="userSpaceOnUse"><stop offset="0%" stop-color="#fdba74"/><stop offset="50%" stop-color="#ff8433"/><stop offset="100%" stop-color="#ea580c"/></linearGradient><filter id="gmG-rock" x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation="2.8" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter></defs><g filter="url(#gmG-rock)"><path d="M13 22c6-7.5 13-2.5 16-11 2.6 8.5 11 1.4 16 7.5-5 7.5 4.8 12.2 1.2 21-7.4 2.4-10 10.8-18.4 7.2-6.2-2.6-11 3.6-15.8-3.8-3.8-6 4.8-11 1-20.9z" fill="url(#gmL-rock)"/><circle cx="36" cy="23" r="3.6" fill="#ffedd5" opacity="0.58"/></g></svg>',
    lyric: '<svg width="54" height="54" viewBox="0 0 60 60" fill="none"><defs><linearGradient id="gmL-lyr" x1="12" y1="12" x2="48" y2="50" gradientUnits="userSpaceOnUse"><stop offset="0%" stop-color="#f9a8d4"/><stop offset="48%" stop-color="#f43f8e"/><stop offset="100%" stop-color="#be185d"/></linearGradient><filter id="gmG-lyr" x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation="2.8" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter></defs><g filter="url(#gmG-lyr)"><path d="M30 50C18 41.5 11 32 11 21.5 11 14 16.8 9 23 9c4.2 0 7.2 2.4 8.5 6 2.4-4.8 6.6-6 10.8-4.8 6 1.4 9.5 7.2 8.2 14.5-1.4 9.5-9.8 18-20.5 25.3z" fill="url(#gmL-lyr)"/><path d="M30 15l-3.6 14.5 8.5-8.2" stroke="#000000" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" opacity="0.34"/></g></svg>',
    rap: '<svg width="54" height="54" viewBox="0 0 60 60" fill="none"><defs><linearGradient id="gmL-rap" x1="10" y1="12" x2="50" y2="48" gradientUnits="userSpaceOnUse"><stop offset="0%" stop-color="#fda4af"/><stop offset="50%" stop-color="#f43f5e"/><stop offset="100%" stop-color="#9f1239"/></linearGradient><filter id="gmG-rap" x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation="2.8" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter></defs><g filter="url(#gmG-rap)"><path d="M8 35l11-17 8.5 12.5 12-19.5 12 22-8.5 16-13.5-11-11 12z" fill="url(#gmL-rap)"/></g></svg>',
    chart: '<svg width="54" height="54" viewBox="0 0 60 60" fill="none"><defs><linearGradient id="gmL-ch" x1="12" y1="14" x2="48" y2="48" gradientUnits="userSpaceOnUse"><stop offset="0%" stop-color="#fef08a"/><stop offset="55%" stop-color="#ffeb00"/><stop offset="100%" stop-color="#eab308"/></linearGradient><filter id="gmG-ch" x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation="2.8" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter></defs><g filter="url(#gmG-ch)"><path d="M11 42l5-22 14 10 14-15 5 27H11z" fill="url(#gmL-ch)"/><rect x="11" y="45" width="38" height="4.8" rx="2.4" fill="#fef08a"/></g></svg>',
    pop: '<svg width="54" height="54" viewBox="0 0 60 60" fill="none"><defs><linearGradient id="gmL-pop" x1="12" y1="12" x2="48" y2="48" gradientUnits="userSpaceOnUse"><stop offset="0%" stop-color="#86efac"/><stop offset="55%" stop-color="#22c55e"/><stop offset="100%" stop-color="#15803d"/></linearGradient><filter id="gmG-pop" x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation="2.8" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter></defs><g filter="url(#gmG-pop)"><circle cx="25" cy="31" r="15.5" fill="url(#gmL-pop)"/><circle cx="39" cy="23" r="10.5" fill="#86efac" opacity="0.78"/></g></svg>',
    anime: '<svg width="54" height="54" viewBox="0 0 60 60" fill="none"><defs><linearGradient id="gmL-ani" x1="12" y1="12" x2="48" y2="48" gradientUnits="userSpaceOnUse"><stop offset="0%" stop-color="#5eead4"/><stop offset="52%" stop-color="#14b8a6"/><stop offset="100%" stop-color="#0f766e"/></linearGradient><filter id="gmG-ani" x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation="2.8" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter></defs><g filter="url(#gmG-ani)"><path d="M15 13c8.5 5 16-4.8 24 1.2 7.4 5 7.4 17 2.4 25.5-5 8.5-15.8 11-23 6-7.2-3.6-8.4-14.5-3.6-21.6 2.4-3.6 0-8.4.2-11.1z" fill="url(#gmL-ani)"/><path d="M25 18c5 3.6 12 1.2 15.6 7.2s1.2 13.2-4.8 16.8" stroke="#99f6e4" stroke-width="3.2" stroke-linecap="round" opacity="0.72"/></g></svg>',
    world: '<svg width="54" height="54" viewBox="0 0 60 60" fill="none"><defs><linearGradient id="gmL-wld" x1="12" y1="12" x2="48" y2="48" gradientUnits="userSpaceOnUse"><stop offset="0%" stop-color="#a5b4fc"/><stop offset="50%" stop-color="#6366f1"/><stop offset="100%" stop-color="#4338ca"/></linearGradient><filter id="gmG-wld" x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation="2.8" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter></defs><g filter="url(#gmG-wld)"><circle cx="30" cy="30" r="18" fill="url(#gmL-wld)"/><path d="M13 30h34M30 12c6 5 6 31 0 36M30 12c-6 5-6 31 0 36" stroke="#e0e7ff" stroke-width="2.2" opacity="0.72"/></g></svg>',
  };

  var WAVE_MOOD_ITEMS = [
    { id: 'shake', label: 'Встряхнуть Мою волну', accent: [212, 188, 62], isShake: true },
    { id: 'karaoke_ru', label: 'Караоке-хиты', accent: [46, 178, 224] },
    { id: 'artist_style', label: 'В стиле артиста', accent: [148, 163, 210], isArtist: true },
    { id: 'nostalgia', label: 'Хиты 2000-х', accent: [232, 194, 68] },
    { id: 'rock', label: 'Русский рок', accent: [236, 120, 56] },
    { id: 'lyric', label: 'Лирика · Помечтать', accent: [228, 72, 146] },
    { id: 'rap', label: 'Рэп и хип-хоп', accent: [190, 68, 118] },
    { id: 'chart', label: 'Чарт РФ · Топ-100', accent: [242, 198, 62] },
    { id: 'pop', label: 'Поп-вечеринка', accent: [52, 198, 138] },
    { id: 'anime', label: 'Аниме и Игры', accent: [48, 148, 218] },
    { id: 'world', label: 'Мировые хиты', accent: [110, 124, 240] },
  ];

  var EDITORIAL_VIBES = [
    { id: 'karaoke_ru', label: 'Караоке-хиты', subtitle: 'Главные песни, которые поёт вся компания', accent: '#1cc9e8' },
    { id: 'rock', label: 'Русский рок', subtitle: 'Король и Шут, Кино, Звери, БИ-2, Сплин', accent: '#ff8433' },
    { id: 'rap', label: 'Рэп и хип-хоп', subtitle: 'Каста, Баста, Скриптонит, Miyagi', accent: '#f43f5e' },
    { id: 'nostalgia', label: 'Хиты 2000-х', subtitle: 'МакSим, Руки Вверх, золотая ностальгия', accent: '#ffdb4d' },
    { id: 'pop', label: 'Поп-вечеринка', subtitle: 'Танцевальные хиты и громкие припевы', accent: '#22c55e' },
    { id: 'lyric', label: 'Лирика', subtitle: 'Красивые дуэты и атмосферные медляки', accent: '#f43f8e' },
    { id: 'anime', label: 'Аниме и Игры', subtitle: 'Культовые опенинги, OST и гик-хиты', accent: '#0ea5e9' },
    { id: 'world', label: 'Мировые хиты', subtitle: 'Queen, Linkin Park, главные западные бэнгеры', accent: '#6366f1' },
  ];

  var ARTIST_FILTERS = [
    'Король и Шут',
    'Кино',
    'Влади, Каста',
    'МакSим',
    'Звери',
    'Баста',
    'Linkin Park',
    'Queen',
    'YOASOBI',
  ];

  var DIST_MODES = [
    { id: 'roles', label: 'По ролям' },
    { id: 'random', label: 'Эстафета' },
    { id: 'chaos', label: 'Хаос' },
    { id: 'duel', label: 'Перестрелка 1v1' },
    { id: 'fx_roulette', label: 'FX-Рулетка' },
  ];

  var VOICE_FX_PRESETS = [
    { id: 'clean', label: 'Чистый', badge: '', icon: 'fxClean' },
    { id: 'autotune', label: 'Автотюн', badge: 'АВТОТЮН', icon: 'fxAutotune' },
    { id: 'chipmunk', label: 'Бурундук', badge: 'БУРУНДУК', icon: 'fxChipmunk' },
    { id: 'demon', label: 'Демон', badge: 'ДЕМОН', icon: 'fxDemon' },
    { id: 'robot', label: 'Робот', badge: 'РОБОТ', icon: 'fxRobot' },
    { id: 'radio', label: 'Рация', badge: 'РАЦИЯ', icon: 'fxRadio' },
    { id: 'concert', label: 'Стадион', badge: 'СТАДИОН', icon: 'fxConcert' },
    { id: 'drunk', label: 'Пьяный', badge: 'ПЬЯНЫЙ', icon: 'fxDrunk' },
    { id: 'bitcrush', label: '8-Bit', badge: '8-BIT', icon: 'fxBitcrush' },
  ];

  var AUTOTUNE_SCALES = [
    { id: 'minor', label: 'Минор' },
    { id: 'major', label: 'Мажор' },
    { id: 'chromatic', label: 'Хроматика' },
    { id: 'pentatonic', label: 'Пентатоника' },
  ];

  var AUTOTUNE_STRENGTHS = [
    { val: 0.55, label: 'Мягко' },
    { val: 0.85, label: 'Трэп' },
    { val: 1.0, label: 'T-Pain 100%' },
  ];

  var VOICE_SERVER_OPTIONS = [
    { id: 'auto', label: 'Авто', shortLabel: 'Авто' },
    { id: 'ru', label: 'РФ · Москва', shortLabel: 'РФ' },
    { id: 'eu', label: 'Европа · EU', shortLabel: 'EU' },
    { id: 'relay', label: 'TURN Реле', shortLabel: 'TURN' },
    { id: 'wss', label: 'Сервер · WSS', shortLabel: 'WSS' },
  ];

  var JITTER_PROFILE_OPTIONS = [
    { id: 'auto', label: 'Авто (по пингу)' },
    { id: 'ultra', label: 'Ультра 20мс' },
    { id: 'balanced', label: 'Баланс 50мс' },
    { id: 'stable', label: 'Стабильный 115мс' },
  ];

  var VOCAL_MODES = [
    { id: 'plus', label: 'Оригинал', shortLabel: 'Плюс' },
    { id: 'backing', label: 'С бэками', shortLabel: 'Бэки' },
    { id: 'minus', label: 'Минус', shortLabel: 'Минус' },
  ];

  var NOTE_NAMES = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];
  var DEFAULT_RTC_ICE_SERVERS = [
    { urls: 'stun:stun.cloudflare.com:3478' },
    { urls: 'stun:stun.sipnet.ru:3478' },
    { urls: 'stun:stun.sipnet.net:3478' },
  ];
  var RTC_ICE_SERVERS = DEFAULT_RTC_ICE_SERVERS.slice();
  var rtcIcePromise = null;

  function readStorage(key, fallback) {
    try {
      var v = window.localStorage ? window.localStorage.getItem(key) : null;
      return v !== null && v !== undefined && v !== '' ? v : fallback;
    } catch (e) {
      return fallback;
    }
  }

  function writeStorage(key, val) {
    try {
      if (window.localStorage) window.localStorage.setItem(key, String(val));
    } catch (e) {}
  }

  function findDistModeLabel(id) {
    for (var i = 0; i < DIST_MODES.length; i++) {
      if (DIST_MODES[i].id === id) return DIST_MODES[i].label;
    }
    return 'По ролям';
  }

  function findVoiceFxPreset(fxId) {
    for (var i = 0; i < VOICE_FX_PRESETS.length; i++) {
      if (VOICE_FX_PRESETS[i].id === fxId) return VOICE_FX_PRESETS[i];
    }
    return VOICE_FX_PRESETS[0];
  }

  function findVoiceServerOpt(profileId) {
    for (var i = 0; i < VOICE_SERVER_OPTIONS.length; i++) {
      if (VOICE_SERVER_OPTIONS[i].id === profileId) return VOICE_SERVER_OPTIONS[i];
    }
    return VOICE_SERVER_OPTIONS[0];
  }

  function normalizeKaraokeIceServers(raw) {
    var list = Array.isArray(raw) ? raw : (raw && Array.isArray(raw.iceServers) ? raw.iceServers : null);
    if (!list || !list.length) return null;
    var valid = list.filter(function (s) {
      return s && (typeof s.urls === 'string' ? s.urls.length > 0 : (Array.isArray(s.urls) && s.urls.length > 0));
    });
    return valid.length ? valid : null;
  }

  function iceServersHaveTurn(list) {
    if (!Array.isArray(list)) return false;
    for (var i = 0; i < list.length; i++) {
      var urls = list[i] && list[i].urls;
      var arr = Array.isArray(urls) ? urls : (typeof urls === 'string' ? [urls] : []);
      for (var j = 0; j < arr.length; j++) {
        if (/^turns?:/i.test(String(arr[j] || ''))) return true;
      }
    }
    return false;
  }

  function extractTurnServers(list) {
    if (!Array.isArray(list)) return [];
    return list.filter(function (s) { return iceServersHaveTurn([s]); });
  }

  function getActiveIceConfig() {
    var profileId = rtc.serverProfile || 'auto';
    if (profileId === 'wss') {
      return { iceServers: [], iceTransportPolicy: 'all', forceWss: true };
    }
    if (Array.isArray(rtc.iceProfiles) && rtc.iceProfiles.length) {
      for (var i = 0; i < rtc.iceProfiles.length; i++) {
        var pr = rtc.iceProfiles[i];
        if (pr && pr.id === profileId) {
          var isWssMode = Boolean(pr.mode === 'wss' || pr.forceWss || pr.transport === 'wss');
          if (isWssMode) {
            return { iceServers: [], iceTransportPolicy: 'all', forceWss: true };
          }
          var pServers = normalizeKaraokeIceServers(pr.iceServers) || RTC_ICE_SERVERS.slice();
          var rawPolicy = pr.transportPolicy || pr.iceTransportPolicy || 'all';
          var wantsRelay = rawPolicy === 'relay' || profileId === 'relay';
          var policy = wantsRelay && iceServersHaveTurn(pServers) ? 'relay' : 'all';
          return {
            iceServers: pServers,
            iceTransportPolicy: policy,
            forceWss: false,
          };
        }
      }
    }
    var turnOnly = extractTurnServers(RTC_ICE_SERVERS);
    if (profileId === 'ru') {
      return {
        iceServers: [
          { urls: 'stun:stun.sipnet.ru:3478' },
          { urls: 'stun:stun.sipnet.net:3478' },
          { urls: 'stun:stun.cloudflare.com:3478' },
        ].concat(turnOnly),
        iceTransportPolicy: 'all',
        forceWss: false,
      };
    }
    if (profileId === 'eu') {
      return {
        iceServers: [
          { urls: 'stun:stun.cloudflare.com:3478' },
          { urls: 'stun:stun.l.google.com:19302' },
          { urls: 'stun:stun1.l.google.com:19302' },
        ].concat(turnOnly),
        iceTransportPolicy: 'all',
        forceWss: false,
      };
    }
    if (profileId === 'relay') {
      var hasTurn = turnOnly.length > 0;
      return {
        iceServers: hasTurn ? turnOnly : RTC_ICE_SERVERS.slice(),
        iceTransportPolicy: hasTurn ? 'relay' : 'all',
        forceWss: false,
      };
    }
    return {
      iceServers: RTC_ICE_SERVERS.slice(),
      iceTransportPolicy: 'all',
      forceWss: false,
    };
  }

  function loadKaraokeIceServers() {
    if (rtcIcePromise) return rtcIcePromise;
    var req = fetch('/api/webrtc/ice', { headers: { Accept: 'application/json' } })
      .then(function (res) { return res.ok ? res.json() : null; })
      .catch(function () { return null; });
    var timeout = new Promise(function (resolve) { setTimeout(function () { resolve(null); }, 1800); });
    rtcIcePromise = Promise.race([req, timeout])
      .then(function (data) {
        var parsed = normalizeKaraokeIceServers(data);
        if (parsed) RTC_ICE_SERVERS = parsed;
        if (data && Array.isArray(data.profiles) && data.profiles.length) {
          rtc.iceProfiles = data.profiles;
        }
        return RTC_ICE_SERVERS;
      })
      .catch(function () {
        return RTC_ICE_SERVERS;
      });
    return rtcIcePromise;
  }

  // ── 3. Persistent Client State (Survives SSE & Chat Updates!) ──
  var lastSig = '';
  var lastPhase = '';
  var mountedPhaseKey = '';
  var serverClockOffsetMs = 0;
  var clockCalibBusy = false;
  var clockCalibStarted = false;
  var clockCalibTimer = null;

  // Giga Music Navigation & Catalog Discovery Cache (0ms tab switches!)
  var activeNav = 'wave'; // 'search' | 'wave' | 'trends' | 'vibes' | 'queue' | 'studio'
  var searchSubTab = 'catalog'; // 'catalog' | 'upload' | 'youtube'
  var queueSubTab = 'room'; // 'room' | 'liked' | 'upload'
  var selectedVibeId = ''; // '' = grid of collections, or vibeId
  var activeArtist = null; // { name, artistId, artworkUrl, prevNav }
  var stageMinimized = false;
  var stageShowVideo = false;
  var stageDrawerOpen = false;
  var stageDrawerTab = 'voice'; // 'voice' | 'server' | 'queue'
  var singLaunchBusyKey = '';

  // Discovery Cache & Infinite Wave State
  var discoverCache = {}; // key -> { items, hasMore, page, total, seed, loading }
  var previewUrlCache = {}; // trackKey -> previewUrl
  var ambientColorCache = {}; // url -> { r, g, b, amb1, amb2, glow }
  var waveVibe = 'wave';
  var waveSeed = Math.floor(Math.random() * 900000) + 10000;
  var waveArtistRef = { name: 'Каста', artistId: '', artworkUrl: '' };
  var waveTracks = [];
  var wavePage = 0;
  var waveHasMore = true;
  var waveLoading = false;
  var waveIdx = 0;
  var waveReqSeq = 0;

  // Dedicated Catalog Preview Audio (never conflicts with singing stage dsp.audioEl!)
  var previewAudioEl = null;
  var previewingTrackId = '';
  var previewingTrackObj = null;
  var previewMuted = false;
  var previewLoadingId = '';
  var previewProgPct = 0;

  // Liked Tracks (persisted in localStorage)
  var likedTracks = (function () {
    try {
      var raw = readStorage('gm_liked_tracks', '[]');
      var arr = JSON.parse(raw);
      return Array.isArray(arr) ? arr.slice(0, 100) : [];
    } catch (e) {
      return [];
    }
  })();

  // Search local state
  var searchQuery = '';
  var searchLoading = false;
  var searchDebounceTimer = null;
  var searchSeq = 0;
  var searchResults = [];
  var searchError = '';

  // Full-track auto-resolver cache
  var resolveSeq = 0;
  var resolvedFullByTrackId = {};

  // Upload & YouTube local drafts
  var uploadBusy = false;
  var uploadStatus = '';
  var uploadedAudioUrl = '';
  var uploadedMediaId = '';
  var uploadedTitle = '';
  var uploadedArtist = '';
  var uploadedDuration = 180;
  var customLyricsDraft = '';
  var customLyricsLoading = false;
  var ytUrlDraft = '';
  var ytTitleDraft = '';
  var ytArtistDraft = '';
  var ytOffsetDraft = 0;

  // 60 FPS GPU Wave Canvas State (pre-allocated zero-GC arrays!)
  var waveAnim = {
    rafId: 0,
    r: 92,
    g: 134,
    b: 228,
    tr: 92,
    tg: 134,
    tb: 228,
    burst: 0,
    energy: 0.12,
    ptsX: new Float32Array(12),
    ptsY: new Float32Array(12),
    inX: new Float32Array(12),
    inY: new Float32Array(12),
  };

  // Live Singing Stage state
  var stageState = {
    seq: -1,
    trackId: '',
    playing: false,
    autoplayBlocked: false,
    vocalMode: 'plus',
    syncOffsetSec: 0,
    trackVolume: 0.85,
    voicesVolume: 1.0,
    currentT: 0,
    durationSec: 30,
    activeLineIdx: -1,
    activeLineRenderKey: '',
    prompterRailSig: '',
    prompterRows: [],
    prompterFocusIdx: -1,
    prompterFocalRatio: 0.36,
    lastIntroSec: -1,
    rafId: 0,
    playStartPerfMs: 0,
    startedAtMs: 0,
    audioStarted: false,
    lastCountdownNum: -1,
    lastEnergyPostMs: 0,
    prepareRunSeq: -1,
    prepareReportedSeq: -1,
    lastPrepSig: '',
    lastTelemetrySentAtMs: 0,
    lastTelemetryVoiceDelayMs: -1,
    lastTelemetryRoute: '',
    ytPlayer: null,
    ytReady: false,
    ytVideoId: '',
    rtReady: false,
    rtVideoId: '',
    rtPlaying: false,
    rtLastTime: 0,
    rtLastPerf: 0,
    rtAdPlaying: false,
    rtPendingSeekSec: 0,
    rtPrebufferDone: false,
    rtPrebuffering: false,
    rtReadyWaiters: [],
    energyScore: 0,
    energySamples: 0,
    energySum: 0,
    lastNote: '—',
    beatEnergy: 0,
    localPaused: false,
    appliedSyncRev: -1,
    globalPaused: false,
    pausedAtSec: 0,
    suppressSyncUntilMs: 0,
    lastIframeResyncMs: 0,
    audioWaitTimer: null,
    ytBufTimer: null,
  };

  // ── 4. Real-Time WebAudio DSP Engine (3-Mode Vocal Remover + Hall Reverb + Pitch/Energy) ──
  var dsp = {
    ctx: null,
    audioEl: null,
    mediaSource: null,
    splitter: null,
    sideGain: null,
    subBassGain: null,
    centerVocalGain: null,
    airGain: null,
    masterGain: null,
    musicAnalyser: null,
    freqBins: null,
    currentSrc: '',
    graphReady: false,
  };

  function getAudioCtx() {
    if (!dsp.ctx) {
      var Ctx = window.AudioContext || window.webkitAudioContext;
      if (Ctx) {
        try {
          dsp.ctx = new Ctx({ latencyHint: 'interactive' });
        } catch (e1) {
          dsp.ctx = new Ctx();
        }
      }
    }
    if (dsp.ctx && dsp.ctx.state === 'suspended') {
      dsp.ctx.resume().catch(function () {});
    }
    return dsp.ctx;
  }

  function isSingingAudioTrackActive() {
    if (previewingTrackId) return false;
    var s = API.getSnap();
    if (!s || !s.game || s.game.phase !== 'singing') return false;
    var tr = s.game.track ? normTrack(s.game.track) : null;
    if (!tr) return false;
    return tr.audioSource !== 'rutube' && tr.audioSource !== 'youtube';
  }

  function clearAudioBufferingAndMaybeResume() {
    if (stageState.audioWaitTimer) {
      clearTimeout(stageState.audioWaitTimer);
      stageState.audioWaitTimer = null;
    }
    if (!isSingingAudioTrackActive()) return;
    var s = API.getSnap();
    var cNg = s && s.game ? normGame(s.game) : null;
    if (cNg && cNg.phase === 'singing' && cNg.isPaused && cNg.pausedReason === 'buffering' && cNg.pausedById === API.me().playerId) {
      API.act('resume_track', { onlyIfMyReason: 'buffering' });
    }
  }

  function ensurePersistentAudioEl() {
    if (dsp.audioEl && dsp.audioEl.isConnected) return dsp.audioEl;
    var existing = document.getElementById('karPersistentAudio');
    if (existing) {
      dsp.audioEl = existing;
      return existing;
    }
    var el = document.createElement('audio');
    el.id = 'karPersistentAudio';
    el.crossOrigin = 'anonymous';
    el.setAttribute('playsinline', '');
    el.preload = 'auto';
    el.style.display = 'none';
    el.addEventListener('ended', function () {
      if (stageState.audioWaitTimer) {
        clearTimeout(stageState.audioWaitTimer);
        stageState.audioWaitTimer = null;
      }
      if (previewingTrackId) {
        previewingTrackId = '';
        updateSearchResultsDom();
        syncVinylSpinDom();
      }
    });
    el.addEventListener('pause', function () {
      if (Date.now() < stageState.suppressSyncUntilMs) return;
      if (!isSingingAudioTrackActive() || !stageState.audioStarted || el.ended) return;
      var s = API.getSnap();
      var cNg = s && s.game ? normGame(s.game) : null;
      if (cNg && cNg.phase === 'singing' && !cNg.isPaused) {
        API.act('pause_track', {
          positionSec: Number((el.currentTime || stageState.currentT || 0).toFixed(2)),
          reason: 'user',
        });
      }
    });
    el.addEventListener('play', function () {
      if (Date.now() < stageState.suppressSyncUntilMs) return;
      if (!isSingingAudioTrackActive() || !stageState.audioStarted) return;
      var s = API.getSnap();
      var cNg = s && s.game ? normGame(s.game) : null;
      if (cNg && cNg.phase === 'singing' && cNg.isPaused) {
        API.act('resume_track', {
          positionSec: Number((el.currentTime || stageState.currentT || 0).toFixed(2)),
        });
      }
    });
    el.addEventListener('waiting', function () {
      if (!isSingingAudioTrackActive() || !stageState.audioStarted) return;
      if (stageState.audioWaitTimer) clearTimeout(stageState.audioWaitTimer);
      stageState.audioWaitTimer = setTimeout(function () {
        stageState.audioWaitTimer = null;
        if (!isSingingAudioTrackActive() || !stageState.audioStarted) return;
        if (!dsp.audioEl || dsp.audioEl.ended || dsp.audioEl.readyState >= 3) return;
        var s = API.getSnap();
        var cNg = s && s.game ? normGame(s.game) : null;
        if (cNg && cNg.phase === 'singing' && !cNg.isPaused) {
          API.act('pause_track', {
            positionSec: Number((dsp.audioEl.currentTime || stageState.currentT || 0).toFixed(2)),
            reason: 'buffering',
          });
        }
      }, 1100);
    });
    el.addEventListener('playing', clearAudioBufferingAndMaybeResume);
    el.addEventListener('canplay', clearAudioBufferingAndMaybeResume);
    el.addEventListener('canplaythrough', clearAudioBufferingAndMaybeResume);
    el.addEventListener('error', function () {
      var cur = el.getAttribute('src') || '';
      if (cur.indexOf('/api/games/karaoke/proxy-audio?url=') === 0) {
        var alt = cur.replace('/api/games/karaoke/proxy-audio?url=', '/api/games/karaoke/audio-proxy?url=');
        dsp.currentSrc = alt;
        el.src = alt;
        el.play().catch(function () {});
      } else if (cur.indexOf('/api/games/karaoke/audio-proxy?url=') === 0 && !el.getAttribute('data-fb-tried')) {
        el.setAttribute('data-fb-tried', '1');
        var alt2 = cur.replace('/api/games/karaoke/audio-proxy?url=', '/api/games/karaoke/proxy-audio?url=');
        dsp.currentSrc = alt2;
        el.src = alt2;
        el.play().catch(function () {});
      }
    });
    document.body.appendChild(el);
    dsp.audioEl = el;
    return el;
  }

  function ensureVocalRemoverGraph() {
    var ctx = getAudioCtx();
    var el = ensurePersistentAudioEl();
    if (!ctx || !el) return false;
    if (dsp.graphReady) return true;
    try {
      var src = ctx.createMediaElementSource(el);
      var splitter = ctx.createChannelSplitter(2);
      src.connect(splitter);

      // 1) Side Path (L - R): cancels center-panned lead vocals, keeps stereo instruments crisp
      var sideL = ctx.createGain();
      sideL.gain.value = 0.5;
      var sideR = ctx.createGain();
      sideR.gain.value = -0.5;
      var sideSum = ctx.createGain();
      sideSum.gain.value = 1.0;
      var sideHp = ctx.createBiquadFilter();
      sideHp.type = 'highpass';
      sideHp.frequency.value = 120;
      sideHp.Q.value = 0.707;
      var sideGain = ctx.createGain();
      sideGain.gain.value = 1.0;
      var sideInvR = ctx.createGain();
      sideInvR.gain.value = -1.0;

      splitter.connect(sideL, 0);
      splitter.connect(sideR, 1);
      sideL.connect(sideSum);
      sideR.connect(sideSum);
      sideSum.connect(sideHp);
      sideHp.connect(sideGain);
      sideGain.connect(sideInvR);

      // 2) Mid Bus: 0.5 * (L + R)
      var midL = ctx.createGain();
      midL.gain.value = 0.5;
      var midR = ctx.createGain();
      midR.gain.value = 0.5;
      var midSum = ctx.createGain();
      midSum.gain.value = 1.0;

      splitter.connect(midL, 0);
      splitter.connect(midR, 1);
      midL.connect(midSum);
      midR.connect(midSum);

      // 2a) Sub-Bass Rescue (< 180 Hz LowPass of L + R)
      var subLp = ctx.createBiquadFilter();
      subLp.type = 'lowpass';
      subLp.frequency.value = 180;
      subLp.Q.value = 0.707;
      var subBassGain = ctx.createGain();
      subBassGain.gain.value = 1.0;
      midSum.connect(subLp);
      subLp.connect(subBassGain);

      // 2b) Center Vocal Band (220 Hz - 4500 Hz of L + R)
      var vocHp = ctx.createBiquadFilter();
      vocHp.type = 'highpass';
      vocHp.frequency.value = 220;
      vocHp.Q.value = 0.707;
      var vocLp = ctx.createBiquadFilter();
      vocLp.type = 'lowpass';
      vocLp.frequency.value = 4500;
      vocLp.Q.value = 0.707;
      var centerVocalGain = ctx.createGain();
      centerVocalGain.gain.value = 1.0;
      midSum.connect(vocHp);
      vocHp.connect(vocLp);
      vocLp.connect(centerVocalGain);

      // 2c) Air / Cymbal Shimmer (> 4500 Hz of L + R)
      var airHp = ctx.createBiquadFilter();
      airHp.type = 'highpass';
      airHp.frequency.value = 4500;
      airHp.Q.value = 0.707;
      var airGain = ctx.createGain();
      airGain.gain.value = 1.0;
      midSum.connect(airHp);
      airHp.connect(airGain);

      // Stereo Re-Encoding: Out_L = Mid + Side, Out_R = Mid - Side
      var merger = ctx.createChannelMerger(2);
      subBassGain.connect(merger, 0, 0);
      subBassGain.connect(merger, 0, 1);
      centerVocalGain.connect(merger, 0, 0);
      centerVocalGain.connect(merger, 0, 1);
      airGain.connect(merger, 0, 0);
      airGain.connect(merger, 0, 1);
      sideGain.connect(merger, 0, 0);
      sideInvR.connect(merger, 0, 1);

      var masterGain = ctx.createGain();
      masterGain.gain.value = stageState.trackVolume;

      var compressor = ctx.createDynamicsCompressor();
      compressor.threshold.value = -10;
      compressor.knee.value = 12;
      compressor.ratio.value = 4;
      compressor.attack.value = 0.005;
      compressor.release.value = 0.12;

      var analyser = ctx.createAnalyser();
      analyser.fftSize = 256;
      analyser.smoothingTimeConstant = 0.78;

      merger.connect(masterGain);
      masterGain.connect(compressor);
      compressor.connect(analyser);
      analyser.connect(ctx.destination);

      dsp.mediaSource = src;
      dsp.splitter = splitter;
      dsp.sideGain = sideGain;
      dsp.subBassGain = subBassGain;
      dsp.centerVocalGain = centerVocalGain;
      dsp.airGain = airGain;
      dsp.masterGain = masterGain;
      dsp.musicAnalyser = analyser;
      dsp.freqBins = new Uint8Array(analyser.frequencyBinCount);
      dsp.graphReady = true;
      applyVocalModeDsp(stageState.vocalMode, true);
      return true;
    } catch (err) {
      return false;
    }
  }

  function applyVocalModeDsp(mode, immediate) {
    var clean = mode === 'backing' || mode === 'minus' ? mode : 'plus';
    stageState.vocalMode = clean;
    if (!dsp.graphReady || !dsp.ctx) return;

    var centerVal = 1.0;
    var sideVal = 1.0;
    var subVal = 1.0;
    var airVal = 1.0;
    if (clean === 'backing') {
      centerVal = 0.32;
      sideVal = 1.15;
      subVal = 0.95;
      airVal = 0.78;
    } else if (clean === 'minus') {
      centerVal = 0.0;
      sideVal = 1.35;
      subVal = 0.85;
      airVal = 0.35;
    }

    var now = dsp.ctx.currentTime;
    var tc = immediate ? 0.005 : 0.045;
    dsp.centerVocalGain.gain.setTargetAtTime(centerVal, now, tc);
    dsp.sideGain.gain.setTargetAtTime(sideVal, now, tc);
    dsp.subBassGain.gain.setTargetAtTime(subVal, now, tc);
    dsp.airGain.gain.setTargetAtTime(airVal, now, tc);
  }

  // ── Rutube Official IFrame Player postMessage Bridge ──
  function sendRutubeCmd(type, data) {
    var ifr = document.getElementById('karRutubeIframe');
    if (!ifr || !ifr.contentWindow) return;
    try {
      ifr.contentWindow.postMessage(JSON.stringify({ type: type, data: data || {} }), '*');
    } catch (e) {}
  }

  function computeEffectiveIframeVolume(hasDedicatedMinus) {
    var base = Math.max(0, Math.min(1, stageState.trackVolume));
    if (stageState.vocalMode === 'backing') return base * 0.55;
    if (stageState.vocalMode === 'minus' && !hasDedicatedMinus) return base * 0.45;
    return base;
  }

  function applyRutubeVolume(hasDedicatedMinus) {
    if (!stageState.rtReady) return;
    var snap = API.getSnap();
    var tr = snap && snap.game && snap.game.track ? normTrack(snap.game.track) : null;
    var meta = getTrackMediaMeta(tr);
    var dedicated = hasDedicatedMinus !== undefined ? hasDedicatedMinus : Boolean(meta.rutubeMinusId);
    var v = computeEffectiveIframeVolume(dedicated);
    sendRutubeCmd('player:setVolume', { volume: Number(v.toFixed(3)) });
  }

  function updatePipHintDom() {
    var hintEl = document.getElementById('karPipHint');
    if (!hintEl) return;
    var snap = API.getSnap();
    if (!snap || !snap.game || snap.game.phase !== 'singing') {
      hintEl.classList.add('hidden');
      return;
    }
    var tr = snap.game.track ? normTrack(snap.game.track) : null;
    if (!tr || tr.audioSource !== 'rutube') {
      hintEl.classList.add('hidden');
      return;
    }
    if (stageState.rtReady && stageState.rtAdPlaying) {
      hintEl.textContent = 'Реклама Rutube — старт сразу после';
      hintEl.classList.remove('hidden');
      syncStageCoverVideoDom(true);
    } else if (stageState.rtReady && stageState.audioStarted && !stageState.rtPlaying && stageState.rtLastTime <= 0.05) {
      hintEl.textContent = 'Нажмите «Видео» и Play в плеере, если звук не стартовал сам';
      hintEl.classList.remove('hidden');
      syncStageCoverVideoDom(false);
    } else {
      hintEl.classList.add('hidden');
      syncStageCoverVideoDom(false);
    }
  }

  window.addEventListener('message', function (ev) {
    if (!ev || !ev.origin || ev.origin.indexOf('rutube.ru') === -1) return;
    var msg = null;
    try {
      msg = typeof ev.data === 'string' ? JSON.parse(ev.data) : ev.data;
    } catch (e) {
      return;
    }
    if (!msg || typeof msg.type !== 'string') return;
    var data = msg.data || {};

    if (msg.type === 'player:ready') {
      stageState.rtReady = true;
      var waiters = stageState.rtReadyWaiters ? stageState.rtReadyWaiters.splice(0, stageState.rtReadyWaiters.length) : [];
      for (var wi = 0; wi < waiters.length; wi++) {
        try { waiters[wi](true); } catch (e) {}
      }
      var readySnap = API.getSnap();
      var readyNg = readySnap && readySnap.game ? normGame(readySnap.game) : null;
      if ((readyNg && readyNg.syncStage === 'preparing') || stageState.rtPrebuffering) {
        updatePipHintDom();
        return;
      }
      applyRutubeVolume();
      if (stageState.globalPaused) {
        stageState.suppressSyncUntilMs = Math.max(stageState.suppressSyncUntilMs, Date.now() + 900);
        var pSec = Math.max(0, stageState.pausedAtSec || 0);
        stageState.rtPendingSeekSec = 0;
        if (pSec > 0.2) sendRutubeCmd('player:setCurrentTime', { time: pSec });
        sendRutubeCmd('player:pause', {});
      } else {
        var liveTarget = getLocalExpectedTrackSec();
        var seekSec = Math.max(stageState.rtPendingSeekSec || 0, liveTarget);
        stageState.rtPendingSeekSec = 0;
        if (seekSec > 0.25 && seekSec < Math.max(1, stageState.durationSec - 1)) {
          stageState.rtLastTime = seekSec;
          stageState.rtLastPerf = performance.now();
          sendRutubeCmd('player:setCurrentTime', { time: seekSec });
        }
        if (stageState.audioStarted) {
          stageState.suppressSyncUntilMs = Math.max(stageState.suppressSyncUntilMs, Date.now() + 900);
          sendRutubeCmd('player:play', {});
        }
      }
      updatePipHintDom();
      return;
    }

    if (msg.type === 'player:currentTime') {
      if (stageState.rtPrebuffering) return;
      var tVal = Number(data.time);
      if (isFinite(tVal) && tVal >= 0) {
        stageState.rtLastTime = tVal;
        stageState.rtLastPerf = performance.now();
        if (!stageState.globalPaused && stageState.audioStarted) {
          stageState.rtPlaying = true;
        }
        stageState.rtAdPlaying = false;
        updatePipHintDom();
      }
      return;
    }

    if (msg.type === 'player:durationChange') {
      var dVal = Number(data.duration);
      if (isFinite(dVal) && dVal > 5) {
        stageState.durationSec = dVal;
      }
      return;
    }

    if (msg.type === 'player:changeState') {
      if (stageState.rtPrebuffering) return;
      var st = String(data.state || '').toLowerCase();
      var wasRtPlaying = stageState.rtPlaying;
      stageState.rtPlaying = (st === 'playing');
      if (stageState.rtPlaying) {
        stageState.rtLastPerf = performance.now();
        stageState.rtAdPlaying = false;
      }
      if (Date.now() >= stageState.suppressSyncUntilMs && stageState.audioStarted && !stageState.rtAdPlaying) {
        var rtSnap = API.getSnap();
        var rtNg = rtSnap && rtSnap.game ? normGame(rtSnap.game) : null;
        if (rtNg && rtNg.phase === 'singing' && rtNg.syncStage === 'playing' && rtNg.track && rtNg.track.audioSource === 'rutube') {
          if (st === 'paused' && wasRtPlaying && !rtNg.isPaused) {
            API.act('pause_track', {
              positionSec: Number((stageState.rtLastTime || stageState.currentT || 0).toFixed(2)),
              reason: 'user',
            });
          } else if (st === 'playing' && rtNg.isPaused) {
            API.act('resume_track', {
              positionSec: Number((stageState.rtLastTime || stageState.currentT || 0).toFixed(2)),
            });
          }
        }
      }
      updatePipHintDom();
      return;
    }

    if (msg.type === 'player:adStart') {
      if (stageState.rtPrebuffering) return;
      stageState.rtAdPlaying = true;
      stageState.rtPlaying = false;
      updatePipHintDom();
      var adSnap = API.getSnap();
      var adNg = adSnap && adSnap.game ? normGame(adSnap.game) : null;
      if (adNg && adNg.phase === 'singing' && adNg.syncStage === 'playing' && !adNg.isPaused) {
        API.act('pause_track', {
          positionSec: Number((stageState.rtLastTime || stageState.currentT || 0).toFixed(2)),
          reason: 'ad',
        });
      }
      return;
    }

    if (msg.type === 'player:adEnd') {
      stageState.rtAdPlaying = false;
      stageState.rtLastPerf = performance.now();
      updatePipHintDom();
      var adEndSnap = API.getSnap();
      var adEndNg = adEndSnap && adEndSnap.game ? normGame(adEndSnap.game) : null;
      if (
        adEndNg &&
        adEndNg.phase === 'singing' &&
        adEndNg.isPaused &&
        adEndNg.pausedReason === 'ad' &&
        adEndNg.pausedById === API.me().playerId
      ) {
        API.act('resume_track', { onlyIfMyReason: 'ad' });
      }
    }
  });

  function setTrackMasterVolume(vol) {
    var v = Math.max(0, Math.min(1, Number(vol) || 0));
    stageState.trackVolume = v;
    if (dsp.masterGain && dsp.ctx) {
      dsp.masterGain.gain.setTargetAtTime(v, dsp.ctx.currentTime, 0.03);
    } else if (dsp.audioEl) {
      dsp.audioEl.volume = v;
    }
    if (stageState.ytPlayer && stageState.ytReady) {
      try {
        var curSnapYt = API.getSnap();
        var curTrYt = curSnapYt && curSnapYt.game && curSnapYt.game.track ? normTrack(curSnapYt.game.track) : null;
        var ytMeta = getTrackMediaMeta(curTrYt);
        stageState.ytPlayer.setVolume(Math.round(computeEffectiveIframeVolume(Boolean(ytMeta.youtubeMinusId)) * 100));
      } catch (e) {}
    }
    if (stageState.rtReady) {
      applyRutubeVolume();
    }
  }

  function resolveProxiedAudioUrl(rawUrl) {
    if (!rawUrl || typeof rawUrl !== 'string') return '';
    var trimmed = rawUrl.trim();
    if (!trimmed) return '';
    if (
      trimmed.indexOf('/api/games/karaoke/') === 0 ||
      trimmed.indexOf('blob:') === 0 ||
      trimmed.indexOf('data:') === 0
    ) {
      return trimmed;
    }
    if (trimmed.indexOf('http://') === 0 || trimmed.indexOf('https://') === 0) {
      return '/api/games/karaoke/audio-proxy?url=' + encodeURIComponent(trimmed);
    }
    return trimmed;
  }

  function stopTrackAudio() {
    if (dsp.audioEl) {
      try { dsp.audioEl.pause(); } catch (e) {}
    }
    previewingTrackId = '';
    syncVinylSpinDom();
  }

  // Synthetic WebAudio Crowd Applause + Warm Velvet Studio Chime
  function playApplauseSfx() {
    var ctx = getAudioCtx();
    if (!ctx) return;
    var t0 = ctx.currentTime;

    for (var i = 0; i < 18; i++) {
      var dt = i * 0.065 + Math.random() * 0.04;
      var len = Math.floor(ctx.sampleRate * 0.11);
      var buf = ctx.createBuffer(1, len, ctx.sampleRate);
      var ch = buf.getChannelData(0);
      for (var s = 0; s < len; s++) {
        ch[s] = (Math.random() * 2 - 1) * Math.exp(-s / (ctx.sampleRate * 0.032));
      }
      var ns = ctx.createBufferSource();
      ns.buffer = buf;
      var bp = ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.setValueAtTime(950 + Math.random() * 1400, t0 + dt);
      bp.Q.setValueAtTime(1.4, t0 + dt);
      var g = ctx.createGain();
      var envPeak = (i < 12 ? 0.14 : 0.14 * (1 - (i - 12) / 7));
      g.gain.setValueAtTime(Math.max(0.01, envPeak), t0 + dt);
      g.gain.exponentialRampToValueAtTime(0.001, t0 + dt + 0.11);
      ns.connect(bp);
      bp.connect(g);
      g.connect(ctx.destination);
      ns.start(t0 + dt);
      ns.stop(t0 + dt + 0.12);
    }

    var notes = [523.25, 659.25, 783.99, 987.77, 1174.66];
    notes.forEach(function (freq, idx) {
      var osc = ctx.createOscillator();
      var gn = ctx.createGain();
      osc.type = idx === notes.length - 1 ? 'sine' : 'triangle';
      osc.frequency.setValueAtTime(freq, t0 + idx * 0.065);
      gn.gain.setValueAtTime(0.075, t0 + idx * 0.065);
      gn.gain.exponentialRampToValueAtTime(0.001, t0 + idx * 0.065 + 0.45);
      osc.connect(gn);
      gn.connect(ctx.destination);
      osc.start(t0 + idx * 0.065);
      osc.stop(t0 + idx * 0.065 + 0.48);
    });
  }

  // ── 5. Live Microphone + Real-Time Auto-Tune & 9 Voice FX + WebRTC P2P/TURN + Persistent Binary WSS & NetEQ ──
  var rtc = {
    sse: null,
    sseRoomId: '',
    sseConnectingRoomId: '',
    sseReady: false,
    peerId: '',
    ws: null,
    wsRoomId: '',
    wsReady: false,
    wsRttMs: null,
    wsPingTimer: null,
    wsReconnectTimer: null,
    wsReconnectDelay: 1500,
    wsPongWaiters: [],
    bestClockRttMs: null,
    micEnabled: false,
    micMuted: false,
    reverbOn: false,
    monitorOn: false,
    autoGateOn: false,
    autoGateOpen: true,
    rawMicMode: readStorage('kar_raw_mic', '0') === '1',
    autoplayBlocked: false,
    voiceFx: 'clean',
    manualVoiceFx: 'clean',
    rouletteActive: false,
    atKeyRoot: Math.max(0, Math.min(11, parseInt(readStorage('kar_at_key', '0'), 10) || 0)),
    atScale: readStorage('kar_at_scale', 'minor'),
    atStrength: Number(readStorage('kar_at_str', '0.85')) || 0.85,
    serverProfile: readStorage('kar_voice_srv', 'auto'),
    jitterProfile: readStorage('kar_voice_jit', 'auto'),
    autoSyncComp: readStorage('kar_auto_sync', '1') !== '0',
    beatLeadMs: Math.max(-600, Math.min(600, parseInt(readStorage('kar_beat_lead', '0'), 10) || 0)),
    voiceDrawerOpen: false,
    iceProfiles: [],
    activeRouteLabel: '',
    effectiveRttMs: null,
    lastSentMetaSig: '',
    peerMeta: {},
    rawStream: null,
    outStream: null,
    outDest: null,
    micSetupSeq: 0,
    micSource: null,
    micGateGain: null,
    fxWorkletNode: null,
    fxWorkletUrl: '',
    fxWorkletLoadedCtx: null,
    fxBypassConnected: false,
    fxBandFilter: null,
    fxShaper: null,
    fxComp: null,
    fxFallbackOsc: null,
    fxFallbackModGain: null,
    micConvolver: null,
    micDryGain: null,
    micWetGain: null,
    micMixBus: null,
    micMonitorGain: null,
    micAnalyser: null,
    micTimeBuf: null,
    localLevel: 0,
    peers: {},
    voicePeers: {},
    remoteLevels: {},
    relaySending: false,
    relayProc: null,
    relayWorkletNode: null,
    relayWorkletUrl: '',
    relayWorkletLoadedCtx: null,
    relayConnectedTap: null,
    relayStartSeq: 0,
    relaySilentGain: null,
    relayBuf: [],
    relaySeq: 0,
    relayInFlight: 0,
    relaySilentRun: 0,
    relayAdpcmState: { pred: 0, idx: 0 },
    relayEvalTimer: null,
    relayMasterGain: null,
    relayPlayerNode: null,
    relayPlayerUrl: '',
    relayPlayerLoadedCtx: null,
    relayPlayerLoading: false,
    relayPlayerScript: null,
    relayPlayerPeers: {},
    relayPendingFrames: [],
    relayPlayHeads: {},
    relayPeerState: {},
    relayLastRxAt: {},
    micEnabledAtMs: 0,
    serverRttMs: null,
    statsTimer: null,
  };
  if (['auto', 'ru', 'eu', 'relay', 'wss'].indexOf(rtc.serverProfile) === -1) rtc.serverProfile = 'auto';
  if (['auto', 'ultra', 'balanced', 'stable'].indexOf(rtc.jitterProfile) === -1) rtc.jitterProfile = 'auto';
  if (['minor', 'major', 'chromatic', 'pentatonic'].indexOf(rtc.atScale) === -1) rtc.atScale = 'minor';
  if (rtc.atStrength < 0.4 || rtc.atStrength > 1.0) rtc.atStrength = 0.85;

  // 3-Sample Min-RTT Server Clock Calibration (eliminates network jitter & measures live relay ping)
  function calibrateServerClock() {
    if (clockCalibBusy) return;
    clockCalibBusy = true;
    var samples = [];
    var runSample = function (idx) {
      if (idx >= 3) {
        clockCalibBusy = false;
        if (samples.length) {
          samples.sort(function (a, b) { return a.rtt - b.rtt; });
          var best = samples[0];
          serverClockOffsetMs = best.offset;
          rtc.serverRttMs = Math.max(1, Math.round(best.rtt));
          refreshVoiceUiBadges();
        }
        return;
      }
      var t0 = Date.now();
      fetch('/api/games/karaoke/ping', { cache: 'no-store' })
        .then(function (r) { return r.ok ? r.json() : null; })
        .then(function (data) {
          var t1 = Date.now();
          if (data && typeof data.t === 'number' && isFinite(data.t)) {
            var rtt = Math.max(0, t1 - t0);
            samples.push({ rtt: rtt, offset: data.t - (t0 + rtt / 2) });
          }
          runSample(idx + 1);
        })
        .catch(function () {
          runSample(idx + 1);
        });
    };
    runSample(0);
  }

  // G.711 mu-law 8-bit codec (16 kHz mono = ~16 KB/s) for automatic NAT/firewall voice relay fallback
  function encodeUlawSample(sample) {
    var s = Math.max(-1, Math.min(1, sample));
    var pcm = Math.round(s * 32767);
    var sign = 0;
    if (pcm < 0) {
      sign = 0x80;
      pcm = -pcm;
    }
    if (pcm > 32635) pcm = 32635;
    pcm += 0x84;
    var exp = 7;
    for (var mask = 0x4000; (pcm & mask) === 0 && exp > 0; mask >>= 1) {
      exp--;
    }
    var mantissa = (pcm >> (exp + 3)) & 0x0f;
    return (~(sign | (exp << 4) | mantissa)) & 0xff;
  }

  var ULAW_DECODE_TABLE = (function () {
    var tbl = new Float32Array(256);
    for (var i = 0; i < 256; i++) {
      var u = (~i) & 0xff;
      var sign = u & 0x80;
      var exp = (u >> 4) & 0x07;
      var mantissa = u & 0x0f;
      var mag = ((mantissa << 3) + 0x84) << exp;
      mag -= 0x84;
      tbl[i] = (sign ? -mag : mag) / 32768;
    }
    return tbl;
  })();

  var IMA_ADPCM_INDEX_TABLE = [-1, -1, -1, -1, 2, 4, 6, 8, -1, -1, -1, -1, 2, 4, 6, 8];
  var IMA_ADPCM_STEP_TABLE = [
    7, 8, 9, 10, 11, 12, 13, 14, 16, 17, 19, 21, 23, 25, 28, 31,
    34, 37, 41, 45, 50, 55, 60, 66, 73, 80, 88, 97, 107, 118, 130, 143,
    157, 173, 190, 209, 230, 253, 279, 307, 337, 371, 408, 449, 494, 544, 598, 658,
    724, 796, 876, 963, 1060, 1166, 1282, 1411, 1552, 1707, 1878, 2066, 2272, 2499, 2749, 3024,
    3327, 3660, 4026, 4428, 4871, 5358, 5894, 6484, 7132, 7845, 8630, 9493, 10442, 11487, 12635, 13899,
    15289, 16818, 18500, 20350, 22385, 24623, 27086, 29794, 32767
  ];

  function encodeImaAdpcmFrame(samples, state) {
    var len = samples ? samples.length : 0;
    var nBytes = 4 + ((len + 1) >> 1);
    var out = new Uint8Array(nBytes);
    var pred = state ? (state.pred | 0) : 0;
    var idx = state ? (state.idx | 0) : 0;
    if (pred > 32767) pred = 32767;
    else if (pred < -32768) pred = -32768;
    if (idx < 0) idx = 0;
    else if (idx > 88) idx = 88;
    out[0] = pred & 255;
    out[1] = (pred >> 8) & 255;
    out[2] = idx;
    out[3] = 0;
    for (var i = 0; i < len; i++) {
      var v = samples[i] || 0;
      if (v < -1) v = -1;
      else if (v > 1) v = 1;
      var pcm = Math.round(v * 32767);
      var step = IMA_ADPCM_STEP_TABLE[idx];
      var diff = pcm - pred;
      var sign = 0;
      if (diff < 0) {
        sign = 8;
        diff = -diff;
      }
      var delta = 0;
      var vpdiff = step >> 3;
      if (diff >= step) { delta |= 4; diff -= step; vpdiff += step; }
      step >>= 1;
      if (diff >= step) { delta |= 2; diff -= step; vpdiff += step; }
      step >>= 1;
      if (diff >= step) { delta |= 1; vpdiff += step; }
      if (sign) pred -= vpdiff;
      else pred += vpdiff;
      if (pred > 32767) pred = 32767;
      else if (pred < -32768) pred = -32768;
      delta |= sign;
      idx += IMA_ADPCM_INDEX_TABLE[delta];
      if (idx < 0) idx = 0;
      else if (idx > 88) idx = 88;
      if ((i & 1) === 0) out[4 + (i >> 1)] = delta & 15;
      else out[4 + (i >> 1)] |= (delta & 15) << 4;
    }
    if (state) {
      state.pred = pred;
      state.idx = idx;
    }
    return out;
  }

  function decodeImaAdpcmToFloat32(rawBytes) {
    if (!rawBytes || rawBytes.byteLength < 5) return null;
    var dv = new DataView(rawBytes.buffer, rawBytes.byteOffset, rawBytes.byteLength);
    var pred = dv.getInt16(0, true);
    var idx = rawBytes[2];
    if (idx < 0) idx = 0;
    else if (idx > 88) idx = 88;
    var nibbleBytes = rawBytes.byteLength - 4;
    var out = new Float32Array(nibbleBytes * 2);
    for (var i = 0; i < nibbleBytes; i++) {
      var packed = rawBytes[4 + i];
      var n0 = packed & 15;
      var step0 = IMA_ADPCM_STEP_TABLE[idx];
      var vp0 = step0 >> 3;
      if (n0 & 4) vp0 += step0;
      if (n0 & 2) vp0 += step0 >> 1;
      if (n0 & 1) vp0 += step0 >> 2;
      if (n0 & 8) pred -= vp0;
      else pred += vp0;
      if (pred > 32767) pred = 32767;
      else if (pred < -32768) pred = -32768;
      idx += IMA_ADPCM_INDEX_TABLE[n0];
      if (idx < 0) idx = 0;
      else if (idx > 88) idx = 88;
      out[i * 2] = pred / 32768;

      var n1 = (packed >> 4) & 15;
      var step1 = IMA_ADPCM_STEP_TABLE[idx];
      var vp1 = step1 >> 3;
      if (n1 & 4) vp1 += step1;
      if (n1 & 2) vp1 += step1 >> 1;
      if (n1 & 1) vp1 += step1 >> 2;
      if (n1 & 8) pred -= vp1;
      else pred += vp1;
      if (pred > 32767) pred = 32767;
      else if (pred < -32768) pred = -32768;
      idx += IMA_ADPCM_INDEX_TABLE[n1];
      if (idx < 0) idx = 0;
      else if (idx > 88) idx = 88;
      out[i * 2 + 1] = pred / 32768;
    }
    return out;
  }

  function uint8ToBase64(bytes) {
    var bin = '';
    var chunk = 0x4000;
    for (var i = 0; i < bytes.length; i += chunk) {
      var sub = bytes.subarray(i, Math.min(i + chunk, bytes.length));
      bin += String.fromCharCode.apply(null, sub);
    }
    return window.btoa(bin);
  }

  function base64ToUint8(b64) {
    var bin = window.atob(b64);
    var out = new Uint8Array(bin.length);
    for (var i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
    return out;
  }

  function createHallImpulse(ctx, durSec, decay) {
    var rate = ctx.sampleRate;
    var length = Math.max(1, Math.floor(rate * durSec));
    var impulse = ctx.createBuffer(2, length, rate);
    for (var ch = 0; ch < 2; ch++) {
      var data = impulse.getChannelData(ch);
      var lpState = 0;
      for (var i = 0; i < length; i++) {
        var env = Math.pow(1 - i / length, decay);
        var white = Math.random() * 2 - 1;
        lpState = lpState * 0.65 + white * 0.35;
        data[i] = lpState * env * 0.85;
      }
    }
    return impulse;
  }

  // ── Real-Time Auto-Tune & 9 Voice FX AudioWorkletProcessor (off-main-thread 128-sample DSP) ──
  var KAR_VOICE_FX_WORKLET_CODE =
    'class KarVoiceFxProcessor extends AudioWorkletProcessor{' +
      'constructor(){' +
        'super();' +
        'this.fx="clean";' +
        'this.keyRoot=0;' +
        'this.scale="minor";' +
        'this.retuneStrength=0.85;' +
        'this.scales={minor:[0,2,3,5,7,8,10],major:[0,2,4,5,7,9,11],chromatic:[0,1,2,3,4,5,6,7,8,9,10,11],pentatonic:[0,3,5,7,10]};' +
        'this.detBuf=new Float32Array(2048);this.detIdx=0;this.detCount=0;' +
        'this.dec=new Float32Array(1024);this.normBuf=new Float32Array(512);' +
        'this.ringSize=4096;this.ringMask=4095;this.ring=new Float32Array(4096);this.writeIdx=0;' +
        'this.winSize=1024;this.grainPhase=0;this.curRatio=1.0;this.targetRatio=1.0;' +
        'this.robotPhase=0;this.lfoPhase=0;' +
        'this.combLen=Math.max(48,Math.min(256,Math.round(120*sampleRate/48000)));' +
        'this.combBuf=new Float32Array(this.combLen);this.combIdx=0;' +
        'this.crushHold=Math.max(4,Math.round(6*sampleRate/48000));this.crushCnt=0;this.crushVal=0;' +
        'var self=this;' +
        'this.port.onmessage=function(e){' +
          'var d=e&&e.data;if(!d)return;' +
          'if(typeof d.fx==="string")self.fx=d.fx;' +
          'if(typeof d.keyRoot==="number")self.keyRoot=((Math.round(d.keyRoot)%12)+12)%12;' +
          'if(typeof d.scale==="string")self.scale=d.scale;' +
          'if(typeof d.retuneStrength==="number")self.retuneStrength=Math.max(0,Math.min(1,d.retuneStrength));' +
        '};' +
      '}' +
      'updateAutotuneRatio(){' +
        'var eAll=0;var start=this.detIdx;' +
        'for(var i=0;i<1024;i++){' +
          'var i0=(start+i*2)&2047;var i1=(i0+1)&2047;' +
          'var v=(this.detBuf[i0]+this.detBuf[i1])*0.5;' +
          'this.dec[i]=v;eAll+=v*v;' +
        '}' +
        'var rms=Math.sqrt(eAll/1024);' +
        'if(rms<=0.012){this.targetRatio=this.targetRatio*0.85+0.15;return;}' +
        'var sr2=sampleRate*0.5;' +
        'var minLag=Math.max(8,Math.floor(sr2/720));' +
        'var maxLag=Math.min(500,Math.ceil(sr2/75));' +
        'var W=512;var e0=0;' +
        'for(var j=0;j<W;j+=2){var d0=this.dec[j];e0+=d0*d0;}' +
        'if(e0<1e-7){this.targetRatio=this.targetRatio*0.85+0.15;return;}' +
        'var maxNorm=0;var maxLagIdx=-1;' +
        'for(var lag=minLag;lag<=maxLag;lag++){' +
          'var corr=0;var e1=0;' +
          'for(var k=0;k<W;k+=2){var a=this.dec[k];var b=this.dec[k+lag];corr+=a*b;e1+=b*b;}' +
          'var norm=corr/Math.sqrt(e0*e1+1e-9);' +
          'this.normBuf[lag]=norm;' +
          'if(norm>maxNorm){maxNorm=norm;maxLagIdx=lag;}' +
        '}' +
        'if(maxNorm<=0.55||maxLagIdx<=0){this.targetRatio=this.targetRatio*0.85+0.15;return;}' +
        'var bestLag=maxLagIdx;var thr=maxNorm*0.90;' +
        'for(var l2=minLag+1;l2<maxLag;l2++){' +
          'var nv=this.normBuf[l2];' +
          'if(nv>=thr&&nv>=this.normBuf[l2-1]&&nv>=this.normBuf[l2+1]){bestLag=l2;break;}' +
        '}' +
        'var refLag=bestLag;' +
        'if(bestLag>minLag&&bestLag<maxLag){' +
          'var y0=this.normBuf[bestLag-1];var y1=this.normBuf[bestLag];var y2=this.normBuf[bestLag+1];' +
          'var den=2*(y0-2*y1+y2);' +
          'if(Math.abs(den)>1e-7){var dl=(y0-y2)/den;if(dl<-0.5)dl=-0.5;else if(dl>0.5)dl=0.5;refLag=bestLag+dl;}' +
        '}' +
        'var f0=sr2/refLag;' +
        'if(f0<70||f0>760){this.targetRatio=this.targetRatio*0.85+0.15;return;}' +
        'var midi=69+12*Math.log2(f0/440);' +
        'var sc=this.scales[this.scale]||this.scales.minor;' +
        'var rel=((midi-this.keyRoot)%12+12)%12;' +
        'var bestDiff=0;var bestAbs=99;' +
        'for(var s=0;s<sc.length;s++){' +
          'var note=sc[s];' +
          'var dA=note-rel;var dB=note-12-rel;var dC=note+12-rel;' +
          'if(Math.abs(dA)<bestAbs){bestAbs=Math.abs(dA);bestDiff=dA;}' +
          'if(Math.abs(dB)<bestAbs){bestAbs=Math.abs(dB);bestDiff=dB;}' +
          'if(Math.abs(dC)<bestAbs){bestAbs=Math.abs(dC);bestDiff=dC;}' +
        '}' +
        'var ratio=Math.pow(2,(bestDiff*this.retuneStrength)/12);' +
        'if(ratio<0.72)ratio=0.72;else if(ratio>1.42)ratio=1.42;' +
        'this.targetRatio=ratio;' +
      '}' +
      'shiftSample(x,ratio){' +
        'this.ring[this.writeIdx]=x;' +
        'this.grainPhase+=(1-ratio)/this.winSize;' +
        'if(this.grainPhase>=1||this.grainPhase<0)this.grainPhase-=Math.floor(this.grainPhase);' +
        'var p1=this.grainPhase;' +
        'var p2=p1+0.5;if(p2>=1)p2-=1;' +
        'var pos1=this.writeIdx-(p1*this.winSize+2);' +
        'var pos2=this.writeIdx-(p2*this.winSize+2);' +
        'var f1=Math.floor(pos1);var fr1=pos1-f1;' +
        'var a1=f1&this.ringMask;var b1=(a1+1)&this.ringMask;' +
        'var s1=this.ring[a1]+(this.ring[b1]-this.ring[a1])*fr1;' +
        'var f2=Math.floor(pos2);var fr2=pos2-f2;' +
        'var a2=f2&this.ringMask;var b2=(a2+1)&this.ringMask;' +
        'var s2=this.ring[a2]+(this.ring[b2]-this.ring[a2])*fr2;' +
        'var w1=0.5-0.5*Math.cos(6.283185307179586*p1);' +
        'var w2=1.0-w1;' +
        'this.writeIdx=(this.writeIdx+1)&this.ringMask;' +
        'return s1*w1+s2*w2;' +
      '}' +
      'process(inputs,outputs){' +
        'var inp=inputs&&inputs[0]&&inputs[0][0];' +
        'var out=outputs&&outputs[0]&&outputs[0][0];' +
        'if(!out||!out.length)return true;' +
        'if(!inp||!inp.length){for(var z=0;z<out.length;z++)out[z]=0;return true;}' +
        'var fx=this.fx;var len=out.length;' +
        'if(fx==="autotune"){' +
          'var glide=this.retuneStrength>=0.95?0.22:(this.retuneStrength>=0.75?0.10:0.05);' +
          'var alpha=1-Math.pow(1-glide,1/128);' +
          'for(var i=0;i<len;i++){' +
            'var x=inp[i];' +
            'this.detBuf[this.detIdx]=x;this.detIdx=(this.detIdx+1)&2047;' +
            'this.detCount+=1;if(this.detCount>=256){this.detCount=0;this.updateAutotuneRatio();}' +
            'this.curRatio+=(this.targetRatio-this.curRatio)*alpha;' +
            'out[i]=this.shiftSample(x,this.curRatio);' +
          '}' +
        '}else if(fx==="chipmunk"){' +
          'for(var c=0;c<len;c++){this.curRatio+=(1.48-this.curRatio)*0.02;out[c]=this.shiftSample(inp[c],this.curRatio);}' +
        '}else if(fx==="demon"){' +
          'for(var d=0;d<len;d++){this.curRatio+=(0.67-this.curRatio)*0.02;out[d]=this.shiftSample(inp[d],this.curRatio);}' +
        '}else if(fx==="drunk"){' +
          'var lfoInc=15.079644737231007/sampleRate;' +
          'for(var w=0;w<len;w++){' +
            'this.lfoPhase+=lfoInc;if(this.lfoPhase>=6.283185307179586)this.lfoPhase-=6.283185307179586;' +
            'out[w]=this.shiftSample(inp[w],1.0+0.035*Math.sin(this.lfoPhase));' +
          '}' +
        '}else if(fx==="robot"){' +
          'var rInc=345.57519189487726/sampleRate;' +
          'for(var r=0;r<len;r++){' +
            'var xr=inp[r];' +
            'this.ring[this.writeIdx]=xr;this.writeIdx=(this.writeIdx+1)&this.ringMask;' +
            'this.robotPhase+=rInc;if(this.robotPhase>=6.283185307179586)this.robotPhase-=6.283185307179586;' +
            'var mod=xr*(0.18+0.82*Math.sin(this.robotPhase));' +
            'var cOut=mod+this.combBuf[this.combIdx]*0.52;' +
            'this.combBuf[this.combIdx]=cOut;this.combIdx=(this.combIdx+1)%this.combLen;' +
            'var sc=cOut*1.08;out[r]=sc>1?1:(sc<-1?-1:sc*(1.5-0.5*sc*sc));' +
          '}' +
        '}else if(fx==="bitcrush"){' +
          'for(var b=0;b<len;b++){' +
            'var xb=inp[b];' +
            'this.ring[this.writeIdx]=xb;this.writeIdx=(this.writeIdx+1)&this.ringMask;' +
            'if(this.crushCnt<=0){this.crushVal=Math.round(xb*16)/16;this.crushCnt=this.crushHold;}' +
            'this.crushCnt-=1;out[b]=this.crushVal;' +
          '}' +
        '}else{' +
          'for(var p=0;p<len;p++){' +
            'var xp=inp[p];' +
            'this.ring[this.writeIdx]=xp;this.writeIdx=(this.writeIdx+1)&this.ringMask;' +
            'out[p]=xp;' +
          '}' +
        '}' +
        'return true;' +
      '}' +
    '}' +
    'registerProcessor("kar-voice-fx",KarVoiceFxProcessor);';

  var RADIO_OVERDRIVE_CURVE = (function () {
    var n = 256;
    var curve = new Float32Array(n);
    var k = 18;
    for (var i = 0; i < n; i++) {
      var x = (i * 2) / n - 1;
      curve[i] = ((3 + k) * x * 20 * (Math.PI / 180)) / (Math.PI + k * Math.abs(x));
    }
    return curve;
  })();

  function getActiveOutgoingStream() {
    var needDsp = rtc.reverbOn || rtc.autoGateOn || rtc.voiceFx !== 'clean';
    if (needDsp && rtc.outStream) return rtc.outStream;
    return rtc.rawStream || rtc.outStream || null;
  }

  function getActiveOutgoingTrack() {
    var st = getActiveOutgoingStream();
    if (!st) return null;
    var tracks = st.getAudioTracks();
    for (var i = 0; i < tracks.length; i++) {
      if (tracks[i] && tracks[i].readyState === 'live') return tracks[i];
    }
    return tracks[0] || null;
  }

  function syncOutgoingTrackMode() {
    if (!rtc.micEnabled) return;
    if (rtc.reverbOn || rtc.autoGateOn || rtc.voiceFx !== 'clean') {
      var ctx = getAudioCtx();
      if (ctx && ctx.state === 'suspended') ctx.resume().catch(function () {});
    }
    var activeTrack = getActiveOutgoingTrack();
    if (!activeTrack) return;
    Object.keys(rtc.peers).forEach(function (pid) {
      var entry = rtc.peers[pid];
      if (!entry || !entry.pc || !entry.pc.getTransceivers) return;
      var trs = entry.pc.getTransceivers();
      for (var i = 0; i < trs.length; i++) {
        var tr = trs[i];
        var isAudio = (tr.receiver && tr.receiver.track && tr.receiver.track.kind === 'audio') ||
          (tr.sender && tr.sender.track && tr.sender.track.kind === 'audio');
        if (isAudio && tr.sender && tr.sender.replaceTrack && tr.sender.track !== activeTrack) {
          tr.sender.replaceTrack(activeTrack).then(function () {
            applyLowLatencySenderParams(entry.pc);
          }).catch(function () {});
          break;
        }
      }
    });
  }

  function postVoiceFxWorkletParams() {
    if (!rtc.fxWorkletNode || !rtc.fxWorkletNode.port) return;
    try {
      rtc.fxWorkletNode.port.postMessage({
        fx: rtc.voiceFx,
        keyRoot: rtc.atKeyRoot,
        scale: rtc.atScale,
        retuneStrength: rtc.atStrength,
      });
    } catch (e) {}
  }

  function applyVoiceFxNodes() {
    var ctx = dsp.ctx;
    var fx = rtc.voiceFx || 'clean';
    postVoiceFxWorkletParams();
    if (!ctx) return;
    var now = ctx.currentTime;

    if (rtc.fxBandFilter) {
      try {
        if (fx === 'radio') {
          rtc.fxBandFilter.type = 'bandpass';
          rtc.fxBandFilter.frequency.setTargetAtTime(1350, now, 0.02);
          rtc.fxBandFilter.Q.setTargetAtTime(1.15, now, 0.02);
          rtc.fxBandFilter.gain.setTargetAtTime(0, now, 0.02);
        } else if (fx === 'demon') {
          rtc.fxBandFilter.type = 'lowshelf';
          rtc.fxBandFilter.frequency.setTargetAtTime(240, now, 0.02);
          rtc.fxBandFilter.Q.setTargetAtTime(0.7, now, 0.02);
          rtc.fxBandFilter.gain.setTargetAtTime(6, now, 0.02);
        } else if (fx === 'autotune' || fx === 'concert') {
          rtc.fxBandFilter.type = 'highshelf';
          rtc.fxBandFilter.frequency.setTargetAtTime(3500, now, 0.02);
          rtc.fxBandFilter.Q.setTargetAtTime(0.7, now, 0.02);
          rtc.fxBandFilter.gain.setTargetAtTime(4, now, 0.02);
        } else {
          rtc.fxBandFilter.type = 'allpass';
          rtc.fxBandFilter.frequency.setTargetAtTime(1000, now, 0.02);
          rtc.fxBandFilter.Q.setTargetAtTime(0.707, now, 0.02);
          rtc.fxBandFilter.gain.setTargetAtTime(0, now, 0.02);
        }
      } catch (e) {}
    }

    if (rtc.fxShaper) {
      try {
        rtc.fxShaper.curve = (fx === 'radio' || (!rtc.fxWorkletNode && fx === 'bitcrush')) ? RADIO_OVERDRIVE_CURVE : null;
        rtc.fxShaper.oversample = fx === 'radio' ? '2x' : 'none';
      } catch (e) {}
    }

    if (rtc.fxComp) {
      try {
        rtc.fxComp.threshold.setTargetAtTime(fx === 'radio' ? -24 : (fx === 'clean' ? -6 : -16), now, 0.02);
        rtc.fxComp.ratio.setTargetAtTime(fx === 'radio' ? 8 : (fx === 'clean' ? 1.5 : 3.5), now, 0.02);
      } catch (e) {}
    }

    if (rtc.fxFallbackModGain) {
      try {
        rtc.fxFallbackModGain.gain.setTargetAtTime(!rtc.fxWorkletNode && fx === 'robot' ? 0.65 : 0.0, now, 0.02);
      } catch (e) {}
    }

    updateMicRoutingGains();
    rebindVoiceRelayTap();
  }

  function setVoiceFx(fxId, opts) {
    var preset = findVoiceFxPreset(fxId);
    var cleanId = preset ? preset.id : 'clean';
    var isAuto = Boolean(opts && opts.autoRoulette);
    var isSilent = Boolean(opts && opts.silent);
    var changed = rtc.voiceFx !== cleanId;
    rtc.voiceFx = cleanId;
    if (!isAuto) {
      rtc.manualVoiceFx = cleanId;
      rtc.rouletteActive = false;
    }
    applyVoiceFxNodes();
    syncOutgoingTrackMode();
    if (changed) {
      sendVoiceWsMeta(true);
    }
    refreshVoiceUiBadges();
    if (!isSilent && changed) {
      API.toast(cleanId === 'clean' ? 'Эффект голоса: Чистый' : ('Эффект голоса: ' + preset.label));
    }
  }

  function setAutotuneParams(patch) {
    if (!patch) return;
    if (typeof patch.keyRoot === 'number' && isFinite(patch.keyRoot)) {
      rtc.atKeyRoot = ((Math.round(patch.keyRoot) % 12) + 12) % 12;
      writeStorage('kar_at_key', rtc.atKeyRoot);
    }
    if (typeof patch.scale === 'string' && ['minor', 'major', 'chromatic', 'pentatonic'].indexOf(patch.scale) !== -1) {
      rtc.atScale = patch.scale;
      writeStorage('kar_at_scale', rtc.atScale);
    }
    if (typeof patch.retuneStrength === 'number' && isFinite(patch.retuneStrength)) {
      rtc.atStrength = Math.max(0.4, Math.min(1.0, patch.retuneStrength));
      writeStorage('kar_at_str', rtc.atStrength);
    }
    postVoiceFxWorkletParams();
    refreshVoiceUiBadges();
  }

  function restoreManualVoiceFxIfRoulette() {
    if (!rtc.rouletteActive) return;
    rtc.rouletteActive = false;
    var target = rtc.manualVoiceFx || 'clean';
    if (rtc.voiceFx !== target) {
      setVoiceFx(target, { silent: true });
    } else {
      refreshVoiceUiBadges();
    }
  }

  function updateMicRoutingGains() {
    var ctx = dsp.ctx;
    var gateOpen = rtc.micEnabled && !rtc.micMuted && (!rtc.autoGateOn || rtc.autoGateOpen);
    if (ctx && rtc.micGateGain) {
      var now = ctx.currentTime;
      rtc.micGateGain.gain.setTargetAtTime(gateOpen ? 1.0 : 0.0, now, 0.025);
      if (rtc.micWetGain) {
        var wetLevel = rtc.voiceFx === 'concert' ? 0.52 : (rtc.reverbOn ? 0.38 : 0.0);
        rtc.micWetGain.gain.setTargetAtTime(wetLevel, now, 0.04);
      }
      if (rtc.micMonitorGain) {
        rtc.micMonitorGain.gain.setTargetAtTime(rtc.monitorOn && gateOpen ? 0.42 : 0.0, now, 0.04);
      }
    }
    if (rtc.rawStream) {
      rtc.rawStream.getAudioTracks().forEach(function (t) {
        t.enabled = rtc.micEnabled && !rtc.micMuted;
      });
    }
  }

  function teardownLocalMicDsp() {
    rtc.micSetupSeq += 1;
    stopVoiceRelaySender();
    try { if (rtc.micSource) rtc.micSource.disconnect(); } catch (e) {}
    try { if (rtc.micGateGain) rtc.micGateGain.disconnect(); } catch (e) {}
    try { if (rtc.fxWorkletNode) rtc.fxWorkletNode.disconnect(); } catch (e) {}
    try { if (rtc.fxFallbackOsc) { rtc.fxFallbackOsc.stop(); rtc.fxFallbackOsc.disconnect(); } } catch (e) {}
    try { if (rtc.fxFallbackModGain) rtc.fxFallbackModGain.disconnect(); } catch (e) {}
    try { if (rtc.fxBandFilter) rtc.fxBandFilter.disconnect(); } catch (e) {}
    try { if (rtc.fxShaper) rtc.fxShaper.disconnect(); } catch (e) {}
    try { if (rtc.fxComp) rtc.fxComp.disconnect(); } catch (e) {}
    try { if (rtc.micConvolver) rtc.micConvolver.disconnect(); } catch (e) {}
    try { if (rtc.micDryGain) rtc.micDryGain.disconnect(); } catch (e) {}
    try { if (rtc.micWetGain) rtc.micWetGain.disconnect(); } catch (e) {}
    try { if (rtc.micMixBus) rtc.micMixBus.disconnect(); } catch (e) {}
    try { if (rtc.micMonitorGain) rtc.micMonitorGain.disconnect(); } catch (e) {}
    rtc.outStream = null;
    rtc.outDest = null;
    rtc.micSource = null;
    rtc.micGateGain = null;
    rtc.fxWorkletNode = null;
    rtc.fxBypassConnected = false;
    rtc.fxFallbackOsc = null;
    rtc.fxFallbackModGain = null;
    rtc.fxBandFilter = null;
    rtc.fxShaper = null;
    rtc.fxComp = null;
    rtc.micConvolver = null;
    rtc.micDryGain = null;
    rtc.micWetGain = null;
    rtc.micMixBus = null;
    rtc.micMonitorGain = null;
    rtc.micAnalyser = null;
    rtc.micTimeBuf = null;
  }

  function setupLocalMicDsp(stream) {
    teardownLocalMicDsp();
    var mySetupSeq = rtc.micSetupSeq;
    var ctx = getAudioCtx();
    if (!ctx) {
      rtc.outStream = stream;
      return;
    }
    if (ctx.state === 'suspended') {
      ctx.resume().catch(function () {});
    }
    try {
      var micSrc = ctx.createMediaStreamSource(stream);
      var gateGain = ctx.createGain();
      gateGain.gain.value = 1.0;

      var analyser = ctx.createAnalyser();
      analyser.fftSize = 1024;
      analyser.smoothingTimeConstant = 0.6;

      var fxBandFilter = ctx.createBiquadFilter();
      fxBandFilter.type = 'allpass';
      fxBandFilter.frequency.value = 1000;
      fxBandFilter.Q.value = 0.707;

      var fxShaper = ctx.createWaveShaper();
      fxShaper.curve = null;
      fxShaper.oversample = 'none';

      var fxComp = ctx.createDynamicsCompressor();
      fxComp.threshold.value = -18;
      fxComp.knee.value = 12;
      fxComp.ratio.value = 4;
      fxComp.attack.value = 0.005;
      fxComp.release.value = 0.12;

      var dryGain = ctx.createGain();
      dryGain.gain.value = 1.0;

      var convolver = ctx.createConvolver();
      convolver.buffer = createHallImpulse(ctx, 1.55, 2.4);

      var wetGain = ctx.createGain();
      wetGain.gain.value = rtc.voiceFx === 'concert' ? 0.52 : (rtc.reverbOn ? 0.38 : 0.0);

      var mixBus = ctx.createGain();
      mixBus.gain.value = 1.0;

      var monGain = ctx.createGain();
      monGain.gain.value = rtc.monitorOn ? 0.42 : 0.0;

      // Fallback ring-modulator gain on fxBandFilter input when AudioWorklet is unavailable
      var fallbackGain = ctx.createGain();
      fallbackGain.gain.value = 1.0;

      micSrc.connect(gateGain);
      gateGain.connect(analyser);
      // Initial zero-gap bypass wire while AudioWorklet mounts asynchronously
      gateGain.connect(fallbackGain);
      fallbackGain.connect(fxBandFilter);
      fxBandFilter.connect(fxShaper);
      fxShaper.connect(fxComp);
      fxComp.connect(dryGain);
      fxComp.connect(convolver);
      convolver.connect(wetGain);
      dryGain.connect(mixBus);
      wetGain.connect(mixBus);
      mixBus.connect(monGain);
      monGain.connect(ctx.destination);

      if (typeof ctx.createMediaStreamDestination === 'function') {
        var dest = ctx.createMediaStreamDestination();
        mixBus.connect(dest);
        rtc.outDest = dest;
        rtc.outStream = dest.stream;
      } else {
        rtc.outStream = stream;
      }

      rtc.micSource = micSrc;
      rtc.micGateGain = gateGain;
      rtc.fxBypassConnected = true;
      rtc.fxBandFilter = fxBandFilter;
      rtc.fxShaper = fxShaper;
      rtc.fxComp = fxComp;
      rtc.micConvolver = convolver;
      rtc.micDryGain = dryGain;
      rtc.micWetGain = wetGain;
      rtc.micMixBus = mixBus;
      rtc.micMonitorGain = monGain;
      rtc.micAnalyser = analyser;
      rtc.micTimeBuf = new Float32Array(analyser.fftSize);

      var enableFallbackModulator = function () {
        if (mySetupSeq !== rtc.micSetupSeq || rtc.fxWorkletNode) return;
        try {
          var osc = ctx.createOscillator();
          osc.type = 'sine';
          osc.frequency.value = 55;
          var modG = ctx.createGain();
          modG.gain.value = rtc.voiceFx === 'robot' ? 0.65 : 0.0;
          osc.connect(modG);
          modG.connect(fallbackGain.gain);
          osc.start();
          rtc.fxFallbackOsc = osc;
          rtc.fxFallbackModGain = modG;
        } catch (e) {}
        applyVoiceFxNodes();
      };

      var canWorklet = Boolean(
        ctx.audioWorklet &&
        typeof ctx.audioWorklet.addModule === 'function' &&
        typeof window.AudioWorkletNode === 'function' &&
        typeof window.Blob === 'function' &&
        typeof URL !== 'undefined' &&
        typeof URL.createObjectURL === 'function'
      );

      var mountFxWorklet = function () {
        if (mySetupSeq !== rtc.micSetupSeq || !rtc.micGateGain || !rtc.fxBandFilter) return;
        try {
          var fxNode = new window.AudioWorkletNode(ctx, 'kar-voice-fx', {
            numberOfInputs: 1,
            numberOfOutputs: 1,
            outputChannelCount: [1],
          });
          rtc.micGateGain.connect(fxNode);
          fxNode.connect(rtc.fxBandFilter);
          if (rtc.fxBypassConnected) {
            try { rtc.micGateGain.disconnect(fallbackGain); } catch (e) {}
            try { fallbackGain.disconnect(); } catch (e) {}
            rtc.fxBypassConnected = false;
          }
          rtc.fxWorkletNode = fxNode;
          applyVoiceFxNodes();
        } catch (e) {
          enableFallbackModulator();
        }
      };

      if (canWorklet) {
        if (rtc.fxWorkletLoadedCtx === ctx) {
          mountFxWorklet();
        } else {
          try {
            if (!rtc.fxWorkletUrl) {
              var fxBlob = new window.Blob([KAR_VOICE_FX_WORKLET_CODE], { type: 'application/javascript' });
              rtc.fxWorkletUrl = URL.createObjectURL(fxBlob);
            }
            ctx.audioWorklet.addModule(rtc.fxWorkletUrl).then(function () {
              rtc.fxWorkletLoadedCtx = ctx;
              mountFxWorklet();
            }).catch(function () {
              enableFallbackModulator();
            });
          } catch (e) {
            enableFallbackModulator();
          }
        }
      } else {
        enableFallbackModulator();
      }

      applyVoiceFxNodes();
      updateMicRoutingGains();
    } catch (e) {
      rtc.outStream = stream;
    }
  }

  // ── Ultra-Low-Latency 10ms 24kHz 4-bit IMA-ADPCM Binary Voice Relay + Instant-Drain Ring-Buffer Player ──
  // 124B/10ms frames (96 kbps, 4x smaller than PCM16), real 2-pole Butterworth anti-aliasing, immediate 20ms start, 3-tier excess drain!
  var KAR_ULAW_WORKLET_CODE =
    'class KarUlawRelayProcessor extends AudioWorkletProcessor{' +
      'constructor(){' +
        'super();' +
        'this.mode="adpcm";' +
        'this.targetSr=24000;' +
        'this.chunkSize=240;' +
        'this.ratio=sampleRate/24000;' +
        'this.phase=0;' +
        'this.buf=new Float32Array(1024);' +
        'this.pos=0;' +
        'this.silentRun=0;' +
        'this.adpcmPred=0;this.adpcmIdx=0;' +
        'this.imaIndex=[-1,-1,-1,-1,2,4,6,8,-1,-1,-1,-1,2,4,6,8];' +
        'this.imaStep=[7,8,9,10,11,12,13,14,16,17,19,21,23,25,28,31,34,37,41,45,50,55,60,66,73,80,88,97,107,118,130,143,157,173,190,209,230,253,279,307,337,371,408,449,494,544,598,658,724,796,876,963,1060,1166,1282,1411,1552,1707,1878,2066,2272,2499,2749,3024,3327,3660,4026,4428,4871,5358,5894,6484,7132,7845,8630,9493,10442,11487,12635,13899,15289,16818,18500,20350,22385,24623,27086,29794,32767];' +
        'this.b0=1;this.b1=0;this.b2=0;this.a1=0;this.a2=0;' +
        'this.x1=0;this.x2=0;this.y1=0;this.y2=0;' +
        'this.updateFilter(9200);' +
        'var self=this;' +
        'this.port.onmessage=function(e){' +
          'var d=e&&e.data;if(!d)return;' +
          'if(d.mode==="adpcm"||d.mode==="pcm16"||d.mode==="ulaw"){' +
            'if(self.mode!==d.mode){self.adpcmPred=0;self.adpcmIdx=0;}' +
            'self.mode=d.mode;' +
            'self.targetSr=d.mode==="ulaw"?16000:24000;' +
            'self.ratio=sampleRate/self.targetSr;' +
            'self.updateFilter(d.mode==="ulaw"?6800:9200);' +
          '}' +
          'if(typeof d.chunkSamples==="number"){' +
            'self.chunkSize=Math.max(120,Math.min(960,Math.round(d.chunkSamples)));' +
          '}' +
        '};' +
      '}' +
      'updateFilter(fc){' +
        'var f=Math.min(fc,sampleRate*0.44);' +
        'var K=Math.tan(Math.PI*f/sampleRate);' +
        'var norm=1/(1+Math.SQRT2*K+K*K);' +
        'this.b0=K*K*norm;this.b1=2*this.b0;this.b2=this.b0;' +
        'this.a1=2*(K*K-1)*norm;this.a2=(1-Math.SQRT2*K+K*K)*norm;' +
      '}' +
      'process(inputs){' +
        'var ch=inputs&&inputs[0]&&inputs[0][0];' +
        'if(!ch||!ch.length)return true;' +
        'var len=ch.length;' +
        'var flt=new Float32Array(len);' +
        'var b0=this.b0,b1=this.b1,b2=this.b2,a1=this.a1,a2=this.a2;' +
        'var x1=this.x1,x2=this.x2,y1=this.y1,y2=this.y2;' +
        'for(var k=0;k<len;k++){' +
          'var x0=ch[k]||0;' +
          'var y0=b0*x0+b1*x1+b2*x2-a1*y1-a2*y2;' +
          'x2=x1;x1=x0;y2=y1;y1=y0;' +
          'flt[k]=y0;' +
        '}' +
        'this.x1=x1;this.x2=x2;this.y1=y1;this.y2=y2;' +
        'while(this.phase<len){' +
          'var i0=Math.floor(this.phase);' +
          'var f=this.phase-i0;' +
          'var s0=flt[i0]||0;' +
          'var s1=flt[i0+1<len?i0+1:len-1]||s0;' +
          'this.buf[this.pos++]=s0+(s1-s0)*f;' +
          'this.phase+=this.ratio;' +
          'if(this.pos>=this.chunkSize){' +
            'var csz=this.pos;' +
            'var sumSq=0;' +
            'for(var q=0;q<csz;q++){var vq=this.buf[q];sumSq+=vq*vq;}' +
            'var rms=Math.sqrt(sumSq/csz);' +
            'this.pos=0;' +
            'var maxSilent=this.mode==="adpcm"?150:(this.mode==="pcm16"?75:25);' +
            'if(rms<0.0014){' +
              'this.silentRun+=1;' +
              'if(this.silentRun>maxSilent){this.adpcmPred=0;this.adpcmIdx=0;continue;}' +
            '}else{' +
              'this.silentRun=0;' +
            '}' +
            'if(this.mode==="adpcm"){' +
              'var nBytes=4+((csz+1)>>1);' +
              'var outA=new Uint8Array(nBytes);' +
              'var pred=this.adpcmPred|0;' +
              'var idx=this.adpcmIdx|0;' +
              'if(pred>32767)pred=32767;else if(pred<-32768)pred=-32768;' +
              'if(idx<0)idx=0;else if(idx>88)idx=88;' +
              'outA[0]=pred&255;outA[1]=(pred>>8)&255;outA[2]=idx;outA[3]=0;' +
              'var sTbl=this.imaStep,iTbl=this.imaIndex;' +
              'for(var a=0;a<csz;a++){' +
                'var va=this.buf[a];if(va<-1)va=-1;else if(va>1)va=1;' +
                'var pcma=Math.round(va*32767);' +
                'var step=sTbl[idx];' +
                'var diff=pcma-pred;var sg=0;' +
                'if(diff<0){sg=8;diff=-diff;}' +
                'var dl=0;var vp=step>>3;' +
                'if(diff>=step){dl|=4;diff-=step;vp+=step;}' +
                'step>>=1;' +
                'if(diff>=step){dl|=2;diff-=step;vp+=step;}' +
                'step>>=1;' +
                'if(diff>=step){dl|=1;vp+=step;}' +
                'if(sg)pred-=vp;else pred+=vp;' +
                'if(pred>32767)pred=32767;else if(pred<-32768)pred=-32768;' +
                'dl|=sg;idx+=iTbl[dl];' +
                'if(idx<0)idx=0;else if(idx>88)idx=88;' +
                'if((a&1)===0)outA[4+(a>>1)]=dl&15;' +
                'else outA[4+(a>>1)]|=(dl&15)<<4;' +
              '}' +
              'this.adpcmPred=pred;this.adpcmIdx=idx;' +
              'this.port.postMessage({mode:"adpcm",sr:this.targetSr,buf:outA.buffer},[outA.buffer]);' +
            '}else if(this.mode==="pcm16"){' +
              'var out16=new Int16Array(csz);' +
              'for(var i=0;i<csz;i++){' +
                'var v=this.buf[i];' +
                'if(v<-1)v=-1;else if(v>1)v=1;' +
                'out16[i]=Math.round(v*32767);' +
              '}' +
              'this.port.postMessage({mode:"pcm16",sr:this.targetSr,buf:out16.buffer},[out16.buffer]);' +
            '}else{' +
              'var out8=new Uint8Array(csz);' +
              'for(var j=0;j<csz;j++){' +
                'var vj=this.buf[j];' +
                'var s=vj<-1?-1:(vj>1?1:vj);' +
                'var pcm=Math.round(s*32767);var sign=0;' +
                'if(pcm<0){sign=128;pcm=-pcm;}' +
                'if(pcm>32635)pcm=32635;' +
                'pcm+=132;var exp=7;' +
                'for(var mask=16384;(pcm&mask)===0&&exp>0;mask>>=1){exp--;}' +
                'var mant=(pcm>>(exp+3))&15;' +
                'out8[j]=(~(sign|(exp<<4)|mant))&255;' +
              '}' +
              'this.port.postMessage({mode:"ulaw",sr:this.targetSr,buf:out8.buffer},[out8.buffer]);' +
            '}' +
          '}' +
        '}' +
        'this.phase-=len;' +
        'return true;' +
      '}' +
    '}' +
    'registerProcessor("kar-ulaw-relay",KarUlawRelayProcessor);';

  var KAR_RELAY_PLAYER_WORKLET_CODE =
    'class KarRelayPlayerProcessor extends AudioWorkletProcessor{' +
      'constructor(){' +
        'super();' +
        'this.peers=Object.create(null);' +
        'var self=this;' +
        'this.port.onmessage=function(e){' +
          'var d=e&&e.data;if(!d)return;' +
          'if(d.cmd==="clear"){' +
            'if(d.peerId&&self.peers[d.peerId])delete self.peers[d.peerId];' +
            'else if(!d.peerId)self.peers=Object.create(null);' +
            'return;' +
          '}' +
          'if(d.cmd==="push"&&d.peerId&&d.samples){' +
            'var pid=d.peerId;' +
            'var arr=new Float32Array(d.samples);' +
            'var sr=Math.max(8000,Math.min(48000,d.sr||24000));' +
            'var targetMs=Math.max(16,Math.min(220,d.targetMs||32));' +
            'var p=self.peers[pid];' +
            'if(!p){' +
              'p={ring:new Float32Array(32768),w:0,r:0,frac:0,srcSr:sr,targetSamples:Math.round((targetMs/1000)*sr),playing:false,fadeGain:0,lastSample:0,idleBlocks:0};' +
              'self.peers[pid]=p;' +
            '}' +
            'p.srcSr=sr;' +
            'p.targetSamples=Math.max(Math.round(sr*0.016),Math.min(Math.round(sr*0.24),Math.round((targetMs/1000)*sr)));' +
            'p.idleBlocks=0;' +
            'var maxKeep=p.targetSamples+Math.round(sr*0.095);' +
            'if(p.w-p.r>maxKeep){p.r=p.w-p.targetSamples;p.frac=0;}' +
            'for(var i=0;i<arr.length;i++){' +
              'p.ring[p.w&32767]=arr[i];' +
              'p.w+=1;' +
            '}' +
            'if(p.w-p.r>maxKeep){p.r=p.w-p.targetSamples;p.frac=0;}' +
            'if(p.w-p.r>30000){p.r=p.w-p.targetSamples;p.frac=0;}' +
          '}' +
        '};' +
      '}' +
      'process(inputs,outputs){' +
        'var out=outputs&&outputs[0]&&outputs[0][0];' +
        'if(!out)return true;' +
        'var n=out.length;' +
        'for(var z=0;z<n;z++)out[z]=0;' +
        'var fadeInc=1/Math.max(1,Math.round(sampleRate*0.006));' +
        'var keys=Object.keys(this.peers);' +
        'for(var k=0;k<keys.length;k++){' +
          'var pid=keys[k];var p=this.peers[pid];if(!p)continue;' +
          'var avail=p.w-p.r;' +
          'if(!p.playing){' +
            'var startSamples=Math.min(p.targetSamples,Math.round(p.srcSr*0.020));' +
            'if(avail>=startSamples){p.playing=true;p.fadeGain=0;}' +
            'else{' +
              'if(Math.abs(p.lastSample)>0.0001){' +
                'for(var d0=0;d0<n;d0++){p.lastSample*=0.955;out[d0]+=p.lastSample;}' +
              '}else{p.idleBlocks+=1;if(p.idleBlocks>1200)delete this.peers[pid];}' +
              'continue;' +
            '}' +
          '}' +
          'var baseStep=p.srcSr/sampleRate;' +
          'var step=baseStep;' +
          'if(avail>p.targetSamples+p.srcSr*0.060)step=baseStep*1.065;' +
          'else if(avail>p.targetSamples+p.srcSr*0.024)step=baseStep*1.028;' +
          'else if(avail<p.targetSamples*0.35)step=baseStep*0.992;' +
          'for(var i=0;i<n;i++){' +
            'if(p.r+2<p.w){' +
              'var s0=p.ring[p.r&32767];' +
              'var s1=p.ring[(p.r+1)&32767];' +
              'var val=s0+(s1-s0)*p.frac;' +
              'if(p.fadeGain<1){p.fadeGain=Math.min(1,p.fadeGain+fadeInc);val*=p.fadeGain;}' +
              'p.lastSample=val;' +
              'out[i]+=val;' +
              'p.frac+=step;' +
              'var adv=Math.floor(p.frac);' +
              'if(adv>0){p.r+=adv;p.frac-=adv;}' +
            '}else{' +
              'p.lastSample*=0.955;' +
              'out[i]+=p.lastSample;' +
              'if(Math.abs(p.lastSample)<0.0002){p.lastSample=0;p.playing=false;}' +
            '}' +
          '}' +
        '}' +
        'for(var m=0;m<n;m++){' +
          'var v=out[m];' +
          'if(v>0.96)out[m]=0.96+(v-0.96)*0.15;' +
          'else if(v<-0.96)out[m]=-0.96+(v+0.96)*0.15;' +
          'if(out[m]>0.995)out[m]=0.995;else if(out[m]<-0.995)out[m]=-0.995;' +
        '}' +
        'return true;' +
      '}' +
    '}' +
    'registerProcessor("kar-relay-player",KarRelayPlayerProcessor);';

  function utf8Encode(str) {
    var s = String(str || '');
    if (typeof window.TextEncoder === 'function') {
      return new window.TextEncoder().encode(s);
    }
    var enc = unescape(encodeURIComponent(s));
    var out = new Uint8Array(enc.length);
    for (var i = 0; i < enc.length; i++) out[i] = enc.charCodeAt(i);
    return out;
  }

  function utf8Decode(bytes) {
    if (!bytes || !bytes.length) return '';
    if (typeof window.TextDecoder === 'function') {
      try { return new window.TextDecoder('utf-8').decode(bytes); } catch (e) {}
    }
    var bin = '';
    for (var i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes[i]);
    try { return decodeURIComponent(escape(bin)); } catch (e2) { return bin; }
  }

  function getRelayTapNode() {
    var needFx = rtc.reverbOn || rtc.autoGateOn || rtc.voiceFx !== 'clean';
    return needFx ? (rtc.micMixBus || rtc.micGateGain) : (rtc.micGateGain || rtc.micMixBus);
  }

  function rebindVoiceRelayTap() {
    var sink = rtc.relayWorkletNode || rtc.relayProc;
    if (!sink || !rtc.relaySending) return;
    var desired = getRelayTapNode();
    if (!desired || desired === rtc.relayConnectedTap) return;
    try { if (rtc.relayConnectedTap) rtc.relayConnectedTap.disconnect(sink); } catch (e) {}
    try {
      desired.connect(sink);
      rtc.relayConnectedTap = desired;
    } catch (e2) {}
  }

  function syncRelayWorkletChunkSize() {
    if (!rtc.relayWorkletNode || !rtc.relayWorkletNode.port) return;
    try {
      if (rtc.wsReady) {
        rtc.relayWorkletNode.port.postMessage({ mode: 'adpcm', chunkSamples: 240 });
      } else {
        rtc.relayWorkletNode.port.postMessage({ mode: 'ulaw', chunkSamples: 960 });
      }
    } catch (e) {}
  }

  function getEffectiveRttMs() {
    if (rtc.serverProfile === 'wss') {
      return rtc.wsRttMs !== null ? rtc.wsRttMs : rtc.serverRttMs;
    }
    var maxPeerRtt = null;
    Object.keys(rtc.peers).forEach(function (pid) {
      var p = rtc.peers[pid];
      if (p && p.p2pConnected && typeof p.rttMs === 'number' && isFinite(p.rttMs)) {
        if (maxPeerRtt === null || p.rttMs > maxPeerRtt) maxPeerRtt = p.rttMs;
      }
    });
    if (maxPeerRtt !== null) return maxPeerRtt;
    if (rtc.wsRttMs !== null) return rtc.wsRttMs;
    return rtc.serverRttMs;
  }

  function computeActiveRouteInfo() {
    var meId = API.me().playerId;
    var otherIds = Object.keys(rtc.voicePeers).filter(function (pid) { return pid && pid !== meId; });
    var p2pCount = 0;
    var turnCount = 0;
    var maxP2pRtt = null;
    for (var i = 0; i < otherIds.length; i++) {
      var p = rtc.peers[otherIds[i]];
      if (p && p.p2pConnected) {
        p2pCount += 1;
        if (p.routeType === 'TURN') turnCount += 1;
        if (typeof p.rttMs === 'number' && isFinite(p.rttMs)) {
          if (maxP2pRtt === null || p.rttMs > maxP2pRtt) maxP2pRtt = p.rttMs;
        }
      }
    }
    var nowMs = Date.now();
    var relayRxActive = false;
    Object.keys(rtc.relayLastRxAt).forEach(function (pid) {
      if (nowMs - rtc.relayLastRxAt[pid] < 4000) relayRxActive = true;
    });
    var rtt = getEffectiveRttMs();
    var route = '';
    if (rtc.serverProfile === 'wss') {
      route = rtc.wsReady ? 'WSS' : 'HTTP';
      rtt = rtc.wsRttMs !== null ? rtc.wsRttMs : rtc.serverRttMs;
    } else if (otherIds.length > 0 && p2pCount === otherIds.length) {
      route = turnCount > 0 ? 'TURN' : 'P2P';
      rtt = maxP2pRtt !== null ? maxP2pRtt : rtt;
    } else if (rtc.relaySending || relayRxActive) {
      route = rtc.wsReady ? 'WSS' : 'HTTP';
      rtt = rtc.wsRttMs !== null ? rtc.wsRttMs : rtc.serverRttMs;
    } else if (p2pCount > 0) {
      route = turnCount > 0 ? 'TURN' : 'P2P';
      rtt = maxP2pRtt !== null ? maxP2pRtt : rtt;
    } else if (rtc.wsReady) {
      route = 'WSS';
      rtt = rtc.wsRttMs !== null ? rtc.wsRttMs : rtc.serverRttMs;
    } else {
      route = otherIds.length ? 'ICE' : '';
    }
    rtc.activeRouteLabel = route;
    rtc.effectiveRttMs = rtt;
    return {
      route: route,
      rttMs: rtt,
      otherCount: otherIds.length,
      p2pCount: p2pCount,
      turnCount: turnCount,
      relayRxActive: relayRxActive,
    };
  }

  function sendVoiceWsPing() {
    if (!rtc.wsReady || !rtc.ws || rtc.ws.readyState !== 1) return;
    try {
      var buf = new ArrayBuffer(9);
      var view = new DataView(buf);
      view.setUint8(0, 0x02);
      view.setFloat64(1, Date.now(), false);
      rtc.ws.send(buf);
    } catch (e) {}
  }

  function sendVoiceWsMeta(force) {
    if (!rtc.wsReady || !rtc.ws || rtc.ws.readyState !== 1) return;
    var info = computeActiveRouteInfo();
    var metaObj = {
      fx: rtc.voiceFx || 'clean',
      route: info.route || 'WSS',
      rttMs: info.rttMs !== null ? info.rttMs : undefined,
    };
    var sig = metaObj.fx + '|' + metaObj.route + '|' + (metaObj.rttMs != null ? Math.round(metaObj.rttMs / 10) : '');
    if (!force && sig === rtc.lastSentMetaSig) return;
    rtc.lastSentMetaSig = sig;
    try {
      var jsonBytes = utf8Encode(JSON.stringify(metaObj));
      var packet = new Uint8Array(1 + jsonBytes.length);
      packet[0] = 0x04;
      packet.set(jsonBytes, 1);
      rtc.ws.send(packet.buffer);
    } catch (e) {}
  }

  function disconnectVoiceWs() {
    if (rtc.wsPingTimer) {
      clearInterval(rtc.wsPingTimer);
      rtc.wsPingTimer = null;
    }
    if (rtc.wsReconnectTimer) {
      clearTimeout(rtc.wsReconnectTimer);
      rtc.wsReconnectTimer = null;
    }
    rtc.wsReady = false;
    if (rtc.ws) {
      var old = rtc.ws;
      rtc.ws = null;
      try { old.onopen = null; old.onmessage = null; old.onerror = null; old.onclose = null; old.close(); } catch (e) {}
    }
  }

  function scheduleVoiceWsReconnect() {
    if (rtc.wsReconnectTimer) return;
    var delay = rtc.wsReconnectDelay || 1500;
    rtc.wsReconnectDelay = Math.min(4000, Math.round(delay * 1.6));
    rtc.wsReconnectTimer = setTimeout(function () {
      rtc.wsReconnectTimer = null;
      connectVoiceWs(false);
    }, delay);
  }

  function connectVoiceWs(forceReset) {
    var roomId = API.boot && API.boot.roomId;
    var meId = API.me().playerId;
    if (!roomId || !meId || typeof window.WebSocket !== 'function') return;
    rtc.peerId = meId;

    if (!forceReset && rtc.ws && rtc.wsRoomId === roomId && (rtc.ws.readyState === 0 || rtc.ws.readyState === 1)) {
      return;
    }
    disconnectVoiceWs();
    rtc.wsRoomId = roomId;

    var proto = window.location.protocol === 'https:' ? 'wss://' : 'ws://';
    var url = proto + window.location.host +
      '/api/games/karaoke/rooms/' + encodeURIComponent(roomId) +
      '/voice-ws?peerId=' + encodeURIComponent(meId);

    var ws;
    try {
      ws = new window.WebSocket(url);
      ws.binaryType = 'arraybuffer';
    } catch (e) {
      scheduleVoiceWsReconnect();
      return;
    }
    rtc.ws = ws;

    ws.onopen = function () {
      if (rtc.ws !== ws) return;
      rtc.wsReady = true;
      rtc.wsReconnectDelay = 1500;
      rtc.lastSentMetaSig = '';
      syncRelayWorkletChunkSize();
      // Rapid 3-ping burst to lock sub-5ms server clock & live RTT immediately on connect
      sendVoiceWsPing();
      setTimeout(sendVoiceWsPing, 160);
      setTimeout(sendVoiceWsPing, 340);
      sendVoiceWsMeta(true);
      if (rtc.wsPingTimer) clearInterval(rtc.wsPingTimer);
      rtc.wsPingTimer = setInterval(sendVoiceWsPing, 2500);
      evaluateVoiceRelayNeed();
      refreshVoiceUiBadges();
    };

    ws.onmessage = function (ev) {
      if (rtc.ws !== ws) return;
      var buf = ev && ev.data;
      if (!(buf instanceof ArrayBuffer) || buf.byteLength < 2) return;
      var view = new DataView(buf);
      var type = view.getUint8(0);

      // 0x03 Pong: [0x03][float64BE clientMs][optional float64BE serverMs]
      if (type === 0x03 && buf.byteLength >= 9) {
        var clientMs = view.getFloat64(1, false);
        var nowMs = Date.now();
        var rtt = Math.max(1, Math.round(nowMs - clientMs));
        if (rtt < 5000) {
          rtc.wsRttMs = rtt;
          rtc.serverRttMs = rtt;
          var pongOffset = null;
          if (buf.byteLength >= 17) {
            var srvMs = view.getFloat64(9, false);
            if (isFinite(srvMs) && srvMs > 1e12) {
              pongOffset = srvMs - (clientMs + rtt / 2);
              if (rtc.bestClockRttMs === null || rtt <= rtc.bestClockRttMs + 8) {
                rtc.bestClockRttMs = rtc.bestClockRttMs === null ? rtt : Math.min(rtc.bestClockRttMs, rtt);
                serverClockOffsetMs = pongOffset;
              } else {
                rtc.bestClockRttMs = rtc.bestClockRttMs * 0.96 + rtt * 0.04;
                serverClockOffsetMs = serverClockOffsetMs * 0.85 + pongOffset * 0.15;
              }
            }
          }
          if (rtc.wsPongWaiters && rtc.wsPongWaiters.length) {
            var wList = rtc.wsPongWaiters.slice();
            for (var pw = 0; pw < wList.length; pw++) {
              try { wList[pw]({ rtt: rtt, offset: pongOffset, clientMs: clientMs }); } catch (e) {}
            }
          }
          refreshVoiceUiBadges();
        }
        return;
      }

      // 0x07 Ultra-Low-Latency 10ms 24kHz 4-bit IMA-ADPCM Audio: [0x07][1B peerIdLen][peerId UTF-8][uint32BE seq][uint16BE sampleRate][ADPCM]
      if (type === 0x07 && buf.byteLength >= 13) {
        var pidLen7 = view.getUint8(1);
        var hdrLen7 = 8 + pidLen7;
        if (pidLen7 > 0 && buf.byteLength >= hdrLen7 + 5) {
          var fromPeerId7 = utf8Decode(new Uint8Array(buf, 2, pidLen7));
          var seq7 = view.getUint32(2 + pidLen7, false);
          var sr7 = view.getUint16(6 + pidLen7, false);
          var rawBytes7 = new Uint8Array(buf, hdrLen7);
          var floats7 = decodeImaAdpcmToFloat32(rawBytes7);
          if (floats7 && floats7.length) {
            pushRelaySamplesToPlayer(fromPeerId7, seq7, sr7 || 24000, floats7);
          }
        }
        return;
      }

      // 0x06 Fast Direct WebRTC Signaling: [0x06][1B fromPeerIdLen][fromPeerId UTF-8][json]
      if (type === 0x06 && buf.byteLength >= 5) {
        var sPidLen = view.getUint8(1);
        if (sPidLen > 0 && buf.byteLength > 2 + sPidLen) {
          var sigFromId = utf8Decode(new Uint8Array(buf, 2, sPidLen));
          var sigJsonStr = utf8Decode(new Uint8Array(buf, 2 + sPidLen));
          try {
            var sigParsed = JSON.parse(sigJsonStr);
            if (sigParsed && typeof sigParsed === 'object' && sigFromId) {
              handleRtcMessage(
                { fromPeerId: sigFromId, toPeerId: API.me().playerId, payload: sigParsed },
                sigParsed.type || 'voice_signal'
              );
            }
          } catch (e) {}
        }
        return;
      }

      // 0x05 HD 24kHz 16-bit Linear PCM Audio: [0x05][1B peerIdLen][peerId UTF-8][uint32BE seq][uint16BE sampleRate][Int16LE]
      if (type === 0x05 && buf.byteLength >= 10) {
        var pidLen5 = view.getUint8(1);
        var hdrLen5 = 8 + pidLen5;
        if (pidLen5 > 0 && buf.byteLength > hdrLen5) {
          var fromPeerId5 = utf8Decode(new Uint8Array(buf, 2, pidLen5));
          var seq5 = view.getUint32(2 + pidLen5, false);
          var sr5 = view.getUint16(6 + pidLen5, false);
          var rawBytes5 = new Uint8Array(buf, hdrLen5);
          playRelayAudioPcm16(fromPeerId5, seq5, sr5, rawBytes5);
        }
        return;
      }

      // 0x01 Binary Audio (ulaw8 fallback): [0x01][1B peerIdLen][peerId UTF-8][uint32BE seq][uint16BE sampleRate][ulaw Uint8Array]
      if (type === 0x01 && buf.byteLength >= 10) {
        var pidLen = view.getUint8(1);
        var hdrLen = 8 + pidLen;
        if (pidLen > 0 && buf.byteLength > hdrLen) {
          var fromPeerId = utf8Decode(new Uint8Array(buf, 2, pidLen));
          var seq = view.getUint32(2 + pidLen, false);
          var sr = view.getUint16(6 + pidLen, false);
          var ulaw = new Uint8Array(buf, hdrLen);
          playRelayAudioBinary(fromPeerId, seq, sr, ulaw);
        }
        return;
      }

      // 0x04 Peer Meta: [0x04][1B peerIdLen][peerId UTF-8][json]
      if (type === 0x04 && buf.byteLength >= 4) {
        var mPidLen = view.getUint8(1);
        if (mPidLen > 0 && buf.byteLength > 2 + mPidLen) {
          var metaPeerId = utf8Decode(new Uint8Array(buf, 2, mPidLen));
          var jsonStr = utf8Decode(new Uint8Array(buf, 2 + mPidLen));
          try {
            var parsed = JSON.parse(jsonStr);
            if (parsed && typeof parsed === 'object' && metaPeerId) {
              rtc.peerMeta[metaPeerId] = {
                fx: typeof parsed.fx === 'string' ? parsed.fx : 'clean',
                route: typeof parsed.route === 'string' ? parsed.route : '',
                rttMs: typeof parsed.rttMs === 'number' && isFinite(parsed.rttMs) ? parsed.rttMs : null,
              };
              refreshVoiceUiBadges();
            }
          } catch (e) {}
        }
      }
    };

    ws.onerror = function () {};
    ws.onclose = function () {
      if (rtc.ws !== ws) return;
      rtc.wsReady = false;
      rtc.ws = null;
      if (rtc.wsPingTimer) {
        clearInterval(rtc.wsPingTimer);
        rtc.wsPingTimer = null;
      }
      syncRelayWorkletChunkSize();
      refreshVoiceUiBadges();
      scheduleVoiceWsReconnect();
    };
  }

  function hasPeerNeedingRelay() {
    var meId = API.me().playerId;
    var otherIds = Object.keys(rtc.voicePeers).filter(function (pid) { return pid && pid !== meId; });
    if (!otherIds.length) {
      return rtc.serverProfile === 'wss' && Object.keys(rtc.peerMeta).length > 0;
    }
    if (rtc.serverProfile === 'wss') return true;
    for (var i = 0; i < otherIds.length; i++) {
      var p = rtc.peers[otherIds[i]];
      if (!p || !p.p2pConnected) return true;
    }
    return false;
  }

  function sendRelayChunk(payloadBytes, targetSr, mode) {
    var forceWss = rtc.serverProfile === 'wss';
    if (!rtc.micEnabled || rtc.micMuted) return;
    if (!rtc.relaySending && !forceWss) return;
    if (!forceWss && !hasPeerNeedingRelay()) return;
    if (rtc.autoGateOn && !rtc.autoGateOpen) return;
    if (!payloadBytes || !payloadBytes.length) return;

    var isAdpcm = mode === 'adpcm';
    var isPcm16 = mode === 'pcm16';
    var sr = Math.max(8000, Math.min(48000, Number(targetSr) || ((isAdpcm || isPcm16) ? 24000 : 16000)));

    // Primary ultra-low-latency studio path: Persistent Binary WebSocket (0x07 = 10ms 24kHz ADPCM, 0x05 = PCM16, 0x01 = ulaw)
    if (rtc.wsReady && rtc.ws && rtc.ws.readyState === 1) {
      if (rtc.ws.bufferedAmount > 16384) return;
      rtc.relaySeq += 1;
      try {
        var packet = new Uint8Array(7 + payloadBytes.length);
        var view = new DataView(packet.buffer);
        view.setUint8(0, isAdpcm ? 0x07 : (isPcm16 ? 0x05 : 0x01));
        view.setUint32(1, rtc.relaySeq >>> 0, false);
        view.setUint16(5, sr, false);
        packet.set(payloadBytes, 7);
        rtc.ws.send(packet.buffer);
        return;
      } catch (e) {}
    }

    // Automatic HTTP/2 binary relay fallback (/rtc-audio-bin expects ulaw8)
    if (isAdpcm || isPcm16) return;
    if (!rtc.sseReady || rtc.relayInFlight >= 8) return;
    var roomId = API.boot && API.boot.roomId;
    var meId = API.me().playerId;
    if (!roomId || !meId) return;
    rtc.relaySeq += 1;
    rtc.relayInFlight += 1;
    var releaseSlot = function () {
      rtc.relayInFlight = Math.max(0, rtc.relayInFlight - 1);
    };
    fetch(
      '/api/games/karaoke/rooms/' + encodeURIComponent(roomId) + '/rtc-audio-bin?fromPeerId=' +
        encodeURIComponent(meId) + '&seq=' + rtc.relaySeq + '&sr=' + sr,
      {
        method: 'POST',
        headers: { 'content-type': 'application/octet-stream' },
        body: payloadBytes,
      }
    ).then(releaseSlot, releaseSlot);
  }

  function stopVoiceRelaySender() {
    rtc.relayStartSeq += 1;
    rtc.relaySending = false;
    rtc.relayBuf = [];
    rtc.relayInFlight = 0;
    rtc.relaySilentRun = 0;
    rtc.relayAdpcmState = { pred: 0, idx: 0 };
    if (rtc.relayConnectedTap && (rtc.relayWorkletNode || rtc.relayProc)) {
      try { rtc.relayConnectedTap.disconnect(rtc.relayWorkletNode || rtc.relayProc); } catch (e) {}
    }
    rtc.relayConnectedTap = null;
    if (rtc.relayWorkletNode) {
      try {
        if (rtc.relayWorkletNode.port) rtc.relayWorkletNode.port.onmessage = null;
        rtc.relayWorkletNode.disconnect();
      } catch (e) {}
      rtc.relayWorkletNode = null;
    }
    if (rtc.relayProc) {
      try { rtc.relayProc.onaudioprocess = null; rtc.relayProc.disconnect(); } catch (e) {}
      rtc.relayProc = null;
    }
    if (rtc.relaySilentGain) {
      try { rtc.relaySilentGain.disconnect(); } catch (e) {}
      rtc.relaySilentGain = null;
    }
  }

  function startVoiceRelayScriptFallback(ctx, startSeq) {
    var tapNode = getRelayTapNode();
    if (!rtc.relaySending || startSeq !== rtc.relayStartSeq || !rtc.micEnabled || !tapNode) return;
    if (!ctx || typeof ctx.createScriptProcessor !== 'function') {
      stopVoiceRelaySender();
      return;
    }
    var srcRate = ctx.sampleRate || 48000;
    var phase = 0;
    var lp = 0;

    try {
      var proc = ctx.createScriptProcessor(1024, 1, 1);
      var silent = ctx.createGain();
      silent.gain.value = 0.0;
      tapNode.connect(proc);
      proc.connect(silent);
      silent.connect(ctx.destination);
      rtc.relayProc = proc;
      rtc.relayConnectedTap = tapNode;
      rtc.relaySilentGain = silent;
      rtc.relayBuf = [];
      rtc.relaySilentRun = 0;

      proc.onaudioprocess = function (ev) {
        if (!rtc.relaySending || !rtc.micEnabled || rtc.micMuted || (!rtc.wsReady && !rtc.sseReady)) return;
        if (rtc.autoGateOn && !rtc.autoGateOpen) return;
        var useAdpcm = Boolean(rtc.wsReady);
        var targetSr = useAdpcm ? 24000 : 16000;
        var chunkSamples = useAdpcm ? 240 : 960;
        var ratio = srcRate / targetSr;
        var alpha = useAdpcm ? 0.65 : 0.48;
        var input = ev.inputBuffer.getChannelData(0);
        var inLen = input.length;
        var flt = new Float32Array(inLen);
        for (var k = 0; k < inLen; k++) {
          lp = lp + alpha * ((input[k] || 0) - lp);
          flt[k] = lp;
        }
        while (phase < inLen) {
          var idx0 = Math.floor(phase);
          var frac = phase - idx0;
          var s0 = flt[idx0] || 0;
          var s1 = flt[Math.min(idx0 + 1, inLen - 1)] || s0;
          rtc.relayBuf.push(s0 + (s1 - s0) * frac);
          phase += ratio;
        }
        phase -= inLen;

        if (rtc.relayBuf.length > chunkSamples * 2) {
          rtc.relayBuf.splice(0, rtc.relayBuf.length - chunkSamples);
        }

        while (rtc.relayBuf.length >= chunkSamples) {
          var frame = rtc.relayBuf.splice(0, chunkSamples);
          if (!useAdpcm && rtc.relayInFlight >= 8) break;
          var sumSq = 0;
          for (var i = 0; i < chunkSamples; i++) {
            var v0 = frame[i] || 0;
            sumSq += v0 * v0;
          }
          var rms = Math.sqrt(sumSq / chunkSamples);
          var maxSilent = useAdpcm ? 150 : 25;
          if (rms < 0.0014) {
            rtc.relaySilentRun += 1;
            if (rtc.relaySilentRun > maxSilent) {
              rtc.relayAdpcmState.pred = 0;
              rtc.relayAdpcmState.idx = 0;
              continue;
            }
          } else {
            rtc.relaySilentRun = 0;
          }
          if (useAdpcm) {
            var adpcmBytes = encodeImaAdpcmFrame(frame, rtc.relayAdpcmState);
            sendRelayChunk(adpcmBytes, targetSr, 'adpcm');
          } else {
            var encoded = new Uint8Array(chunkSamples);
            for (var u = 0; u < chunkSamples; u++) encoded[u] = encodeUlawSample(frame[u] || 0);
            sendRelayChunk(encoded, targetSr, 'ulaw');
          }
        }
      };
      refreshVoiceUiBadges();
    } catch (e) {
      stopVoiceRelaySender();
    }
  }

  function startVoiceRelaySender() {
    var tapNode = getRelayTapNode();
    if (rtc.relaySending || !rtc.micEnabled || !tapNode) return;
    var ctx = getAudioCtx();
    if (!ctx) return;
    if (ctx.state === 'suspended') ctx.resume().catch(function () {});

    rtc.relayStartSeq += 1;
    var mySeq = rtc.relayStartSeq;
    rtc.relaySending = true;
    rtc.relayBuf = [];
    rtc.relayInFlight = 0;
    rtc.relaySilentRun = 0;
    rtc.relayAdpcmState = { pred: 0, idx: 0 };

    var canWorklet = Boolean(
      ctx.audioWorklet &&
      typeof ctx.audioWorklet.addModule === 'function' &&
      typeof window.AudioWorkletNode === 'function' &&
      typeof window.Blob === 'function' &&
      typeof URL !== 'undefined' &&
      typeof URL.createObjectURL === 'function'
    );

    if (!canWorklet) {
      startVoiceRelayScriptFallback(ctx, mySeq);
      return;
    }

    var mountWorklet = function () {
      var curTap = getRelayTapNode();
      if (!rtc.relaySending || mySeq !== rtc.relayStartSeq || !rtc.micEnabled || !curTap) return;
      try {
        var node = new window.AudioWorkletNode(ctx, 'kar-ulaw-relay', {
          numberOfInputs: 1,
          numberOfOutputs: 1,
          outputChannelCount: [1],
        });
        var silent = ctx.createGain();
        silent.gain.value = 0.0;
        node.port.onmessage = function (ev) {
          if (!rtc.relaySending || mySeq !== rtc.relayStartSeq) return;
          var msg = ev && ev.data;
          if (!msg) return;
          if (msg.buf) {
            sendRelayChunk(new Uint8Array(msg.buf), msg.sr || 24000, msg.mode || 'adpcm');
          } else if (msg instanceof ArrayBuffer) {
            sendRelayChunk(new Uint8Array(msg), 16000, 'ulaw');
          }
        };
        curTap.connect(node);
        node.connect(silent);
        silent.connect(ctx.destination);
        rtc.relayWorkletNode = node;
        rtc.relayConnectedTap = curTap;
        rtc.relaySilentGain = silent;
        syncRelayWorkletChunkSize();
        refreshVoiceUiBadges();
      } catch (e) {
        startVoiceRelayScriptFallback(ctx, mySeq);
      }
    };

    if (rtc.relayWorkletLoadedCtx === ctx) {
      mountWorklet();
      return;
    }

    try {
      if (!rtc.relayWorkletUrl) {
        var blob = new window.Blob([KAR_ULAW_WORKLET_CODE], { type: 'application/javascript' });
        rtc.relayWorkletUrl = URL.createObjectURL(blob);
      }
      ctx.audioWorklet.addModule(rtc.relayWorkletUrl).then(function () {
        rtc.relayWorkletLoadedCtx = ctx;
        mountWorklet();
      }).catch(function () {
        startVoiceRelayScriptFallback(ctx, mySeq);
      });
    } catch (e) {
      startVoiceRelayScriptFallback(ctx, mySeq);
    }
  }

  function computeNetEqCushionMs(jitterMs) {
    if (rtc.jitterProfile === 'ultra') return 22;
    if (rtc.jitterProfile === 'balanced') return 55;
    if (rtc.jitterProfile === 'stable') return 115;
    var j = typeof jitterMs === 'number' && isFinite(jitterMs) ? Math.max(0, jitterMs) : 0;
    return Math.round(Math.max(26, Math.min(85, 26 + j * 1.5)));
  }

  function computeLocalTrackLeadMs() {
    if (!rtc.autoSyncComp) return 0;
    var snap = API.getSnap();
    var meId = API.me().playerId;
    var recMap = snap && snap.game && snap.game.recommendedLeadMsByPlayer;
    if (recMap && meId && typeof recMap[meId] === 'number' && isFinite(recMap[meId])) {
      return Math.max(0, Math.min(260, Math.round(recMap[meId])));
    }
    if (rtc.micEnabled && !rtc.micMuted) {
      var info = computeActiveRouteInfo();
      var rtt = typeof info.rttMs === 'number' && isFinite(info.rttMs) ? info.rttMs : 0;
      var bufHalf = (info.route === 'WSS' || info.route === 'HTTP') ? Math.round(computeNetEqCushionMs(10) * 0.55) : 18;
      // Singer hears backing track slightly ahead so their voice arrives right on friends' drum beat!
      if (rtt > 20 || bufHalf > 20) {
        return Math.max(0, Math.min(260, Math.round(rtt * 0.5 + bufHalf)));
      }
    }
    return 0;
  }

  function computeMyVoiceTelemetry() {
    var info = computeActiveRouteInfo();
    var route = info.route || (rtc.wsReady ? 'WSS' : 'HTTP');
    var rawRtt = (typeof info.rttMs === 'number' && isFinite(info.rttMs))
      ? info.rttMs
      : (rtc.wsRttMs !== null ? rtc.wsRttMs : (rtc.serverRttMs !== null ? rtc.serverRttMs : 0));
    var rttMs = Math.max(0, Math.min(3000, Math.round(rawRtt)));
    var extra = (route === 'WSS' || route === 'HTTP') ? computeNetEqCushionMs(10) : 20;
    var voiceDelayMs = Math.max(0, Math.min(750, Math.round(rttMs * 0.5 + extra)));
    return {
      rttMs: rttMs,
      voiceDelayMs: voiceDelayMs,
      route: route,
    };
  }

  // 5-Sample Min-RTT Precision Clock Burst (WSS binary 0x02 or HTTP /ping fallback, 1200ms safety timeout)
  function calibrateClockBurst5() {
    return new Promise(function (resolve) {
      var settled = false;
      var samples = [];
      var timers = [];
      var wsListener = null;

      var finish = function () {
        if (settled) return;
        settled = true;
        for (var i = 0; i < timers.length; i++) clearTimeout(timers[i]);
        if (wsListener && rtc.wsPongWaiters) {
          var idx = rtc.wsPongWaiters.indexOf(wsListener);
          if (idx !== -1) rtc.wsPongWaiters.splice(idx, 1);
        }
        var bestRtt = rtc.wsRttMs !== null ? rtc.wsRttMs : (rtc.serverRttMs !== null ? rtc.serverRttMs : 30);
        if (samples.length) {
          samples.sort(function (a, b) { return a.rtt - b.rtt; });
          var best = samples[0];
          bestRtt = Math.max(1, Math.round(best.rtt));
          if (typeof best.offset === 'number' && isFinite(best.offset)) {
            serverClockOffsetMs = best.offset;
            rtc.bestClockRttMs = bestRtt;
          }
          rtc.serverRttMs = bestRtt;
          if (rtc.wsReady) rtc.wsRttMs = bestRtt;
          refreshVoiceUiBadges();
        }
        resolve({ clockReady: true, bestRttMs: bestRtt });
      };

      timers.push(setTimeout(finish, 1200));

      if (rtc.wsReady && rtc.ws && rtc.ws.readyState === 1) {
        wsListener = function (sample) {
          if (settled || !sample) return;
          if (typeof sample.rtt === 'number' && isFinite(sample.rtt)) {
            samples.push({ rtt: sample.rtt, offset: sample.offset });
          }
          if (samples.length >= 5) finish();
        };
        rtc.wsPongWaiters.push(wsListener);
        for (var p = 0; p < 5; p++) {
          (function (delayMs) {
            timers.push(setTimeout(function () {
              if (!settled) sendVoiceWsPing();
            }, delayMs));
          })(p * 90);
        }
        return;
      }

      var doneCount = 0;
      for (var h = 0; h < 5; h++) {
        (function (delayMs) {
          timers.push(setTimeout(function () {
            if (settled) return;
            var t0 = Date.now();
            fetch('/api/games/karaoke/ping', { cache: 'no-store' })
              .then(function (r) { return r.ok ? r.json() : null; })
              .then(function (data) {
                var t1 = Date.now();
                if (!settled && data && typeof data.t === 'number' && isFinite(data.t)) {
                  var rtt = Math.max(1, t1 - t0);
                  samples.push({ rtt: rtt, offset: data.t - (t0 + rtt / 2) });
                }
              })
              .catch(function () {})
              .finally(function () {
                doneCount += 1;
                if (doneCount >= 5) finish();
              });
          }, delayMs));
        })(h * 90);
      }
    });
  }

  function getLocalExpectedTrackSec() {
    if (!stageState.startedAtMs) return 0;
    var serverNow = Date.now() + serverClockOffsetMs;
    var baseSec = (serverNow - stageState.startedAtMs) / 1000;
    var leadSec = computeLocalTrackLeadMs() / 1000;
    return Math.max(0, baseSec + leadSec);
  }

  function clearRelayPeerBuffer(peerId) {
    if (peerId && rtc.relayPeerState[peerId]) {
      rtc.relayPeerState[peerId].lastSeq = 0;
    }
    if (peerId && rtc.relayPlayerPeers[peerId]) {
      delete rtc.relayPlayerPeers[peerId];
    }
    if (rtc.relayPlayerNode && rtc.relayPlayerNode.port) {
      try { rtc.relayPlayerNode.port.postMessage({ cmd: 'clear', peerId: peerId || '' }); } catch (e) {}
    }
  }

  function ensureRelayPlayerScriptFallback(ctx) {
    if (rtc.relayPlayerScript || !ctx || typeof ctx.createScriptProcessor !== 'function') return;
    try {
      var sp = ctx.createScriptProcessor(512, 0, 1);
      var outRate = ctx.sampleRate || 48000;
      var fadeInc = 1 / Math.max(1, Math.round(outRate * 0.006));
      sp.onaudioprocess = function (ev) {
        var out = ev.outputBuffer.getChannelData(0);
        var n = out.length;
        for (var z = 0; z < n; z++) out[z] = 0;
        var keys = Object.keys(rtc.relayPlayerPeers);
        for (var k = 0; k < keys.length; k++) {
          var pid = keys[k];
          var p = rtc.relayPlayerPeers[pid];
          if (!p) continue;
          var avail = p.w - p.r;
          if (!p.playing) {
            var startSamples = Math.min(p.targetSamples, Math.round(p.srcSr * 0.020));
            if (avail >= startSamples) {
              p.playing = true;
              p.fadeGain = 0;
            } else {
              if (Math.abs(p.lastSample) > 0.0001) {
                for (var d0 = 0; d0 < n; d0++) { p.lastSample *= 0.955; out[d0] += p.lastSample; }
              }
              continue;
            }
          }
          var baseStep = p.srcSr / outRate;
          var step = baseStep;
          if (avail > p.targetSamples + p.srcSr * 0.060) step = baseStep * 1.065;
          else if (avail > p.targetSamples + p.srcSr * 0.024) step = baseStep * 1.028;
          else if (avail < p.targetSamples * 0.35) step = baseStep * 0.992;
          for (var i = 0; i < n; i++) {
            if (p.r + 2 < p.w) {
              var s0 = p.ring[p.r & 32767];
              var s1 = p.ring[(p.r + 1) & 32767];
              var val = s0 + (s1 - s0) * p.frac;
              if (p.fadeGain < 1) { p.fadeGain = Math.min(1, p.fadeGain + fadeInc); val *= p.fadeGain; }
              p.lastSample = val;
              out[i] += val;
              p.frac += step;
              var adv = Math.floor(p.frac);
              if (adv > 0) { p.r += adv; p.frac -= adv; }
            } else {
              p.lastSample *= 0.955;
              out[i] += p.lastSample;
              if (Math.abs(p.lastSample) < 0.0002) { p.lastSample = 0; p.playing = false; }
            }
          }
        }
        for (var m = 0; m < n; m++) {
          if (out[m] > 0.98) out[m] = 0.98;
          else if (out[m] < -0.98) out[m] = -0.98;
        }
      };
      sp.connect(rtc.relayMasterGain);
      rtc.relayPlayerScript = sp;
    } catch (e) {}
  }

  function ensureRelayPlayerReady(ctx) {
    if (!ctx) return;
    if (!rtc.relayMasterGain) {
      rtc.relayMasterGain = ctx.createGain();
      rtc.relayMasterGain.gain.value = stageState.voicesVolume;
      rtc.relayMasterGain.connect(ctx.destination);
    }
    if (rtc.relayPlayerNode && rtc.relayPlayerLoadedCtx === ctx) return;
    if (rtc.relayPlayerScript) return;
    if (rtc.relayPlayerLoading) return;

    var canWorklet = Boolean(
      ctx.audioWorklet &&
      typeof ctx.audioWorklet.addModule === 'function' &&
      typeof window.AudioWorkletNode === 'function' &&
      typeof window.Blob === 'function' &&
      typeof URL !== 'undefined' &&
      typeof URL.createObjectURL === 'function'
    );
    if (!canWorklet) {
      ensureRelayPlayerScriptFallback(ctx);
      return;
    }

    var mountPlayer = function () {
      try {
        var node = new window.AudioWorkletNode(ctx, 'kar-relay-player', {
          numberOfInputs: 0,
          numberOfOutputs: 1,
          outputChannelCount: [1],
        });
        node.connect(rtc.relayMasterGain);
        rtc.relayPlayerNode = node;
        rtc.relayPlayerLoadedCtx = ctx;
        rtc.relayPlayerLoading = false;
        if (rtc.relayPendingFrames.length) {
          var queued = rtc.relayPendingFrames.splice(0, rtc.relayPendingFrames.length);
          for (var i = 0; i < queued.length; i++) {
            var qf = queued[i];
            try {
              node.port.postMessage({ cmd: 'push', peerId: qf.peerId, sr: qf.sr, targetMs: qf.targetMs, samples: qf.samples.buffer }, [qf.samples.buffer]);
            } catch (e) {}
          }
        }
      } catch (e) {
        rtc.relayPlayerLoading = false;
        ensureRelayPlayerScriptFallback(ctx);
      }
    };

    if (rtc.relayPlayerLoadedCtx === ctx) {
      mountPlayer();
      return;
    }

    rtc.relayPlayerLoading = true;
    try {
      if (!rtc.relayPlayerUrl) {
        var blob = new window.Blob([KAR_RELAY_PLAYER_WORKLET_CODE], { type: 'application/javascript' });
        rtc.relayPlayerUrl = URL.createObjectURL(blob);
      }
      ctx.audioWorklet.addModule(rtc.relayPlayerUrl).then(function () {
        mountPlayer();
      }).catch(function () {
        rtc.relayPlayerLoading = false;
        ensureRelayPlayerScriptFallback(ctx);
      });
    } catch (e) {
      rtc.relayPlayerLoading = false;
      ensureRelayPlayerScriptFallback(ctx);
    }
  }

  function pushRelaySamplesToPlayer(fromPeerId, seqNum, sampleRate, samplesFloat) {
    var meId = API.me().playerId;
    var fromId = String(fromPeerId || '');
    if (!fromId || fromId === meId || !samplesFloat || !samplesFloat.length) return;

    // If direct WebRTC P2P/TURN is already connected, actively playing, and unmuted for this peer (and not forced WSS), skip relay to prevent echo
    if (rtc.serverProfile !== 'wss') {
      var peerEntry = rtc.peers[fromId];
      if (
        peerEntry &&
        peerEntry.p2pConnected &&
        peerEntry.hasRemoteTrack &&
        peerEntry.audioEl &&
        !peerEntry.audioEl.paused &&
        !rtc.autoplayBlocked
      ) {
        clearRelayPeerBuffer(fromId);
        return;
      }
    }

    var ctx = getAudioCtx();
    if (!ctx) return;
    if (ctx.state === 'suspended') {
      ctx.resume().catch(function () {
        rtc.autoplayBlocked = true;
        refreshVoiceUiBadges();
      });
      if (ctx.state === 'suspended') {
        rtc.autoplayBlocked = true;
        refreshVoiceUiBadges();
        return;
      }
    }

    ensureRelayPlayerReady(ctx);

    try {
      var st = rtc.relayPeerState[fromId];
      if (!st) {
        st = { lastSeq: 0, lastArrivalMs: 0, jitterMs: 4 };
        rtc.relayPeerState[fromId] = st;
      }

      var seq = typeof seqNum === 'number' && isFinite(seqNum) ? seqNum : 0;
      if (seq > 0 && st.lastSeq > 0 && seq <= st.lastSeq && st.lastSeq - seq < 60) {
        return;
      }
      if (seq > 0) st.lastSeq = seq;

      var sr = Math.max(8000, Math.min(48000, Number(sampleRate) || 24000));
      var len = samplesFloat.length;
      var expectedChunkMs = (len / sr) * 1000;
      var arrivalMs = performance.now();
      if (st.lastArrivalMs > 0) {
        var delta = arrivalMs - st.lastArrivalMs;
        if (delta < 450) {
          st.jitterMs = st.jitterMs * 0.85 + Math.min(90, Math.abs(delta - expectedChunkMs)) * 0.15;
        }
      }
      st.lastArrivalMs = arrivalMs;

      var sumSq = 0;
      for (var i = 0; i < len; i += 2) {
        var sv = samplesFloat[i];
        sumSq += sv * sv;
      }
      var rms = Math.sqrt(sumSq / Math.max(1, Math.ceil(len / 2)));
      rtc.remoteLevels[fromId] = (rtc.remoteLevels[fromId] || 0) * 0.5 + Math.min(1, rms * 6.5) * 0.5;
      rtc.relayLastRxAt[fromId] = Date.now();

      var targetMs = computeNetEqCushionMs(st.jitterMs);

      if (rtc.relayPlayerNode && rtc.relayPlayerNode.port) {
        rtc.relayPlayerNode.port.postMessage(
          { cmd: 'push', peerId: fromId, sr: sr, targetMs: targetMs, samples: samplesFloat.buffer },
          [samplesFloat.buffer]
        );
      } else if (rtc.relayPlayerScript) {
        var rp = rtc.relayPlayerPeers[fromId];
        if (!rp) {
          rp = { ring: new Float32Array(32768), w: 0, r: 0, frac: 0, srcSr: sr, targetSamples: Math.round((targetMs / 1000) * sr), playing: false, fadeGain: 0, lastSample: 0 };
          rtc.relayPlayerPeers[fromId] = rp;
        }
        rp.srcSr = sr;
        rp.targetSamples = Math.max(Math.round(sr * 0.016), Math.min(Math.round(sr * 0.24), Math.round((targetMs / 1000) * sr)));
        var maxKeep = rp.targetSamples + Math.round(sr * 0.095);
        if (rp.w - rp.r > maxKeep) { rp.r = rp.w - rp.targetSamples; rp.frac = 0; }
        for (var j = 0; j < len; j++) { rp.ring[rp.w & 32767] = samplesFloat[j]; rp.w += 1; }
        if (rp.w - rp.r > maxKeep) { rp.r = rp.w - rp.targetSamples; rp.frac = 0; }
      } else {
        if (rtc.relayPendingFrames.length < 16) {
          rtc.relayPendingFrames.push({ peerId: fromId, sr: sr, targetMs: targetMs, samples: samplesFloat });
        }
      }
    } catch (e) {}
  }

  function playRelayAudioPcm16(fromPeerId, seqNum, sampleRate, rawBytes) {
    if (!rawBytes || rawBytes.byteLength < 2) return;
    var count = Math.floor(rawBytes.byteLength / 2);
    var dv = new DataView(rawBytes.buffer, rawBytes.byteOffset, count * 2);
    var floats = new Float32Array(count);
    for (var i = 0; i < count; i++) {
      floats[i] = dv.getInt16(i * 2, true) / 32768;
    }
    pushRelaySamplesToPlayer(fromPeerId, seqNum, sampleRate || 24000, floats);
  }

  function playRelayAudioBinary(fromPeerId, seqNum, sampleRate, ulawBytes) {
    if (!ulawBytes || !ulawBytes.length) return;
    var len = ulawBytes.length;
    var floats = new Float32Array(len);
    for (var i = 0; i < len; i++) {
      floats[i] = ULAW_DECODE_TABLE[ulawBytes[i]] || 0;
    }
    pushRelaySamplesToPlayer(fromPeerId, seqNum, sampleRate || 16000, floats);
  }

  function handleIncomingVoiceChunk(msg) {
    if (!msg || !msg.fromPeerId || !msg.data) return;
    try {
      var bytes = base64ToUint8(String(msg.data));
      if (!bytes.length) return;
      playRelayAudioBinary(String(msg.fromPeerId), Number(msg.seq || 0), Number(msg.sampleRate || 16000), bytes);
    } catch (e) {}
  }

  function evaluateVoiceRelayNeed() {
    if (rtc.relayEvalTimer) {
      clearTimeout(rtc.relayEvalTimer);
      rtc.relayEvalTimer = null;
    }
    var meId = API.me().playerId;
    var otherIds = Object.keys(rtc.voicePeers).filter(function (pid) { return pid && pid !== meId; });
    var transportReady = rtc.wsReady || rtc.sseReady;
    var forceWss = rtc.serverProfile === 'wss';
    var hasRemote = otherIds.length > 0 || (forceWss && Object.keys(rtc.peerMeta).length > 0);

    if (!rtc.micEnabled || rtc.micMuted || !transportReady || !hasRemote) {
      if (rtc.relaySending) {
        stopVoiceRelaySender();
        refreshVoiceUiBadges();
      }
      return;
    }

    if (forceWss) {
      startVoiceRelaySender();
      refreshVoiceUiBadges();
      return;
    }

    var allP2pReady = otherIds.length > 0;
    var anyFailed = false;
    for (var i = 0; i < otherIds.length; i++) {
      var p = rtc.peers[otherIds[i]];
      if (!p || !p.p2pConnected) {
        allP2pReady = false;
        if (p && p.p2pFailed) anyFailed = true;
      }
    }

    if (allP2pReady) {
      if (rtc.relaySending) {
        stopVoiceRelaySender();
        refreshVoiceUiBadges();
      }
      return;
    }

    var elapsed = Date.now() - (rtc.micEnabledAtMs || 0);
    if (anyFailed || elapsed >= 1200) {
      startVoiceRelaySender();
      refreshVoiceUiBadges();
    } else {
      rtc.relayEvalTimer = setTimeout(evaluateVoiceRelayNeed, Math.max(250, 1250 - elapsed));
    }
  }

  function resumeAllRemoteVoices() {
    var ctx = dsp.ctx;
    if (ctx && ctx.state === 'suspended') {
      ctx.resume().then(function () {
        if (rtc.autoplayBlocked) {
          rtc.autoplayBlocked = false;
          refreshVoiceUiBadges();
        }
      }).catch(function () {});
    }
    var anyStillBlocked = false;
    var promises = [];
    Object.keys(rtc.peers).forEach(function (pid) {
      var p = rtc.peers[pid];
      if (!p || !p.audioEl || !p.audioEl.srcObject) return;
      p.audioEl.muted = false;
      p.audioEl.volume = stageState.voicesVolume;
      if (p.audioEl.paused) {
        var pr = p.audioEl.play();
        if (pr && typeof pr.then === 'function') {
          promises.push(pr.catch(function () { anyStillBlocked = true; }));
        }
      }
    });
    if (promises.length) {
      Promise.all(promises).then(function () {
        rtc.autoplayBlocked = anyStillBlocked;
        refreshVoiceUiBadges();
      });
    } else if (rtc.autoplayBlocked && (!ctx || ctx.state === 'running')) {
      rtc.autoplayBlocked = false;
      refreshVoiceUiBadges();
    }
  }

  if (!window.__karVoiceUnlockBound) {
    window.__karVoiceUnlockBound = true;
    document.addEventListener('pointerdown', function () { resumeAllRemoteVoices(); }, true);
    document.addEventListener('keydown', function () { resumeAllRemoteVoices(); }, true);
  }

  function detectPitchNote(buf, sampleRate) {
    var len = buf.length;
    var rms = 0;
    for (var i = 0; i < len; i++) rms += buf[i] * buf[i];
    rms = Math.sqrt(rms / len);
    if (rms < 0.025) return { rms: rms, note: '' };

    var minLag = Math.floor(sampleRate / 880);
    var maxLag = Math.min(Math.floor(len / 2), Math.floor(sampleRate / 85));
    var bestLag = -1;
    var bestCorr = 0;
    for (var lag = minLag; lag <= maxLag; lag++) {
      var corr = 0;
      for (var j = 0; j < len - lag; j += 2) {
        corr += buf[j] * buf[j + lag];
      }
      if (corr > bestCorr) {
        bestCorr = corr;
        bestLag = lag;
      }
    }
    if (bestLag <= 0 || bestCorr < 0.01) return { rms: rms, note: '' };
    var freq = sampleRate / bestLag;
    if (freq < 80 || freq > 950) return { rms: rms, note: '' };
    var midi = Math.round(69 + 12 * Math.log2(freq / 440));
    var note = NOTE_NAMES[((midi % 12) + 12) % 12] + (Math.floor(midi / 12) - 1);
    return { rms: rms, note: note };
  }

  function sampleVoiceLevels() {
    var meId = API.me().playerId;
    if (rtc.micEnabled && !rtc.micMuted && rtc.micAnalyser && rtc.micTimeBuf) {
      rtc.micAnalyser.getFloatTimeDomainData(rtc.micTimeBuf);
      var info = detectPitchNote(rtc.micTimeBuf, dsp.ctx ? dsp.ctx.sampleRate : 48000);
      var lvl = Math.min(1, info.rms * 6.5);
      rtc.localLevel = rtc.localLevel * 0.6 + lvl * 0.4;
      rtc.remoteLevels[meId] = rtc.localLevel;
      if (info.note) stageState.lastNote = info.note;
    } else {
      rtc.localLevel *= 0.75;
      rtc.remoteLevels[meId] = rtc.localLevel;
    }

    var nowMs = Date.now();
    var peerIds = Object.keys(rtc.peers);
    for (var i = 0; i < peerIds.length; i++) {
      var pid = peerIds[i];
      var p = rtc.peers[pid];
      if (!p || !p.analyser || !p.timeBuf || !p.p2pConnected) {
        if (!rtc.relayLastRxAt[pid] || nowMs - rtc.relayLastRxAt[pid] > 450) {
          rtc.remoteLevels[pid] = (rtc.remoteLevels[pid] || 0) * 0.8;
        }
        continue;
      }
      p.analyser.getFloatTimeDomainData(p.timeBuf);
      var sum = 0;
      for (var k = 0; k < p.timeBuf.length; k += 2) sum += p.timeBuf[k] * p.timeBuf[k];
      var rms = Math.sqrt(sum / (p.timeBuf.length / 2));
      var rLvl = Math.min(1, rms * 6.5);
      p.level = (p.level || 0) * 0.6 + rLvl * 0.4;
      rtc.remoteLevels[pid] = p.level;
    }

    Object.keys(rtc.relayLastRxAt).forEach(function (rpid) {
      if (!rtc.peers[rpid] && nowMs - rtc.relayLastRxAt[rpid] > 450) {
        rtc.remoteLevels[rpid] = (rtc.remoteLevels[rpid] || 0) * 0.8;
      }
    });
  }

  function sendRtcSignal(toPeerId, type, payloadObj) {
    var roomId = API.boot && API.boot.roomId;
    var meId = API.me().playerId;
    if (!roomId || !meId || !toPeerId || toPeerId === '*' || toPeerId === meId) return;
    var mergedPayload = {};
    if (payloadObj && typeof payloadObj === 'object') {
      Object.keys(payloadObj).forEach(function (k) { mergedPayload[k] = payloadObj[k]; });
    }
    mergedPayload.type = type;

    // Fast 1-hop binary WSS signaling (0x06) when socket is open (3x faster ICE/SDP exchange)
    if (rtc.wsReady && rtc.ws && rtc.ws.readyState === 1) {
      try {
        var toBytes = utf8Encode(String(toPeerId));
        var sigBytes = utf8Encode(JSON.stringify(mergedPayload));
        if (toBytes.length > 0 && toBytes.length <= 255 && sigBytes.length >= 2 && sigBytes.length <= 15500) {
          var pkt = new Uint8Array(2 + toBytes.length + sigBytes.length);
          pkt[0] = 0x06;
          pkt[1] = toBytes.length;
          pkt.set(toBytes, 2);
          pkt.set(sigBytes, 2 + toBytes.length);
          rtc.ws.send(pkt.buffer);
          return;
        }
      } catch (e) {}
    }

    var body = {
      fromPeerId: meId,
      toPeerId: toPeerId,
      from: meId,
      to: toPeerId,
      type: type,
      payload: mergedPayload,
    };
    fetch('/api/games/karaoke/rooms/' + encodeURIComponent(roomId) + '/rtc-signal', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify(body),
    }).catch(function () {});
  }

  function broadcastMicStateToPeers(micOn) {
    var meId = API.me().playerId;
    var targetIds = Object.keys(rtc.voicePeers);
    if (!targetIds.length) targetIds = Object.keys(rtc.peers);
    targetIds.forEach(function (pid) {
      if (pid && pid !== meId) {
        sendRtcSignal(pid, 'mic_state', { micOn: Boolean(micOn) });
      }
    });
  }

  function closePeer(peerId) {
    var p = rtc.peers[peerId];
    if (!p) return;
    if (p.negTimer) { clearTimeout(p.negTimer); p.negTimer = null; }
    if (p.discTimer) { clearTimeout(p.discTimer); p.discTimer = null; }
    try { if (p.pc) p.pc.close(); } catch (e) {}
    if (p.audioEl && p.audioEl.parentNode) {
      try { p.audioEl.pause(); p.audioEl.srcObject = null; p.audioEl.parentNode.removeChild(p.audioEl); } catch (e) {}
    }
    delete rtc.peers[peerId];
    delete rtc.remoteLevels[peerId];
  }

  function findAudioTransceiver(pc) {
    if (!pc || typeof pc.getTransceivers !== 'function') return null;
    var list = pc.getTransceivers();
    for (var i = 0; i < list.length; i++) {
      var tr = list[i];
      if ((tr.receiver && tr.receiver.track && tr.receiver.track.kind === 'audio') ||
          (tr.sender && tr.sender.track && tr.sender.track.kind === 'audio')) {
        return tr;
      }
    }
    return null;
  }

  function attachOrUpdatePeerMicTrack(pc) {
    var activeTrack = rtc.micEnabled ? getActiveOutgoingTrack() : null;
    var activeStream = rtc.micEnabled ? getActiveOutgoingStream() : null;
    var existingTr = findAudioTransceiver(pc);
    if (activeTrack && activeStream) {
      if (existingTr) {
        try { existingTr.direction = 'sendrecv'; } catch (e) {}
        if (existingTr.sender && existingTr.sender.replaceTrack && existingTr.sender.track !== activeTrack) {
          existingTr.sender.replaceTrack(activeTrack).then(function () {
            applyLowLatencySenderParams(pc);
          }).catch(function () {});
        } else {
          applyLowLatencySenderParams(pc);
        }
        return true;
      }
      try {
        pc.addTrack(activeTrack, activeStream);
        applyLowLatencySenderParams(pc);
        return true;
      } catch (e) {}
    } else if (existingTr) {
      if (existingTr.sender && existingTr.sender.track && existingTr.sender.replaceTrack) {
        existingTr.sender.replaceTrack(null).catch(function () {});
      }
      try { existingTr.direction = 'recvonly'; } catch (e) {}
    }
    return false;
  }

  function tuneOpusSdpLowLatency(sdp) {
    if (!sdp || typeof sdp !== 'string') return sdp;
    var eol = sdp.indexOf('\r\n') !== -1 ? '\r\n' : '\n';
    var lines = sdp.split(/\r?\n/);
    var inAudio = false;
    var opusPt = '';
    var rtpmapIdx = -1;
    var fmtpIdx = -1;
    var ptimeIdx = -1;

    for (var i = 0; i < lines.length; i++) {
      var ln = lines[i];
      if (ln.indexOf('m=') === 0) {
        inAudio = ln.indexOf('m=audio ') === 0;
        continue;
      }
      if (!inAudio) continue;
      if (!opusPt) {
        var rm = /^a=rtpmap:(\d+)\s+opus\/48000/i.exec(ln);
        if (rm) {
          opusPt = rm[1];
          rtpmapIdx = i;
        }
      }
      if (/^a=ptime:/i.test(ln)) {
        ptimeIdx = i;
      }
    }

    if (!opusPt) return sdp;

    inAudio = false;
    var fmtpPrefix = 'a=fmtp:' + opusPt + ' ';
    for (var j = 0; j < lines.length; j++) {
      var l2 = lines[j];
      if (l2.indexOf('m=') === 0) {
        inAudio = l2.indexOf('m=audio ') === 0;
        continue;
      }
      if (inAudio && l2.indexOf(fmtpPrefix) === 0) {
        fmtpIdx = j;
        break;
      }
    }

    var targetParams = 'minptime=10;ptime=10;maxptime=20;cbr=0;stereo=0;sprop-stereo=0;maxaveragebitrate=48000;maxplaybackrate=48000;useinbandfec=1;usedtx=0';
    var overrideKeys = {
      minptime: 1,
      ptime: 1,
      maxptime: 1,
      cbr: 1,
      stereo: 1,
      'sprop-stereo': 1,
      maxaveragebitrate: 1,
      maxplaybackrate: 1,
      useinbandfec: 1,
      usedtx: 1,
    };

    if (fmtpIdx !== -1) {
      var rawParams = lines[fmtpIdx].slice(fmtpPrefix.length);
      var parts = rawParams.split(';');
      var kept = [];
      for (var k = 0; k < parts.length; k++) {
        var part = parts[k].trim();
        if (!part) continue;
        var eq = part.indexOf('=');
        var key = (eq !== -1 ? part.slice(0, eq) : part).trim().toLowerCase();
        if (!overrideKeys[key]) kept.push(part);
      }
      kept.push(targetParams);
      lines[fmtpIdx] = fmtpPrefix + kept.join(';');
    } else if (rtpmapIdx !== -1) {
      lines.splice(rtpmapIdx + 1, 0, fmtpPrefix + targetParams);
      fmtpIdx = rtpmapIdx + 1;
      if (ptimeIdx > rtpmapIdx) ptimeIdx += 1;
    }

    if (ptimeIdx !== -1) {
      lines[ptimeIdx] = 'a=ptime:10';
    } else {
      var insertAt = fmtpIdx !== -1 ? fmtpIdx + 1 : rtpmapIdx + 1;
      lines.splice(insertAt, 0, 'a=ptime:10');
    }

    return lines.join(eol);
  }

  function setLocalDescriptionLowLatency(pc, desc) {
    if (!desc || !desc.sdp) return pc.setLocalDescription(desc);
    var tuned = { type: desc.type, sdp: tuneOpusSdpLowLatency(desc.sdp) };
    return pc.setLocalDescription(tuned).catch(function () {
      return pc.setLocalDescription(desc);
    });
  }

  function applyLowLatencyReceiverHints(pc, rttMs, jitterMs, lossPct) {
    if (!pc || typeof pc.getReceivers !== 'function') return;
    // Actively steer native NetEQ low in 'auto' mode instead of allowing 80-120ms default drift
    var loss = typeof lossPct === 'number' && isFinite(lossPct) ? lossPct : 0;
    var targetMs;
    if (rtc.jitterProfile === 'ultra') {
      targetMs = 15;
    } else if (rtc.jitterProfile === 'balanced') {
      targetMs = 45;
    } else if (rtc.jitterProfile === 'stable') {
      targetMs = 110;
    } else if (loss > 1) {
      targetMs = Math.max(45, Math.min(140, Math.round(45 + loss * 7 + (jitterMs || 8) * 2.2)));
    } else {
      targetMs = Math.max(16, Math.min(48, Math.round(16 + (jitterMs || 4) * 2.0)));
    }
    var recs = pc.getReceivers();
    for (var i = 0; i < recs.length; i++) {
      var rec = recs[i];
      if (!rec) continue;
      if (rec.track && rec.track.kind && rec.track.kind !== 'audio') continue;
      if ('jitterBufferTarget' in rec) {
        try { rec.jitterBufferTarget = targetMs; } catch (e) {}
      }
      if ('playoutDelayHint' in rec) {
        try { rec.playoutDelayHint = targetMs / 1000; } catch (e) {}
      }
    }
  }

  function applyLowLatencySenderParams(pc) {
    if (!pc || typeof pc.getSenders !== 'function') return;
    var senders = pc.getSenders();
    for (var i = 0; i < senders.length; i++) {
      var sender = senders[i];
      if (!sender || typeof sender.getParameters !== 'function' || typeof sender.setParameters !== 'function') continue;
      if (sender.track && sender.track.kind && sender.track.kind !== 'audio') continue;
      try {
        var params = sender.getParameters();
        if (!params) continue;
        if (!params.encodings || !params.encodings.length) {
          params.encodings = [{}];
        }
        for (var j = 0; j < params.encodings.length; j++) {
          params.encodings[j].priority = 'high';
          params.encodings[j].networkPriority = 'high';
          params.encodings[j].maxBitrate = 48000;
        }
        sender.setParameters(params).catch(function () {});
      } catch (e) {}
    }
  }

  function pollRtcLowLatencyStats() {
    var pids = Object.keys(rtc.peers);
    if (!pids.length) {
      computeActiveRouteInfo();
      return;
    }
    pids.forEach(function (pid) {
      var entry = rtc.peers[pid];
      if (!entry || !entry.pc) return;
      applyLowLatencyReceiverHints(entry.pc, entry.rttMs, entry.jitterMs, entry.lossPct);
      if (entry.p2pConnected && typeof entry.pc.getStats === 'function') {
        entry.pc.getStats().then(function (stats) {
          if (!stats || rtc.peers[pid] !== entry) return;
          var localCands = {};
          var remoteCands = {};
          var activePair = null;
          var foundRtt = null;
          var foundJitter = null;
          var lossPct = 0;
          var inboundPacketsRx = 0;

          stats.forEach(function (report) {
            if (!report) return;
            if (report.type === 'local-candidate') localCands[report.id] = report;
            else if (report.type === 'remote-candidate') remoteCands[report.id] = report;
          });

          stats.forEach(function (report) {
            if (!report) return;
            if (report.type === 'candidate-pair' && report.state === 'succeeded') {
              if (report.nominated || !activePair) {
                activePair = report;
              }
              if (typeof report.currentRoundTripTime === 'number' && isFinite(report.currentRoundTripTime)) {
                var ms = Math.max(1, Math.round(report.currentRoundTripTime * 1000));
                if (report.nominated || foundRtt === null || ms < foundRtt) {
                  foundRtt = ms;
                }
              }
            } else if (report.type === 'remote-inbound-rtp' && (report.kind === 'audio' || report.mediaType === 'audio')) {
              if (typeof report.roundTripTime === 'number' && isFinite(report.roundTripTime) && foundRtt === null) {
                foundRtt = Math.max(1, Math.round(report.roundTripTime * 1000));
              }
              if (typeof report.jitter === 'number' && isFinite(report.jitter)) {
                foundJitter = Math.max(0, Math.round(report.jitter * 1000));
              }
              if (typeof report.fractionLost === 'number' && isFinite(report.fractionLost)) {
                lossPct = Math.max(lossPct, Math.round(report.fractionLost * 100));
              }
            } else if (report.type === 'inbound-rtp' && (report.kind === 'audio' || report.mediaType === 'audio')) {
              if (typeof report.jitter === 'number' && isFinite(report.jitter)) {
                var inJit = Math.max(0, Math.round(report.jitter * 1000));
                if (foundJitter === null || inJit > foundJitter) foundJitter = inJit;
              }
              var lost = Number(report.packetsLost || 0);
              var rx = Number(report.packetsReceived || 0);
              if (rx > inboundPacketsRx) inboundPacketsRx = rx;
              if (entry.prevRxCount !== undefined && rx > entry.prevRxCount) {
                var dLost = Math.max(0, lost - (entry.prevLostCount || 0));
                var dRx = rx - entry.prevRxCount;
                if (dLost + dRx > 0) {
                  lossPct = Math.max(lossPct, Math.round((dLost / (dLost + dRx)) * 100));
                }
              }
              entry.prevLostCount = lost;
              entry.prevRxCount = rx;
            }
          });

          var routeType = 'P2P';
          if (activePair) {
            var lc = localCands[activePair.localCandidateId];
            var rc = remoteCands[activePair.remoteCandidateId];
            if ((lc && lc.candidateType === 'relay') || (rc && rc.candidateType === 'relay')) {
              routeType = 'TURN';
            }
          }

          var changed = false;
          if (entry.routeType !== routeType) {
            entry.routeType = routeType;
            changed = true;
          }
          if (foundRtt !== null && entry.rttMs !== foundRtt) {
            entry.rttMs = foundRtt;
            changed = true;
          }
          if (foundJitter !== null) entry.jitterMs = foundJitter;
          entry.lossPct = lossPct;

          if (entry.p2pConnected && inboundPacketsRx > 0) {
            if (!entry.hasRemoteTrack) {
              entry.hasRemoteTrack = true;
              changed = true;
            }
            syncRemoteAudioReceivers(entry);
            clearRelayPeerBuffer(pid);
          }

          applyLowLatencyReceiverHints(entry.pc, entry.rttMs, entry.jitterMs, entry.lossPct);
          if (changed) {
            sendVoiceWsMeta(false);
            refreshVoiceUiBadges();
          }
        }).catch(function () {});
      }
    });
  }

  function ensureRtcStatsMaintenance() {
    if (rtc.statsTimer) return;
    rtc.statsTimer = setInterval(pollRtcLowLatencyStats, 2000);
  }

  function scheduleNegotiatePeer(peerId, iceRestart) {
    var entry = rtc.peers[peerId];
    if (!entry || !entry.pc) return;
    if (iceRestart) entry.pendingIceRestart = true;
    if (entry.negTimer) clearTimeout(entry.negTimer);
    entry.negTimer = setTimeout(function () {
      entry.negTimer = null;
      var e = rtc.peers[peerId];
      if (!e || !e.pc) return;
      var pc = e.pc;
      if (e.makingOffer || pc.signalingState !== 'stable') return;
      var useRestart = Boolean(e.pendingIceRestart);
      e.pendingIceRestart = false;
      e.makingOffer = true;
      var offerOpts = useRestart ? { iceRestart: true } : undefined;
      pc.createOffer(offerOpts)
        .then(function (offer) { return setLocalDescriptionLowLatency(pc, offer); })
        .then(function () {
          sendRtcSignal(peerId, 'offer', { sdp: pc.localDescription });
        })
        .catch(function () {})
        .finally(function () { e.makingOffer = false; });
    }, 60);
  }

  function bindRemoteAudioStream(entry, remoteStream, track) {
    if (!entry || !remoteStream) return;
    if (entry.pc) applyLowLatencyReceiverHints(entry.pc, entry.rttMs, entry.jitterMs, entry.lossPct);
    entry.remoteStream = remoteStream;
    var primaryTrack = track || (remoteStream.getAudioTracks && remoteStream.getAudioTracks()[0]) || null;
    entry.hasRemoteTrack = Boolean(
      primaryTrack &&
      primaryTrack.readyState === 'live' &&
      (!primaryTrack.muted || (entry.p2pConnected && (entry.prevRxCount || 0) > 0))
    );
    if (entry.hasRemoteTrack && entry.p2pConnected && entry.peerId) {
      clearRelayPeerBuffer(entry.peerId);
    }

    if (!entry.audioEl) {
      var a = document.createElement('audio');
      a.autoplay = true;
      a.muted = false;
      a.setAttribute('playsinline', '');
      a.style.display = 'none';
      a.volume = stageState.voicesVolume;
      document.body.appendChild(a);
      entry.audioEl = a;
    }
    entry.audioEl.muted = false;
    entry.audioEl.volume = stageState.voicesVolume;
    if (entry.audioEl.srcObject !== remoteStream) {
      entry.audioEl.srcObject = remoteStream;
    }

    var tryPlayRemote = function () {
      if (!entry.audioEl || !entry.audioEl.srcObject) return;
      var pr = entry.audioEl.play();
      if (pr && typeof pr.then === 'function') {
        pr.then(function () {
          if (rtc.autoplayBlocked) {
            rtc.autoplayBlocked = false;
            refreshVoiceUiBadges();
          }
        }).catch(function () {
          rtc.autoplayBlocked = true;
          refreshVoiceUiBadges();
        });
      }
    };
    tryPlayRemote();
    if (primaryTrack && !primaryTrack.__karUnmuteBound) {
      primaryTrack.__karUnmuteBound = true;
      primaryTrack.onunmute = function () {
        entry.hasRemoteTrack = true;
        if (entry.p2pConnected && entry.peerId) clearRelayPeerBuffer(entry.peerId);
        tryPlayRemote();
        evaluateVoiceRelayNeed();
      };
      primaryTrack.onmute = function () {
        if (!(entry.p2pConnected && (entry.prevRxCount || 0) > 0)) {
          entry.hasRemoteTrack = false;
        }
      };
      primaryTrack.onended = function () {
        entry.hasRemoteTrack = false;
      };
    }

    var ctx = getAudioCtx();
    if (ctx && entry.analyserStream !== remoteStream) {
      try {
        var rSrc = ctx.createMediaStreamSource(remoteStream);
        var rAn = ctx.createAnalyser();
        rAn.fftSize = 512;
        rAn.smoothingTimeConstant = 0.65;
        rSrc.connect(rAn);
        entry.analyser = rAn;
        entry.timeBuf = new Float32Array(rAn.fftSize);
        entry.analyserStream = remoteStream;
      } catch (e) {}
    }
  }

  function syncRemoteAudioReceivers(entry) {
    if (!entry || !entry.pc || typeof entry.pc.getReceivers !== 'function') return;
    applyLowLatencyReceiverHints(entry.pc, entry.rttMs, entry.jitterMs, entry.lossPct);
    var recs = entry.pc.getReceivers();
    for (var i = 0; i < recs.length; i++) {
      var tr = recs[i] && recs[i].track;
      if (tr && tr.kind === 'audio' && tr.readyState === 'live') {
        var existingTracks = entry.remoteStream ? entry.remoteStream.getAudioTracks() : [];
        if (existingTracks.indexOf(tr) === -1) {
          bindRemoteAudioStream(entry, new window.MediaStream([tr]), tr);
        } else {
          if (!tr.muted || (entry.p2pConnected && (entry.prevRxCount || 0) > 0)) {
            entry.hasRemoteTrack = true;
            if (entry.p2pConnected && entry.peerId) clearRelayPeerBuffer(entry.peerId);
          }
          if (entry.audioEl && entry.audioEl.paused) {
            entry.audioEl.play().catch(function () {
              rtc.autoplayBlocked = true;
              refreshVoiceUiBadges();
            });
          }
        }
      }
    }
  }

  function ensurePeerConnection(peerId, isIncomingOffer) {
    var meId = API.me().playerId;
    if (!peerId || peerId === meId) return null;
    if (rtc.serverProfile === 'wss') return null;
    if (rtc.peers[peerId]) return rtc.peers[peerId];
    if (typeof window.RTCPeerConnection !== 'function') return null;

    var iceCfg = getActiveIceConfig();
    if (iceCfg.forceWss) return null;

    var pc;
    try {
      pc = new window.RTCPeerConnection({
        iceServers: iceCfg.iceServers,
        iceTransportPolicy: iceCfg.iceTransportPolicy || 'all',
        iceCandidatePoolSize: 4,
        bundlePolicy: 'max-bundle',
      });
    } catch (e) {
      pc = new window.RTCPeerConnection({ iceServers: iceCfg.iceServers });
    }
    var entry = {
      peerId: peerId,
      pc: pc,
      audioEl: null,
      remoteStream: null,
      analyser: null,
      timeBuf: null,
      level: 0,
      micOn: false,
      makingOffer: false,
      ignoreOffer: false,
      isSettingRemoteAnswerPending: false,
      pendingIce: [],
      negTimer: null,
      discTimer: null,
      pendingIceRestart: false,
      iceRetryCount: 0,
      p2pConnected: false,
      p2pFailed: false,
      hasRemoteTrack: false,
      rttMs: null,
      jitterMs: 5,
      lossPct: 0,
      routeType: iceCfg.iceTransportPolicy === 'relay' ? 'TURN' : 'P2P',
    };
    rtc.peers[peerId] = entry;
    ensureRtcStatsMaintenance();

    var activeTrack = rtc.micEnabled ? getActiveOutgoingTrack() : null;
    var activeStream = rtc.micEnabled ? getActiveOutgoingStream() : null;
    if (activeTrack && activeStream) {
      try {
        pc.addTrack(activeTrack, activeStream);
        applyLowLatencySenderParams(pc);
      } catch (e) {}
    } else if (!isIncomingOffer && typeof pc.addTransceiver === 'function') {
      // Only add recvonly transceiver when initiating an offer; incoming offer creates the matching m-line automatically
      try { pc.addTransceiver('audio', { direction: 'recvonly' }); } catch (e) {}
    }

    pc.onicecandidate = function (ev) {
      if (ev.candidate) {
        sendRtcSignal(peerId, 'ice', { candidate: ev.candidate.toJSON ? ev.candidate.toJSON() : ev.candidate });
      }
    };

    pc.onnegotiationneeded = function () {
      var polite = meId > peerId;
      if (polite && !rtc.micEnabled) return;
      scheduleNegotiatePeer(peerId, false);
    };

    pc.ontrack = function (ev) {
      var remoteStream = (ev.streams && ev.streams[0]) || new window.MediaStream([ev.track]);
      bindRemoteAudioStream(entry, remoteStream, ev.track || null);
      evaluateVoiceRelayNeed();
      refreshVoiceUiBadges();
    };

    var handleConnectivityChange = function () {
      var iceSt = pc.iceConnectionState || '';
      var connSt = pc.connectionState || '';
      var isConnected = iceSt === 'connected' || iceSt === 'completed' || connSt === 'connected';
      var isFailed = iceSt === 'failed' || connSt === 'failed';
      var isDisconnected = iceSt === 'disconnected' || connSt === 'disconnected';

      if (isConnected) {
        entry.p2pConnected = true;
        entry.p2pFailed = false;
        entry.iceRetryCount = 0;
        if (entry.discTimer) { clearTimeout(entry.discTimer); entry.discTimer = null; }
        syncRemoteAudioReceivers(entry);
        if (entry.hasRemoteTrack) clearRelayPeerBuffer(peerId);
        applyLowLatencyReceiverHints(pc, entry.rttMs, entry.jitterMs, entry.lossPct);
        applyLowLatencySenderParams(pc);
        setTimeout(pollRtcLowLatencyStats, 250);
        evaluateVoiceRelayNeed();
        refreshVoiceUiBadges();
        return;
      }

      entry.p2pConnected = false;

      if (isFailed) {
        entry.p2pFailed = true;
        evaluateVoiceRelayNeed();
        refreshVoiceUiBadges();
        if (entry.iceRetryCount < 2 && rtc.voicePeers[peerId]) {
          entry.iceRetryCount += 1;
          var polite = meId > peerId;
          if (!polite) {
            setTimeout(function () {
              if (rtc.peers[peerId] === entry) scheduleNegotiatePeer(peerId, true);
            }, 900 * entry.iceRetryCount);
          } else {
            sendRtcSignal(peerId, 'voice_renegotiate', {});
          }
        }
        return;
      }

      if (isDisconnected && !entry.discTimer) {
        entry.discTimer = setTimeout(function () {
          entry.discTimer = null;
          if (rtc.peers[peerId] !== entry || entry.p2pConnected) return;
          entry.p2pFailed = true;
          evaluateVoiceRelayNeed();
          refreshVoiceUiBadges();
          if (meId < peerId) scheduleNegotiatePeer(peerId, true);
          else sendRtcSignal(peerId, 'voice_renegotiate', {});
        }, 3200);
      }

      if (connSt === 'closed') {
        closePeer(peerId);
        evaluateVoiceRelayNeed();
        refreshVoiceUiBadges();
      }
    };

    pc.oniceconnectionstatechange = handleConnectivityChange;
    pc.onconnectionstatechange = handleConnectivityChange;

    return entry;
  }

  function handleRtcMessage(rawMsg, eventType) {
    if (!rawMsg) return;
    var meId = API.me().playerId;

    if (eventType === 'ready') {
      rtc.sseReady = true;
      if (rtc.micEnabled) {
        attachLocalTrackToAllPeers(API.getSnap());
        broadcastMicStateToPeers(true);
      }
      evaluateVoiceRelayNeed();
      refreshVoiceUiBadges();
      return;
    }

    if (eventType === 'voice_chunk') {
      handleIncomingVoiceChunk(rawMsg);
      return;
    }

    if (eventType === 'voice_peers' || eventType === 'peers' || Array.isArray(rawMsg.peers)) {
      rtc.sseReady = true;
      var peerArr = Array.isArray(rawMsg.peers) ? rawMsg.peers : [];
      var activeMap = {};
      peerArr.forEach(function (item) {
        var pid = typeof item === 'string' ? item : (item && item.peerId);
        if (!pid) return;
        activeMap[pid] = typeof item === 'object' ? item : { peerId: pid };
      });
      rtc.voicePeers = activeMap;

      Object.keys(rtc.peers).forEach(function (existingId) {
        if (!activeMap[existingId]) closePeer(existingId);
      });

      Object.keys(activeMap).forEach(function (pid) {
        if (pid === meId) return;
        if (!rtc.peers[pid]) {
          if (meId < pid || rtc.micEnabled) {
            ensurePeerConnection(pid, false);
            scheduleNegotiatePeer(pid, false);
          }
        } else if (rtc.micEnabled) {
          attachOrUpdatePeerMicTrack(rtc.peers[pid].pc);
        }
      });
      if (rtc.micEnabled) {
        broadcastMicStateToPeers(true);
      }
      evaluateVoiceRelayNeed();
      refreshVoiceUiBadges();
      return;
    }

    var from = rawMsg.fromPeerId || rawMsg.from || rawMsg.senderId || '';
    var to = rawMsg.toPeerId || rawMsg.to || rawMsg.targetId || '';
    var payload = rawMsg.payload || rawMsg.data || rawMsg;
    var type = (payload && payload.type) || rawMsg.type || eventType || '';

    if (!from || from === meId) return;
    if (to && to !== '*' && to !== meId) return;

    if (type === 'leave' || type === 'peer_left') {
      closePeer(from);
      evaluateVoiceRelayNeed();
      refreshVoiceUiBadges();
      return;
    }

    if (type === 'voice_renegotiate') {
      if (meId < from && rtc.voicePeers[from]) {
        closePeer(from);
        ensurePeerConnection(from, false);
        scheduleNegotiatePeer(from, false);
      }
      return;
    }

    if (type === 'hello' || type === 'peer_joined' || type === 'mic_state') {
      var entryH = ensurePeerConnection(from, meId > from);
      if (entryH && typeof payload.micOn === 'boolean') entryH.micOn = payload.micOn;
      if (meId < from && entryH && (!entryH.p2pConnected || rtc.micEnabled)) {
        attachOrUpdatePeerMicTrack(entryH.pc);
        scheduleNegotiatePeer(from, false);
      }
      refreshVoiceUiBadges();
      return;
    }

    var entry = ensurePeerConnection(from, type === 'offer');
    if (!entry) return;
    var pc = entry.pc;

    if (type === 'offer') {
      var desc = payload.sdp || rawMsg.sdp;
      if (!desc) return;
      var polite = meId > from;
      var readyForOffer = !entry.makingOffer && (pc.signalingState === 'stable' || entry.isSettingRemoteAnswerPending);
      var offerCollision = !readyForOffer;
      entry.ignoreOffer = !polite && offerCollision;
      if (entry.ignoreOffer) return;

      var prepPromise = (polite && pc.signalingState !== 'stable')
        ? pc.setLocalDescription({ type: 'rollback' }).catch(function () {})
        : Promise.resolve();

      prepPromise
        .then(function () { return pc.setRemoteDescription(new window.RTCSessionDescription(desc)); })
        .then(function () {
          syncRemoteAudioReceivers(entry);
          // Ensure our own microphone track is attached to the negotiated audio transceiver before creating the answer
          if (rtc.micEnabled) {
            attachOrUpdatePeerMicTrack(pc);
          }
          return pc.createAnswer();
        })
        .then(function (ans) { return setLocalDescriptionLowLatency(pc, ans); })
        .then(function () {
          sendRtcSignal(from, 'answer', { sdp: pc.localDescription });
          flushPendingIce(entry);
        })
        .catch(function () {});
      return;
    }

    if (type === 'answer') {
      var ansDesc = payload.sdp || rawMsg.sdp;
      if (!ansDesc || pc.signalingState === 'stable') return;
      entry.isSettingRemoteAnswerPending = true;
      pc.setRemoteDescription(new window.RTCSessionDescription(ansDesc))
        .then(function () {
          syncRemoteAudioReceivers(entry);
          flushPendingIce(entry);
        })
        .catch(function () {})
        .finally(function () {
          entry.isSettingRemoteAnswerPending = false;
        });
      return;
    }

    if (type === 'ice') {
      var cand = payload.candidate || rawMsg.candidate;
      if (!cand) return;
      if (pc.remoteDescription && pc.remoteDescription.type) {
        pc.addIceCandidate(new window.RTCIceCandidate(cand)).catch(function () {});
      } else {
        entry.pendingIce.push(cand);
      }
    }
  }

  function flushPendingIce(entry) {
    if (!entry || !entry.pc || !entry.pendingIce.length) return;
    var list = entry.pendingIce.slice();
    entry.pendingIce = [];
    list.forEach(function (c) {
      entry.pc.addIceCandidate(new window.RTCIceCandidate(c)).catch(function () {});
    });
  }

  function ensureRtcSignalingConnected() {
    var roomId = API.boot && API.boot.roomId;
    var me = API.me();
    var meId = me.playerId;
    if (!roomId || !meId) return;
    rtc.peerId = meId;
    connectVoiceWs(false);
    if (typeof window.EventSource !== 'function') return;
    if (rtc.sse && rtc.sseRoomId === roomId) return;
    if (rtc.sseConnectingRoomId === roomId) return;

    rtc.sseConnectingRoomId = roomId;
    loadKaraokeIceServers().then(function () {
      if (rtc.sseConnectingRoomId !== roomId) return;
      if (rtc.sse && rtc.sseRoomId === roomId) return;

      if (rtc.sse) {
        try { rtc.sse.close(); } catch (e) {}
      }
      rtc.sseRoomId = roomId;
      rtc.sseReady = false;
      var curMe = API.me();
      var url = '/api/games/karaoke/rooms/' + encodeURIComponent(roomId) + '/rtc-events?peerId=' + encodeURIComponent(curMe.playerId || meId) +
        '&name=' + encodeURIComponent(curMe.name || me.name || 'Певец') +
        '&avatar=' + encodeURIComponent(curMe.avatar || me.avatar || 'G') +
        '&color=' + encodeURIComponent(curMe.color || me.color || '#ffdb4d');
      var es = new window.EventSource(url);
      rtc.sse = es;

      var onRaw = function (evName) {
        return function (e) {
          try {
            var parsed = JSON.parse(e.data);
            handleRtcMessage(parsed, evName);
          } catch (err) {}
        };
      };

      es.onmessage = onRaw('');
      ['ready', 'voice_peers', 'voice_signal', 'voice_chunk', 'signal', 'peers', 'peer_joined', 'peer_left', 'offer', 'answer', 'ice', 'mic_state'].forEach(function (evName) {
        es.addEventListener(evName, onRaw(evName));
      });
    });
  }

  function attachLocalTrackToAllPeers(snap) {
    var meId = API.me().playerId;
    var audioTrack = getActiveOutgoingTrack();
    if (!audioTrack) return;

    var targetSet = {};
    Object.keys(rtc.voicePeers).forEach(function (pid) { if (pid !== meId) targetSet[pid] = true; });
    ((snap && snap.players) || []).forEach(function (pl) {
      if (pl && pl.playerId && pl.playerId !== meId && rtc.voicePeers[pl.playerId]) targetSet[pl.playerId] = true;
    });

    Object.keys(targetSet).forEach(function (pid) {
      var entry = ensurePeerConnection(pid, false);
      if (!entry) return;
      attachOrUpdatePeerMicTrack(entry.pc);
      scheduleNegotiatePeer(pid, false);
    });
  }

  function buildMicConstraints(includeLatency) {
    var proc = !rtc.rawMicMode;
    var c = {
      echoCancellation: proc,
      noiseSuppression: proc,
      autoGainControl: proc,
    };
    if (includeLatency) c.latency = 0;
    return c;
  }

  function applyMicConstraintsLive() {
    if (!rtc.micEnabled || !rtc.rawStream) return;
    var tracks = rtc.rawStream.getAudioTracks ? rtc.rawStream.getAudioTracks() : [];
    var track = tracks[0] || null;
    var targetProc = !rtc.rawMicMode;
    var reacquire = function () {
      if (!rtc.micEnabled || !navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) return;
      var prevStream = rtc.rawStream;
      navigator.mediaDevices.getUserMedia({ audio: buildMicConstraints(true) })
        .catch(function () {
          return navigator.mediaDevices.getUserMedia({ audio: buildMicConstraints(false) });
        })
        .then(function (newStream) {
          if (!rtc.micEnabled) {
            newStream.getTracks().forEach(function (t) { try { t.stop(); } catch (e) {} });
            return;
          }
          rtc.rawStream = newStream;
          setupLocalMicDsp(newStream);
          syncOutgoingTrackMode();
          if (prevStream && prevStream !== newStream) {
            prevStream.getTracks().forEach(function (t) { try { t.stop(); } catch (e) {} });
          }
          evaluateVoiceRelayNeed();
          refreshVoiceUiBadges();
        })
        .catch(function () {});
    };

    if (track && typeof track.applyConstraints === 'function') {
      track.applyConstraints(buildMicConstraints(false)).then(function () {
        if (typeof track.getSettings === 'function') {
          var st = track.getSettings();
          if (st && typeof st.echoCancellation === 'boolean' && st.echoCancellation !== targetProc) {
            reacquire();
          }
        }
      }).catch(reacquire);
    } else {
      reacquire();
    }
  }

  function toggleLiveMicrophone() {
    resumeAllRemoteVoices();
    if (rtc.micEnabled) {
      rtc.micEnabled = false;
      rtc.micMuted = false;
      teardownLocalMicDsp();
      if (rtc.rawStream) {
        rtc.rawStream.getTracks().forEach(function (t) { try { t.stop(); } catch (e) {} });
        rtc.rawStream = null;
      }
      Object.keys(rtc.peers).forEach(function (pid) {
        var entry = rtc.peers[pid];
        if (entry && entry.pc) {
          attachOrUpdatePeerMicTrack(entry.pc);
          scheduleNegotiatePeer(pid, false);
        }
      });
      broadcastMicStateToPeers(false);
      API.sfx.click();
      API.toast('Микрофон выключен');
      refreshVoiceUiBadges();
      return;
    }

    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      API.sfx.buzz();
      API.toast('Браузер не поддерживает микрофон (нужен HTTPS или localhost).');
      return;
    }

    // Unlock/create AudioContext synchronously inside user gesture BEFORE permission prompt expires it
    var preCtx = getAudioCtx();
    if (preCtx && preCtx.state === 'suspended') preCtx.resume().catch(function () {});

    ensureRtcSignalingConnected();
    var audioConstraints = buildMicConstraints(true);
    var fallbackConstraints = buildMicConstraints(false);
    navigator.mediaDevices.getUserMedia({ audio: audioConstraints })
      .catch(function (err) {
        var name = err && err.name ? String(err.name) : '';
        if (name !== 'NotAllowedError' && name !== 'PermissionDeniedError' && name !== 'NotFoundError' && name !== 'AbortError') {
          return navigator.mediaDevices.getUserMedia({ audio: fallbackConstraints });
        }
        throw err;
      })
      .then(function (stream) {
      rtc.rawStream = stream;
      rtc.micEnabled = true;
      rtc.micMuted = false;
      rtc.micEnabledAtMs = Date.now();
      setupLocalMicDsp(stream);
      attachLocalTrackToAllPeers(API.getSnap());
      broadcastMicStateToPeers(true);
      sendVoiceWsMeta(true);
      evaluateVoiceRelayNeed();
      API.sfx.pop();
      API.toast('Микрофон в эфире · друзья в комнате тебя слышат');
      refreshVoiceUiBadges();
    }).catch(function () {
      API.sfx.buzz();
      API.toast('Не удалось получить доступ к микрофону. Разреши доступ в браузере.');
    });
  }

  function setRemoteVoicesVolume(v) {
    var vol = Math.max(0, Math.min(1, Number(v) || 0));
    stageState.voicesVolume = vol;
    Object.keys(rtc.peers).forEach(function (pid) {
      var p = rtc.peers[pid];
      if (p && p.audioEl) p.audioEl.volume = vol;
    });
    if (rtc.relayMasterGain) {
      rtc.relayMasterGain.gain.value = vol;
    }
    resumeAllRemoteVoices();
  }

  function reconnectVoiceWithProfile(profileId) {
    var valid = ['auto', 'ru', 'eu', 'relay', 'wss'];
    var nextProfile = valid.indexOf(profileId) !== -1 ? profileId : rtc.serverProfile;
    rtc.serverProfile = nextProfile;
    writeStorage('kar_voice_srv', nextProfile);

    // Tear down stale RTCPeerConnections and NetEQ playheads cleanly
    Object.keys(rtc.peers).forEach(closePeer);
    rtc.relayPeerState = {};
    rtc.relayPlayHeads = {};
    if (rtc.relaySending) stopVoiceRelaySender();

    connectVoiceWs(nextProfile === 'wss');

    if (nextProfile !== 'wss') {
      var meId = API.me().playerId;
      Object.keys(rtc.voicePeers).forEach(function (pid) {
        if (!pid || pid === meId) return;
        if (meId < pid || rtc.micEnabled) {
          ensurePeerConnection(pid, false);
          scheduleNegotiatePeer(pid, false);
        } else {
          sendRtcSignal(pid, 'voice_renegotiate', {});
        }
      });
    }

    evaluateVoiceRelayNeed();
    sendVoiceWsMeta(true);
    refreshVoiceUiBadges();
    var opt = findVoiceServerOpt(nextProfile);
    API.toast('Сервер голоса: ' + opt.label + ' · переподключение');
  }

  function setJitterProfile(jitId) {
    var valid = ['auto', 'ultra', 'balanced', 'stable'];
    if (valid.indexOf(jitId) === -1) return;
    rtc.jitterProfile = jitId;
    writeStorage('kar_voice_jit', jitId);
    Object.keys(rtc.peers).forEach(function (pid) {
      var entry = rtc.peers[pid];
      if (entry && entry.pc) {
        applyLowLatencyReceiverHints(entry.pc, entry.rttMs, entry.jitterMs, entry.lossPct);
      }
    });
    refreshVoiceUiBadges();
  }

  function toggleAutoSyncComp() {
    rtc.autoSyncComp = !rtc.autoSyncComp;
    writeStorage('kar_auto_sync', rtc.autoSyncComp ? '1' : '0');
    refreshVoiceUiBadges();
    API.toast(rtc.autoSyncComp ? 'Авто-поправка ритма по пингу включена' : 'Авто-поправка ритма выключена');
  }

  function computeVoiceStatusText() {
    var info = computeActiveRouteInfo();
    var srvOpt = findVoiceServerOpt(rtc.serverProfile);
    if (rtc.serverProfile === 'wss') {
      return info.rttMs !== null ? (info.route + ' · ' + info.rttMs + ' мс') : (info.route + ' · Подключение');
    }
    if (!info.otherCount) {
      return info.rttMs !== null ? (srvOpt.shortLabel + ' · ' + info.rttMs + ' мс') : (srvOpt.shortLabel + ' · Готов');
    }
    if (info.p2pCount === info.otherCount) {
      return info.rttMs !== null
        ? (srvOpt.shortLabel + ' · ' + info.route + ' ' + info.rttMs + ' мс')
        : (srvOpt.shortLabel + ' · ' + info.route);
    }
    if (rtc.relaySending || info.relayRxActive) {
      return info.rttMs !== null
        ? (info.route + ' · ' + info.rttMs + ' мс')
        : (info.route + ' · ' + info.otherCount + ' в голосе');
    }
    if (info.p2pCount > 0) {
      return info.rttMs !== null
        ? (info.route + ' ' + info.p2pCount + '/' + info.otherCount + ' · ' + info.rttMs + ' мс')
        : (info.route + ' ' + info.p2pCount + '/' + info.otherCount);
    }
    return srvOpt.shortLabel + ' · Подключение';
  }

  function getPeerRouteChipInfo(pid) {
    var meId = API.me().playerId;
    if (!pid || pid === meId) return { text: '', cls: '' };
    var p = rtc.peers[pid];
    var meta = rtc.peerMeta[pid];
    var nowMs = Date.now();
    var relayRecent = Boolean(rtc.relayLastRxAt[pid] && nowMs - rtc.relayLastRxAt[pid] < 8000);

    if (rtc.serverProfile !== 'wss' && p && p.p2pConnected) {
      var rType = p.routeType === 'TURN' ? 'TURN' : 'P2P';
      var pRtt = typeof p.rttMs === 'number' && isFinite(p.rttMs) ? Math.round(p.rttMs) : null;
      return {
        text: pRtt !== null ? (rType + ' ' + pRtt + 'мс') : rType,
        cls: pRtt === null ? 'good' : (pRtt <= 65 ? 'good' : (pRtt <= 135 ? 'warn' : 'bad')),
      };
    }

    var myWssRtt = rtc.wsRttMs !== null ? rtc.wsRttMs : rtc.serverRttMs;
    var peerWssRtt = (meta && meta.route === 'WSS' && typeof meta.rttMs === 'number' && isFinite(meta.rttMs))
      ? meta.rttMs
      : null;
    var estWssRtt = myWssRtt !== null
      ? Math.round(myWssRtt + (peerWssRtt !== null ? peerWssRtt : 0))
      : peerWssRtt;

    if (
      rtc.serverProfile === 'wss' ||
      relayRecent ||
      (p && p.p2pFailed) ||
      (rtc.relaySending && (!p || !p.p2pConnected))
    ) {
      var wRoute = rtc.wsReady ? 'WSS' : 'HTTP';
      return {
        text: estWssRtt !== null ? (wRoute + ' ' + estWssRtt + 'мс') : wRoute,
        cls: estWssRtt === null ? 'warn' : (estWssRtt <= 75 ? 'good' : (estWssRtt <= 150 ? 'warn' : 'bad')),
      };
    }

    if (p) {
      return { text: 'ICE…', cls: 'warn' };
    }
    if (rtc.voicePeers[pid] || meta) {
      var fbRoute = rtc.wsReady ? 'WSS' : 'ICE';
      return {
        text: (fbRoute === 'WSS' && estWssRtt !== null) ? ('WSS ' + estWssRtt + 'мс') : fbRoute,
        cls: 'warn',
      };
    }
    return { text: '', cls: '' };
  }

  function buildPeerRoutesListHtml(snap) {
    var meId = API.me().playerId;
    var players = (snap && snap.players) || [];
    var friends = players.filter(function (pl) { return pl && pl.playerId && pl.playerId !== meId; });
    if (!friends.length) {
      return '<span style="font-size:11.5px;color:#6c6c78">Когда друзья войдут в комнату, здесь появится маршрут и пинг до каждого.</span>';
    }
    return '<div class="kar-peer-net-list">' +
      friends.map(function (pl) {
        var chip = getPeerRouteChipInfo(pl.playerId);
        var txt = chip.text || 'Ожидание';
        var cls = chip.cls ? (' ' + chip.cls) : '';
        return '<span class="kar-peer-net-row">' +
          '<span>' + API.esc(pl.name || 'Друг') + '</span>' +
          '<span class="kar-peer-net' + cls + '" data-kar-peer-net="' + API.esc(pl.playerId) + '">' + API.esc(txt) + '</span>' +
        '</span>';
      }).join('') +
    '</div>';
  }

  function refreshVoiceUiBadges() {
    var info = computeActiveRouteInfo();
    var statusText = computeVoiceStatusText();
    var dotClass = info.rttMs === null
      ? ''
      : (info.rttMs <= 70 ? 'good' : (info.rttMs <= 140 ? 'warn' : 'bad'));
    var activePreset = findVoiceFxPreset(rtc.voiceFx);

    document.querySelectorAll('[data-kar-mic-toggle]').forEach(function (btn) {
      btn.classList.toggle('on', rtc.micEnabled && !rtc.micMuted);
      btn.classList.toggle('muted', rtc.micEnabled && rtc.micMuted);
      var lbl = btn.querySelector('[data-kar-mic-lbl]');
      if (lbl) {
        var routeSuffix = info.route ? (' (' + info.route + ')') : '';
        lbl.textContent = !rtc.micEnabled
          ? 'Включить микрофон'
          : (rtc.micMuted ? 'Микрофон на паузе' : ('В эфире' + routeSuffix));
      }
      var ico = btn.querySelector('[data-kar-mic-ico]');
      if (ico) {
        ico.innerHTML = (rtc.micEnabled && rtc.micMuted) ? ICONS.micOff : ICONS.mic;
      }
    });
    document.querySelectorAll('[data-kar-mute-btn]').forEach(function (btn) {
      btn.disabled = !rtc.micEnabled;
      btn.classList.toggle('active', rtc.micEnabled && rtc.micMuted);
      btn.textContent = rtc.micMuted ? 'Вкл. голос' : 'Мьют';
    });
    document.querySelectorAll('[data-kar-reverb-btn]').forEach(function (btn) {
      btn.classList.toggle('active', rtc.reverbOn || rtc.voiceFx === 'concert');
    });
    document.querySelectorAll('[data-kar-monitor-btn]').forEach(function (btn) {
      btn.classList.toggle('active', rtc.monitorOn);
    });
    document.querySelectorAll('[data-kar-gate-btn]').forEach(function (btn) {
      btn.classList.toggle('active', rtc.autoGateOn);
      btn.textContent = rtc.autoGateOn ? 'Авто-гейт: ВКЛ' : 'Авто-гейт';
    });
    document.querySelectorAll('[data-kar-raw-mic]').forEach(function (btn) {
      btn.classList.toggle('active', Boolean(rtc.rawMicMode));
    });
    document.querySelectorAll('[data-kar-voice-status]').forEach(function (el) {
      el.textContent = statusText;
    });
    document.querySelectorAll('[data-kar-srv-dot]').forEach(function (dot) {
      dot.className = 'kar-srv-dot' + (dotClass ? (' ' + dotClass) : '');
    });
    document.querySelectorAll('[data-kar-srv-toggle]').forEach(function (btn) {
      btn.classList.toggle('open', rtc.voiceDrawerOpen);
    });
    document.querySelectorAll('[data-kar-srv-drawer]').forEach(function (drw) {
      drw.classList.toggle('hidden', !rtc.voiceDrawerOpen);
    });
    document.querySelectorAll('[data-kar-srv-opt]').forEach(function (btn) {
      btn.classList.toggle('active', btn.getAttribute('data-kar-srv-opt') === rtc.serverProfile);
    });
    document.querySelectorAll('[data-kar-jit-opt]').forEach(function (btn) {
      btn.classList.toggle('active', btn.getAttribute('data-kar-jit-opt') === rtc.jitterProfile);
    });
    var leadMsNow = computeLocalTrackLeadMs();
    document.querySelectorAll('[data-kar-autosync-btn]').forEach(function (btn) {
      btn.classList.toggle('active', rtc.autoSyncComp);
      btn.textContent = rtc.autoSyncComp
        ? (leadMsNow > 0 ? ('Авто-упреждение: +' + leadMsNow + ' мс') : 'Авто-упреждение: ВКЛ')
        : 'Авто-упреждение: ВЫКЛ';
    });
    var syncTelemetryTxt = rtc.autoSyncComp
      ? ('Авто-синхрон: активен · Упреждение +' + leadMsNow + ' мс · Маршрут ' + (info.route || 'WSS'))
      : ('Авто-синхрон: выкл · Маршрут ' + (info.route || 'WSS'));
    document.querySelectorAll('[data-kar-sync-telemetry]').forEach(function (el) {
      el.textContent = syncTelemetryTxt;
    });
    document.querySelectorAll('[data-kar-srv-readout]').forEach(function (el) {
      var rttStr = info.rttMs !== null ? (info.rttMs + ' мс') : '—';
      el.textContent = 'Маршрут: ' + (info.route || '—') + ' · Пинг: ' + rttStr;
    });
    var capDotShow = rtc.micEnabled || rtc.voiceFx !== 'clean';
    document.querySelectorAll('[data-kar-cap-dot]').forEach(function (dot) {
      dot.classList.toggle('hidden', !capDotShow);
      dot.classList.toggle('muted', Boolean(rtc.micEnabled && rtc.micMuted));
      dot.classList.toggle('fx', Boolean(!rtc.micMuted && rtc.voiceFx !== 'clean'));
    });

    // Live Voice FX pills & Auto-Tune tuner bar sync
    document.querySelectorAll('[data-kar-fx]').forEach(function (btn) {
      var isAct = btn.getAttribute('data-kar-fx') === rtc.voiceFx;
      btn.classList.toggle('active', isAct);
      btn.classList.toggle('is-roulette', isAct && rtc.rouletteActive);
    });
    document.querySelectorAll('[data-kar-at-bar]').forEach(function (bar) {
      bar.classList.toggle('hidden', rtc.voiceFx !== 'autotune');
    });
    document.querySelectorAll('[data-kar-at-key]').forEach(function (sel) {
      if (String(sel.value) !== String(rtc.atKeyRoot)) sel.value = String(rtc.atKeyRoot);
    });
    document.querySelectorAll('[data-kar-at-scale]').forEach(function (sel) {
      if (String(sel.value) !== String(rtc.atScale)) sel.value = String(rtc.atScale);
    });
    document.querySelectorAll('[data-kar-at-str]').forEach(function (btn) {
      var v = Number(btn.getAttribute('data-kar-at-str') || 0);
      btn.classList.toggle('active', Math.abs(v - rtc.atStrength) < 0.05);
    });
    document.querySelectorAll('[data-kar-fx-cur]').forEach(function (el) {
      el.textContent = rtc.rouletteActive ? ('AUTO: ' + activePreset.label) : activePreset.label;
    });

    // Peer live FX and route/ping badges in singers dock & Server panel
    var meId = API.me().playerId;
    document.querySelectorAll('[data-kar-peer-fx]').forEach(function (badge) {
      var pid = badge.getAttribute('data-kar-peer-fx');
      var fxId = pid === meId ? rtc.voiceFx : (rtc.peerMeta[pid] ? rtc.peerMeta[pid].fx : 'clean');
      var pr = findVoiceFxPreset(fxId);
      if (pr && pr.badge) {
        badge.textContent = pr.badge;
        badge.classList.remove('hidden');
      } else {
        badge.textContent = '';
        badge.classList.add('hidden');
      }
    });
    document.querySelectorAll('[data-kar-srv-peers]').forEach(function (wrap) {
      wrap.innerHTML = buildPeerRoutesListHtml(API.getSnap());
    });
    document.querySelectorAll('[data-kar-peer-net]').forEach(function (badge) {
      var pid = badge.getAttribute('data-kar-peer-net');
      var chip = getPeerRouteChipInfo(pid);
      var inServerRow = Boolean(badge.closest && badge.closest('.kar-peer-net-row'));
      if (chip.text) {
        badge.textContent = chip.text;
        badge.className = 'kar-peer-net' + (chip.cls ? (' ' + chip.cls) : '');
      } else if (inServerRow) {
        badge.textContent = 'Ожидание';
        badge.className = 'kar-peer-net';
      } else {
        badge.textContent = '';
        badge.className = 'kar-peer-net hidden';
      }
    });

    document.querySelectorAll('[data-kar-unlock-voice]').forEach(function (btn) {
      btn.style.display = rtc.autoplayBlocked ? 'inline-flex' : 'none';
    });
  }

  window.addEventListener('beforeunload', function () {
    stopVoiceRelaySender();
    disconnectVoiceWs();
    if (clockCalibTimer) { clearInterval(clockCalibTimer); clockCalibTimer = null; }
    if (rtc.statsTimer) { clearInterval(rtc.statsTimer); rtc.statsTimer = null; }
    if (rtc.relayWorkletUrl) {
      try { URL.revokeObjectURL(rtc.relayWorkletUrl); } catch (e) {}
      rtc.relayWorkletUrl = '';
    }
    if (rtc.fxWorkletUrl) {
      try { URL.revokeObjectURL(rtc.fxWorkletUrl); } catch (e) {}
      rtc.fxWorkletUrl = '';
    }
    Object.keys(rtc.peers).forEach(closePeer);
    if (rtc.sse) { try { rtc.sse.close(); } catch (e) {} }
    if (rtc.rawStream) {
      rtc.rawStream.getTracks().forEach(function (t) { try { t.stop(); } catch (e) {} });
    }
  });

  // ── 6. YouTube IFrame API Loader & Utilities ──
  var ytApiLoading = false;
  var ytApiCallbacks = [];

  function loadYoutubeApi(cb) {
    if (window.YT && window.YT.Player) {
      cb();
      return;
    }
    ytApiCallbacks.push(cb);
    if (ytApiLoading) return;
    ytApiLoading = true;
    var prev = window.onYouTubeIframeAPIReady;
    window.onYouTubeIframeAPIReady = function () {
      if (typeof prev === 'function') { try { prev(); } catch (e) {} }
      var list = ytApiCallbacks.slice();
      ytApiCallbacks = [];
      list.forEach(function (fn) { try { fn(); } catch (e) {} });
    };
    var s = document.createElement('script');
    s.src = 'https://www.youtube.com/iframe_api';
    s.async = true;
    document.head.appendChild(s);
  }

  function extractYoutubeId(raw) {
    if (!raw || typeof raw !== 'string') return '';
    var s = raw.trim();
    if (/^[a-zA-Z0-9_-]{11}$/.test(s)) return s;
    var m = s.match(/(?:v=|\/embed\/|youtu\.be\/|\/shorts\/|\/live\/)([a-zA-Z0-9_-]{11})/);
    return m ? m[1] : '';
  }

  function fmtSec(sec) {
    var s = Math.max(0, Math.floor(Number(sec) || 0));
    var m = Math.floor(s / 60);
    var r = s % 60;
    return m + ':' + (r < 10 ? '0' : '') + r;
  }

  function fmtOffset(sec) {
    var v = Number(sec) || 0;
    return (v > 0 ? '+' : '') + v.toFixed(1) + 'с';
  }

  function parseLrcOrPlainText(rawText, totalDurationSec) {
    var text = String(rawText || '').trim();
    if (!text) return [];
    var rawLines = text.split(/\r?\n/);
    var synced = [];
    var plain = [];
    var timeRe = /\[(\d{1,2}):(\d{2})(?:[.:](\d{1,3}))?\]/g;

    for (var i = 0; i < rawLines.length; i++) {
      var ln = rawLines[i].trim();
      if (!ln) continue;
      var times = [];
      var m;
      timeRe.lastIndex = 0;
      while ((m = timeRe.exec(ln)) !== null) {
        var mins = parseInt(m[1], 10) || 0;
        var secs = parseInt(m[2], 10) || 0;
        var fracStr = m[3] || '0';
        var frac = fracStr.length === 3 ? parseInt(fracStr, 10) / 1000 : parseInt(fracStr, 10) / 100;
        times.push(Number((mins * 60 + secs + frac).toFixed(2)));
      }
      var cleanTxt = ln.replace(timeRe, '').trim();
      if (!cleanTxt) continue;
      if (times.length > 0) {
        times.forEach(function (t) {
          synced.push({ startSec: t, text: cleanTxt });
        });
      } else if (!/^\[[a-z]+:/i.test(ln)) {
        plain.push(cleanTxt);
      }
    }

    if (synced.length > 0) {
      synced.sort(function (a, b) { return a.startSec - b.startSec; });
      return synced.slice(0, 180).map(function (item, idx) {
        var next = synced[idx + 1];
        var end = next ? Math.max(item.startSec + 0.5, next.startSec - 0.05) : item.startSec + 4.0;
        return {
          id: 'l-' + idx,
          startSec: item.startSec,
          endSec: Number(end.toFixed(2)),
          text: item.text,
          isChorus: false,
        };
      });
    }

    var dur = Math.max(20, Number(totalDurationSec) || 60);
    var usable = Math.max(12, dur - 4);
    var step = usable / Math.max(1, plain.length);
    return plain.slice(0, 180).map(function (pTxt, idx) {
      var st = Number((2 + idx * step).toFixed(2));
      var en = Number((st + Math.max(1.6, step - 0.12)).toFixed(2));
      return {
        id: 'p-' + idx,
        startSec: st,
        endSec: en,
        text: pTxt,
        isChorus: false,
      };
    });
  }

  // ── 7. Snapshot Normalization & Full-Track Metadata Helpers ──
  function findPlayer(snap, pid) {
    var list = (snap && snap.players) || [];
    for (var i = 0; i < list.length; i++) {
      if (list[i].playerId === pid) return list[i];
    }
    return null;
  }

  function normTrack(raw) {
    if (!raw) return null;
    var rawLines = Array.isArray(raw.lines) ? raw.lines : (Array.isArray(raw.lyrics) ? raw.lyrics : []);
    var lines = rawLines.map(function (ln, idx) {
      var st = typeof ln.startSec === 'number' ? ln.startSec : (typeof ln.t === 'number' ? ln.t : (typeof ln.timeSec === 'number' ? ln.timeSec : idx * 3.5));
      var nextLn = rawLines[idx + 1];
      var nextSt = nextLn && (typeof nextLn.startSec === 'number' ? nextLn.startSec : (typeof nextLn.t === 'number' ? nextLn.t : null));
      var en = typeof ln.endSec === 'number' ? ln.endSec : (nextSt !== null && nextSt > st ? nextSt : st + 3.6);
      var sec = ln.section || 'verse';
      var assignee = ln.assignedTo || ln.singerId || ln.playerId || 'ALL';
      return {
        id: ln.id || ('kl-' + (idx + 1)),
        index: idx,
        startSec: st,
        endSec: Math.max(st + 0.45, en),
        text: String(ln.text || ''),
        section: sec,
        assignedTo: assignee,
        singerId: assignee,
        isChorus: Boolean(ln.isChorus || ln.chorus || sec === 'chorus' || assignee === 'ALL'),
        challenge: ln.challengeTag || ln.challenge || ln.modifier || '',
        fxTag: ln.fxTag ? String(ln.fxTag) : '',
      };
    });

    var previewUrl = String(raw.previewUrl || '');
    var audioUrl = String(raw.audioUrl || previewUrl || '');
    var rtId = String(raw.rutubeId || '');
    var rtMinusId = String(raw.rutubeMinusId || '');
    var ytId = String(raw.youtubeId || '');
    var ytMinusId = String(raw.youtubeMinusId || '');
    var audioSource = raw.audioSource || raw.sourceType || (
      (rtId || rtMinusId) ? 'rutube' : (
        (ytId || ytMinusId) ? 'youtube' : (
          (audioUrl.indexOf('/api/games/karaoke/audio/') === 0 || audioUrl.indexOf('/api/games/karaoke/media/') === 0)
            ? 'uploaded'
            : ((previewUrl || audioUrl) ? 'preview' : 'metronome')
        )
      )
    );
    var dur = Number(raw.durationSec || raw.duration || 0);
    if (!dur && lines.length) dur = Math.ceil(lines[lines.length - 1].endSec + 2);
    if (!dur) dur = 30;

    return {
      id: String(raw.id || 'track'),
      title: String(raw.title || raw.trackName || 'Выберите композицию'),
      artist: String(raw.artist || raw.artistName || 'VIP KTV Lounge'),
      album: String(raw.album || ''),
      artworkUrl: String(raw.artworkUrl || raw.coverUrl || ''),
      audioSource: audioSource,
      sourceType: audioSource,
      audioUrl: audioUrl,
      previewUrl: previewUrl,
      rutubeId: rtId,
      rutubeMinusId: rtMinusId,
      rutubeDurationSec: Number(raw.rutubeDurationSec || 0),
      rutubeMinusDurationSec: Number(raw.rutubeMinusDurationSec || 0),
      youtubeId: ytId,
      youtubeMinusId: ytMinusId,
      youtubeDurationSec: Number(raw.youtubeDurationSec || 0),
      durationSec: dur,
      explicit: Boolean(raw.explicit),
      hasSynced: Boolean(raw.hasSynced || raw.hasSyncedLyrics || lines.length > 0),
      hasSyncedLyrics: Boolean(raw.hasSynced || raw.hasSyncedLyrics || lines.length > 0),
      syncedLyrics: typeof raw.syncedLyrics === 'string' ? raw.syncedLyrics : '',
      plainLyrics: typeof raw.plainLyrics === 'string' ? raw.plainLyrics : '',
      lyricsCount: Number(raw.lyricsCount || raw.lineCount || lines.length || 0),
      lines: lines,
    };
  }

  function normGame(g) {
    var cfg = (g && g.config) || {};
    var track = normTrack((g && (g.track || g.selectedTrack || g.currentTrack || g.song)) || null);
    var offset = cfg.lyricsOffsetSec != null
      ? Number(cfg.lyricsOffsetSec)
      : (g && g.lyricsOffsetSec != null ? Number(g.lyricsOffsetSec) : Number((g && g.offsetSec) || 0));
    var effDur = Number((g && g.effectiveDurationSec) || (track ? track.durationSec : 30) || 30);

    var syncStage = (g && g.syncStage) || 'idle';
    return {
      phase: (g && g.phase) || 'lobby',
      syncStage: syncStage,
      prepareStartedAtMs: (g && g.prepareStartedAtMs) || null,
      prepareTimeoutAtMs: (g && g.prepareTimeoutAtMs) || null,
      readyByPlayer: (g && g.readyByPlayer && typeof g.readyByPlayer === 'object') ? g.readyByPlayer : {},
      recommendedLeadMsByPlayer: (g && g.recommendedLeadMsByPlayer && typeof g.recommendedLeadMsByPlayer === 'object') ? g.recommendedLeadMsByPlayer : {},
      roundNumber: Number((g && g.roundNumber) || 1),
      distributionMode: (cfg.distributionMode || (g && g.distributionMode) || 'roles'),
      vocalMode: (cfg.vocalMode || (g && g.vocalMode) || 'plus'),
      offsetSec: isFinite(offset) ? offset : 0,
      expressMode: cfg.expressMode !== undefined ? Boolean(cfg.expressMode) : true,
      reverbEnabled: cfg.reverbEnabled !== undefined ? Boolean(cfg.reverbEnabled) : true,
      track: track,
      presets: (g && g.presets) || [],
      assignmentSeed: Number((g && g.assignmentSeed) || 0),
      effectiveDurationSec: effDur,
      playStartedAtMs: syncStage === 'preparing' ? null : ((g && (g.startedAtMs || g.playStartedAtMs || g.phaseStartedAtMs)) || null),
      playbackSeq: Number((g && (g.performanceSeq != null ? g.performanceSeq : (g.playbackSeq != null ? g.playbackSeq : g.roundNumber))) || 1),
      phaseEndsAtMs: (g && g.phaseEndsAtMs) || null,
      isPaused: Boolean(g && g.isPaused),
      pausedAtTrackSec: Number((g && g.pausedAtTrackSec) || 0),
      pausedById: (g && g.pausedById) || null,
      pausedByName: (g && g.pausedByName) || null,
      pausedReason: (g && g.pausedReason) || null,
      syncRev: Number((g && g.syncRev) || 0),
      liveEnergy: (g && g.liveEnergy) || {},
      myVote: (g && g.myVote) || null,
      votedPlayerIds: (g && g.votedPlayerIds) || [],
      voteCandidates: (g && g.voteCandidates) || [],
      roundResults: (g && (g.roundResults || g.results)) || [],
      roundAwards: (g && g.roundAwards) || null,
      queue: Array.isArray(g && g.queue) ? g.queue : [],
      leaderboard: (g && g.leaderboard) || [],
    };
  }

  function getTrackMediaMeta(tr) {
    var cached = (tr && tr.id && resolvedFullByTrackId[tr.id]) || null;
    return {
      rutubeId: (tr && tr.rutubeId) || (cached && cached.rutubeId) || '',
      rutubeMinusId: (tr && tr.rutubeMinusId) || (cached && cached.rutubeMinusId) || '',
      rutubeDurationSec: (tr && tr.rutubeDurationSec) || (cached && cached.rutubeDurationSec) || 0,
      rutubeMinusDurationSec: (tr && tr.rutubeMinusDurationSec) || (cached && cached.rutubeMinusDurationSec) || 0,
      youtubeId: (tr && tr.youtubeId) || (cached && cached.youtubeId) || '',
      youtubeMinusId: (tr && tr.youtubeMinusId) || (cached && cached.youtubeMinusId) || '',
      youtubeDurationSec: (tr && tr.youtubeDurationSec) || (cached && cached.youtubeDurationSec) || 0,
      resolveStatus: (cached && cached.status) || '',
    };
  }

  function buildSelectTrackPayload(tr, explicitOffset) {
    var payload = {
      id: tr.id,
      title: tr.title,
      artist: tr.artist,
      album: tr.album || '',
      artworkUrl: tr.artworkUrl || '',
      durationSec: tr.durationSec || 180,
      audioSource: tr.audioSource || tr.sourceType || 'preview',
      previewUrl: tr.previewUrl || '',
      audioUrl: tr.audioUrl && tr.audioUrl.indexOf('/api/games/karaoke/audio/') === 0 ? tr.audioUrl : '',
      rutubeId: tr.rutubeId || '',
      rutubeMinusId: tr.rutubeMinusId || '',
      youtubeId: tr.youtubeId || '',
      youtubeMinusId: tr.youtubeMinusId || '',
      hasSynced: Boolean(tr.hasSynced || tr.hasSyncedLyrics || (tr.lines && tr.lines.length > 0)),
      syncedLyrics: tr.syncedLyrics || '',
      plainLyrics: tr.plainLyrics || '',
      lines: (tr.lines || []).map(function (ln) {
        var row = {
          id: ln.id,
          startSec: ln.startSec,
          endSec: ln.endSec,
          text: ln.text,
          section: ln.section || (ln.isChorus ? 'chorus' : 'verse'),
        };
        if (ln.fxTag) row.fxTag = ln.fxTag;
        return row;
      }),
    };
    if (typeof explicitOffset === 'number' && isFinite(explicitOffset)) {
      payload.lyricsOffsetSec = explicitOffset;
    }
    return payload;
  }

  // ── 8. Search, Auto Full-Track Resolution & Upload API Helpers ──
  function applyResolvedSourceIfStillSelected(tid, chosen, res, showToast) {
    var snap = API.getSnap();
    if (!snap || !snap.game || snap.game.phase !== 'lobby') return;
    if (snap.hostId !== API.me().playerId) return;
    var curTr = snap.game.track;
    if (!curTr || curTr.id !== tid) return;

    var src = (res.rutubeId || res.rutubeMinusId) ? 'rutube' : ((res.youtubeId || res.youtubeMinusId) ? 'youtube' : '');
    if (!src) return;
    var fullDur = src === 'rutube'
      ? (res.rutubeDurationSec || res.rutubeMinusDurationSec || chosen.durationSec || curTr.durationSec || 180)
      : (res.youtubeDurationSec || chosen.durationSec || curTr.durationSec || 180);

    API.act('set_audio_source', {
      audioSource: src,
      rutubeId: res.rutubeId || undefined,
      rutubeMinusId: res.rutubeMinusId || undefined,
      youtubeId: res.youtubeId || undefined,
      youtubeMinusId: res.youtubeMinusId || undefined,
      durationSec: fullDur,
      lyricsOffsetSec: 0,
    }).then(function () {
      if (showToast) {
        var durTxt = fmtSec(fullDur);
        if (src === 'rutube' && res.rutubeMinusId) {
          API.toast('Полный трек готов (' + durTxt + ') · студийный минус подключён');
        } else if (src === 'rutube') {
          API.toast('Полный трек готов (' + durTxt + ') · Rutube');
        } else if (res.youtubeMinusId) {
          API.toast('Полный трек готов (' + durTxt + ') · YouTube + минус');
        } else {
          API.toast('Полный трек готов (' + durTxt + ') · YouTube');
        }
      }
      refreshLobbyDeckFromSnap();
      updateSearchResultsDom();
    }).catch(function () {
      refreshLobbyDeckFromSnap();
    });
  }

  function resolveFullTrackForHost(chosen, selectPromise) {
    if (!chosen || !chosen.id) return;
    var tid = chosen.id;
    var existing = resolvedFullByTrackId[tid];
    var seq = ++resolveSeq;

    if (existing && existing.status === 'ready') {
      if (existing.rutubeId || existing.rutubeMinusId || existing.youtubeId || existing.youtubeMinusId) {
        Promise.resolve(selectPromise).then(function () {
          if (seq !== resolveSeq) return;
          applyResolvedSourceIfStillSelected(tid, chosen, existing, false);
        });
      }
      return;
    }

    resolvedFullByTrackId[tid] = {
      status: 'loading',
      rutubeId: chosen.rutubeId || '',
      rutubeDurationSec: chosen.rutubeDurationSec || 0,
      rutubeMinusId: chosen.rutubeMinusId || '',
      rutubeMinusDurationSec: chosen.rutubeMinusDurationSec || 0,
      youtubeId: chosen.youtubeId || '',
      youtubeMinusId: chosen.youtubeMinusId || '',
      youtubeDurationSec: chosen.youtubeDurationSec || 0,
    };
    refreshLobbyDeckFromSnap();

    var url = '/api/games/karaoke/resolve-full?artist=' + encodeURIComponent(chosen.artist || '') +
      '&title=' + encodeURIComponent(chosen.title || '') +
      '&duration=' + encodeURIComponent(String(Math.round(chosen.durationSec || 180)));

    fetch(url)
      .then(function (r) {
        return r.json().then(function (d) {
          if (!r.ok) throw new Error((d && d.error) || ('HTTP ' + r.status));
          return d;
        });
      })
      .then(function (d) {
        var res = {
          status: (d && (d.rutubeId || d.rutubeMinusId || d.youtubeId || d.youtubeMinusId)) ? 'ready' : 'none',
          rutubeId: (d && d.rutubeId) ? String(d.rutubeId) : '',
          rutubeDurationSec: Number((d && d.rutubeDurationSec) || 0),
          rutubeMinusId: (d && d.rutubeMinusId) ? String(d.rutubeMinusId) : '',
          rutubeMinusDurationSec: Number((d && d.rutubeMinusDurationSec) || 0),
          youtubeId: (d && d.youtubeId) ? String(d.youtubeId) : '',
          youtubeMinusId: (d && d.youtubeMinusId) ? String(d.youtubeMinusId) : '',
          youtubeDurationSec: Number((d && d.youtubeDurationSec) || 0),
        };
        resolvedFullByTrackId[tid] = res;
        if (seq !== resolveSeq) return;
        Promise.resolve(selectPromise).then(function () {
          if (seq !== resolveSeq) return;
          if (res.rutubeId || res.rutubeMinusId || res.youtubeId || res.youtubeMinusId) {
            applyResolvedSourceIfStillSelected(tid, chosen, res, true);
          } else {
            refreshLobbyDeckFromSnap();
          }
        });
      })
      .catch(function () {
        resolvedFullByTrackId[tid] = {
          status: 'none',
          rutubeId: '',
          rutubeDurationSec: 0,
          rutubeMinusId: '',
          rutubeMinusDurationSec: 0,
          youtubeId: '',
          youtubeMinusId: '',
          youtubeDurationSec: 0,
        };
        if (seq !== resolveSeq) return;
        refreshLobbyDeckFromSnap();
      });
  }

  function runTrackSearch(queryText) {
    var q = String(queryText || '').trim();
    searchQuery = q;
    searchLoading = true;
    searchError = '';
    var seq = ++searchSeq;
    updateSearchResultsDom();

    fetch('/api/games/karaoke/search?q=' + encodeURIComponent(q || 'Король и Шут'))
      .then(function (r) {
        return r.json().then(function (d) {
          if (!r.ok) throw new Error((d && d.error) || ('Ошибка поиска ' + r.status));
          return d;
        });
      })
      .then(function (d) {
        if (seq !== searchSeq) return;
        searchLoading = false;
        var arr = Array.isArray(d.tracks) ? d.tracks : (Array.isArray(d.results) ? d.results : []);
        searchResults = arr.map(normTrack).filter(Boolean);
        if (!searchResults.length) {
          searchError = 'Ничего не нашлось — попробуйте другого исполнителя или загрузите свой MP3.';
        }
        updateSearchResultsDom();
      })
      .catch(function (err) {
        if (seq !== searchSeq) return;
        searchLoading = false;
        searchError = (err && err.message) || 'Не удалось выполнить поиск песен.';
        updateSearchResultsDom();
      });
  }

  function fetchLyricsMatchForCustom(queryText) {
    var q = String(queryText || '').trim();
    if (!q) {
      API.toast('Введите название песни и исполнителя для поиска субтитров.');
      return;
    }
    customLyricsLoading = true;
    updateCustomLyricsStatusDom();
    fetch('/api/games/karaoke/search?q=' + encodeURIComponent(q))
      .then(function (r) { return r.json(); })
      .then(function (d) {
        customLyricsLoading = false;
        var arr = Array.isArray(d.tracks) ? d.tracks : (Array.isArray(d.results) ? d.results : []);
        var mapped = arr.map(normTrack).filter(function (t) { return t && t.lines && t.lines.length > 0; });
        if (mapped.length > 0) {
          var top = mapped[0];
          customLyricsDraft = top.lines.map(function (ln) {
            var m = Math.floor(ln.startSec / 60);
            var s = (ln.startSec % 60).toFixed(2);
            return '[' + (m < 10 ? '0' : '') + m + ':' + (Number(s) < 10 ? '0' : '') + s + '] ' + ln.text;
          }).join('\n');
          if (!ytTitleDraft) ytTitleDraft = top.title;
          if (!ytArtistDraft) ytArtistDraft = top.artist;
          if (!uploadedTitle) uploadedTitle = top.title;
          if (!uploadedArtist) uploadedArtist = top.artist;
          API.sfx.reveal();
          API.toast('Синхронные субтитры загружены: ' + top.lines.length + ' строк');
        } else {
          API.toast('Синхронные субтитры не найдены — вставьте текст песни вручную.');
        }
        updateCustomLyricsStatusDom();
      })
      .catch(function () {
        customLyricsLoading = false;
        API.toast('Не удалось загрузить субтитры.');
        updateCustomLyricsStatusDom();
      });
  }

  function handleAudioFileUpload(file) {
    if (!file) return;
    if (file.size > 15 * 1024 * 1024) {
      API.sfx.buzz();
      API.toast('Файл слишком большой (максимум 15 МБ).');
      return;
    }
    uploadBusy = true;
    uploadStatus = 'Загрузка ' + file.name + ' (' + (file.size / 1024 / 1024).toFixed(1) + ' МБ)…';
    updateUploadStatusDom();

    try {
      var objUrl = URL.createObjectURL(file);
      var probe = new window.Audio();
      probe.src = objUrl;
      probe.onloadedmetadata = function () {
        if (isFinite(probe.duration) && probe.duration > 3) {
          uploadedDuration = Math.round(probe.duration);
        }
        URL.revokeObjectURL(objUrl);
      };
    } catch (e) {}

    var cleanTitle = file.name.replace(/\.[^.]+$/, '').replace(/[_]+/g, ' ').trim();
    if (!uploadedTitle) {
      var parts = cleanTitle.split(/\s+[-–—]\s+/);
      if (parts.length >= 2) {
        uploadedArtist = parts[0].trim();
        uploadedTitle = parts.slice(1).join(' - ').trim();
      } else {
        uploadedTitle = cleanTitle;
      }
    }

    var mime = file.type || 'audio/mpeg';
    var url = '/api/games/karaoke/upload-audio?mime=' + encodeURIComponent(mime) + '&filename=' + encodeURIComponent(file.name);
    fetch(url, {
      method: 'POST',
      headers: { 'content-type': 'application/octet-stream' },
      body: file,
    })
      .then(function (r) {
        return r.json().then(function (d) {
          if (!r.ok) throw new Error((d && d.error) || ('Ошибка загрузки ' + r.status));
          return d;
        });
      })
      .then(function (d) {
        uploadBusy = false;
        uploadedMediaId = d.mediaId || '';
        uploadedAudioUrl = d.audioUrl || (d.mediaId ? ('/api/games/karaoke/audio/' + d.mediaId) : '');
        uploadStatus = 'Загружен: ' + file.name + ' · Vocal Remover готов';
        API.sfx.pop();
        API.toast('Аудиофайл загружен на сервер');
        updateUploadStatusDom();
      })
      .catch(function (err) {
        uploadBusy = false;
        uploadStatus = (err && err.message) || 'Не удалось загрузить аудиофайл.';
        API.sfx.buzz();
        API.toast(uploadStatus);
        updateUploadStatusDom();
      });
  }

  // ── 9. Ambient Cover Color Extraction (Matte Calm Velvet Stage Backdrop + Luminous Wave Sync) ──
  var ambientProbeCanvas = null;
  var VELVET_FALLBACKS = [
    { r: 122, g: 118, b: 84, amb1: 'rgb(74,72,49)', amb2: 'rgb(57,55,39)', glow: 'rgba(156,151,106,0.16)' },
    { r: 92, g: 134, b: 228, amb1: 'rgb(47,57,73)', amb2: 'rgb(37,45,57)', glow: 'rgba(98,132,184,0.16)' },
    { r: 156, g: 98, b: 148, amb1: 'rgb(72,49,69)', amb2: 'rgb(56,39,54)', glow: 'rgba(168,112,160,0.16)' },
    { r: 78, g: 148, b: 140, amb1: 'rgb(46,72,69)', amb2: 'rgb(37,56,54)', glow: 'rgba(96,164,156,0.16)' },
    { r: 168, g: 92, b: 102, amb1: 'rgb(74,48,52)', amb2: 'rgb(57,38,41)', glow: 'rgba(176,108,118,0.16)' },
    { r: 162, g: 118, b: 82, amb1: 'rgb(73,58,47)', amb2: 'rgb(57,46,37)', glow: 'rgba(172,134,102,0.16)' },
  ];

  function hashColorSeed(str) {
    var s = String(str || 'giga');
    var h = 2166136261;
    for (var i = 0; i < s.length; i++) {
      h ^= s.charCodeAt(i);
      h = Math.imul(h, 16777619);
    }
    return h >>> 0;
  }

  function rgbToHsl(r, g, b) {
    r /= 255; g /= 255; b /= 255;
    var max = Math.max(r, g, b);
    var min = Math.min(r, g, b);
    var h = 0;
    var s = 0;
    var l = (max + min) / 2;
    if (max !== min) {
      var d = max - min;
      s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
      if (max === r) h = ((g - b) / d + (g < b ? 6 : 0)) / 6;
      else if (max === g) h = ((b - r) / d + 2) / 6;
      else h = ((r - g) / d + 4) / 6;
    }
    return { h: h, s: s, l: l };
  }

  function hslToRgb(h, s, l) {
    if (s === 0) {
      var v = Math.round(l * 255);
      return { r: v, g: v, b: v };
    }
    var hue2rgb = function (p, q, t) {
      if (t < 0) t += 1;
      if (t > 1) t -= 1;
      if (t < 1 / 6) return p + (q - p) * 6 * t;
      if (t < 1 / 2) return q;
      if (t < 2 / 3) return p + (q - p) * (2 / 3 - t) * 6;
      return p;
    };
    var q = l < 0.5 ? l * (1 + s) : l + s - l * s;
    var p = 2 * l - q;
    return {
      r: Math.round(hue2rgb(p, q, h + 1 / 3) * 255),
      g: Math.round(hue2rgb(p, q, h) * 255),
      b: Math.round(hue2rgb(p, q, h - 1 / 3) * 255),
    };
  }

  function buildAmbientFromRgb(r, g, b) {
    var hsl = rgbToHsl(r, g, b);
    var sat = Math.max(0.14, Math.min(0.30, (hsl.s || 0.24) * 0.62));
    var c1 = hslToRgb(hsl.h, sat, 0.235);
    var c2 = hslToRgb(hsl.h, sat * 0.92, 0.185);
    var cg = hslToRgb(hsl.h, Math.min(0.46, sat + 0.12), 0.50);
    return {
      r: Math.round(r),
      g: Math.round(g),
      b: Math.round(b),
      amb1: 'rgb(' + c1.r + ',' + c1.g + ',' + c1.b + ')',
      amb2: 'rgb(' + c2.r + ',' + c2.g + ',' + c2.b + ')',
      glow: 'rgba(' + cg.r + ',' + cg.g + ',' + cg.b + ',0.16)',
    };
  }

  function fallbackAmbientForTrack(seedStr) {
    var idx = hashColorSeed(seedStr) % VELVET_FALLBACKS.length;
    return VELVET_FALLBACKS[idx];
  }

  function extractCoverAmbientColor(imgUrl, seedStr, cb) {
    var url = String(imgUrl || '').trim();
    var fb = fallbackAmbientForTrack(seedStr || url);
    if (!url) {
      if (cb) cb(fb);
      return;
    }
    if (ambientColorCache[url]) {
      if (cb) cb(ambientColorCache[url]);
      return;
    }
    try {
      var img = new window.Image();
      img.crossOrigin = 'anonymous';
      img.onload = function () {
        try {
          if (!ambientProbeCanvas) {
            ambientProbeCanvas = document.createElement('canvas');
            ambientProbeCanvas.width = 20;
            ambientProbeCanvas.height = 20;
          }
          var pctx = ambientProbeCanvas.getContext('2d', { willReadFrequently: true });
          if (!pctx) throw new Error('no ctx');
          pctx.clearRect(0, 0, 20, 20);
          pctx.drawImage(img, 0, 0, 20, 20);
          var data = pctx.getImageData(0, 0, 20, 20).data;
          var sumR = 0;
          var sumG = 0;
          var sumB = 0;
          var sumW = 0;
          for (var i = 0; i < data.length; i += 4) {
            var pr = data[i];
            var pg = data[i + 1];
            var pb = data[i + 2];
            var maxC = Math.max(pr, pg, pb);
            var minC = Math.min(pr, pg, pb);
            var lum = (maxC + minC) * 0.5;
            if (lum < 26 || lum > 234) continue;
            var satW = (maxC - minC) / 255;
            var wt = 0.25 + satW * satW * 3.2;
            sumR += pr * wt;
            sumG += pg * wt;
            sumB += pb * wt;
            sumW += wt;
          }
          var res = sumW > 0.5 ? buildAmbientFromRgb(sumR / sumW, sumG / sumW, sumB / sumW) : fb;
          ambientColorCache[url] = res;
          if (cb) cb(res);
        } catch (e) {
          ambientColorCache[url] = fb;
          if (cb) cb(fb);
        }
      };
      img.onerror = function () {
        ambientColorCache[url] = fb;
        if (cb) cb(fb);
      };
      img.src = url;
    } catch (e2) {
      ambientColorCache[url] = fb;
      if (cb) cb(fb);
    }
  }

  function applyStageAmbientColor(tr) {
    var ov = document.getElementById('karStageOverlay');
    if (!ov || !tr) return;
    var seed = (tr.artist || '') + '::' + (tr.title || '');
    var immediate = (tr.artworkUrl && ambientColorCache[tr.artworkUrl]) || fallbackAmbientForTrack(seed);
    ov.style.setProperty('--gm-amb-1', immediate.amb1);
    ov.style.setProperty('--gm-amb-2', immediate.amb2);
    ov.style.setProperty('--gm-amb-glow', immediate.glow);
    if (tr.artworkUrl && !ambientColorCache[tr.artworkUrl]) {
      extractCoverAmbientColor(tr.artworkUrl, seed, function (pal) {
        var curOv = document.getElementById('karStageOverlay');
        if (!curOv) return;
        curOv.style.setProperty('--gm-amb-1', pal.amb1);
        curOv.style.setProperty('--gm-amb-2', pal.amb2);
        curOv.style.setProperty('--gm-amb-glow', pal.glow);
      });
    }
  }

  // ── 10. 60 FPS GPU-Lightweight Fluid Wave Canvas (#gmWaveCanvas, 320x320 Zero-GC Buffer) ──
  function isWaveCanvasActive() {
    if (document.hidden) return false;
    if (activeNav !== 'wave' || activeArtist) return false;
    if (lastPhase === 'voting' || lastPhase === 'results') return false;
    if (lastPhase === 'singing' && !stageMinimized) return false;
    return Boolean(document.getElementById('gmWaveCanvas'));
  }

  function stopWaveAnim() {
    if (waveAnim.rafId) {
      cancelAnimationFrame(waveAnim.rafId);
      waveAnim.rafId = 0;
    }
  }

  function drawClosedSmoothLoop(ctx, xs, ys, count) {
    var lastX = (xs[count - 1] + xs[0]) * 0.5;
    var lastY = (ys[count - 1] + ys[0]) * 0.5;
    ctx.beginPath();
    ctx.moveTo(lastX, lastY);
    for (var i = 0; i < count; i++) {
      var next = (i + 1) % count;
      var mx = (xs[i] + xs[next]) * 0.5;
      var my = (ys[i] + ys[next]) * 0.5;
      ctx.quadraticCurveTo(xs[i], ys[i], mx, my);
    }
    ctx.closePath();
  }

  function drawWaveFrame(nowMs) {
    waveAnim.rafId = 0;
    if (!isWaveCanvasActive()) return;
    var cv = document.getElementById('gmWaveCanvas');
    if (!cv) return;
    if (cv.width !== 360 || cv.height !== 360) {
      cv.width = 360;
      cv.height = 360;
    }
    var ctx = cv.getContext('2d');
    if (!ctx) return;

    var t = nowMs * 0.001;
    // Smooth RGB color lerp toward cover or vibe accent
    waveAnim.r += (waveAnim.tr - waveAnim.r) * 0.045;
    waveAnim.g += (waveAnim.tg - waveAnim.g) * 0.045;
    waveAnim.b += (waveAnim.tb - waveAnim.b) * 0.045;
    waveAnim.burst *= 0.91;

    var targetE = 0.14;
    if (previewAudioEl && !previewAudioEl.paused && !previewAudioEl.ended) {
      targetE = 0.28 + 0.16 * Math.abs(Math.sin(t * 3.8)) + 0.08 * Math.sin(t * 7.4);
      var dur = previewAudioEl.duration || 30;
      if (isFinite(dur) && dur > 0) {
        previewProgPct = Math.max(0, Math.min(1, (previewAudioEl.currentTime || 0) / dur));
        var progEl = document.getElementById('gmWavePillProg');
        if (progEl) {
          var curW = waveTracks[waveIdx];
          var showP = curW && previewingTrackId === trackKeyOf(curW);
          progEl.style.transform = 'scaleX(' + (showP ? previewProgPct.toFixed(4) : '0') + ')';
        }
      }
    }
    if (rtc.localLevel > 0.04) {
      targetE = Math.max(targetE, 0.22 + rtc.localLevel * 0.55);
    }
    waveAnim.energy += (targetE - waveAnim.energy) * 0.12;

    var r = Math.round(waveAnim.r);
    var g = Math.round(waveAnim.g);
    var b = Math.round(waveAnim.b);
    var cx = 180;
    var cy = 180;
    var pulse = 1 + waveAnim.energy * 0.20 + waveAnim.burst * 0.26;

    ctx.clearRect(0, 0, 360, 360);

    // 1) Wide soft ambient luminous aura
    var bg = ctx.createRadialGradient(cx, cy, 14, cx, cy, 174 * Math.min(1.10, pulse));
    bg.addColorStop(0, 'rgba(' + r + ',' + g + ',' + b + ',0.46)');
    bg.addColorStop(0.46, 'rgba(' + r + ',' + g + ',' + b + ',0.22)');
    bg.addColorStop(0.80, 'rgba(' + r + ',' + g + ',' + b + ',0.05)');
    bg.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, 360, 360);

    // 2) Six feathered drifting cloud lobes (luminous Yandex Music nebula look!)
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    for (var L = 0; L < 6; L++) {
      var ang = t * (0.30 + L * 0.09) + L * 1.0472;
      var dist = (26 + Math.sin(t * 0.68 + L * 1.45) * 20) * pulse;
      var lx = cx + Math.cos(ang) * dist;
      var ly = cy + Math.sin(ang * 1.10 + L * 0.45) * dist * 0.88;
      var rad = (80 + Math.sin(t * 0.90 + L * 1.25) * 20) * pulse;
      var lg = ctx.createRadialGradient(lx, ly, 2, lx, ly, rad);
      var r2 = Math.min(255, r + (L % 2 === 0 ? 28 : 48));
      var g2 = Math.min(255, g + (L % 3 === 0 ? 34 : 54));
      var b2 = Math.min(255, b + (L % 2 === 1 ? 60 : 38));
      lg.addColorStop(0, 'rgba(' + r2 + ',' + g2 + ',' + b2 + ',0.26)');
      lg.addColorStop(0.46, 'rgba(' + r + ',' + g + ',' + b + ',0.12)');
      lg.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = lg;
      ctx.beginPath();
      ctx.arc(lx, ly, rad, 0, 6.2831853);
      ctx.fill();
    }

    // 3) 2-Layer Curved Glowing Caustic S-Ribbon curving right through the open window between headline & cover!
    var sway1 = Math.sin(t * 0.95) * 22 * pulse;
    var sway2 = Math.cos(t * 0.82 + 0.9) * 24 * pulse;
    var yMid = cy - 4;
    var drawCausticS = function () {
      ctx.beginPath();
      ctx.moveTo(cx - 106, yMid + 14 + sway1 * 0.45);
      ctx.bezierCurveTo(
        cx - 42, yMid - 42 + sway1,
        cx + 38, yMid + 46 + sway2,
        cx + 108, yMid - 12 - sway2 * 0.4
      );
    };
    ctx.lineCap = 'round';
    drawCausticS();
    ctx.strokeStyle = 'rgba(' + Math.min(255, r + 95) + ',' + Math.min(255, g + 115) + ',' + Math.min(255, b + 135) + ',' + (0.14 + waveAnim.energy * 0.12).toFixed(2) + ')';
    ctx.lineWidth = 10;
    ctx.shadowColor = 'rgba(' + Math.min(255, r + 120) + ',' + Math.min(255, g + 135) + ',' + Math.min(255, b + 155) + ',0.55)';
    ctx.shadowBlur = 26;
    ctx.stroke();

    drawCausticS();
    ctx.strokeStyle = 'rgba(225,240,255,0.26)';
    ctx.lineWidth = 1.6;
    ctx.shadowColor = 'rgba(225,240,255,0.62)';
    ctx.shadowBlur = 10;
    ctx.stroke();
    ctx.restore();

    waveAnim.rafId = requestAnimationFrame(drawWaveFrame);
  }

  function ensureWaveAnimRunning() {
    if (!isWaveCanvasActive()) {
      stopWaveAnim();
      return;
    }
    if (!waveAnim.rafId) {
      waveAnim.rafId = requestAnimationFrame(drawWaveFrame);
    }
  }

  if (!window.__gmVisBound) {
    window.__gmVisBound = true;
    document.addEventListener('visibilitychange', function () {
      if (document.hidden) stopWaveAnim();
      else ensureWaveAnimRunning();
    });
  }

  // ── 11. Dedicated Catalog Preview Audio + Liked Tracks + Room Queue & 1-Click Sing ──
  function trackKeyOf(tr) {
    if (!tr) return '';
    if (tr.id) return String(tr.id);
    return String((tr.artist || '') + '::' + (tr.title || '')).toLowerCase();
  }

  function normalizePairKey(artist, title) {
    return (String(artist || '').toLowerCase().replace(/\s+/g, ' ').trim() + '::' +
      String(title || '').toLowerCase().replace(/\s+/g, ' ').trim());
  }

  function isTrackLiked(tr) {
    if (!tr) return false;
    var pk = normalizePairKey(tr.artist, tr.title);
    for (var i = 0; i < likedTracks.length; i++) {
      if (normalizePairKey(likedTracks[i].artist, likedTracks[i].title) === pk) return true;
    }
    return false;
  }

  function saveLikedTracks() {
    try {
      writeStorage('gm_liked_tracks', JSON.stringify(likedTracks.slice(0, 100)));
    } catch (e) {}
  }

  function toggleTrackLike(tr) {
    if (!tr || !tr.title) return false;
    var pk = normalizePairKey(tr.artist, tr.title);
    var idx = -1;
    for (var i = 0; i < likedTracks.length; i++) {
      if (normalizePairKey(likedTracks[i].artist, likedTracks[i].title) === pk) {
        idx = i;
        break;
      }
    }
    var nowLiked = false;
    if (idx !== -1) {
      likedTracks.splice(idx, 1);
      API.toast('Удалено из избранного');
    } else {
      likedTracks.unshift({
        id: tr.id || ('lk-' + Date.now()),
        title: tr.title,
        artist: tr.artist || 'Неизвестный исполнитель',
        artistId: tr.artistId || '',
        album: tr.album || '',
        durationSec: Number(tr.durationSec || 180),
        artworkUrl: tr.artworkUrl || '',
        previewUrl: tr.previewUrl || '',
        explicit: Boolean(tr.explicit),
      });
      if (likedTracks.length > 100) likedTracks.length = 100;
      nowLiked = true;
      API.toast('Сохранено в избранное');
    }
    saveLikedTracks();
    syncLikeButtonsDom();
    if (activeNav === 'queue' && queueSubTab === 'liked') {
      renderActiveNavPane();
    }
    return nowLiked;
  }

  function isTrackInQueue(tr, queueList) {
    if (!tr || !Array.isArray(queueList) || !queueList.length) return false;
    var pk = normalizePairKey(tr.artist, tr.title);
    for (var i = 0; i < queueList.length; i++) {
      if (normalizePairKey(queueList[i].artist, queueList[i].title) === pk) return true;
    }
    return false;
  }

  function syncQueueButtonsDom(queueList) {
    var q = Array.isArray(queueList) ? queueList : [];
    var waveCur = waveTracks[waveIdx] || null;
    var wqBtn = document.getElementById('gmWaveQueueBtn');
    if (wqBtn && waveCur) {
      var wInQ = isTrackInQueue(waveCur, q);
      wqBtn.classList.toggle('active', wInQ);
      wqBtn.innerHTML = wInQ ? ICONS.check : ICONS.plus;
    }
    document.querySelectorAll('[data-gm-q-pair]').forEach(function (btn) {
      var pair = btn.getAttribute('data-gm-q-pair') || '';
      var inQ = false;
      for (var i = 0; i < q.length; i++) {
        if (normalizePairKey(q[i].artist, q[i].title) === pair) { inQ = true; break; }
      }
      btn.classList.toggle('active', inQ);
      btn.title = inQ ? 'Уже в очереди' : 'Добавить в очередь комнаты';
      btn.innerHTML = inQ ? ICONS.check : ICONS.plus;
    });
  }

  function addTrackToRoomQueue(tr) {
    if (!tr || !tr.title) return;
    API.sfx.pop();
    API.act('queue_add', {
      id: tr.id || ('q-' + Date.now()),
      title: tr.title,
      artist: tr.artist || 'Неизвестный исполнитель',
      artistId: tr.artistId || '',
      album: tr.album || '',
      durationSec: Number(tr.durationSec || 180),
      artworkUrl: tr.artworkUrl || '',
      previewUrl: tr.previewUrl || '',
    }).then(function () {
      API.toast('В очереди: ' + tr.artist + ' — ' + tr.title);
    }).catch(function () {});
  }

  function ensurePreviewAudioEl() {
    if (previewAudioEl && previewAudioEl.isConnected) return previewAudioEl;
    var existing = document.getElementById('gmPreviewAudio');
    if (existing) {
      previewAudioEl = existing;
      return existing;
    }
    var a = document.createElement('audio');
    a.id = 'gmPreviewAudio';
    a.setAttribute('playsinline', '');
    a.preload = 'none';
    a.style.display = 'none';
    a.muted = previewMuted;
    a.volume = 0.85;
    a.addEventListener('ended', function () {
      var wasWave = activeNav === 'wave' && waveTracks[waveIdx] && previewingTrackId === trackKeyOf(waveTracks[waveIdx]);
      previewingTrackId = '';
      previewingTrackObj = null;
      previewProgPct = 0;
      syncPreviewButtonsDom();
      if (wasWave && waveTracks.length > 1) {
        stepWaveTrack(1, true);
      }
    });
    a.addEventListener('error', function () {
      previewingTrackId = '';
      previewingTrackObj = null;
      previewLoadingId = '';
      syncPreviewButtonsDom();
    });
    document.body.appendChild(a);
    previewAudioEl = a;
    return a;
  }

  function stopCatalogPreview() {
    if (previewAudioEl) {
      try { previewAudioEl.pause(); } catch (e) {}
    }
    previewingTrackId = '';
    previewingTrackObj = null;
    previewLoadingId = '';
    previewProgPct = 0;
    var progEl = document.getElementById('gmWavePillProg');
    if (progEl) progEl.style.transform = 'scaleX(0)';
    syncPreviewButtonsDom();
  }

  function syncPreviewButtonsDom() {
    var activeKey = previewingTrackId;
    var waveCur = waveTracks[waveIdx] || null;
    var wavePlaying = Boolean(waveCur && activeKey && activeKey === trackKeyOf(waveCur) && previewAudioEl && !previewAudioEl.paused);
    var waveBtn = document.getElementById('gmWavePlayBtn');
    if (waveBtn) {
      waveBtn.innerHTML = wavePlaying ? ICONS.pauseBig : ICONS.playBig;
    }
    document.querySelectorAll('[data-gm-prev-key]').forEach(function (btn) {
      var k = btn.getAttribute('data-gm-prev-key') || '';
      var isOn = Boolean(activeKey && k === activeKey && previewAudioEl && !previewAudioEl.paused);
      btn.classList.toggle('playing', isOn);
      var ov = btn.querySelector('.gm-art-ov') || btn;
      if (ov) ov.innerHTML = isOn ? ICONS.pause : ICONS.play;
      var row = btn.closest('.gm-track-row');
      if (row) row.classList.toggle('is-playing', isOn);
    });
  }

  function syncVinylSpinDom() {
    syncPreviewButtonsDom();
  }

  function syncLikeButtonsDom() {
    var waveCur = waveTracks[waveIdx] || null;
    var wLike = document.getElementById('gmWaveLikeBtn');
    if (wLike && waveCur) {
      var wl = isTrackLiked(waveCur);
      wLike.classList.toggle('active', wl);
      wLike.innerHTML = wl ? ICONS.heartFill : ICONS.heart;
    }
    document.querySelectorAll('[data-gm-like-pair]').forEach(function (btn) {
      var pair = btn.getAttribute('data-gm-like-pair') || '';
      var found = false;
      for (var i = 0; i < likedTracks.length; i++) {
        if (normalizePairKey(likedTracks[i].artist, likedTracks[i].title) === pair) { found = true; break; }
      }
      btn.classList.toggle('liked', found);
      btn.innerHTML = found ? ICONS.heartFill : ICONS.heart;
    });
  }

  function playCatalogPreview(track) {
    if (!track) return;
    var snap = API.getSnap();
    if (snap && snap.game && snap.game.phase === 'singing' && !snap.game.isPaused) {
      API.toast('Сначала поставьте сцену на паузу, чтобы слушать превью');
      return;
    }
    var key = trackKeyOf(track);
    var el = ensurePreviewAudioEl();
    if (previewingTrackId === key && !el.paused) {
      el.pause();
      previewingTrackId = '';
      syncPreviewButtonsDom();
      return;
    }

    var startPlay = function (rawUrl) {
      var src = resolveProxiedAudioUrl(rawUrl);
      if (!src) {
        previewLoadingId = '';
        API.toast('Для этого трека превью не найдено — нажмите «Спеть» для полной версии');
        syncPreviewButtonsDom();
        return;
      }
      previewLoadingId = '';
      previewingTrackId = key;
      previewingTrackObj = track;
      el.muted = previewMuted;
      if (el.getAttribute('data-cur-src') !== src) {
        el.src = src;
        el.setAttribute('data-cur-src', src);
      }
      el.currentTime = 0;
      el.play().then(function () {
        syncPreviewButtonsDom();
      }).catch(function () {
        previewingTrackId = '';
        syncPreviewButtonsDom();
      });
      syncPreviewButtonsDom();
    };

    var known = track.previewUrl || previewUrlCache[key] || '';
    if (known) {
      startPlay(known);
      return;
    }

    previewLoadingId = key;
    var q = ((track.artist || '') + ' ' + (track.title || '')).trim();
    fetch('/api/games/karaoke/quick-preview?q=' + encodeURIComponent(q))
      .then(function (r) { return r.ok ? r.json() : null; })
      .then(function (d) {
        if (previewLoadingId !== key) return;
        if (d && d.previewUrl) {
          previewUrlCache[key] = d.previewUrl;
          track.previewUrl = d.previewUrl;
          if (!track.artworkUrl && d.artworkUrl) track.artworkUrl = d.artworkUrl;
          startPlay(d.previewUrl);
        } else {
          previewLoadingId = '';
          API.toast('Превью не найдено — нажмите «Спеть», чтобы запустить полный трек');
          syncPreviewButtonsDom();
        }
      })
      .catch(function () {
        if (previewLoadingId === key) previewLoadingId = '';
        syncPreviewButtonsDom();
      });
  }

  function pickBestLyricsMatch(clicked, candidates) {
    if (!Array.isArray(candidates) || !candidates.length) return null;
    var wantT = String(clicked.title || '').toLowerCase().trim();
    var wantA = String(clicked.artist || '').toLowerCase().trim();
    var best = null;
    var bestScore = -1;
    for (var i = 0; i < candidates.length; i++) {
      var c = normTrack(candidates[i]);
      if (!c) continue;
      var sc = 0;
      if (c.lines && c.lines.length >= 4) sc += 50;
      else if (c.lines && c.lines.length > 0) sc += 25;
      if (c.hasSynced) sc += 20;
      var ct = String(c.title || '').toLowerCase();
      var ca = String(c.artist || '').toLowerCase();
      if (wantT && ct.indexOf(wantT) !== -1) sc += 15;
      if (wantA && ca.indexOf(wantA.split(',')[0].trim()) !== -1) sc += 15;
      if (c.previewUrl) sc += 5;
      if (sc > bestScore) {
        bestScore = sc;
        best = c;
      }
    }
    return best;
  }

  function loadAndSingTrack(track, queueId, deckOnly) {
    if (!track || !track.title) return;
    var snap = API.getSnap();
    var isHost = Boolean(snap && snap.hostId === API.me().playerId);
    if (!isHost) {
      addTrackToRoomQueue(track);
      return;
    }

    var tKey = trackKeyOf(track);
    if (singLaunchBusyKey) return;
    singLaunchBusyKey = tKey;
    stopCatalogPreview();
    API.sfx.click();
    syncSingButtonsBusyDom();

    var hasLines = Array.isArray(track.lines) && track.lines.length > 0;
    var q = ((track.artist || '') + ' ' + (track.title || '')).trim();
    var searchReq = hasLines
      ? Promise.resolve(null)
      : fetch('/api/games/karaoke/search?q=' + encodeURIComponent(q))
          .then(function (r) { return r.ok ? r.json() : null; })
          .catch(function () { return null; });

    var cachedFull = track.id ? resolvedFullByTrackId[track.id] : null;
    var rawFullReq = (track.rutubeId || track.youtubeId || (cachedFull && cachedFull.status === 'ready'))
      ? Promise.resolve(cachedFull || {
          rutubeId: track.rutubeId || '',
          rutubeMinusId: track.rutubeMinusId || '',
          youtubeId: track.youtubeId || '',
          youtubeMinusId: track.youtubeMinusId || '',
        })
      : fetch('/api/games/karaoke/resolve-full?artist=' + encodeURIComponent(track.artist || '') +
          '&title=' + encodeURIComponent(track.title || '') +
          '&duration=' + encodeURIComponent(String(Math.round(track.durationSec || 180))))
          .then(function (r) { return r.ok ? r.json() : null; })
          .catch(function () { return null; });
    var fullReq = Promise.race([
      rawFullReq,
      new Promise(function (resolve) { setTimeout(function () { resolve(null); }, 3600); }),
    ]);

    Promise.all([searchReq, fullReq]).then(function (pair) {
      var sData = pair[0];
      var fData = pair[1] || {};
      var arr = sData ? (Array.isArray(sData.tracks) ? sData.tracks : (Array.isArray(sData.results) ? sData.results : [])) : [];
      var matched = arr.length ? pickBestLyricsMatch(track, arr) : null;

      var rtId = String(fData.rutubeId || track.rutubeId || '');
      var rtMinusId = String(fData.rutubeMinusId || track.rutubeMinusId || '');
      var ytId = String(fData.youtubeId || track.youtubeId || '');
      var ytMinusId = String(fData.youtubeMinusId || track.youtubeMinusId || '');
      var prevUrl = track.previewUrl || (matched && matched.previewUrl) || previewUrlCache[tKey] || '';
      var artUrl = track.artworkUrl || (matched && matched.artworkUrl) || '';
      var durSec = Number(
        (rtId && fData.rutubeDurationSec) ||
        (ytId && fData.youtubeDurationSec) ||
        track.durationSec ||
        (matched && matched.durationSec) ||
        180
      );
      var mergedLines = hasLines ? track.lines : ((matched && matched.lines) || []);
      var chosenSource = (rtId || rtMinusId)
        ? 'rutube'
        : ((ytId || ytMinusId) ? 'youtube' : (prevUrl ? 'preview' : 'metronome'));

      var mergedTrack = {
        id: track.id || ('gm-' + Date.now().toString(36)),
        title: track.title,
        artist: track.artist || (matched && matched.artist) || 'Неизвестный исполнитель',
        album: track.album || (matched && matched.album) || '',
        artworkUrl: artUrl,
        durationSec: durSec,
        audioSource: chosenSource,
        previewUrl: prevUrl,
        audioUrl: track.audioUrl || '',
        rutubeId: rtId,
        rutubeMinusId: rtMinusId,
        youtubeId: ytId,
        youtubeMinusId: ytMinusId,
        hasSynced: Boolean((matched && matched.hasSynced) || mergedLines.length > 0),
        syncedLyrics: (matched && matched.syncedLyrics) || track.syncedLyrics || '',
        plainLyrics: (matched && matched.plainLyrics) || track.plainLyrics || '',
        lines: mergedLines,
      };

      if (mergedTrack.id && (rtId || rtMinusId || ytId || ytMinusId)) {
        resolvedFullByTrackId[mergedTrack.id] = {
          status: 'ready',
          rutubeId: rtId,
          rutubeDurationSec: Number(fData.rutubeDurationSec || durSec),
          rutubeMinusId: rtMinusId,
          rutubeMinusDurationSec: Number(fData.rutubeMinusDurationSec || 0),
          youtubeId: ytId,
          youtubeMinusId: ytMinusId,
          youtubeDurationSec: Number(fData.youtubeDurationSec || durSec),
        };
      }

      var curSnap = API.getSnap();
      var needsReset = Boolean(curSnap && curSnap.game && (curSnap.game.phase === 'singing' || curSnap.game.phase === 'voting'));
      var prepP = needsReset
        ? (stopSingingLoop(true), API.act('back_to_lobby', {}))
        : Promise.resolve();

      return prepP
        .then(function () {
          return API.act('select_track', buildSelectTrackPayload(mergedTrack, 0));
        })
        .then(function () {
          if (queueId) {
            API.act('queue_remove', { queueId: queueId }).catch(function () {});
          }
          if (!deckOnly) {
            stageMinimized = false;
            API.sfx.reveal();
            return API.act('start_singing', {});
          }
          API.sfx.pop();
          API.toast('Трек загружен на пульт: ' + mergedTrack.title);
          return null;
        });
    }).catch(function () {
      API.toast('Не удалось запустить трек — попробуйте ещё раз');
    }).finally(function () {
      singLaunchBusyKey = '';
      syncSingButtonsBusyDom();
    });
  }

  function syncSingButtonsBusyDom() {
    var waveSingBtn = document.getElementById('gmWaveSingBtn');
    if (waveSingBtn) {
      var cur = waveTracks[waveIdx];
      var busy = Boolean(singLaunchBusyKey && cur && singLaunchBusyKey === trackKeyOf(cur));
      waveSingBtn.disabled = Boolean(singLaunchBusyKey);
      waveSingBtn.innerHTML = ICONS.mic + '<span>' + (busy ? 'Запускаем…' : (isMeHost() ? 'Спеть сейчас' : 'В очередь')) + '</span>';
    }
    document.querySelectorAll('[data-gm-sing-key]').forEach(function (btn) {
      var k = btn.getAttribute('data-gm-sing-key') || '';
      var isBusy = Boolean(singLaunchBusyKey && k === singLaunchBusyKey);
      btn.disabled = Boolean(singLaunchBusyKey);
      btn.textContent = isBusy ? 'Запуск…' : (isMeHost() ? 'Спеть' : 'В очередь');
    });
  }

  function isMeHost() {
    var s = API.getSnap();
    return Boolean(s && s.hostId === API.me().playerId);
  }

  // ── 12. Discovery, Artist & Infinite Wave Fetchers (0ms Memory Cache) ──
  function fetchDiscoverVibe(vibeId, page, seed, cb) {
    var p = Math.max(1, Number(page) || 1);
    var sd = Number(seed) || 0;
    var cacheKey = 'disc::' + vibeId + '::' + p + '::' + sd;
    if (discoverCache[cacheKey]) {
      cb(null, discoverCache[cacheKey]);
      return;
    }
    var url = '/api/games/karaoke/discover?vibe=' + encodeURIComponent(vibeId) +
      '&page=' + p + '&pageSize=24' + (sd ? ('&seed=' + sd) : '');
    fetch(url)
      .then(function (r) { return r.ok ? r.json() : null; })
      .then(function (d) {
        if (!d || !Array.isArray(d.items)) {
          cb(new Error('empty'), null);
          return;
        }
        discoverCache[cacheKey] = d;
        cb(null, d);
      })
      .catch(function (err) {
        cb(err, null);
      });
  }

  function fetchArtistTracksPage(artistId, artistName, page, cb) {
    var p = Math.max(1, Number(page) || 1);
    var cacheKey = 'art::' + (artistId || '') + '::' + (artistName || '').toLowerCase() + '::' + p;
    if (discoverCache[cacheKey]) {
      cb(null, discoverCache[cacheKey]);
      return;
    }
    var url = '/api/games/karaoke/artist-tracks?page=' + p +
      (artistId ? ('&artistId=' + encodeURIComponent(artistId)) : '') +
      (artistName ? ('&name=' + encodeURIComponent(artistName)) : '');
    fetch(url)
      .then(function (r) { return r.ok ? r.json() : null; })
      .then(function (d) {
        if (!d || !Array.isArray(d.items)) {
          cb(new Error('empty'), null);
          return;
        }
        discoverCache[cacheKey] = d;
        cb(null, d);
      })
      .catch(function (err) {
        cb(err, null);
      });
  }

  function setWaveTargetColorRgb(r, g, b) {
    var hsl = rgbToHsl(r, g, b);
    var lumRgb = hslToRgb(hsl.h, 0.64, 0.60);
    waveAnim.tr = lumRgb.r;
    waveAnim.tg = lumRgb.g;
    waveAnim.tb = lumRgb.b;
  }

  function setWaveTargetAccentForCurrent() {
    var cur = waveTracks[waveIdx] || null;
    if (cur && cur.artworkUrl) {
      extractCoverAmbientColor(cur.artworkUrl, (cur.artist || '') + '::' + (cur.title || ''), function (pal) {
        setWaveTargetColorRgb(pal.r, pal.g, pal.b);
      });
      return;
    }
    for (var i = 0; i < WAVE_MOOD_ITEMS.length; i++) {
      if (WAVE_MOOD_ITEMS[i].id === waveVibe && WAVE_MOOD_ITEMS[i].accent) {
        setWaveTargetColorRgb(WAVE_MOOD_ITEMS[i].accent[0], WAVE_MOOD_ITEMS[i].accent[1], WAVE_MOOD_ITEMS[i].accent[2]);
        return;
      }
    }
    waveAnim.tr = 92; waveAnim.tg = 134; waveAnim.tb = 228;
  }

  function loadWavePage(reset) {
    if (reset) {
      waveTracks = [];
      wavePage = 0;
      waveIdx = 0;
      waveHasMore = true;
    }
    if (waveLoading || !waveHasMore) return;
    waveLoading = true;
    var nextPage = wavePage + 1;
    var mySeq = ++waveReqSeq;
    updateWaveHeroDom(false);

    var onLoaded = function (err, data) {
      if (mySeq !== waveReqSeq) return;
      waveLoading = false;
      if (err || !data || !Array.isArray(data.items)) {
        waveHasMore = false;
        updateWaveHeroDom(false);
        return;
      }
      wavePage = nextPage;
      waveHasMore = Boolean(data.hasMore && data.items.length > 0);
      var existing = {};
      for (var i = 0; i < waveTracks.length; i++) {
        existing[normalizePairKey(waveTracks[i].artist, waveTracks[i].title)] = true;
      }
      for (var j = 0; j < data.items.length; j++) {
        var it = data.items[j];
        var pk = normalizePairKey(it.artist, it.title);
        if (!existing[pk]) {
          existing[pk] = true;
          waveTracks.push(it);
        }
      }
      if (waveVibe !== 'artist_style' && waveTracks[waveIdx]) {
        var cur = waveTracks[waveIdx];
        if (cur.artist) {
          waveArtistRef = {
            name: cur.artist.split(',')[0].trim(),
            artistId: cur.artistId || '',
            artworkUrl: cur.artworkUrl || waveArtistRef.artworkUrl,
          };
        }
      }
      setWaveTargetAccentForCurrent();
      updateWaveHeroDom(false);
      updateMoodWheelArtistDom();
    };

    if (waveVibe === 'artist_style') {
      fetchArtistTracksPage(waveArtistRef.artistId, waveArtistRef.name, nextPage, onLoaded);
    } else {
      fetchDiscoverVibe(waveVibe, nextPage, waveSeed, onLoaded);
    }
  }

  function stepWaveTrack(delta, autoPlayNext) {
    if (!waveTracks.length) {
      loadWavePage(true);
      return;
    }
    var wasPlaying = Boolean(autoPlayNext || (previewAudioEl && !previewAudioEl.paused && previewingTrackId));
    var nextIdx = waveIdx + delta;
    if (nextIdx < 0) nextIdx = 0;
    if (nextIdx >= waveTracks.length) {
      if (waveHasMore) {
        loadWavePage(false);
      }
      nextIdx = Math.max(0, waveTracks.length - 1);
    }
    waveIdx = nextIdx;
    waveAnim.burst = 0.65;
    if (waveVibe !== 'artist_style' && waveTracks[waveIdx] && waveTracks[waveIdx].artist) {
      var cur = waveTracks[waveIdx];
      waveArtistRef = {
        name: cur.artist.split(',')[0].trim(),
        artistId: cur.artistId || '',
        artworkUrl: cur.artworkUrl || waveArtistRef.artworkUrl,
      };
      updateMoodWheelArtistDom();
    }
    setWaveTargetAccentForCurrent();
    updateWaveHeroDom(true);
    if (waveHasMore && !waveLoading && waveIdx >= waveTracks.length - 4) {
      loadWavePage(false);
    }
    if (wasPlaying && waveTracks[waveIdx]) {
      playCatalogPreview(waveTracks[waveIdx]);
    }
  }

  function shakeMyWave() {
    API.sfx.pop();
    stopCatalogPreview();
    waveSeed = Math.floor(Math.random() * 900000) + 10000;
    waveVibe = 'wave';
    waveAnim.burst = 1.0;
    loadWavePage(true);
    syncMoodWheelActiveDom();
    API.toast('Моя волна обновлена');
  }

  function selectWaveVibe(vibeId) {
    if (vibeId === 'shake') {
      shakeMyWave();
      return;
    }
    API.sfx.click();
    stopCatalogPreview();
    waveVibe = vibeId;
    waveAnim.burst = 0.85;
    syncMoodWheelActiveDom();
    loadWavePage(true);
  }

  function openArtistDrilldown(artistName, artistId, artworkUrl) {
    var name = String(artistName || '').trim();
    if (!name) return;
    if (lastPhase === 'singing' && !stageMinimized) {
      setStageMinimized(true);
    }
    activeArtist = {
      name: name,
      artistId: String(artistId || ''),
      artworkUrl: String(artworkUrl || ''),
      prevNav: activeNav,
      items: [],
      page: 0,
      hasMore: true,
      loading: false,
    };
    renderActiveNavPane();
    loadMoreArtistTracks();
  }

  function loadMoreArtistTracks() {
    if (!activeArtist || activeArtist.loading || !activeArtist.hasMore) return;
    activeArtist.loading = true;
    var snapArtist = activeArtist;
    var nextPage = snapArtist.page + 1;
    renderActiveNavPane();
    fetchArtistTracksPage(snapArtist.artistId, snapArtist.name, nextPage, function (err, d) {
      if (activeArtist !== snapArtist) return;
      snapArtist.loading = false;
      if (!err && d && Array.isArray(d.items)) {
        snapArtist.page = nextPage;
        snapArtist.hasMore = Boolean(d.hasMore && d.items.length > 0);
        if (!snapArtist.artworkUrl && d.items[0] && d.items[0].artworkUrl) {
          snapArtist.artworkUrl = d.items[0].artworkUrl;
        }
        snapArtist.items = snapArtist.items.concat(d.items);
      } else {
        snapArtist.hasMore = false;
      }
      renderActiveNavPane();
    });
  }

  // ── 13. Shared HTML Builders (Track Rows, Voice FX, Server Selector, Sidebar, Mini-Player) ──
  function buildTrackRowHtml(tr, opts) {
    var o = opts || {};
    var key = trackKeyOf(tr);
    var pair = normalizePairKey(tr.artist, tr.title);
    var isPlay = Boolean(previewingTrackId && previewingTrackId === key && previewAudioEl && !previewAudioEl.paused);
    var liked = isTrackLiked(tr);
    var inQ = isTrackInQueue(tr, o.queue || []);
    var busy = Boolean(singLaunchBusyKey && singLaunchBusyKey === key);
    var cached = tr.id ? resolvedFullByTrackId[tr.id] : null;
    var hasFull = Boolean(tr.rutubeId || tr.youtubeId || (cached && (cached.rutubeId || cached.youtubeId)));
    var hasMinus = Boolean(tr.rutubeMinusId || (cached && cached.rutubeMinusId));

    return '<div class="gm-track-row' + (isPlay ? ' is-playing' : '') + '" data-gm-trow="' + API.esc(key) + '">' +
      (o.rank ? '<span class="gm-rank' + (o.rank <= 3 ? ' top3' : '') + '">' + o.rank + '</span>' : '') +
      '<button type="button" class="gm-art-btn' + (isPlay ? ' playing' : '') + '" data-gm-prev-key="' + API.esc(key) + '" title="Слушать 30с превью">' +
        (tr.artworkUrl
          ? '<img src="' + API.esc(tr.artworkUrl) + '" alt="" loading="lazy" decoding="async" referrerpolicy="no-referrer">'
          : '<span style="color:#5c5c68">' + ICONS.music + '</span>') +
        '<span class="gm-art-ov">' + (isPlay ? ICONS.pause : ICONS.play) + '</span>' +
      '</button>' +
      '<div class="gm-row-info">' +
        '<div class="gm-row-title-line">' +
          '<span class="gm-row-title" title="' + API.esc(tr.title) + '">' + API.esc(tr.title) + '</span>' +
          (tr.explicit ? '<span class="gm-e-badge" title="Explicit">E</span>' : '') +
        '</div>' +
        '<button type="button" class="gm-row-artist" data-gm-open-artist="' + API.esc(tr.artist) + '" data-gm-artist-id="' + API.esc(tr.artistId || '') + '" data-gm-artist-art="' + API.esc(tr.artworkUrl || '') + '">' +
          API.esc(tr.artist || 'Неизвестный исполнитель') +
          (o.addedByName ? (' · добавил(а) ' + API.esc(o.addedByName)) : '') +
        '</button>' +
      '</div>' +
      '<div class="gm-row-tags">' +
        (hasMinus ? '<span class="gm-tag hd">МИНУС</span>' : (hasFull ? '<span class="gm-tag hd">FULL</span>' : '')) +
        (tr.lyricsCount > 0 ? '<span class="gm-tag lrc">LRC ' + tr.lyricsCount + '</span>' : '') +
      '</div>' +
      '<span class="gm-row-dur">' + fmtSec(tr.durationSec || 180) + '</span>' +
      '<div class="gm-row-acts">' +
        '<button type="button" class="gm-ico-btn' + (liked ? ' liked' : '') + '" data-gm-like-btn="' + API.esc(key) + '" data-gm-like-pair="' + API.esc(pair) + '" title="В избранное">' +
          (liked ? ICONS.heartFill : ICONS.heart) +
        '</button>' +
        (o.queueId
          ? (o.canRemove
              ? '<button type="button" class="gm-ico-btn" data-gm-q-rem="' + API.esc(o.queueId) + '" title="Удалить из очереди">' + ICONS.trash + '</button>'
              : '')
          : '<button type="button" class="gm-ico-btn' + (inQ ? ' active' : '') + '" data-gm-q-add="' + API.esc(key) + '" data-gm-q-pair="' + API.esc(pair) + '" title="' + (inQ ? 'Уже в очереди' : 'Добавить в очередь комнаты') + '">' +
              (inQ ? ICONS.check : ICONS.plus) +
            '</button>') +
        '<button type="button" class="gm-sing-sm" data-gm-sing-key="' + API.esc(key) + '"' + (o.queueId ? (' data-gm-sing-qid="' + API.esc(o.queueId) + '"') : '') + (singLaunchBusyKey ? ' disabled' : '') + '>' +
          (busy ? 'Запуск…' : (isMeHost() ? 'Спеть' : 'В очередь')) +
        '</button>' +
      '</div>' +
    '</div>';
  }

  function bindTrackListInteractions(container, trackList) {
    if (!container || !Array.isArray(trackList)) return;
    var byKey = {};
    for (var i = 0; i < trackList.length; i++) {
      byKey[trackKeyOf(trackList[i])] = trackList[i];
    }
    container.querySelectorAll('[data-gm-prev-key]').forEach(function (btn) {
      btn.addEventListener('click', function (e) {
        e.stopPropagation();
        var tr = byKey[btn.getAttribute('data-gm-prev-key') || ''];
        if (tr) playCatalogPreview(tr);
      });
    });
    container.querySelectorAll('[data-gm-open-artist]').forEach(function (btn) {
      btn.addEventListener('click', function (e) {
        e.stopPropagation();
        openArtistDrilldown(
          btn.getAttribute('data-gm-open-artist') || '',
          btn.getAttribute('data-gm-artist-id') || '',
          btn.getAttribute('data-gm-artist-art') || ''
        );
      });
    });
    container.querySelectorAll('[data-gm-like-btn]').forEach(function (btn) {
      btn.addEventListener('click', function (e) {
        e.stopPropagation();
        var tr = byKey[btn.getAttribute('data-gm-like-btn') || ''];
        if (tr) toggleTrackLike(tr);
      });
    });
    container.querySelectorAll('[data-gm-q-add]').forEach(function (btn) {
      btn.addEventListener('click', function (e) {
        e.stopPropagation();
        var tr = byKey[btn.getAttribute('data-gm-q-add') || ''];
        if (tr) addTrackToRoomQueue(tr);
      });
    });
    container.querySelectorAll('[data-gm-q-rem]').forEach(function (btn) {
      btn.addEventListener('click', function (e) {
        e.stopPropagation();
        var qid = btn.getAttribute('data-gm-q-rem') || '';
        if (qid) API.act('queue_remove', { queueId: qid });
      });
    });
    container.querySelectorAll('[data-gm-sing-key]').forEach(function (btn) {
      btn.addEventListener('click', function (e) {
        e.stopPropagation();
        var tr = byKey[btn.getAttribute('data-gm-sing-key') || ''];
        var qid = btn.getAttribute('data-gm-sing-qid') || '';
        if (tr) loadAndSingTrack(tr, qid, false);
      });
    });
  }

  function buildVoiceFxHtml(includeMonitor) {
    var activePreset = findVoiceFxPreset(rtc.voiceFx);
    return '<div style="display:flex;flex-direction:column;gap:9px">' +
      '<div class="gm-card-h">' +
        '<span class="gm-card-title">Голосовые FX · <span data-kar-fx-cur="1" style="color:#ffdb4d">' + API.esc(rtc.rouletteActive ? ('AUTO: ' + activePreset.label) : activePreset.label) + '</span></span>' +
        (includeMonitor
          ? '<button type="button" class="gm-pill-btn' + (rtc.monitorOn ? ' active' : '') + '" data-kar-monitor-btn="1" style="padding:5px 10px;font-size:11.5px">' + ICONS.headphones + '<span>Слышать себя</span></button>'
          : '') +
      '</div>' +
      '<div class="gm-pill-wrap">' +
        VOICE_FX_PRESETS.map(function (fx) {
          var isAct = rtc.voiceFx === fx.id;
          return '<button type="button" class="gm-pill-btn' + (isAct ? ' active' : '') + (isAct && rtc.rouletteActive ? ' is-roulette' : '') + '" data-kar-fx="' + fx.id + '">' +
            (ICONS[fx.icon] || ICONS.fxClean) +
            '<span>' + fx.label + '</span>' +
          '</button>';
        }).join('') +
      '</div>' +
      '<div class="kar-at-bar' + (rtc.voiceFx === 'autotune' ? '' : ' hidden') + '" data-kar-at-bar="1">' +
        '<span class="kar-at-lbl">Автотюн</span>' +
        '<select class="kar-at-sel" data-kar-at-key="1" title="Тональность">' +
          NOTE_NAMES.map(function (n, idx) {
            return '<option value="' + idx + '"' + (rtc.atKeyRoot === idx ? ' selected' : '') + '>' + n + '</option>';
          }).join('') +
        '</select>' +
        '<select class="kar-at-sel" data-kar-at-scale="1" title="Лад">' +
          AUTOTUNE_SCALES.map(function (sc) {
            return '<option value="' + sc.id + '"' + (rtc.atScale === sc.id ? ' selected' : '') + '>' + sc.label + '</option>';
          }).join('') +
        '</select>' +
        '<div class="kar-at-seg">' +
          AUTOTUNE_STRENGTHS.map(function (st) {
            var act = Math.abs(st.val - rtc.atStrength) < 0.05;
            return '<button type="button" class="kar-at-btn' + (act ? ' active' : '') + '" data-kar-at-str="' + st.val + '">' + st.label + '</button>';
          }).join('') +
        '</div>' +
      '</div>' +
    '</div>';
  }

  function buildVoiceServerControlsHtml() {
    var info = computeActiveRouteInfo();
    var rttStr = info.rttMs !== null ? (info.rttMs + ' мс') : '—';
    var leadMsNow = computeLocalTrackLeadMs();
    var autoSyncTxt = rtc.autoSyncComp
      ? (leadMsNow > 0 ? ('Авто-упреждение: +' + leadMsNow + ' мс') : 'Авто-упреждение: ВКЛ')
      : 'Авто-упреждение: ВЫКЛ';
    var telemetryTxt = rtc.autoSyncComp
      ? ('Авто-синхрон: активен · Упреждение +' + leadMsNow + ' мс · Маршрут ' + (info.route || 'WSS'))
      : ('Авто-синхрон: выкл · Маршрут ' + (info.route || 'WSS'));

    return '<div style="display:flex;flex-direction:column;gap:11px">' +
      '<div class="gm-card-h">' +
        '<span style="font-family:var(--mono);font-size:11.5px;color:#ffeb00" data-kar-srv-readout="1">Маршрут: ' + API.esc(info.route || '—') + ' · Пинг: ' + API.esc(rttStr) + '</span>' +
        '<button type="button" class="gm-pill-btn" data-kar-srv-reconnect="1" style="padding:5px 10px;font-size:11.5px">' + ICONS.refresh + '<span>Переподключить</span></button>' +
      '</div>' +
      '<div style="display:flex;flex-direction:column;gap:5px">' +
        '<span style="font-family:var(--mono);font-size:10px;text-transform:uppercase;letter-spacing:0.08em;color:#6c6c78">Связь с друзьями</span>' +
        '<div data-kar-srv-peers="1">' + buildPeerRoutesListHtml(API.getSnap()) + '</div>' +
      '</div>' +
      '<div style="display:flex;flex-direction:column;gap:6px">' +
        '<span style="font-family:var(--mono);font-size:10px;text-transform:uppercase;letter-spacing:0.08em;color:#6c6c78">Сервер голоса</span>' +
        '<div class="gm-pill-wrap">' +
          VOICE_SERVER_OPTIONS.map(function (opt) {
            return '<button type="button" class="gm-pill-btn' + (rtc.serverProfile === opt.id ? ' active' : '') + '" data-kar-srv-opt="' + opt.id + '">' + opt.label + '</button>';
          }).join('') +
        '</div>' +
      '</div>' +
      '<div style="display:flex;flex-direction:column;gap:6px">' +
        '<span style="font-family:var(--mono);font-size:10px;text-transform:uppercase;letter-spacing:0.08em;color:#6c6c78">Буфер NetEQ (против робовойса)</span>' +
        '<div class="gm-pill-wrap">' +
          JITTER_PROFILE_OPTIONS.map(function (opt) {
            return '<button type="button" class="gm-pill-btn' + (rtc.jitterProfile === opt.id ? ' active' : '') + '" data-kar-jit-opt="' + opt.id + '">' + opt.label + '</button>';
          }).join('') +
        '</div>' +
      '</div>' +
      '<div class="gm-card-h">' +
        '<button type="button" class="gm-pill-btn' + (rtc.autoSyncComp ? ' active' : '') + '" data-kar-autosync-btn="1">' + API.esc(autoSyncTxt) + '</button>' +
        '<span class="gm-sync-health" data-kar-sync-telemetry="1">' + API.esc(telemetryTxt) + '</span>' +
      '</div>' +
    '</div>';
  }

  function bindCommonVoiceButtons(root) {
    if (!root) return;
    root.querySelectorAll('[data-kar-mic-toggle]').forEach(function (btn) {
      if (btn.getAttribute('data-vbound')) return;
      btn.setAttribute('data-vbound', '1');
      btn.addEventListener('click', function () { toggleLiveMicrophone(); });
    });
    root.querySelectorAll('[data-kar-mute-btn]').forEach(function (btn) {
      if (btn.getAttribute('data-vbound')) return;
      btn.setAttribute('data-vbound', '1');
      btn.addEventListener('click', function () {
        if (!rtc.micEnabled) return;
        rtc.micMuted = !rtc.micMuted;
        updateMicRoutingGains();
        evaluateVoiceRelayNeed();
        API.sfx.click();
        refreshVoiceUiBadges();
      });
    });
    root.querySelectorAll('[data-kar-reverb-btn]').forEach(function (btn) {
      if (btn.getAttribute('data-vbound')) return;
      btn.setAttribute('data-vbound', '1');
      btn.addEventListener('click', function () {
        rtc.reverbOn = !rtc.reverbOn;
        updateMicRoutingGains();
        syncOutgoingTrackMode();
        API.sfx.click();
        API.toast(rtc.reverbOn ? 'Концертное эхо включено' : 'Концертное эхо выключено');
        refreshVoiceUiBadges();
      });
    });
    root.querySelectorAll('[data-kar-monitor-btn]').forEach(function (btn) {
      if (btn.getAttribute('data-vbound')) return;
      btn.setAttribute('data-vbound', '1');
      btn.addEventListener('click', function () {
        rtc.monitorOn = !rtc.monitorOn;
        updateMicRoutingGains();
        API.sfx.click();
        API.toast(rtc.monitorOn ? 'Самопрослушивание включено (лучше в наушниках)' : 'Самопрослушивание выключено');
        refreshVoiceUiBadges();
      });
    });
    root.querySelectorAll('[data-kar-gate-btn]').forEach(function (btn) {
      if (btn.getAttribute('data-vbound')) return;
      btn.setAttribute('data-vbound', '1');
      btn.addEventListener('click', function () {
        rtc.autoGateOn = !rtc.autoGateOn;
        updateMicRoutingGains();
        syncOutgoingTrackMode();
        API.sfx.click();
        API.toast(rtc.autoGateOn ? 'Авто-гейт включён' : 'Открытый микрофон');
        refreshVoiceUiBadges();
      });
    });
    root.querySelectorAll('[data-kar-raw-mic]').forEach(function (btn) {
      if (btn.getAttribute('data-vbound')) return;
      btn.setAttribute('data-vbound', '1');
      btn.addEventListener('click', function () {
        rtc.rawMicMode = !rtc.rawMicMode;
        writeStorage('kar_raw_mic', rtc.rawMicMode ? '1' : '0');
        applyMicConstraintsLive();
        API.sfx.click();
        API.toast(rtc.rawMicMode ? 'Наушники (0 мс DSP): чистый вокал без задержки' : 'Обычный режим: эхоподавление включено');
        refreshVoiceUiBadges();
      });
    });
    root.querySelectorAll('[data-kar-unlock-voice]').forEach(function (btn) {
      if (btn.getAttribute('data-vbound')) return;
      btn.setAttribute('data-vbound', '1');
      btn.addEventListener('click', function () {
        resumeAllRemoteVoices();
        API.sfx.pop();
        API.toast('Звук друзей включён');
      });
    });
    root.querySelectorAll('[data-kar-fx]').forEach(function (btn) {
      if (btn.getAttribute('data-vbound')) return;
      btn.setAttribute('data-vbound', '1');
      btn.addEventListener('click', function () {
        API.sfx.click();
        setVoiceFx(btn.getAttribute('data-kar-fx') || 'clean', {});
      });
    });
    root.querySelectorAll('[data-kar-at-key]').forEach(function (sel) {
      if (sel.getAttribute('data-vbound')) return;
      sel.setAttribute('data-vbound', '1');
      sel.addEventListener('change', function () {
        setAutotuneParams({ keyRoot: parseInt(sel.value, 10) || 0 });
      });
    });
    root.querySelectorAll('[data-kar-at-scale]').forEach(function (sel) {
      if (sel.getAttribute('data-vbound')) return;
      sel.setAttribute('data-vbound', '1');
      sel.addEventListener('change', function () {
        setAutotuneParams({ scale: sel.value || 'minor' });
      });
    });
    root.querySelectorAll('[data-kar-at-str]').forEach(function (btn) {
      if (btn.getAttribute('data-vbound')) return;
      btn.setAttribute('data-vbound', '1');
      btn.addEventListener('click', function () {
        API.sfx.click();
        setAutotuneParams({ retuneStrength: Number(btn.getAttribute('data-kar-at-str') || 0.85) });
      });
    });
    root.querySelectorAll('[data-kar-srv-opt]').forEach(function (btn) {
      if (btn.getAttribute('data-vbound')) return;
      btn.setAttribute('data-vbound', '1');
      btn.addEventListener('click', function () {
        API.sfx.click();
        reconnectVoiceWithProfile(btn.getAttribute('data-kar-srv-opt') || 'auto');
      });
    });
    root.querySelectorAll('[data-kar-srv-reconnect]').forEach(function (btn) {
      if (btn.getAttribute('data-vbound')) return;
      btn.setAttribute('data-vbound', '1');
      btn.addEventListener('click', function () {
        API.sfx.click();
        reconnectVoiceWithProfile(rtc.serverProfile);
      });
    });
    root.querySelectorAll('[data-kar-jit-opt]').forEach(function (btn) {
      if (btn.getAttribute('data-vbound')) return;
      btn.setAttribute('data-vbound', '1');
      btn.addEventListener('click', function () {
        API.sfx.click();
        setJitterProfile(btn.getAttribute('data-kar-jit-opt') || 'auto');
      });
    });
    root.querySelectorAll('[data-kar-autosync-btn]').forEach(function (btn) {
      if (btn.getAttribute('data-vbound')) return;
      btn.setAttribute('data-vbound', '1');
      btn.addEventListener('click', function () {
        API.sfx.click();
        toggleAutoSyncComp();
      });
    });
  }

  // ── 14. GIGA MUSIC APP SHELL & ALL 6 NAVIGATION VIEWS ──
  function buildSidebarHtml(snap, ng) {
    var me = API.me();
    var playersCount = (snap && snap.players && snap.players.length) || 1;
    var qLen = (ng && ng.queue && ng.queue.length) || 0;
    var info = computeActiveRouteInfo();
    var dotCls = info.rttMs === null ? '' : (info.rttMs <= 70 ? ' good' : (info.rttMs <= 140 ? ' warn' : ' bad'));
    var initial = String(me.name || 'G').trim().slice(0, 1).toUpperCase() || 'G';

    var navItems = [
      { id: 'search', label: 'Поиск', icon: ICONS.search },
      { id: 'wave', label: 'Моя волна', icon: ICONS.waveNav },
      { id: 'trends', label: 'Тренды и Чарты', icon: ICONS.trends },
      { id: 'vibes', label: 'Подборки', icon: ICONS.vibes },
      { id: 'queue', label: 'Коллекция', icon: ICONS.collection, badge: qLen > 0 ? String(qLen) : '' },
      { id: 'studio', label: 'Режимы и Голос', icon: ICONS.studio },
    ];

    return '<aside class="gm-sidebar" id="gmSidebar">' +
      '<div>' +
        '<button type="button" class="gm-brand" id="gmBrandHome">' +
          '<span class="gm-brand-sun">' + ICONS.sunburst + '</span>' +
          '<span class="gm-brand-word">' +
            '<span class="gm-brand-top">Giga</span>' +
            '<span class="gm-brand-main">Music</span>' +
          '</span>' +
        '</button>' +
        '<nav class="gm-nav">' +
          navItems.map(function (it) {
            var isAct = !activeArtist && activeNav === it.id;
            return '<button type="button" class="gm-nav-item' + (isAct ? ' active' : '') + '" data-gm-nav="' + it.id + '">' +
              '<span class="gm-nav-ico">' + it.icon + '</span>' +
              '<span class="gm-nav-lbl">' + it.label + '</span>' +
              (it.badge ? '<span class="gm-nav-badge" id="gmQueueBadge">' + it.badge + '</span>' : (it.id === 'queue' ? '<span class="gm-nav-badge hidden" id="gmQueueBadge">0</span>' : '')) +
            '</button>';
          }).join('') +
        '</nav>' +
      '</div>' +
      '<div class="gm-user-box">' +
        '<div class="gm-user-row">' +
          '<span class="gm-user-av" id="gmSideUserAv"><span class="gm-user-av-in" id="gmSideUserAvIn">' + API.esc(initial) + '</span></span>' +
          '<div class="gm-user-info">' +
            '<span class="gm-user-name" id="gmSideUserName">' + API.esc(me.name || 'Вокалист') + '</span>' +
            '<div class="gm-user-sub">' +
              '<span class="gm-plus-pill">Giga Plus</span>' +
              '<span class="gm-room-cnt" id="gmSideRoomCnt">' + playersCount + ' в комнате</span>' +
            '</div>' +
          '</div>' +
        '</div>' +
        '<div class="gm-user-voice">' +
          '<button type="button" class="gm-side-mic' + (rtc.micEnabled && !rtc.micMuted ? ' on' : (rtc.micEnabled ? ' muted' : '')) + '" data-kar-mic-toggle="1" title="Микрофон">' +
            '<span data-kar-mic-ico="1">' + ((rtc.micEnabled && rtc.micMuted) ? ICONS.micOff : ICONS.mic) + '</span>' +
          '</button>' +
          '<button type="button" class="gm-side-srv" id="gmSideSrvBtn" title="Настройки сервера голоса и FX">' +
            '<span class="kar-srv-dot' + dotCls + '" data-kar-srv-dot="1"></span>' +
            '<span data-kar-voice-status="1">' + API.esc(computeVoiceStatusText()) + '</span>' +
          '</button>' +
        '</div>' +
      '</div>' +
    '</aside>';
  }

  function buildMiniPlayerHtml(snap, ng, isHost) {
    var isSingMin = Boolean(ng && ng.phase === 'singing' && stageMinimized && ng.track);
    var isLobbyDeck = Boolean(ng && ng.phase === 'lobby' && ng.track);
    if (!isSingMin && !isLobbyDeck) return '';
    var tr = ng.track;
    var pct = isSingMin ? Math.max(0, Math.min(100, (stageState.currentT / Math.max(1, stageState.durationSec)) * 100)) : 0;

    return '<div class="gm-mini-bar" id="gmMiniBarInner">' +
      '<div class="gm-mini-prog"><div class="gm-mini-prog-fill" id="gmMiniBarFill" style="width:' + pct.toFixed(1) + '%"></div></div>' +
      '<div class="gm-mini-l" id="gmMiniExpandHit">' +
        '<div class="gm-mini-art">' +
          (tr.artworkUrl ? '<img src="' + API.esc(tr.artworkUrl) + '" alt="" loading="lazy" decoding="async">' : '<div style="width:100%;height:100%;display:grid;place-items:center;color:#ffdb4d">' + ICONS.music + '</div>') +
        '</div>' +
        '<div style="min-width:0;display:flex;flex-direction:column;gap:2px">' +
          '<div style="font-size:13.5px;font-weight:700;color:#ffffff;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">' + API.esc(tr.title) + '</div>' +
          '<div style="font-size:12px;color:#8a8a96;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">' + API.esc(tr.artist) + ' · ' + API.esc(findDistModeLabel(ng.distributionMode)) + '</div>' +
        '</div>' +
      '</div>' +
      '<div class="gm-mini-r">' +
        (isSingMin
          ? '<button type="button" class="gm-st-btn" id="gmMiniPauseBtn" title="Пауза / Продолжить">' + (ng.isPaused ? ICONS.play : ICONS.pause) + '</button>' +
            '<button type="button" class="gm-btn-yellow" id="gmMiniExpandBtn" style="height:36px;padding:0 16px;font-size:12px">' + ICONS.chevUp + '<span>На сцену</span></button>'
          : (isHost
              ? '<button type="button" class="gm-btn-yellow" id="gmMiniStartBtn" style="height:36px;padding:0 16px;font-size:12px">' + ICONS.mic + '<span>Спеть сейчас</span></button>'
              : '<span style="font-family:var(--mono);font-size:11px;color:#ffdb4d">Ожидаем старт хоста</span>')) +
      '</div>' +
    '</div>';
  }

  function renderMiniPlayer(snap, ng, isHost) {
    var box = document.getElementById('gmMiniPlayer');
    var mainEl = document.getElementById('gmMainCol');
    if (!box) return;
    var html = buildMiniPlayerHtml(snap, ng, isHost);
    box.innerHTML = html;
    if (mainEl) mainEl.classList.toggle('has-mini', Boolean(html));
    var expHit = box.querySelector('#gmMiniExpandHit');
    var expBtn = box.querySelector('#gmMiniExpandBtn');
    if (expBtn) expBtn.addEventListener('click', function () { API.sfx.click(); setStageMinimized(false); });
    if (expHit && ng && ng.phase === 'singing' && stageMinimized) {
      expHit.addEventListener('click', function () { API.sfx.click(); setStageMinimized(false); });
    }
    var pBtn = box.querySelector('#gmMiniPauseBtn');
    if (pBtn) pBtn.addEventListener('click', function () { API.sfx.click(); toggleGlobalPause(); });
    var stBtn = box.querySelector('#gmMiniStartBtn');
    if (stBtn) stBtn.addEventListener('click', function () {
      stopCatalogPreview();
      stageMinimized = false;
      API.sfx.reveal();
      API.act('start_singing', {});
    });
  }

  function syncMoodWheelActiveDom() {
    document.querySelectorAll('[data-gm-mood]').forEach(function (btn) {
      btn.classList.toggle('active', btn.getAttribute('data-gm-mood') === waveVibe);
    });
  }

  function updateMoodWheelArc(wheelEl) {
    if (!wheelEl) return;
    var items = wheelEl.querySelectorAll('.gm-mood-item');
    if (!items.length) return;
    var isHoriz = window.innerWidth <= 1060;
    var ch = wheelEl.clientHeight || 600;
    var cy = ch * 0.5;
    var hh = Math.max(1, cy);
    for (var i = 0; i < items.length; i++) {
      var it = items[i];
      if (isHoriz) {
        it.style.setProperty('--arc-x', '0px');
        continue;
      }
      var itemCenter = (it.offsetTop - wheelEl.scrollTop) + (it.offsetHeight * 0.5);
      var d = Math.max(-1.25, Math.min(1.25, (itemCenter - cy) / hh));
      it.style.setProperty('--arc-x', Math.round(d * d * 34) + 'px');
    }
  }

  function updateMoodWheelArtistDom() {
    var nameEl = document.getElementById('gmMoodArtistName');
    if (nameEl) nameEl.textContent = waveArtistRef.name || 'Каста';
    if (!waveArtistRef.artworkUrl) return;
    var imgEl = document.getElementById('gmMoodArtistImg');
    if (imgEl) {
      if (imgEl.getAttribute('src') !== waveArtistRef.artworkUrl) {
        imgEl.src = waveArtistRef.artworkUrl;
      }
      return;
    }
    var avBox = document.getElementById('gmMoodArtistAv');
    if (avBox) {
      avBox.innerHTML = '<img id="gmMoodArtistImg" src="' + API.esc(waveArtistRef.artworkUrl) + '" alt="" decoding="async" referrerpolicy="no-referrer">';
      var injected = avBox.querySelector('#gmMoodArtistImg');
      if (injected) {
        injected.addEventListener('error', function () {
          if (!injected.getAttribute('data-retried')) {
            injected.setAttribute('data-retried', '1');
            injected.removeAttribute('referrerpolicy');
            injected.src = waveArtistRef.artworkUrl;
          } else {
            avBox.innerHTML = '<span style="color:#8a8a96">' + ICONS.music + '</span>';
          }
        });
      }
    }
  }

  function buildWaveCaptionMainText(cur) {
    if (waveLoading && !cur) return 'Настраиваем вашу волну…';
    if (!cur) return 'Выберите настроение слева и нажмите Play';
    return '«' + cur.title + '» — ' + cur.artist;
  }

  function updateWaveHeroDom(animateSwap) {
    if (activeNav !== 'wave' || activeArtist) return;
    var cur = waveTracks[waveIdx] || null;
    var snap = API.getSnap();
    var ng = snap && snap.game ? normGame(snap.game) : normGame({});

    var covWrap = document.getElementById('gmWaveCoverWrap');
    if (covWrap) {
      if (animateSwap) {
        covWrap.classList.add('swapping');
        setTimeout(function () { covWrap.classList.remove('swapping'); }, 150);
      }
      if (cur && cur.artworkUrl) {
        covWrap.innerHTML = '<img src="' + API.esc(cur.artworkUrl) + '" alt="" decoding="async" referrerpolicy="no-referrer">';
        var wImg = covWrap.querySelector('img');
        if (wImg) {
          (function (imgNode, urlStr) {
            imgNode.addEventListener('error', function () {
              if (!imgNode.getAttribute('data-retried')) {
                imgNode.setAttribute('data-retried', '1');
                imgNode.removeAttribute('referrerpolicy');
                imgNode.src = urlStr;
              } else {
                covWrap.innerHTML = '<div class="gm-wave-cover-ph">' + ICONS.music + '</div>';
              }
            });
          })(wImg, cur.artworkUrl);
        }
      } else {
        covWrap.innerHTML = '<div class="gm-wave-cover-ph">' + ICONS.music + '</div>';
      }
    }
    var pillTxt = document.getElementById('gmWavePillTxt');
    if (pillTxt) {
      if (cur) {
        pillTxt.innerHTML =
          '<span class="gm-wp-artist" id="gmWavePillArtist">' + API.esc(cur.artist) + '</span>' +
          '<span class="gm-wp-sep">—</span>' +
          '<span class="gm-wp-title">' + API.esc(cur.title) + '</span>' +
          (cur.explicit ? '<span class="gm-e-badge">E</span>' : '');
        var aEl = pillTxt.querySelector('#gmWavePillArtist');
        if (aEl) {
          aEl.addEventListener('click', function (e) {
            e.stopPropagation();
            openArtistDrilldown(cur.artist, cur.artistId || '', cur.artworkUrl || '');
          });
        }
      } else {
        pillTxt.innerHTML = '<span class="gm-wp-title">' + (waveLoading ? 'Подбираем треки…' : 'Моя волна готова') + '</span>';
      }
    }
    var capMain = document.getElementById('gmWaveCapMain');
    if (capMain) capMain.textContent = buildWaveCaptionMainText(cur);

    var modeEl = document.getElementById('gmWaveModeLabel');
    if (modeEl) modeEl.textContent = findDistModeLabel(ng.distributionMode);

    var qCntEl = document.getElementById('gmWaveQueueCnt');
    if (qCntEl) qCntEl.textContent = String((ng.queue && ng.queue.length) || 0);

    var prevBtn = document.getElementById('gmWavePrevBtn');
    if (prevBtn) prevBtn.disabled = waveIdx <= 0;

    var qBtn = document.getElementById('gmWaveQueueBtn');
    if (qBtn && cur) {
      var inQ = isTrackInQueue(cur, ng.queue);
      qBtn.classList.toggle('active', inQ);
      qBtn.innerHTML = inQ ? ICONS.check : ICONS.plus;
    }

    syncLikeButtonsDom();
    syncPreviewButtonsDom();
    syncSingButtonsBusyDom();
  }

  function renderWavePane(vp, snap, ng, isHost) {
    var cur = waveTracks[waveIdx] || null;
    var qCount = (ng && ng.queue && ng.queue.length) || 0;
    vp.innerHTML =
      '<div class="gm-wave-layout">' +
        /* LEFT COLUMN: Arc-Curved Scrollable Yandex Music Mood Wheel (1:1 Ref 1!) */
        '<div class="gm-mood-wheel" id="gmMoodWheel">' +
          WAVE_MOOD_ITEMS.map(function (m) {
            var isAct = !m.isShake && waveVibe === m.id;
            if (m.isArtist) {
              return '<button type="button" class="gm-mood-item' + (isAct ? ' active' : '') + '" data-gm-mood="artist_style">' +
                '<span class="gm-mood-artist-av" id="gmMoodArtistAv">' +
                  (waveArtistRef.artworkUrl
                    ? '<img id="gmMoodArtistImg" src="' + API.esc(waveArtistRef.artworkUrl) + '" alt="" decoding="async" referrerpolicy="no-referrer">'
                    : '<span style="color:#8a8a96">' + ICONS.music + '</span>') +
                '</span>' +
                '<span class="gm-mood-txt">' +
                  '<span class="gm-mood-sub">В стиле артиста</span>' +
                  '<span class="gm-mood-title" id="gmMoodArtistName">' + API.esc(waveArtistRef.name || 'Каста') + '</span>' +
                '</span>' +
              '</button>';
            }
            return '<button type="button" class="gm-mood-item' + (m.isShake ? ' is-shake' : '') + (isAct ? ' active' : '') + '" data-gm-mood="' + m.id + '">' +
              '<span class="gm-mood-glyph">' + (MOOD_GLYPHS[m.id] || MOOD_GLYPHS.karaoke_ru) + '</span>' +
              '<span class="gm-mood-txt"><span class="gm-mood-title">' + API.esc(m.label) + '</span></span>' +
            '</button>';
          }).join('') +
        '</div>' +

        /* RIGHT COLUMN: 1:1 Yandex Music «Моя волна» Hero Center Stage */
        '<div class="gm-wave-hero">' +
          '<div class="gm-wave-topr">' +
            '<div class="gm-badge-2026" aria-hidden="true"><span>20</span><span>26</span></div>' +
          '</div>' +

          '<canvas class="gm-wave-canvas" id="gmWaveCanvas" width="360" height="360"></canvas>' +

          '<div class="gm-wave-fg">' +
            '<h1 class="gm-wave-h1">Моя волна</h1>' +
            '<div class="gm-wave-cover-wrap" id="gmWaveCoverWrap" title="Слушать превью">' +
              ((cur && cur.artworkUrl)
                ? '<img src="' + API.esc(cur.artworkUrl) + '" alt="" decoding="async" referrerpolicy="no-referrer">'
                : '<div class="gm-wave-cover-ph">' + ICONS.music + '</div>') +
            '</div>' +

            /* Signature Glass Track Pill Row */
            '<div class="gm-wave-pill-row">' +
              '<button type="button" class="gm-circ-btn" id="gmWaveMuteBtn" title="Звук превью">' +
                (previewMuted ? ICONS.volumeOff : ICONS.volume) +
              '</button>' +
              '<button type="button" class="gm-circ-btn" id="gmWaveSkipBadBtn" title="Пропустить трек">' +
                ICONS.skipBad +
              '</button>' +
              '<div class="gm-wave-pill" id="gmWavePill" title="Нажмите, чтобы добавить в очередь">' +
                '<div class="gm-wave-pill-prog" id="gmWavePillProg"></div>' +
                '<div class="gm-wave-pill-txt" id="gmWavePillTxt"></div>' +
              '</div>' +
              '<button type="button" class="gm-circ-btn" id="gmWaveLikeBtn" title="Нравится">' +
                ICONS.heart +
              '</button>' +
              '<button type="button" class="gm-circ-btn" id="gmWaveQueueBtn" title="Добавить в очередь комнаты">' +
                ICONS.plus +
              '</button>' +
            '</div>' +

            /* Signature Big Yellow Play/Pause & Prev/Next Transport */
            '<div class="gm-wave-transport">' +
              '<button type="button" class="gm-skip-btn" id="gmWavePrevBtn" title="Предыдущий трек">' + ICONS.prev + '</button>' +
              '<button type="button" class="gm-play-big" id="gmWavePlayBtn" title="Слушать 30с превью">' + ICONS.playBig + '</button>' +
              '<button type="button" class="gm-skip-btn" id="gmWaveNextBtn" title="Следующий трек">' + ICONS.next + '</button>' +
            '</div>' +

            /* Quiet Glass Sing CTA */
            '<div class="gm-wave-actions">' +
              '<button type="button" class="gm-btn-sing" id="gmWaveSingBtn">' +
                ICONS.mic + '<span>' + (isHost ? 'Спеть сейчас' : 'В очередь') + '</span>' +
              '</button>' +
            '</div>' +

            '<div class="gm-wave-caption" id="gmWaveCaption">' +
              '<div id="gmWaveCapMain">' + API.esc(buildWaveCaptionMainText(cur)) + '</div>' +
              '<div class="gm-wave-cap-sub">' +
                '<button type="button" class="gm-wave-mode-link" id="gmWaveModeCycle" title="' + (isHost ? 'Сменить режим караоке' : 'Текущий режим караоке') + '">Режим: <span id="gmWaveModeLabel">' + API.esc(findDistModeLabel(ng.distributionMode)) + '</span></button>' +
                '<span>·</span>' +
                '<span>В очереди: <span id="gmWaveQueueCnt">' + qCount + '</span></span>' +
              '</div>' +
            '</div>' +
          '</div>' +
        '</div>' +
      '</div>';

    var wheelEl = vp.querySelector('#gmMoodWheel');
    if (wheelEl) {
      var arcRaf = 0;
      wheelEl.addEventListener('scroll', function () {
        if (arcRaf) return;
        arcRaf = requestAnimationFrame(function () {
          arcRaf = 0;
          updateMoodWheelArc(wheelEl);
        });
      }, { passive: true });
      requestAnimationFrame(function () { updateMoodWheelArc(wheelEl); });
    }

    vp.querySelectorAll('[data-gm-mood]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        selectWaveVibe(btn.getAttribute('data-gm-mood') || 'wave');
      });
    });
    var modeBtn = vp.querySelector('#gmWaveModeCycle');
    if (modeBtn) {
      modeBtn.addEventListener('click', function () {
        if (!isMeHost()) {
          switchNav('studio');
          return;
        }
        var curSnap = API.getSnap();
        var curNg = curSnap && curSnap.game ? normGame(curSnap.game) : ng;
        var idx = 0;
        for (var i = 0; i < DIST_MODES.length; i++) {
          if (DIST_MODES[i].id === curNg.distributionMode) { idx = i; break; }
        }
        var nextMode = DIST_MODES[(idx + 1) % DIST_MODES.length];
        API.sfx.click();
        API.act('set_config', { distributionMode: nextMode.id });
        API.toast('Режим караоке: ' + nextMode.label);
      });
    }
    var covEl = vp.querySelector('#gmWaveCoverWrap');
    if (covEl) covEl.addEventListener('click', function () { if (waveTracks[waveIdx]) playCatalogPreview(waveTracks[waveIdx]); });
    var muteBtn = vp.querySelector('#gmWaveMuteBtn');
    if (muteBtn) muteBtn.addEventListener('click', function () {
      previewMuted = !previewMuted;
      if (previewAudioEl) previewAudioEl.muted = previewMuted;
      muteBtn.innerHTML = previewMuted ? ICONS.volumeOff : ICONS.volume;
    });
    var skipBad = vp.querySelector('#gmWaveSkipBadBtn');
    if (skipBad) skipBad.addEventListener('click', function () { API.sfx.click(); stepWaveTrack(1, false); });
    var prevBtn = vp.querySelector('#gmWavePrevBtn');
    if (prevBtn) prevBtn.addEventListener('click', function () { API.sfx.click(); stepWaveTrack(-1, false); });
    var nextBtn = vp.querySelector('#gmWaveNextBtn');
    if (nextBtn) nextBtn.addEventListener('click', function () { API.sfx.click(); stepWaveTrack(1, false); });
    var playBtn = vp.querySelector('#gmWavePlayBtn');
    if (playBtn) playBtn.addEventListener('click', function () {
      if (waveTracks[waveIdx]) playCatalogPreview(waveTracks[waveIdx]);
      else loadWavePage(true);
    });
    var likeBtn = vp.querySelector('#gmWaveLikeBtn');
    if (likeBtn) likeBtn.addEventListener('click', function () {
      if (waveTracks[waveIdx]) toggleTrackLike(waveTracks[waveIdx]);
    });
    var qBtn = vp.querySelector('#gmWaveQueueBtn');
    if (qBtn) qBtn.addEventListener('click', function () {
      if (waveTracks[waveIdx]) addTrackToRoomQueue(waveTracks[waveIdx]);
    });
    var pill = vp.querySelector('#gmWavePill');
    if (pill) pill.addEventListener('click', function () {
      if (waveTracks[waveIdx]) addTrackToRoomQueue(waveTracks[waveIdx]);
    });
    var singBtn = vp.querySelector('#gmWaveSingBtn');
    if (singBtn) singBtn.addEventListener('click', function () {
      if (waveTracks[waveIdx]) loadAndSingTrack(waveTracks[waveIdx], '', false);
    });

    updateWaveHeroDom(false);
    ensureWaveAnimRunning();
    if (!waveTracks.length && !waveLoading) {
      loadWavePage(true);
    }
  }

  function extractRutubeIdClient(raw) {
    if (!raw || typeof raw !== 'string') return '';
    var s = raw.trim();
    if (/^[0-9a-f]{32}$/i.test(s)) return s.toLowerCase();
    var m = s.match(/rutube\.ru\/(?:video|play\/embed)\/([0-9a-f]{32})/i);
    return m ? m[1].toLowerCase() : '';
  }

  function buildUploadFormHtml(isHost) {
    return '<div class="gm-studio-card">' +
      '<div class="gm-dropzone" id="karDropzone">' +
        '<input type="file" id="karFileInput" accept="audio/*,.mp3,.wav,.m4a,.ogg,.webm">' +
        '<span style="color:#ffdb4d">' + ICONS.upload + '</span>' +
        '<div style="font-weight:700;font-size:14px;color:#ffffff">Загрузите .mp3 или .wav (до 15 МБ)</div>' +
        '<div id="karUploadStatus" style="font-size:12px;color:#8a8a96">' + API.esc(uploadStatus || 'Перетащите файл сюда или нажмите — работает живой Mid-Side Vocal Remover') + '</div>' +
      '</div>' +
      '<div style="display:grid;grid-template-columns:1fr 1fr;gap:10px">' +
        '<input class="gm-field" id="karUpArtist" placeholder="Исполнитель" value="' + API.esc(uploadedArtist) + '" maxlength="70">' +
        '<input class="gm-field" id="karUpTitle" placeholder="Название песни" value="' + API.esc(uploadedTitle) + '" maxlength="80">' +
      '</div>' +
      '<div class="gm-card-h">' +
        '<span style="font-size:12px;color:#8a8a96">Субтитры (.lrc или обычный текст)</span>' +
        '<button type="button" class="gm-pill-btn" id="karFetchLrcBtn">Подтянуть субтитры LRCLIB</button>' +
      '</div>' +
      '<textarea class="gm-lrc-area" id="karCustomLrcInput" placeholder="[00:12.00] Первая строка песни…">' + API.esc(customLyricsDraft) + '</textarea>' +
      '<div class="gm-card-h">' +
        '<span style="font-family:var(--mono);font-size:11px;color:#8a8a96">Оригинал / Бэки / Минус в реальном времени</span>' +
        '<button type="button" class="gm-btn-yellow" id="karUseUploadBtn"' + (isHost && uploadedAudioUrl && !uploadBusy ? '' : ' disabled') + '>' + ICONS.mic + '<span>Поставить и спеть</span></button>' +
      '</div>' +
    '</div>';
  }

  function buildLinkFormHtml(isHost) {
    return '<div class="gm-studio-card">' +
      '<div style="display:grid;grid-template-columns:1fr 1fr;gap:10px">' +
        '<input class="gm-field" id="karYtUrlInput" placeholder="Ссылка YouTube или Rutube" value="' + API.esc(ytUrlDraft) + '" maxlength="200">' +
        '<div style="display:flex;gap:8px">' +
          '<input class="gm-field" id="karYtQueryInput" placeholder="Песня для субтитров LRCLIB" value="' + API.esc((ytArtistDraft && ytTitleDraft) ? (ytArtistDraft + ' — ' + ytTitleDraft) : ytTitleDraft) + '" maxlength="100">' +
          '<button type="button" class="gm-pill-btn" id="karYtFetchLrcBtn">LRCLIB</button>' +
        '</div>' +
      '</div>' +
      '<textarea class="gm-lrc-area" id="karYtLrcInput" placeholder="Синхронные .lrc субтитры из LRCLIB или обычный текст…">' + API.esc(customLyricsDraft) + '</textarea>' +
      '<div class="gm-card-h">' +
        '<div class="gm-nudge-group">' +
          '<span style="font-family:var(--mono);font-size:10px;color:#8a8a96;padding:0 5px">СДВИГ</span>' +
          '<button type="button" class="gm-nudge-btn" id="karYtOffMinus">-0.5</button>' +
          '<span class="gm-nudge-val" id="karYtOffVal">' + fmtOffset(ytOffsetDraft) + '</span>' +
          '<button type="button" class="gm-nudge-btn" id="karYtOffPlus">+0.5</button>' +
        '</div>' +
        '<button type="button" class="gm-btn-yellow" id="karUseYtBtn"' + (isHost ? '' : ' disabled') + '>' + ICONS.link + '<span>Запустить трек</span></button>' +
      '</div>' +
    '</div>';
  }

  function bindUploadAndLinkForms(root, isHost) {
    var dz = root.querySelector('#karDropzone');
    var fInp = root.querySelector('#karFileInput');
    if (dz) {
      dz.addEventListener('dragover', function (e) { e.preventDefault(); dz.classList.add('drag-over'); });
      dz.addEventListener('dragleave', function () { dz.classList.remove('drag-over'); });
      dz.addEventListener('drop', function (e) {
        e.preventDefault();
        dz.classList.remove('drag-over');
        var f = e.dataTransfer && e.dataTransfer.files && e.dataTransfer.files[0];
        if (f) handleAudioFileUpload(f);
      });
    }
    if (fInp) {
      fInp.addEventListener('change', function () {
        var f = fInp.files && fInp.files[0];
        if (f) handleAudioFileUpload(f);
      });
    }
    var upA = root.querySelector('#karUpArtist');
    var upT = root.querySelector('#karUpTitle');
    var lrcA = root.querySelector('#karCustomLrcInput');
    if (upA) upA.addEventListener('input', function () { uploadedArtist = upA.value; });
    if (upT) upT.addEventListener('input', function () { uploadedTitle = upT.value; });
    if (lrcA) lrcA.addEventListener('input', function () { customLyricsDraft = lrcA.value; });
    var fetchBtn = root.querySelector('#karFetchLrcBtn');
    if (fetchBtn) fetchBtn.addEventListener('click', function () {
      API.sfx.click();
      fetchLyricsMatchForCustom(((upA && upA.value) ? (upA.value + ' ') : '') + ((upT && upT.value) || ''));
    });
    var useUp = root.querySelector('#karUseUploadBtn');
    if (useUp) useUp.addEventListener('click', function () {
      if (!isHost || !uploadedAudioUrl) return;
      var lines = parseLrcOrPlainText(customLyricsDraft, uploadedDuration);
      var tr = {
        id: 'upload-' + (uploadedMediaId || Date.now()),
        title: (uploadedTitle || 'Загруженный трек').trim(),
        artist: (uploadedArtist || 'Свой файл').trim(),
        artworkUrl: '',
        audioUrl: uploadedAudioUrl,
        previewUrl: '',
        audioSource: 'uploaded',
        durationSec: uploadedDuration,
        hasSynced: lines.length > 0,
        lines: lines,
      };
      stopCatalogPreview();
      stageMinimized = false;
      API.sfx.reveal();
      API.act('select_track', buildSelectTrackPayload(tr, 0)).then(function () {
        API.act('start_singing', {});
      });
    });

    var ytUrl = root.querySelector('#karYtUrlInput');
    var ytQ = root.querySelector('#karYtQueryInput');
    var ytLrc = root.querySelector('#karYtLrcInput');
    if (ytUrl) ytUrl.addEventListener('input', function () { ytUrlDraft = ytUrl.value; });
    if (ytQ) ytQ.addEventListener('input', function () { ytTitleDraft = ytQ.value; });
    if (ytLrc) ytLrc.addEventListener('input', function () { customLyricsDraft = ytLrc.value; });
    var ytF = root.querySelector('#karYtFetchLrcBtn');
    if (ytF) ytF.addEventListener('click', function () {
      API.sfx.click();
      fetchLyricsMatchForCustom(ytQ ? ytQ.value : ytTitleDraft);
    });
    var offV = root.querySelector('#karYtOffVal');
    var offM = root.querySelector('#karYtOffMinus');
    var offP = root.querySelector('#karYtOffPlus');
    if (offM) offM.addEventListener('click', function () {
      ytOffsetDraft = Number((ytOffsetDraft - 0.5).toFixed(1));
      if (offV) offV.textContent = fmtOffset(ytOffsetDraft);
    });
    if (offP) offP.addEventListener('click', function () {
      ytOffsetDraft = Number((ytOffsetDraft + 0.5).toFixed(1));
      if (offV) offV.textContent = fmtOffset(ytOffsetDraft);
    });
    var useYt = root.querySelector('#karUseYtBtn');
    if (useYt) useYt.addEventListener('click', function () {
      if (!isHost) return;
      var rawLink = ytUrl ? ytUrl.value : ytUrlDraft;
      var yid = extractYoutubeId(rawLink);
      var rid = extractRutubeIdClient(rawLink);
      if (!yid && !rid) {
        API.sfx.buzz();
        API.toast('Вставьте корректную ссылку YouTube или Rutube');
        return;
      }
      var rawQ = (ytQ ? ytQ.value : ytTitleDraft).trim();
      var lines = parseLrcOrPlainText(ytLrc ? ytLrc.value : customLyricsDraft, 210);
      var dur = lines.length ? Math.max(60, Math.ceil(lines[lines.length - 1].endSec + 6)) : 210;
      var tr = {
        id: (rid ? 'rt-' + rid : 'yt-' + yid),
        title: rawQ || (rid ? 'Rutube Караоке' : 'YouTube Караоке'),
        artist: rid ? 'Rutube + LRCLIB' : 'YouTube + LRCLIB',
        artworkUrl: yid ? ('https://i.ytimg.com/vi/' + yid + '/hqdefault.jpg') : '',
        audioUrl: '',
        previewUrl: '',
        rutubeId: rid || '',
        youtubeId: yid || '',
        audioSource: rid ? 'rutube' : 'youtube',
        durationSec: dur,
        hasSynced: lines.length > 0,
        lines: lines,
      };
      stopCatalogPreview();
      stageMinimized = false;
      API.sfx.reveal();
      API.act('select_track', buildSelectTrackPayload(tr, ytOffsetDraft)).then(function () {
        API.act('start_singing', {});
      });
    });
  }

  function updateSearchResultsDom() {
    var box = document.getElementById('gmSearchResultsBox');
    if (!box) return;
    var snap = API.getSnap();
    var ng = snap && snap.game ? normGame(snap.game) : normGame({});
    if (searchLoading) {
      box.innerHTML = '<div class="gm-empty">Ищем треки в Яндекс Музыке, Deezer и LRCLIB…</div>';
      return;
    }
    if (!searchResults.length) {
      box.innerHTML = '<div class="gm-empty">' + API.esc(searchError || 'Начните вводить название песни или артиста.') + '</div>';
      return;
    }
    box.innerHTML = '<div class="gm-track-list">' +
      searchResults.map(function (tr) { return buildTrackRowHtml(tr, { queue: ng.queue }); }).join('') +
    '</div>';
    bindTrackListInteractions(box, searchResults);
  }

  function updateUploadStatusDom() {
    var stEl = document.getElementById('karUploadStatus');
    if (stEl) stEl.textContent = uploadStatus || 'Перетащите файл сюда или нажмите — работает живой Mid-Side Vocal Remover';
    var tInp = document.getElementById('karUpTitle');
    if (tInp && !tInp.value && uploadedTitle) tInp.value = uploadedTitle;
    var aInp = document.getElementById('karUpArtist');
    if (aInp && !aInp.value && uploadedArtist) aInp.value = uploadedArtist;
    var useBtn = document.getElementById('karUseUploadBtn');
    if (useBtn) useBtn.disabled = uploadBusy || !uploadedAudioUrl || !isMeHost();
  }

  function updateCustomLyricsStatusDom() {
    var area = document.getElementById('karCustomLrcInput');
    if (area && document.activeElement !== area) area.value = customLyricsDraft;
    var ytArea = document.getElementById('karYtLrcInput');
    if (ytArea && document.activeElement !== ytArea) ytArea.value = customLyricsDraft;
    var btn = document.getElementById('karFetchLrcBtn');
    if (btn) {
      btn.disabled = customLyricsLoading;
      btn.textContent = customLyricsLoading ? 'Ищем LRCLIB…' : 'Подтянуть субтитры LRCLIB';
    }
    var ytBtn = document.getElementById('karYtFetchLrcBtn');
    if (ytBtn) {
      ytBtn.disabled = customLyricsLoading;
      ytBtn.textContent = customLyricsLoading ? 'Ищем…' : 'LRCLIB';
    }
  }

  function renderSearchPane(vp, snap, ng, isHost) {
    vp.innerHTML =
      '<div class="gm-page-head">' +
        '<div><h1 class="gm-page-title">Поиск</h1><div class="gm-page-sub">Яндекс Музыка, Deezer, iTunes, LRCLIB, YouTube/Rutube и свой MP3</div></div>' +
        '<div class="gm-subtabs">' +
          '<button type="button" class="gm-subtab' + (searchSubTab === 'catalog' ? ' active' : '') + '" data-gm-stab="catalog">Каталог</button>' +
          '<button type="button" class="gm-subtab' + (searchSubTab === 'youtube' ? ' active' : '') + '" data-gm-stab="youtube">Ссылка YouTube / Rutube</button>' +
          '<button type="button" class="gm-subtab' + (searchSubTab === 'upload' ? ' active' : '') + '" data-gm-stab="upload">Свой MP3 / WAV</button>' +
        '</div>' +
      '</div>' +
      (searchSubTab === 'catalog'
        ? '<form class="gm-search-box" id="gmSearchForm">' +
            '<span style="color:#8a8a96">' + ICONS.search + '</span>' +
            '<input class="gm-search-inp" id="gmSearchInput" placeholder="Трек, исполнитель или строчка из песни…" value="' + API.esc(searchQuery) + '" maxlength="90" autocomplete="off">' +
            '<button type="submit" class="gm-btn-yellow" style="height:34px;padding:0 16px;font-size:12px">Найти</button>' +
          '</form>' +
          '<div class="gm-chips-row">' +
            ARTIST_FILTERS.map(function (art) {
              var act = searchQuery.toLowerCase() === art.toLowerCase();
              return '<button type="button" class="gm-chip' + (act ? ' active' : '') + '" data-gm-chip="' + API.esc(art) + '">' + API.esc(art) + '</button>';
            }).join('') +
          '</div>' +
          '<div id="gmSearchResultsBox"></div>'
        : (searchSubTab === 'upload' ? buildUploadFormHtml(isHost) : buildLinkFormHtml(isHost)));

    vp.querySelectorAll('[data-gm-stab]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        API.sfx.click();
        searchSubTab = btn.getAttribute('data-gm-stab') || 'catalog';
        renderActiveNavPane();
      });
    });

    if (searchSubTab === 'catalog') {
      var sInp = vp.querySelector('#gmSearchInput');
      var sForm = vp.querySelector('#gmSearchForm');
      if (sInp) {
        sInp.addEventListener('input', function () {
          searchQuery = sInp.value;
          if (searchDebounceTimer) clearTimeout(searchDebounceTimer);
          var qTrim = searchQuery.trim();
          if (qTrim.length >= 2) {
            searchDebounceTimer = setTimeout(function () { runTrackSearch(qTrim); }, 220);
          }
        });
      }
      if (sForm && sInp) {
        sForm.addEventListener('submit', function (e) {
          e.preventDefault();
          if (searchDebounceTimer) clearTimeout(searchDebounceTimer);
          runTrackSearch(sInp.value);
        });
      }
      vp.querySelectorAll('[data-gm-chip]').forEach(function (ch) {
        ch.addEventListener('click', function () {
          var q = ch.getAttribute('data-gm-chip') || '';
          API.sfx.click();
          if (sInp) sInp.value = q;
          vp.querySelectorAll('[data-gm-chip]').forEach(function (c) { c.classList.toggle('active', c === ch); });
          runTrackSearch(q);
        });
      });
      updateSearchResultsDom();
      if (!searchResults.length && !searchLoading) {
        runTrackSearch(searchQuery || 'Король и Шут');
      }
    } else {
      bindUploadAndLinkForms(vp, isHost);
    }
  }

  var trendsState = { chartItems: [], chartPage: 0, chartHasMore: true, chartLoading: false, worldItems: [], worldLoading: false };

  function loadTrendsChartPage() {
    if (trendsState.chartLoading || !trendsState.chartHasMore) return;
    trendsState.chartLoading = true;
    var nextP = trendsState.chartPage + 1;
    if (activeNav === 'trends') renderActiveNavPane();
    fetchDiscoverVibe('chart', nextP, 0, function (err, d) {
      trendsState.chartLoading = false;
      if (!err && d && Array.isArray(d.items)) {
        trendsState.chartPage = nextP;
        trendsState.chartHasMore = Boolean(d.hasMore && d.items.length > 0);
        trendsState.chartItems = trendsState.chartItems.concat(d.items);
      } else {
        trendsState.chartHasMore = false;
      }
      if (activeNav === 'trends') renderActiveNavPane();
    });
  }

  function loadTrendsWorld() {
    if (trendsState.worldLoading || trendsState.worldItems.length) return;
    trendsState.worldLoading = true;
    fetchDiscoverVibe('world', 1, 0, function (err, d) {
      trendsState.worldLoading = false;
      if (!err && d && Array.isArray(d.items)) {
        trendsState.worldItems = d.items;
      }
      if (activeNav === 'trends') renderActiveNavPane();
    });
  }

  function renderTrendsPane(vp, snap, ng) {
    if (!trendsState.chartItems.length && !trendsState.chartLoading) loadTrendsChartPage();
    if (!trendsState.worldItems.length && !trendsState.worldLoading) loadTrendsWorld();

    var worldHtml = trendsState.worldItems.length
      ? '<div class="gm-sec-head"><h2 class="gm-sec-h2">Мировые хиты</h2></div>' +
        '<div class="gm-hscroll" id="gmWorldCarousel">' +
          trendsState.worldItems.slice(0, 16).map(function (tr) {
            var k = trackKeyOf(tr);
            var isPlay = Boolean(previewingTrackId === k && previewAudioEl && !previewAudioEl.paused);
            return '<div class="gm-sq-card">' +
              '<div class="gm-sq-art" data-gm-sing-key="' + API.esc(k) + '">' +
                (tr.artworkUrl ? '<img src="' + API.esc(tr.artworkUrl) + '" alt="" loading="lazy" decoding="async">' : '<div style="width:100%;height:100%;display:grid;place-items:center;color:#ffdb4d">' + ICONS.music + '</div>') +
                '<button type="button" class="gm-sq-play' + (isPlay ? ' playing' : '') + '" data-gm-prev-key="' + API.esc(k) + '" title="Превью">' + (isPlay ? ICONS.pause : ICONS.play) + '</button>' +
              '</div>' +
              '<div style="font-size:13px;font-weight:700;color:#ffffff;white-space:nowrap;overflow:hidden;text-overflow:ellipsis" title="' + API.esc(tr.title) + '">' + API.esc(tr.title) + '</div>' +
              '<button type="button" class="gm-row-artist" data-gm-open-artist="' + API.esc(tr.artist) + '" data-gm-artist-id="' + API.esc(tr.artistId || '') + '" data-gm-artist-art="' + API.esc(tr.artworkUrl || '') + '">' + API.esc(tr.artist) + '</button>' +
            '</div>';
          }).join('') +
        '</div>'
      : '';

    vp.innerHTML =
      '<div class="gm-page-head">' +
        '<div><h1 class="gm-page-title">Тренды и Чарты</h1><div class="gm-page-sub">Чарт РФ Топ-100 Яндекс Музыки и мировые караоке-хиты</div></div>' +
      '</div>' +
      worldHtml +
      '<div class="gm-sec-head"><h2 class="gm-sec-h2">Чарт РФ · Топ-100</h2></div>' +
      (trendsState.chartItems.length
        ? '<div class="gm-track-list" id="gmChartList">' +
            trendsState.chartItems.map(function (tr, idx) {
              return buildTrackRowHtml(tr, { rank: tr.chartPos || (idx + 1), queue: ng.queue });
            }).join('') +
          '</div>' +
          (trendsState.chartHasMore
            ? '<div class="gm-load-more-wrap"><button type="button" class="gm-btn-ghost" id="gmChartMoreBtn"' + (trendsState.chartLoading ? ' disabled' : '') + '>' + (trendsState.chartLoading ? 'Загружаем…' : 'Загрузить ещё') + '</button></div>'
            : '')
        : '<div class="gm-empty">' + (trendsState.chartLoading ? 'Загружаем Чарт РФ…' : 'Чарт временно недоступен') + '</div>');

    if (trendsState.worldItems.length) {
      bindTrackListInteractions(vp.querySelector('#gmWorldCarousel'), trendsState.worldItems);
    }
    if (trendsState.chartItems.length) {
      bindTrackListInteractions(vp.querySelector('#gmChartList'), trendsState.chartItems);
    }
    var moreBtn = vp.querySelector('#gmChartMoreBtn');
    if (moreBtn) moreBtn.addEventListener('click', loadTrendsChartPage);
  }

  var vibeListState = {}; // vibeId -> { items, page, hasMore, loading }

  function loadVibeTracksPage(vibeId) {
    var st = vibeListState[vibeId];
    if (!st) {
      st = { items: [], page: 0, hasMore: true, loading: false };
      vibeListState[vibeId] = st;
    }
    if (st.loading || !st.hasMore) return;
    st.loading = true;
    var nextP = st.page + 1;
    if (activeNav === 'vibes' && selectedVibeId === vibeId) renderActiveNavPane();
    fetchDiscoverVibe(vibeId, nextP, 0, function (err, d) {
      st.loading = false;
      if (!err && d && Array.isArray(d.items)) {
        st.page = nextP;
        st.hasMore = Boolean(d.hasMore && d.items.length > 0);
        st.items = st.items.concat(d.items);
      } else {
        st.hasMore = false;
      }
      if (activeNav === 'vibes' && selectedVibeId === vibeId) renderActiveNavPane();
    });
  }

  function renderVibesPane(vp, snap, ng) {
    if (!selectedVibeId) {
      vp.innerHTML =
        '<div class="gm-page-head">' +
          '<div><h1 class="gm-page-title">Подборки</h1><div class="gm-page-sub">Редакционные плейлисты Giga Music под любой вечер</div></div>' +
        '</div>' +
        '<div class="gm-vibe-grid">' +
          EDITORIAL_VIBES.map(function (v) {
            return '<button type="button" class="gm-vibe-card" data-gm-open-vibe="' + v.id + '">' +
              '<span class="gm-vibe-glow" style="background:' + v.accent + '"></span>' +
              '<span class="gm-mood-glyph">' + (MOOD_GLYPHS[v.id] || MOOD_GLYPHS.karaoke_ru) + '</span>' +
              '<div>' +
                '<div class="gm-vibe-card-title">' + API.esc(v.label) + '</div>' +
                '<div class="gm-vibe-card-sub">' + API.esc(v.subtitle) + '</div>' +
              '</div>' +
            '</button>';
          }).join('') +
        '</div>';
      vp.querySelectorAll('[data-gm-open-vibe]').forEach(function (card) {
        card.addEventListener('click', function () {
          API.sfx.click();
          selectedVibeId = card.getAttribute('data-gm-open-vibe') || '';
          renderActiveNavPane();
        });
      });
      return;
    }

    var meta = EDITORIAL_VIBES[0];
    for (var i = 0; i < EDITORIAL_VIBES.length; i++) {
      if (EDITORIAL_VIBES[i].id === selectedVibeId) { meta = EDITORIAL_VIBES[i]; break; }
    }
    var st = vibeListState[selectedVibeId];
    if (!st || (!st.items.length && !st.loading)) {
      loadVibeTracksPage(selectedVibeId);
      st = vibeListState[selectedVibeId];
    }

    vp.innerHTML =
      '<div class="gm-page-head">' +
        '<div style="display:flex;align-items:center;gap:14px">' +
          '<button type="button" class="gm-btn-ghost" id="gmVibeBack">' + ICONS.back + '<span>Подборки</span></button>' +
          '<div><h1 class="gm-page-title">' + API.esc(meta.label) + '</h1><div class="gm-page-sub">' + API.esc(meta.subtitle) + '</div></div>' +
        '</div>' +
        '<button type="button" class="gm-btn-yellow" id="gmVibeToWave">' + ICONS.waveNav + '<span>Запустить волну</span></button>' +
      '</div>' +
      (st && st.items.length
        ? '<div class="gm-track-list" id="gmVibeList">' +
            st.items.map(function (tr) { return buildTrackRowHtml(tr, { queue: ng.queue }); }).join('') +
          '</div>' +
          (st.hasMore
            ? '<div class="gm-load-more-wrap"><button type="button" class="gm-btn-ghost" id="gmVibeMoreBtn"' + (st.loading ? ' disabled' : '') + '>' + (st.loading ? 'Загружаем…' : 'Загрузить ещё') + '</button></div>'
            : '')
        : '<div class="gm-empty">' + (st && st.loading ? 'Загружаем подборку…' : 'Треки не найдены') + '</div>');

    var backBtn = vp.querySelector('#gmVibeBack');
    if (backBtn) backBtn.addEventListener('click', function () { selectedVibeId = ''; renderActiveNavPane(); });
    var toWave = vp.querySelector('#gmVibeToWave');
    if (toWave) toWave.addEventListener('click', function () {
      var targetV = selectedVibeId;
      selectedVibeId = '';
      activeNav = 'wave';
      syncSidebarActiveDom();
      selectWaveVibe(targetV);
      renderActiveNavPane();
    });
    if (st && st.items.length) bindTrackListInteractions(vp.querySelector('#gmVibeList'), st.items);
    var moreBtn = vp.querySelector('#gmVibeMoreBtn');
    if (moreBtn) moreBtn.addEventListener('click', function () { loadVibeTracksPage(selectedVibeId); });
  }

  function renderQueuePane(vp, snap, ng, isHost) {
    var q = ng.queue || [];
    var meId = API.me().playerId;
    vp.innerHTML =
      '<div class="gm-page-head">' +
        '<div><h1 class="gm-page-title">Коллекция</h1><div class="gm-page-sub">Синхронизированная очередь комнаты, избранное и ваши файлы</div></div>' +
        '<div class="gm-subtabs">' +
          '<button type="button" class="gm-subtab' + (queueSubTab === 'room' ? ' active' : '') + '" data-gm-qtab="room">Очередь вечера (' + q.length + ')</button>' +
          '<button type="button" class="gm-subtab' + (queueSubTab === 'liked' ? ' active' : '') + '" data-gm-qtab="liked">Избранное (' + likedTracks.length + ')</button>' +
          '<button type="button" class="gm-subtab' + (queueSubTab === 'upload' ? ' active' : '') + '" data-gm-qtab="upload">Мои загрузки MP3</button>' +
        '</div>' +
      '</div>' +
      '<div id="gmQueueBody"></div>';

    vp.querySelectorAll('[data-gm-qtab]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        API.sfx.click();
        queueSubTab = btn.getAttribute('data-gm-qtab') || 'room';
        renderActiveNavPane();
      });
    });

    var body = vp.querySelector('#gmQueueBody');
    if (!body) return;

    if (queueSubTab === 'room') {
      body.innerHTML =
        (isHost && q.length
          ? '<div style="display:flex;justify-content:flex-end;gap:10px;margin-bottom:12px">' +
              '<button type="button" class="gm-btn-ghost" id="gmQueueClearBtn">' + ICONS.trash + '<span>Очистить очередь</span></button>' +
              '<button type="button" class="gm-btn-yellow" id="gmQueuePlayFirstBtn">' + ICONS.mic + '<span>Спеть первый трек</span></button>' +
            '</div>'
          : '') +
        (q.length
          ? '<div class="gm-track-list" id="gmQueueList">' +
              q.map(function (item, idx) {
                return buildTrackRowHtml(item, {
                  rank: idx + 1,
                  queue: q,
                  queueId: item.queueId,
                  addedByName: item.addedByName,
                  canRemove: isHost || item.addedById === meId,
                });
              }).join('') +
            '</div>'
          : '<div class="gm-empty">Очередь пуста. Нажмите «+» на любом треке в «Моей волне», «Чарте» или «Поиске» — вся комната сразу его увидит!</div>');
      if (q.length) bindTrackListInteractions(body.querySelector('#gmQueueList'), q);
      var clrBtn = body.querySelector('#gmQueueClearBtn');
      if (clrBtn) clrBtn.addEventListener('click', function () { API.sfx.click(); API.act('queue_clear', {}); });
      var pFirst = body.querySelector('#gmQueuePlayFirstBtn');
      if (pFirst && q[0]) pFirst.addEventListener('click', function () { loadAndSingTrack(q[0], q[0].queueId, false); });
    } else if (queueSubTab === 'liked') {
      body.innerHTML = likedTracks.length
        ? '<div class="gm-track-list" id="gmLikedList">' +
            likedTracks.map(function (tr) { return buildTrackRowHtml(tr, { queue: q }); }).join('') +
          '</div>'
        : '<div class="gm-empty">Пока нет избранных треков — нажмите на сердце на любимых песнях.</div>';
      if (likedTracks.length) bindTrackListInteractions(body.querySelector('#gmLikedList'), likedTracks);
    } else {
      body.innerHTML = buildUploadFormHtml(isHost);
      bindUploadAndLinkForms(body, isHost);
    }
  }

  function renderArtistPane(vp, snap, ng) {
    var art = activeArtist;
    if (!art) return;
    vp.innerHTML =
      '<div style="margin-bottom:14px">' +
        '<button type="button" class="gm-btn-ghost" id="gmArtistBackBtn">' + ICONS.back + '<span>Назад</span></button>' +
      '</div>' +
      '<div class="gm-artist-hero">' +
        '<div class="gm-artist-pic">' +
          (art.artworkUrl ? '<img src="' + API.esc(art.artworkUrl) + '" alt="" decoding="async">' : '<div style="width:100%;height:100%;display:grid;place-items:center;color:#ffdb4d">' + ICONS.music + '</div>') +
        '</div>' +
        '<div style="flex:1;min-width:200px">' +
          '<div style="font-family:var(--mono);font-size:11px;text-transform:uppercase;letter-spacing:0.12em;color:#8a8a96">Исполнитель</div>' +
          '<h1 class="gm-page-title" style="margin-top:4px">' + API.esc(art.name) + '</h1>' +
        '</div>' +
        '<button type="button" class="gm-btn-yellow" id="gmArtistWaveBtn">' + ICONS.waveNav + '<span>Волна по артисту</span></button>' +
      '</div>' +
      (art.items.length
        ? '<div class="gm-track-list" id="gmArtistList">' +
            art.items.map(function (tr, idx) { return buildTrackRowHtml(tr, { rank: idx + 1, queue: ng.queue }); }).join('') +
          '</div>' +
          (art.hasMore
            ? '<div class="gm-load-more-wrap"><button type="button" class="gm-btn-ghost" id="gmArtistMoreBtn"' + (art.loading ? ' disabled' : '') + '>' + (art.loading ? 'Загружаем…' : 'Загрузить ещё') + '</button></div>'
            : '')
        : '<div class="gm-empty">' + (art.loading ? 'Загружаем треки артиста…' : 'Треки артиста не найдены') + '</div>');

    var back = vp.querySelector('#gmArtistBackBtn');
    if (back) back.addEventListener('click', function () {
      activeArtist = null;
      syncSidebarActiveDom();
      renderActiveNavPane();
    });
    var wBtn = vp.querySelector('#gmArtistWaveBtn');
    if (wBtn) wBtn.addEventListener('click', function () {
      waveArtistRef = { name: art.name, artistId: art.artistId || '', artworkUrl: art.artworkUrl || '' };
      activeArtist = null;
      activeNav = 'wave';
      syncSidebarActiveDom();
      selectWaveVibe('artist_style');
      renderActiveNavPane();
    });
    if (art.items.length) bindTrackListInteractions(vp.querySelector('#gmArtistList'), art.items);
    var mBtn = vp.querySelector('#gmArtistMoreBtn');
    if (mBtn) mBtn.addEventListener('click', loadMoreArtistTracks);
  }

  function renderStudioPane(vp, snap, ng, isHost) {
    var tr = ng.track;
    var meta = getTrackMediaMeta(tr);
    var rtAvail = Boolean(meta.rutubeId || meta.rutubeMinusId);
    var ytAvail = Boolean(meta.youtubeId || meta.youtubeMinusId);
    var pvAvail = Boolean(tr && tr.previewUrl);

    var rolesHtml = (tr && tr.lines && tr.lines.length)
      ? '<div class="gm-roles-list">' +
          tr.lines.map(function (ln) {
            var isCh = ln.isChorus || ln.singerId === 'ALL';
            var pl = !isCh ? findPlayer(snap, ln.singerId) : null;
            var dotCol = isCh ? '#ffdb4d' : (pl ? pl.color : '#8a8a96');
            var who = isCh ? 'Все вместе' : (pl ? pl.name : 'Соло');
            var fxLbl = ln.fxTag ? (ln.challenge || ('FX: ' + findVoiceFxPreset(ln.fxTag).badge)) : ln.challenge;
            return '<div class="gm-role-row' + (isCh ? ' chorus' : '') + '">' +
              '<span style="font-family:var(--mono);font-size:10.5px;color:#6c6c78;min-width:34px">' + fmtSec(ln.startSec) + '</span>' +
              '<span style="display:inline-flex;align-items:center;gap:6px;min-width:96px;max-width:128px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-weight:700">' +
                '<span class="gm-singer-dot" style="background:' + API.esc(dotCol) + '"></span>' +
                API.esc(who) +
              '</span>' +
              '<span style="flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;color:#b4b4c0">' + API.esc(ln.text) + '</span>' +
              (fxLbl ? '<span class="gm-ltag-fx">' + API.esc(fxLbl) + '</span>' : '') +
            '</div>';
          }).join('') +
        '</div>'
      : '<div style="font-size:12.5px;color:#8a8a96">Выберите трек в «Моей волне» или «Поиске», чтобы увидеть схему распределения строк.</div>';

    vp.innerHTML =
      '<div class="gm-page-head">' +
        '<div><h1 class="gm-page-title">Режимы и Голос</h1><div class="gm-page-sub">Режимы вечеринки, Real-Time Auto-Tune, 9 Voice FX и Discord-сервер голоса</div></div>' +
      '</div>' +
      '<div class="gm-studio-grid">' +
        /* Card 1: Karaoke Modes & Vocal Track Settings */
        '<div class="gm-studio-card">' +
          '<div class="gm-card-h">' +
            '<span class="gm-card-title">Режим караоке</span>' +
            (isHost && tr && tr.lines && tr.lines.length
              ? '<button type="button" class="gm-pill-btn" id="gmStudioRerollBtn" style="padding:5px 10px;font-size:11.5px">' + ICONS.shuffle + '<span>Перемешать роли</span></button>'
              : '') +
          '</div>' +
          '<div class="gm-pill-wrap">' +
            DIST_MODES.map(function (m) {
              return '<button type="button" class="gm-pill-btn' + (ng.distributionMode === m.id ? ' active' : '') + '" data-kar-dist="' + m.id + '"' + (isHost ? '' : ' disabled') + '>' + m.label + '</button>';
            }).join('') +
          '</div>' +

          '<div class="gm-card-h" style="margin-top:4px">' +
            '<span class="gm-card-title">Вокальная дорожка</span>' +
            '<button type="button" class="gm-pill-btn' + (ng.expressMode ? ' active' : '') + '" id="gmExpressToggle"' + (isHost ? '' : ' disabled') + '>' +
              (ng.expressMode ? 'Экспресс 30с' : 'Полный трек') +
            '</button>' +
          '</div>' +
          '<div class="gm-pill-wrap">' +
            VOCAL_MODES.map(function (m) {
              return '<button type="button" class="gm-pill-btn' + (ng.vocalMode === m.id ? ' active' : '') + '" data-kar-vocal="' + m.id + '"' + (isHost ? '' : ' disabled') + '>' + m.label + '</button>';
            }).join('') +
          '</div>' +

          (tr && tr.audioSource !== 'uploaded'
            ? '<div style="display:flex;flex-direction:column;gap:6px;padding-top:6px;border-top:1px solid rgba(255,255,255,0.06)">' +
                '<span style="font-family:var(--mono);font-size:10px;text-transform:uppercase;color:#6c6c78">Источник текущего трека: ' + API.esc(tr.title) + '</span>' +
                '<div class="gm-pill-wrap">' +
                  '<button type="button" class="gm-pill-btn' + (tr.audioSource === 'rutube' ? ' active' : '') + '" data-kar-src="rutube"' + ((isHost && rtAvail) ? '' : ' disabled') + '>Rutube · Полный</button>' +
                  '<button type="button" class="gm-pill-btn' + (tr.audioSource === 'youtube' ? ' active' : '') + '" data-kar-src="youtube"' + ((isHost && ytAvail) ? '' : ' disabled') + '>YouTube</button>' +
                  '<button type="button" class="gm-pill-btn' + (tr.audioSource === 'preview' ? ' active' : '') + '" data-kar-src="preview"' + ((isHost && pvAvail) ? '' : ' disabled') + '>30с Превью</button>' +
                '</div>' +
              '</div>'
            : '') +
        '</div>' +

        /* Card 2: Microphone, Auto-Tune & 9 Voice FX */
        '<div class="gm-studio-card">' +
          '<div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap">' +
            '<button type="button" class="kar-mic-toggle' + (rtc.micEnabled && !rtc.micMuted ? ' on' : (rtc.micEnabled ? ' muted' : '')) + '" data-kar-mic-toggle="1" style="flex:1">' +
              '<span class="kar-mic-left">' +
                '<span data-kar-mic-ico="1">' + ((rtc.micEnabled && rtc.micMuted) ? ICONS.micOff : ICONS.mic) + '</span>' +
                '<span data-kar-mic-lbl="1">' + (!rtc.micEnabled ? 'Включить микрофон' : (rtc.micMuted ? 'Микрофон на паузе' : 'В эфире')) + '</span>' +
              '</span>' +
              '<span class="kar-mic-meter"><span class="kar-mic-meter-fill" data-kar-mic-fill="1"></span></span>' +
            '</button>' +
            '<button type="button" class="gm-pill-btn' + (rtc.micEnabled && rtc.micMuted ? ' active' : '') + '" data-kar-mute-btn="1"' + (rtc.micEnabled ? '' : ' disabled') + '>' + (rtc.micMuted ? 'Вкл. голос' : 'Мьют') + '</button>' +
            '<button type="button" class="gm-pill-btn' + (rtc.reverbOn || rtc.voiceFx === 'concert' ? ' active' : '') + '" data-kar-reverb-btn="1">' + ICONS.wave + '<span>Эхо</span></button>' +
            '<button type="button" class="gm-pill-btn' + (rtc.autoGateOn ? ' active' : '') + '" data-kar-gate-btn="1">' + (rtc.autoGateOn ? 'Авто-гейт: ВКЛ' : 'Авто-гейт') + '</button>' +
            '<button type="button" class="gm-pill-btn' + (rtc.rawMicMode ? ' active' : '') + '" data-kar-raw-mic="1" title="Отключить браузерное эхоподавление для наушников (-40 мс задержки)">' + ICONS.headphones + '<span>Наушники (0 мс)</span></button>' +
          '</div>' +
          '<button type="button" class="gm-btn-yellow" data-kar-unlock-voice="1" style="display:' + (rtc.autoplayBlocked ? 'inline-flex' : 'none') + ';width:100%">' + ICONS.volume + '<span>Включить звук друзей</span></button>' +
          buildVoiceFxHtml(true) +
        '</div>' +

        /* Card 3: Discord-Grade Voice Server & NetEQ */
        '<div class="gm-studio-card">' +
          '<div class="gm-card-h"><span class="gm-card-title">Сервер голоса и Синхрон</span></div>' +
          buildVoiceServerControlsHtml() +
        '</div>' +

        /* Card 4: Roles Schedule Preview */
        '<div class="gm-studio-card">' +
          '<div class="gm-card-h">' +
            '<span class="gm-card-title">Схема ролей' + (tr && tr.lines.length ? (' · ' + tr.lines.length + ' строк') : '') + '</span>' +
          '</div>' +
          rolesHtml +
        '</div>' +
      '</div>';

    bindCommonVoiceButtons(vp);
    refreshVoiceUiBadges();

    vp.querySelectorAll('[data-kar-dist]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        if (!isHost) return;
        API.sfx.click();
        API.act('set_config', { distributionMode: btn.getAttribute('data-kar-dist') });
      });
    });
    vp.querySelectorAll('[data-kar-vocal]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var vm = btn.getAttribute('data-kar-vocal') || 'plus';
        applyVocalModeDsp(vm, false);
        API.sfx.click();
        if (isHost) API.act('set_config', { vocalMode: vm });
      });
    });
    var expBtn = vp.querySelector('#gmExpressToggle');
    if (expBtn) expBtn.addEventListener('click', function () {
      if (!isHost) return;
      API.sfx.click();
      API.act('set_config', { expressMode: !ng.expressMode });
    });
    var reroll = vp.querySelector('#gmStudioRerollBtn');
    if (reroll) reroll.addEventListener('click', function () {
      if (!isHost) return;
      API.sfx.pop();
      API.act('reroll_assignments', {});
    });
    vp.querySelectorAll('[data-kar-src]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        if (!isHost || !tr) return;
        var src = btn.getAttribute('data-kar-src');
        if (src === tr.audioSource) return;
        API.sfx.click();
        API.act('set_audio_source', {
          audioSource: src,
          rutubeId: meta.rutubeId || undefined,
          rutubeMinusId: meta.rutubeMinusId || undefined,
          youtubeId: meta.youtubeId || undefined,
          youtubeMinusId: meta.youtubeMinusId || undefined,
          durationSec: (src === 'rutube' ? meta.rutubeDurationSec : meta.youtubeDurationSec) || tr.durationSec || 180,
          lyricsOffsetSec: 0,
        });
      });
    });
  }

  function syncSidebarActiveDom() {
    document.querySelectorAll('[data-gm-nav]').forEach(function (btn) {
      btn.classList.toggle('active', !activeArtist && btn.getAttribute('data-gm-nav') === activeNav);
    });
  }

  function switchNav(nextNav) {
    if (nextNav === activeNav && !activeArtist) return;
    API.sfx.click();
    activeArtist = null;
    if (nextNav !== 'vibes') selectedVibeId = '';
    activeNav = nextNav;
    syncSidebarActiveDom();
    renderActiveNavPane();
  }

  function renderActiveNavPane() {
    var vp = document.getElementById('gmMainViewport');
    if (!vp) return;
    var snap = API.getSnap();
    if (!snap || !snap.game) return;
    var ng = normGame(snap.game);
    var isHost = snap.hostId === API.me().playerId;
    var mainCol = document.getElementById('gmMainCol');
    var isWaveView = ng.phase !== 'voting' && ng.phase !== 'results' && !activeArtist && activeNav === 'wave';
    if (mainCol) mainCol.classList.toggle('is-catalog', !isWaveView);

    if (ng.phase === 'voting') {
      stopWaveAnim();
      renderVoting(vp, snap, ng, isHost);
      return;
    }
    if (ng.phase === 'results') {
      stopWaveAnim();
      renderResults(vp, snap, ng, isHost);
      return;
    }

    if (activeArtist) {
      stopWaveAnim();
      renderArtistPane(vp, snap, ng);
      return;
    }
    if (activeNav === 'wave') {
      renderWavePane(vp, snap, ng, isHost);
    } else {
      stopWaveAnim();
      if (activeNav === 'search') renderSearchPane(vp, snap, ng, isHost);
      else if (activeNav === 'trends') renderTrendsPane(vp, snap, ng);
      else if (activeNav === 'vibes') renderVibesPane(vp, snap, ng);
      else if (activeNav === 'queue') renderQueuePane(vp, snap, ng, isHost);
      else if (activeNav === 'studio') renderStudioPane(vp, snap, ng, isHost);
    }
  }

  function mountGigaShell(root, snap, ng, isHost) {
    root.innerHTML =
      '<div class="gm-shell" id="gmAppShell">' +
        buildSidebarHtml(snap, ng) +
        '<main class="gm-main" id="gmMainCol">' +
          '<div class="gm-viewport" id="gmMainViewport"></div>' +
        '</main>' +
        '<div id="gmMiniPlayer"></div>' +
      '</div>';

    var sb = root.querySelector('#gmSidebar');
    if (sb) {
      bindCommonVoiceButtons(sb);
      sb.querySelectorAll('[data-gm-nav]').forEach(function (btn) {
        btn.addEventListener('click', function () {
          switchNav(btn.getAttribute('data-gm-nav') || 'wave');
        });
      });
      var brand = sb.querySelector('#gmBrandHome');
      if (brand) brand.addEventListener('click', function () { switchNav('wave'); });
      var srvBtn = sb.querySelector('#gmSideSrvBtn');
      if (srvBtn) srvBtn.addEventListener('click', function () { switchNav('studio'); });
    }

    renderActiveNavPane();
    renderMiniPlayer(snap, ng, isHost);
    refreshVoiceUiBadges();
  }

  function syncSidebarProfileDom(snap) {
    var me = API.me();
    var pName = (me && me.name) || 'Вокалист';
    var pCol = (me && me.color) || '#ffdb4d';
    if (snap && Array.isArray(snap.players) && me && me.playerId) {
      for (var i = 0; i < snap.players.length; i++) {
        if (snap.players[i].playerId === me.playerId) {
          if (snap.players[i].name) pName = snap.players[i].name;
          if (snap.players[i].color) pCol = snap.players[i].color;
          break;
        }
      }
    }
    var nEl = document.getElementById('gmSideUserName');
    if (nEl && nEl.textContent !== pName) nEl.textContent = pName;
    var aIn = document.getElementById('gmSideUserAvIn');
    if (aIn) {
      var init = String(pName).trim().slice(0, 1).toUpperCase() || 'G';
      if (aIn.textContent !== init) aIn.textContent = init;
    }
    var cntEl = document.getElementById('gmSideRoomCnt');
    if (cntEl && snap) cntEl.textContent = ((snap.players && snap.players.length) || 1) + ' в комнате';
  }

  function syncBodyStageOpenClass(isOpen) {
    if (document.body) document.body.classList.toggle('gm-stage-open', Boolean(isOpen));
  }

  function patchGigaShellInPlace(snap, ng, isHost) {
    syncSidebarProfileDom(snap);
    var qBadge = document.getElementById('gmQueueBadge');
    var qLen = (ng.queue && ng.queue.length) || 0;
    if (qBadge) {
      qBadge.textContent = String(qLen);
      qBadge.classList.toggle('hidden', qLen === 0);
    }
    renderMiniPlayer(snap, ng, isHost);

    if (ng.phase === 'voting' || ng.phase === 'results') {
      renderActiveNavPane();
      return;
    }
    if (activeNav === 'wave' && !activeArtist) {
      updateWaveHeroDom(false);
    } else if (activeNav === 'queue' && queueSubTab === 'room') {
      renderActiveNavPane();
    } else if (activeNav === 'studio') {
      renderActiveNavPane();
    } else {
      syncQueueButtonsDom(ng.queue);
      syncSingButtonsBusyDom();
    }
  }

  function refreshLobbyDeckFromSnap() {
    var snap = API.getSnap();
    if (!snap || !snap.game) return;
    var ng = normGame(snap.game);
    var isHost = snap.hostId === API.me().playerId;
    renderMiniPlayer(snap, ng, isHost);
    if (activeNav === 'studio' && !activeArtist) {
      renderActiveNavPane();
    }
  }

  // ── 15. FULLSCREEN LYRICS / SINGING STAGE (EXACT 1:1 SCREENSHOT 1!) ──
  function syncStageCoverVideoDom(forceVideo) {
    var box = document.getElementById('karStageCoverBox');
    if (!box) return;
    var show = Boolean(stageShowVideo || forceVideo);
    box.classList.toggle('show-video', show);
    var tBtn = document.getElementById('karToggleVideoBtn');
    if (tBtn) {
      tBtn.classList.toggle('active', show);
      tBtn.textContent = show ? 'Обложка' : 'Видео';
    }
  }

  function setStageMinimized(min) {
    stageMinimized = Boolean(min);
    var ov = document.getElementById('karStageOverlay');
    if (ov) {
      ov.classList.toggle('minimized', stageMinimized);
      if (stageMinimized) ov.classList.remove('drawer-open');
    }
    syncBodyStageOpenClass(!stageMinimized);
    var snap = API.getSnap();
    if (snap && snap.game) {
      var ng = normGame(snap.game);
      renderMiniPlayer(snap, ng, snap.hostId === API.me().playerId);
    }
    if (stageMinimized) {
      stageDrawerOpen = false;
      var drw = document.getElementById('gmStageDrawer');
      var cap = document.getElementById('gmStageCapsule');
      if (drw) drw.classList.add('hidden');
      if (cap) cap.classList.remove('open');
      ensureWaveAnimRunning();
    } else {
      stopWaveAnim();
      requestAnimationFrame(function () { repositionPrompterRail(true); });
    }
  }

  function stopSingingLoop(stopMedia) {
    if (stageState.rafId) {
      cancelAnimationFrame(stageState.rafId);
      stageState.rafId = 0;
    }
    if (stageState.audioWaitTimer) {
      clearTimeout(stageState.audioWaitTimer);
      stageState.audioWaitTimer = null;
    }
    if (stageState.ytBufTimer) {
      clearTimeout(stageState.ytBufTimer);
      stageState.ytBufTimer = null;
    }
    stageState.playing = false;
    stageState.localPaused = false;
    stageState.globalPaused = false;
    stageState.appliedSyncRev = -1;
    stageState.lastPrepSig = '';
    stageState.rtPrebuffering = false;
    stageState.rtReadyWaiters = [];
    restoreManualVoiceFxIfRoulette();
    if (stopMedia) {
      stageState.prepareRunSeq = -1;
      stageState.prepareReportedSeq = -1;
      stageState.lastTelemetrySentAtMs = 0;
      stageState.lastTelemetryVoiceDelayMs = -1;
      stageState.lastTelemetryRoute = '';
      stageState.rtPrebufferDone = false;
      stageState.suppressSyncUntilMs = Date.now() + 900;
      if (dsp.audioEl) {
        try { dsp.audioEl.playbackRate = 1.0; } catch (e) {}
      }
      stopTrackAudio();
      if (stageState.ytPlayer) {
        try { stageState.ytPlayer.stopVideo(); stageState.ytPlayer.destroy(); } catch (e) {}
        stageState.ytPlayer = null;
        stageState.ytReady = false;
        stageState.ytVideoId = '';
      }
      var rtIfr = document.getElementById('karRutubeIframe');
      if (rtIfr) {
        try {
          sendRutubeCmd('player:stop', {});
          rtIfr.src = 'about:blank';
        } catch (e) {}
      }
      stageState.rtReady = false;
      stageState.rtVideoId = '';
      stageState.rtPlaying = false;
      stageState.rtLastTime = 0;
      stageState.rtLastPerf = 0;
      stageState.rtAdPlaying = false;
      stageState.rtPendingSeekSec = 0;
      var ov = document.getElementById('karStageOverlay');
      if (ov && ov.parentNode) ov.parentNode.removeChild(ov);
    }
  }

  function currentPlaybackSec() {
    if (stageState.globalPaused) return Math.max(0, Number(stageState.pausedAtSec || stageState.currentT || 0));
    var snap = API.getSnap();
    var tr = snap && snap.game && snap.game.track ? normTrack(snap.game.track) : null;
    if (tr && tr.audioSource === 'rutube') {
      if (stageState.rtPlaying && stageState.rtLastPerf > 0) {
        return Math.max(0, stageState.rtLastTime + Math.min(0.45, (performance.now() - stageState.rtLastPerf) / 1000));
      }
      return Math.max(0, stageState.rtLastTime || stageState.currentT || 0);
    }
    if (tr && tr.audioSource === 'youtube' && stageState.ytPlayer && stageState.ytReady && typeof stageState.ytPlayer.getCurrentTime === 'function') {
      try {
        var yT = stageState.ytPlayer.getCurrentTime();
        if (isFinite(yT) && yT >= 0) return yT;
      } catch (e) {}
    }
    if (tr && tr.audioUrl && dsp.audioEl && dsp.currentSrc && !stageState.autoplayBlocked) {
      return Math.max(0, dsp.audioEl.currentTime || stageState.currentT || 0);
    }
    return Math.max(0, stageState.currentT || 0);
  }

  function toggleGlobalPause() {
    var cur = API.getSnap();
    if (!cur || !cur.game || cur.game.phase !== 'singing') return;
    var curNg = normGame(cur.game);
    if (curNg.isPaused) {
      API.act('resume_track', {});
    } else {
      API.act('pause_track', {
        positionSec: Number(currentPlaybackSec().toFixed(2)),
        reason: 'user',
      });
    }
  }

  function updatePauseUiDom(ng) {
    var ov = document.getElementById('karStageOverlay');
    if (ov) ov.classList.toggle('is-paused', Boolean(ng && ng.isPaused));
    var pauseBtn = document.getElementById('karPauseBtn');
    if (pauseBtn) {
      pauseBtn.innerHTML = (ng && ng.isPaused) ? ICONS.play : ICONS.pause;
      pauseBtn.title = (ng && ng.isPaused) ? 'Продолжить для всех' : 'Пауза для всех';
    }
    var miniPause = document.getElementById('gmMiniPauseBtn');
    if (miniPause) {
      miniPause.innerHTML = (ng && ng.isPaused) ? ICONS.play : ICONS.pause;
    }
    var banner = document.getElementById('karPauseBanner');
    if (banner) {
      if (ng && ng.isPaused) {
        var who = ng.pausedByName || 'Игрок';
        var label = ng.pausedReason === 'ad'
          ? ('Реклама Rutube · ' + who)
          : (ng.pausedReason === 'buffering' ? ('Буферизация · ' + who) : ('На паузе · ' + who));
        var txtEl = document.getElementById('karPauseText');
        if (txtEl) txtEl.textContent = label;
        banner.classList.remove('hidden');
      } else {
        banner.classList.add('hidden');
      }
    }
  }

  function applyGlobalPlaybackSync(ng) {
    if (!ng || ng.phase !== 'singing') return;
    stageState.appliedSyncRev = ng.syncRev;
    if (ng.syncStage === 'preparing') {
      stageState.globalPaused = false;
      stageState.pausedAtSec = 0;
      stageState.startedAtMs = 0;
      updatePauseUiDom(ng);
      updatePrepBarrierOverlayDom(API.getSnap(), ng);
      return;
    }
    stageState.globalPaused = Boolean(ng.isPaused);
    stageState.pausedAtSec = Math.max(0, Number(ng.pausedAtTrackSec || 0));
    if (ng.playStartedAtMs) stageState.startedAtMs = ng.playStartedAtMs;
    stageState.suppressSyncUntilMs = Date.now() + 900;
    updatePauseUiDom(ng);
    updatePrepBarrierOverlayDom(API.getSnap(), ng);

    var tr = ng.track;
    if (ng.isPaused) {
      var frozenSec = stageState.pausedAtSec;
      stageState.currentT = frozenSec;
      stageState.rtLastTime = frozenSec;
      stageState.rtLastPerf = 0;
      stageState.rtPlaying = false;
      if (dsp.audioEl && dsp.currentSrc) {
        try {
          dsp.audioEl.playbackRate = 1.0;
          dsp.audioEl.pause();
          if (isFinite(dsp.audioEl.duration) && frozenSec <= dsp.audioEl.duration) {
            dsp.audioEl.currentTime = frozenSec;
          }
        } catch (e) {}
      }
      if (tr && tr.audioSource === 'rutube' && stageState.rtReady) sendRutubeCmd('player:pause', {});
      if (tr && tr.audioSource === 'youtube' && stageState.ytPlayer && stageState.ytReady) {
        try { stageState.ytPlayer.pauseVideo(); } catch (e) {}
      }
      var elEl = document.getElementById('karStageElapsed');
      if (elEl) elEl.textContent = fmtSec(frozenSec);
      var pct = Math.max(0, Math.min(100, (frozenSec / Math.max(1, stageState.durationSec)) * 100));
      var barFill = document.getElementById('karStageBarFill');
      if (barFill) barFill.style.width = pct.toFixed(2) + '%';
      var miniFill = document.getElementById('gmMiniBarFill');
      if (miniFill) miniFill.style.width = pct.toFixed(2) + '%';
      return;
    }

    var serverNow = Date.now() + serverClockOffsetMs;
    var targetSec = stageState.startedAtMs ? getLocalExpectedTrackSec() : 0;
    if (targetSec > stageState.durationSec - 0.5) targetSec = Math.max(0, stageState.durationSec - 0.5);
    stageState.currentT = targetSec;
    stageState.playStartPerfMs = performance.now() - targetSec * 1000;

    var effLeadMs = stageState.startedAtMs ? (stageState.startedAtMs - computeLocalTrackLeadMs() - serverNow) : 0;
    if (!stageState.audioStarted && effLeadMs > 30) return;
    if (!stageState.audioStarted) {
      launchActualMediaPlayback(ng, targetSec, false);
      return;
    }

    if (tr && tr.audioSource === 'rutube') {
      stageState.rtLastTime = targetSec;
      stageState.rtLastPerf = performance.now();
      if (stageState.rtReady) {
        sendRutubeCmd('player:setCurrentTime', { time: targetSec });
        sendRutubeCmd('player:play', {});
      } else {
        stageState.rtPendingSeekSec = targetSec;
      }
    } else if (tr && tr.audioSource === 'youtube') {
      if (stageState.ytPlayer && stageState.ytReady) {
        try {
          stageState.ytPlayer.seekTo(targetSec, true);
          stageState.ytPlayer.playVideo();
        } catch (e) {}
      }
    } else if (tr && tr.audioUrl && dsp.audioEl && dsp.currentSrc) {
      try {
        dsp.audioEl.playbackRate = 1.0;
        if (isFinite(dsp.audioEl.duration) && targetSec < dsp.audioEl.duration - 0.2) {
          dsp.audioEl.currentTime = targetSec;
        }
        var pr = dsp.audioEl.play();
        if (pr && typeof pr.catch === 'function') {
          pr.catch(function () {
            stageState.autoplayBlocked = true;
            var ov = document.getElementById('karUnlockOv');
            if (ov) ov.classList.remove('hidden');
          });
        }
      } catch (e) {}
    }
  }

  function buildWordSpansHtml(text) {
    var words = String(text || '').trim().split(/\s+/).filter(Boolean);
    if (!words.length) return '';
    return words.map(function (w, idx) {
      return '<span class="kar-word" data-widx="' + idx + '" style="--wfill:0%">' + API.esc(w) + '</span>';
    }).join(' ');
  }

  function computeWordRanges(text) {
    var words = String(text || '').trim().split(/\s+/).filter(Boolean);
    if (!words.length) return [];
    var weights = words.map(function (w) { return Math.max(1.5, w.length) + 0.35; });
    var total = 0;
    for (var i = 0; i < weights.length; i++) total += weights[i];
    var acc = 0;
    return weights.map(function (wt, idx) {
      var s = acc / total;
      acc += wt;
      var e = idx === weights.length - 1 ? 1.0 : (acc / total);
      return { s: s, e: e };
    });
  }

  function buildSingersDockHtml(snap) {
    var players = (snap && snap.players) || [];
    var meId = API.me().playerId;
    return players.map(function (p) {
      var fxId = p.playerId === meId ? rtc.voiceFx : (rtc.peerMeta[p.playerId] ? rtc.peerMeta[p.playerId].fx : 'clean');
      var pr = findVoiceFxPreset(fxId);
      var hasFx = Boolean(pr && pr.badge);
      var netChip = p.playerId !== meId ? getPeerRouteChipInfo(p.playerId) : null;
      var init = String(p.name || 'G').trim().slice(0, 1).toUpperCase() || 'G';
      return '<div class="gm-singer-chip" data-kar-singer="' + API.esc(p.playerId) + '">' +
        '<span class="kar-av-ring" data-kar-ring="' + API.esc(p.playerId) + '" style="background:' + API.esc(p.color || '#ffdb4d') + ';--ring-col:' + API.esc(p.color || '#ffdb4d') + '">' +
          API.esc(init) +
        '</span>' +
        '<span style="font-size:12px;font-weight:700;color:#ffffff;max-width:105px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">' + API.esc(p.name) + '</span>' +
        '<span class="kar-peer-fx' + (hasFx ? '' : ' hidden') + '" data-kar-peer-fx="' + API.esc(p.playerId) + '">' + API.esc(hasFx ? pr.badge : '') + '</span>' +
        (p.playerId !== meId
          ? '<span class="kar-peer-net' + (netChip && netChip.cls ? (' ' + netChip.cls) : '') + (netChip && netChip.text ? '' : ' hidden') + '" data-kar-peer-net="' + API.esc(p.playerId) + '">' + API.esc(netChip ? netChip.text : '') + '</span>'
          : '') +
      '</div>';
    }).join('');
  }

  function pickActiveRutubeVideoId(tr, vocalMode) {
    var meta = getTrackMediaMeta(tr);
    if (vocalMode === 'minus' && meta.rutubeMinusId) return meta.rutubeMinusId;
    return meta.rutubeId || meta.rutubeMinusId;
  }

  function pickActiveYoutubeVideoId(tr, vocalMode) {
    var meta = getTrackMediaMeta(tr);
    if (vocalMode === 'minus' && meta.youtubeMinusId) return meta.youtubeMinusId;
    return meta.youtubeId || meta.youtubeMinusId;
  }

  function syncStageYoutubeVocalMode(ng, showToast) {
    var tr = ng && ng.track;
    if (!tr || tr.audioSource !== 'youtube') return;
    var meta = getTrackMediaMeta(tr);
    var desiredYt = pickActiveYoutubeVideoId(tr, stageState.vocalMode);
    if (stageState.ytPlayer && stageState.ytReady && desiredYt && desiredYt !== stageState.ytVideoId) {
      var resumeSec = Math.max(0, stageState.currentT || 0);
      stageState.ytVideoId = desiredYt;
      try {
        stageState.ytPlayer.loadVideoById({ videoId: desiredYt, startSeconds: resumeSec });
        stageState.ytPlayer.setVolume(Math.round(computeEffectiveIframeVolume(Boolean(meta.youtubeMinusId)) * 100));
      } catch (e) {}
      if (showToast) API.toast(stageState.vocalMode === 'minus' ? 'YouTube минус подключён' : 'Оригинал YouTube');
      return;
    }
    setTrackMasterVolume(stageState.trackVolume);
    if (showToast) API.toast('Дорожка: ' + (stageState.vocalMode === 'backing' ? 'С бэками' : (stageState.vocalMode === 'minus' ? 'Минус' : 'Оригинал')));
  }

  function syncStageRutubeVocalMode(ng, showToast) {
    var tr = ng && ng.track;
    if (!tr || tr.audioSource !== 'rutube') return;
    var meta = getTrackMediaMeta(tr);
    var desiredVid = pickActiveRutubeVideoId(tr, stageState.vocalMode);
    var ifr = document.getElementById('karRutubeIframe');
    if (ifr && desiredVid && desiredVid !== stageState.rtVideoId) {
      var resumeSec = Math.max(0, stageState.currentT || 0);
      stageState.rtPendingSeekSec = resumeSec;
      stageState.rtReady = false;
      stageState.rtPlaying = false;
      stageState.rtLastTime = resumeSec;
      stageState.rtLastPerf = 0;
      stageState.rtAdPlaying = false;
      stageState.rtVideoId = desiredVid;
      ifr.src = 'https://rutube.ru/play/embed/' + encodeURIComponent(desiredVid) + '/';
      updatePipHintDom();
      if (showToast) API.toast(stageState.vocalMode === 'minus' ? 'Студийный минус Rutube' : 'Оригинал Rutube');
      return;
    }
    applyRutubeVolume(Boolean(meta.rutubeMinusId));
    if (showToast) {
      API.toast(stageState.vocalMode === 'backing' ? 'С бэками (55%)' : (stageState.vocalMode === 'minus' && !meta.rutubeMinusId ? 'Приглушённый оригинал' : 'Оригинал 100%'));
    }
  }

  function createStageYoutubePlayer(tr, activeYtId, seekPos, autoPlay, onReadyCb) {
    loadYoutubeApi(function () {
      var host = document.getElementById('karYtStageHost');
      if (!host || !window.YT || !window.YT.Player) {
        if (onReadyCb) onReadyCb(false);
        return;
      }
      var metaYt = getTrackMediaMeta(tr);
      var ytVol = Math.round(computeEffectiveIframeVolume(Boolean(metaYt.youtubeMinusId)) * 100);
      if (stageState.ytPlayer && stageState.ytVideoId === activeYtId && stageState.ytReady) {
        try {
          stageState.suppressSyncUntilMs = Math.max(stageState.suppressSyncUntilMs, Date.now() + 900);
          stageState.ytPlayer.setVolume(ytVol);
          if (autoPlay && !stageState.globalPaused) {
            if (seekPos > 0.2) stageState.ytPlayer.seekTo(seekPos, true);
            stageState.ytPlayer.playVideo();
          } else {
            stageState.ytPlayer.seekTo(seekPos > 0.2 ? seekPos : 0, true);
            stageState.ytPlayer.pauseVideo();
          }
        } catch (e) {}
        if (onReadyCb) onReadyCb(true);
        return;
      }
      if (stageState.ytPlayer) {
        try { stageState.ytPlayer.destroy(); } catch (e) {}
      }
      stageState.ytVideoId = activeYtId;
      stageState.ytReady = false;
      stageState.ytPlayer = new window.YT.Player('karYtStageHost', {
        videoId: activeYtId,
        playerVars: {
          autoplay: autoPlay ? 1 : 0,
          controls: 1,
          modestbranding: 1,
          rel: 0,
          playsinline: 1,
          start: Math.floor(Math.max(0, seekPos || 0)),
        },
        events: {
          onReady: function (ev) {
            stageState.ytReady = true;
            try {
              stageState.suppressSyncUntilMs = Math.max(stageState.suppressSyncUntilMs, Date.now() + 900);
              ev.target.setVolume(ytVol);
              var snapNow = API.getSnap();
              var ngNow = snapNow && snapNow.game ? normGame(snapNow.game) : null;
              if ((ngNow && ngNow.syncStage === 'preparing') || (!autoPlay && !stageState.audioStarted)) {
                ev.target.seekTo(0, true);
                ev.target.pauseVideo();
              } else if (stageState.globalPaused) {
                if (stageState.pausedAtSec > 0.2) ev.target.seekTo(stageState.pausedAtSec, true);
                ev.target.pauseVideo();
              } else {
                var liveYt = getLocalExpectedTrackSec();
                if (liveYt > 0.25) ev.target.seekTo(liveYt, true);
                ev.target.playVideo();
              }
            } catch (e) {}
            if (onReadyCb) onReadyCb(true);
          },
          onStateChange: function (ev) {
            var ytSt = ev && typeof ev.data === 'number' ? ev.data : -99;
            if (ytSt !== 3 && stageState.ytBufTimer) {
              clearTimeout(stageState.ytBufTimer);
              stageState.ytBufTimer = null;
            }
            var curSnap = API.getSnap();
            var curNg = curSnap && curSnap.game ? normGame(curSnap.game) : null;
            if (!curNg || curNg.phase !== 'singing' || curNg.syncStage !== 'playing' || !curNg.track || curNg.track.audioSource !== 'youtube') return;
            if (!stageState.audioStarted) return;
            if (ytSt === 3) {
              if (stageState.ytBufTimer) clearTimeout(stageState.ytBufTimer);
              stageState.ytBufTimer = setTimeout(function () {
                stageState.ytBufTimer = null;
                var s2 = API.getSnap();
                var ng2 = s2 && s2.game ? normGame(s2.game) : null;
                if (!ng2 || ng2.phase !== 'singing' || ng2.syncStage !== 'playing' || ng2.isPaused) return;
                var curState = -1;
                try { curState = stageState.ytPlayer && stageState.ytPlayer.getPlayerState ? stageState.ytPlayer.getPlayerState() : -1; } catch (e) {}
                if (curState === 3) {
                  API.act('pause_track', { positionSec: Number(currentPlaybackSec().toFixed(2)), reason: 'buffering' });
                }
              }, 1400);
              return;
            }
            if (ytSt === 1) {
              if (curNg.isPaused && curNg.pausedReason === 'buffering' && curNg.pausedById === API.me().playerId) {
                API.act('resume_track', { onlyIfMyReason: 'buffering' });
              } else if (Date.now() >= stageState.suppressSyncUntilMs && curNg.isPaused) {
                API.act('resume_track', { positionSec: Number(currentPlaybackSec().toFixed(2)) });
              }
              return;
            }
            if (ytSt === 2 && Date.now() >= stageState.suppressSyncUntilMs && stageState.audioStarted && !curNg.isPaused) {
              API.act('pause_track', { positionSec: Number(currentPlaybackSec().toFixed(2)), reason: 'user' });
            }
          },
        },
      });
    });
  }

  function prewarmStageMedia(ng) {
    return new Promise(function (resolve) {
      var tr = ng && ng.track;
      if (!tr) { resolve(true); return; }

      if (tr.audioSource === 'rutube') {
        var vid = pickActiveRutubeVideoId(tr, stageState.vocalMode);
        if (!vid) { resolve(true); return; }
        var ifr = document.getElementById('karRutubeIframe');
        if (ifr && stageState.rtVideoId !== vid) {
          stageState.rtReady = false;
          stageState.rtPlaying = false;
          stageState.rtPrebufferDone = false;
          stageState.rtLastTime = 0;
          stageState.rtLastPerf = 0;
          stageState.rtVideoId = vid;
          ifr.src = 'https://rutube.ru/play/embed/' + encodeURIComponent(vid) + '/';
        }
        var settledRt = false;
        var rtSafety = null;
        var rtWaiter = null;
        var finishRt = function (ok) {
          if (settledRt) return;
          settledRt = true;
          if (rtSafety) clearTimeout(rtSafety);
          if (rtWaiter && stageState.rtReadyWaiters) {
            var idx = stageState.rtReadyWaiters.indexOf(rtWaiter);
            if (idx !== -1) stageState.rtReadyWaiters.splice(idx, 1);
          }
          resolve(Boolean(ok));
        };
        var runSilentPrebuffer = function () {
          if (stageState.rtPrebufferDone) { finishRt(true); return; }
          stageState.rtPrebuffering = true;
          stageState.suppressSyncUntilMs = Math.max(stageState.suppressSyncUntilMs, Date.now() + 1400);
          sendRutubeCmd('player:setVolume', { volume: 0 });
          sendRutubeCmd('player:play', {});
          setTimeout(function () {
            stageState.suppressSyncUntilMs = Math.max(stageState.suppressSyncUntilMs, Date.now() + 1000);
            sendRutubeCmd('player:pause', {});
            sendRutubeCmd('player:setCurrentTime', { time: 0 });
            applyRutubeVolume();
            stageState.rtPrebufferDone = true;
            stageState.rtPrebuffering = false;
            stageState.rtLastTime = 0;
            stageState.rtPlaying = false;
            finishRt(true);
          }, 180);
        };
        rtSafety = setTimeout(function () {
          stageState.rtPrebuffering = false;
          applyRutubeVolume();
          finishRt(stageState.rtReady);
        }, 5200);
        if (stageState.rtReady && stageState.rtVideoId === vid) {
          runSilentPrebuffer();
        } else {
          rtWaiter = function () { runSilentPrebuffer(); };
          stageState.rtReadyWaiters.push(rtWaiter);
        }
        return;
      }

      if (tr.audioSource === 'youtube') {
        var activeYtId = pickActiveYoutubeVideoId(tr, stageState.vocalMode);
        if (!activeYtId) { resolve(true); return; }
        var settledYt = false;
        var ytSafety = setTimeout(function () {
          if (!settledYt) { settledYt = true; resolve(stageState.ytReady); }
        }, 5200);
        createStageYoutubePlayer(tr, activeYtId, 0, false, function (ok) {
          if (settledYt) return;
          settledYt = true;
          clearTimeout(ytSafety);
          resolve(Boolean(ok));
        });
        return;
      }

      if (tr.audioUrl) {
        var src = resolveProxiedAudioUrl(tr.audioUrl);
        var el = ensurePersistentAudioEl();
        ensureVocalRemoverGraph();
        applyVocalModeDsp(stageState.vocalMode, true);
        setTrackMasterVolume(stageState.trackVolume);
        var ctx = getAudioCtx();
        if (ctx && ctx.state === 'suspended') ctx.resume().catch(function () {});
        el.preload = 'auto';
        stageState.suppressSyncUntilMs = Math.max(stageState.suppressSyncUntilMs, Date.now() + 4800);
        if (dsp.currentSrc !== src) {
          el.removeAttribute('data-fb-tried');
          el.src = src;
          dsp.currentSrc = src;
          try { el.load(); } catch (e) {}
        }
        var settledAud = false;
        var audSafety = null;
        var onReadyAud = function () {
          if (settledAud) return;
          settledAud = true;
          if (audSafety) clearTimeout(audSafety);
          el.removeEventListener('canplaythrough', onReadyAud);
          el.removeEventListener('canplay', onReadyAud);
          el.removeEventListener('error', onErrAud);
          try {
            if (isFinite(el.duration) && el.duration > 2 && tr.audioSource !== 'preview') stageState.durationSec = el.duration;
            el.pause();
            el.playbackRate = 1.0;
            if (el.readyState >= 1) el.currentTime = 0;
          } catch (e) {}
          resolve(el.readyState >= 2);
        };
        var onErrAud = function () {
          if (settledAud) return;
          settledAud = true;
          if (audSafety) clearTimeout(audSafety);
          el.removeEventListener('canplaythrough', onReadyAud);
          el.removeEventListener('canplay', onReadyAud);
          el.removeEventListener('error', onErrAud);
          resolve(false);
        };
        if (el.readyState >= 3) {
          onReadyAud();
          return;
        }
        el.addEventListener('canplaythrough', onReadyAud);
        el.addEventListener('canplay', onReadyAud);
        el.addEventListener('error', onErrAud);
        audSafety = setTimeout(onReadyAud, 4200);
        return;
      }

      resolve(true);
    });
  }

  function updatePrepBarrierOverlayDom(snap, ng) {
    var prepOv = document.getElementById('karStagePrepOv');
    if (!prepOv) return;
    if (!ng || ng.phase !== 'singing' || ng.syncStage !== 'preparing') {
      if (!prepOv.classList.contains('hidden')) prepOv.classList.add('hidden');
      stageState.lastPrepSig = '';
      return;
    }
    var cdOv = document.getElementById('karStageCountdown');
    if (cdOv && !cdOv.classList.contains('hidden')) cdOv.classList.add('hidden');
    if (prepOv.classList.contains('hidden')) prepOv.classList.remove('hidden');

    var players = (snap && snap.players) || [];
    var rMap = ng.readyByPlayer || {};
    var readyCount = 0;
    var parts = [];
    var sigParts = [];
    for (var i = 0; i < players.length; i++) {
      var p = players[i];
      var isR = Boolean(rMap[p.playerId] && rMap[p.playerId].ready);
      if (isR) readyCount += 1;
      sigParts.push(p.playerId + ':' + (isR ? '1' : '0') + ':' + p.name);
      parts.push(
        '<span class="gm-prep-pl' + (isR ? ' ready' : '') + '">' +
          '<span class="gm-prep-dot"></span>' +
          '<span>' + API.esc(p.name) + '</span>' +
        '</span>'
      );
    }
    var totalCount = Math.max(1, players.length);
    var sig = readyCount + '/' + totalCount + '|' + sigParts.join(',');
    if (sig === stageState.lastPrepSig) return;
    stageState.lastPrepSig = sig;

    var titleEl = document.getElementById('karStagePrepTitle');
    if (titleEl) titleEl.textContent = 'Синхронизация · ' + readyCount + '/' + totalCount;
    var plBox = document.getElementById('karStagePrepPlayers');
    if (plBox) plBox.innerHTML = parts.join('');
    var spotEl = document.getElementById('karSpotlightTxt');
    if (spotEl) spotEl.textContent = 'Синхронизация · ' + readyCount + '/' + totalCount;
  }

  function runPreStartSyncHandshake(ng) {
    if (!ng || ng.phase !== 'singing' || ng.syncStage !== 'preparing') return;
    var seq = ng.playbackSeq;
    if (stageState.prepareRunSeq === seq) return;
    stageState.prepareRunSeq = seq;

    Promise.all([calibrateClockBurst5(), prewarmStageMedia(ng)]).then(function (pair) {
      var mediaOk = Boolean(pair[1]);
      var curSnap = API.getSnap();
      var curNg = curSnap && curSnap.game ? normGame(curSnap.game) : null;
      if (!curNg || curNg.phase !== 'singing' || curNg.playbackSeq !== seq) return;
      if (stageState.prepareReportedSeq === seq) return;
      stageState.prepareReportedSeq = seq;

      var tel = computeMyVoiceTelemetry();
      stageState.lastTelemetrySentAtMs = Date.now();
      stageState.lastTelemetryVoiceDelayMs = tel.voiceDelayMs;
      stageState.lastTelemetryRoute = tel.route;

      API.act('player_ready', {
        clockReady: true,
        mediaReady: mediaOk,
        ready: true,
        rttMs: tel.rttMs,
        voiceDelayMs: tel.voiceDelayMs,
        route: tel.route,
      }).catch(function () {});
    }).catch(function () {});
  }

  function launchActualMediaPlayback(ng, elapsedSec, forceUnlock) {
    var tr = ng.track;
    if (!tr || stageState.audioStarted) return;
    stageState.audioStarted = true;
    stageState.suppressSyncUntilMs = Math.max(stageState.suppressSyncUntilMs, Date.now() + 900);
    var seekPos = Math.max(0, elapsedSec || 0);
    if (seekPos > stageState.durationSec - 1) seekPos = 0;
    stageState.playStartPerfMs = performance.now() - seekPos * 1000;

    if (tr.audioSource === 'rutube') {
      stopTrackAudio();
      var vid = pickActiveRutubeVideoId(tr, stageState.vocalMode);
      if (!vid) return;
      var ifr = document.getElementById('karRutubeIframe');
      stageState.rtPrebuffering = false;
      stageState.rtPendingSeekSec = seekPos > 0.25 ? seekPos : 0;
      if (stageState.rtReady && stageState.rtVideoId === vid) {
        applyRutubeVolume();
        sendRutubeCmd('player:setCurrentTime', { time: seekPos > 0.25 ? seekPos : 0 });
        stageState.rtPendingSeekSec = 0;
        sendRutubeCmd('player:play', {});
      } else if (ifr && stageState.rtVideoId !== vid) {
        stageState.rtReady = false;
        stageState.rtPlaying = false;
        stageState.rtLastTime = 0;
        stageState.rtLastPerf = 0;
        stageState.rtVideoId = vid;
        ifr.src = 'https://rutube.ru/play/embed/' + encodeURIComponent(vid) + '/';
      }
      updatePipHintDom();
      return;
    }

    if (tr.audioSource === 'youtube') {
      var activeYtId = pickActiveYoutubeVideoId(tr, stageState.vocalMode);
      if (!activeYtId) return;
      stopTrackAudio();
      createStageYoutubePlayer(tr, activeYtId, seekPos, true, null);
      return;
    }

    if (tr.audioUrl) {
      var src = resolveProxiedAudioUrl(tr.audioUrl);
      var el = ensurePersistentAudioEl();
      ensureVocalRemoverGraph();
      applyVocalModeDsp(stageState.vocalMode, true);
      setTrackMasterVolume(stageState.trackVolume);
      if (dsp.currentSrc !== src) {
        el.removeAttribute('data-fb-tried');
        el.src = src;
        dsp.currentSrc = src;
      }
      var seekAndPlay = function () {
        stageState.suppressSyncUntilMs = Math.max(stageState.suppressSyncUntilMs, Date.now() + 900);
        try {
          el.playbackRate = 1.0;
          if (seekPos > 0.25 && isFinite(el.duration) && seekPos < el.duration - 0.5) el.currentTime = seekPos;
          else if (seekPos <= 0.25) el.currentTime = 0;
        } catch (e) {}
        var p = el.play();
        if (p && typeof p.catch === 'function') {
          p.catch(function () {
            if (!forceUnlock) {
              stageState.autoplayBlocked = true;
              var ov = document.getElementById('karUnlockOv');
              if (ov) ov.classList.remove('hidden');
            }
          });
        }
      };
      if (el.readyState >= 1) {
        if (isFinite(el.duration) && el.duration > 2 && tr.audioSource !== 'preview') stageState.durationSec = el.duration;
        seekAndPlay();
      } else {
        el.onloadedmetadata = function () {
          if (isFinite(el.duration) && el.duration > 2 && tr.audioSource !== 'preview') stageState.durationSec = el.duration;
          seekAndPlay();
        };
        seekAndPlay();
      }
    }
  }

  function startSingingMedia(ng, forceUnlock) {
    var tr = ng.track;
    if (!tr) return;
    stageState.durationSec = ng.effectiveDurationSec || tr.durationSec || 30;
    stageState.syncOffsetSec = ng.offsetSec || 0;
    stageState.vocalMode = ng.vocalMode || stageState.vocalMode || 'plus';
    stageState.autoplayBlocked = false;
    stageState.localPaused = false;
    stageState.audioStarted = false;
    stageState.lastCountdownNum = -1;
    stageState.activeLineRenderKey = '';
    stageState.activeLineIdx = -1;
    stageState.lastIntroSec = -1;
    stageState.prompterFocusIdx = -1;
    stageState.lastPrepSig = '';
    cachedWordRanges = [];
    cachedActiveWordSpans = null;
    stageState.energySamples = 0;
    stageState.energySum = 0;
    stageState.energyScore = 0;
    stageState.startedAtMs = ng.syncStage === 'preparing' ? 0 : (ng.playStartedAtMs || (Date.now() + serverClockOffsetMs));
    stageState.playing = true;
    stageState.appliedSyncRev = ng.syncRev;
    stageState.globalPaused = Boolean(ng.isPaused);
    stageState.pausedAtSec = Math.max(0, Number(ng.pausedAtTrackSec || 0));
    stageState.lastIframeResyncMs = 0;
    stageState.rtLastTime = stageState.globalPaused ? stageState.pausedAtSec : 0;
    stageState.rtLastPerf = 0;
    stageState.rtPlaying = false;
    stageState.rtAdPlaying = false;
    stageState.rtPendingSeekSec = 0;
    updatePauseUiDom(ng);

    var snapForRail = API.getSnap();
    if (snapForRail) ensurePrompterRailBuilt(snapForRail, ng, false);
    var initLines = (tr && tr.lines) || [];
    syncPrompterRailState(-1, initLines.length ? 0 : -1, initLines, true);

    var unlockOv = document.getElementById('karUnlockOv');
    if (unlockOv) unlockOv.classList.add('hidden');

    if (ng.syncStage === 'preparing') {
      updatePrepBarrierOverlayDom(snapForRail, ng);
      runPreStartSyncHandshake(ng);
      if (!stageState.rafId) {
        stageState.rafId = requestAnimationFrame(singingStageFrame);
      }
      return;
    }

    updatePrepBarrierOverlayDom(snapForRail, ng);

    if (tr.audioUrl && tr.audioSource !== 'youtube' && tr.audioSource !== 'rutube') {
      var preSrc = resolveProxiedAudioUrl(tr.audioUrl);
      var preEl = ensurePersistentAudioEl();
      ensureVocalRemoverGraph();
      if (dsp.currentSrc !== preSrc) {
        preEl.removeAttribute('data-fb-tried');
        preEl.src = preSrc;
        dsp.currentSrc = preSrc;
      }
    }

    if (stageState.globalPaused) {
      stageState.currentT = stageState.pausedAtSec;
      applyGlobalPlaybackSync(ng);
    } else {
      var serverNow = Date.now() + serverClockOffsetMs;
      var effLeadRemainingMs = stageState.startedAtMs - computeLocalTrackLeadMs() - serverNow;
      if (effLeadRemainingMs <= 30 || forceUnlock) {
        launchActualMediaPlayback(ng, Math.max(0, getLocalExpectedTrackSec()), forceUnlock);
      }
    }

    if (!stageState.rafId) {
      stageState.rafId = requestAnimationFrame(singingStageFrame);
    }
  }

  function postVocalEnergyThrottled(energyInt) {
    var now = performance.now();
    if (now - stageState.lastEnergyPostMs < 460) return;
    stageState.lastEnergyPostMs = now;
    var roomId = API.boot && API.boot.roomId;
    if (!roomId) return;
    fetch('/api/games/karaoke/rooms/' + encodeURIComponent(roomId) + '/action', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ playerId: API.me().playerId, action: 'report_energy', payload: { energy: energyInt } }),
    }).catch(function () {});
  }

  var cachedWordRanges = [];
  var cachedActiveWordSpans = null;

  function computePrompterRailSig(snap, ng) {
    var tr = ng && ng.track;
    var lines = (tr && tr.lines) || [];
    var meId = API.me().playerId || '';
    var plSig = ((snap && snap.players) || []).map(function (p) { return p.playerId + ':' + p.name + ':' + p.color; }).join('|');
    return (tr ? tr.id : '') + '::' + lines.length + '::' + (ng ? ng.assignmentSeed : 0) + '::' + (ng ? ng.distributionMode : '') + '::' + meId + '::' + plSig;
  }

  function stripLeadingSymbols(text) {
    return String(text || '').replace(/^[^A-Za-zА-Яа-яЁё0-9]+/, '').trim();
  }

  function buildPrompterRailHtml(snap, ng, meId) {
    var tr = ng && ng.track;
    var lines = (tr && tr.lines) || [];
    if (!lines.length) {
      return '<div class="gm-prompter-empty">Текст для этой песни не найден — пойте свободно</div>';
    }
    var out = [];
    var prevSingerKey = '';
    var isMultiPlayer = ((snap && snap.players && snap.players.length) || 0) > 1;
    for (var i = 0; i < lines.length; i++) {
      var ln = lines[i];
      var isCh = Boolean(ln.isChorus || ln.singerId === 'ALL');
      var singerKey = isCh ? 'ALL' : String(ln.singerId || '');
      var isMine = Boolean(!isCh && ln.singerId === meId);
      var hasFxOrChallenge = Boolean(ln.challenge) || Boolean(ln.fxTag);
      var turnChanged = (i === 0) ? isMultiPlayer : (singerKey !== prevSingerKey);
      var showTag = isMultiPlayer ? (turnChanged || hasFxOrChallenge) : hasFxOrChallenge;
      prevSingerKey = singerKey;

      var tagHtml = '';
      if (showTag) {
        var pl = !isCh ? findPlayer(snap, ln.singerId) : null;
        var dotCol = isCh ? '#ffeb00' : (pl && pl.color ? pl.color : '#a0a0ae');
        var tagCls = 'gm-ltag' + (isCh ? ' chorus' : (isMine ? ' mine' : ''));
        var tagLbl = isCh ? 'Все вместе' : (isMine ? 'Твой выход' : (pl ? pl.name : 'Вокал'));
        var fxTxt = ln.fxTag ? (ln.challenge || ('FX: ' + findVoiceFxPreset(ln.fxTag).badge)) : stripLeadingSymbols(ln.challenge);
        tagHtml = '<div class="' + tagCls + '">' +
          (turnChanged ? ('<span class="gm-singer-dot" style="background:' + API.esc(dotCol) + '"></span><span>' + API.esc(tagLbl) + '</span>') : '') +
          (fxTxt ? '<span class="gm-ltag-fx">' + API.esc(fxTxt) + '</span>' : '') +
        '</div>';
      }

      out.push(
        '<div class="gm-lrow is-far" data-line-idx="' + i + '" data-mine="' + (isMine || isCh ? '1' : '0') + '">' +
          tagHtml +
          '<div class="gm-ltext">' + buildWordSpansHtml(ln.text) + '</div>' +
        '</div>'
      );
    }
    out.push('<div class="gm-prompter-finale" id="karPrompterFinale">Финал композиции</div>');
    return out.join('');
  }

  function indexPrompterRows() {
    var rail = document.getElementById('karPrompterRail');
    if (!rail) { stageState.prompterRows = []; return; }
    var nodeList = rail.querySelectorAll('.gm-lrow');
    var arr = [];
    for (var i = 0; i < nodeList.length; i++) {
      nodeList[i]._karWordState = 'clean';
      arr.push(nodeList[i]);
    }
    stageState.prompterRows = arr;
  }

  function ensurePrompterRailBuilt(snap, ng, forceRebuild) {
    var rail = document.getElementById('karPrompterRail');
    if (!rail) return false;
    var sig = computePrompterRailSig(snap, ng);
    var lineLen = (ng && ng.track && ng.track.lines && ng.track.lines.length) || 0;
    if (!forceRebuild && stageState.prompterRailSig === sig && stageState.prompterRows && stageState.prompterRows.length === lineLen) {
      return false;
    }
    stageState.prompterRailSig = sig;
    stageState.activeLineRenderKey = '';
    cachedWordRanges = [];
    cachedActiveWordSpans = null;
    rail.innerHTML = buildPrompterRailHtml(snap, ng, API.me().playerId);
    indexPrompterRows();
    return true;
  }

  function applyRowWordState(rowEl, mode) {
    if (!rowEl) return;
    if (mode === 'clean' && rowEl._karWordState === 'clean') return;
    if (mode === 'done' && rowEl._karWordState === 'done') return;
    var spans = rowEl.querySelectorAll('.kar-word');
    if (mode === 'done') {
      for (var i = 0; i < spans.length; i++) {
        spans[i].className = 'kar-word done';
        spans[i].style.setProperty('--wfill', '100%');
      }
      rowEl._karWordState = 'done';
    } else {
      for (var j = 0; j < spans.length; j++) {
        spans[j].className = 'kar-word';
        spans[j].style.setProperty('--wfill', '0%');
      }
      rowEl._karWordState = mode;
    }
  }

  function repositionPrompterRail(instant) {
    var prompter = document.getElementById('karPrompter');
    var rail = document.getElementById('karPrompterRail');
    if (!prompter || !rail) return;
    var containerH = prompter.clientHeight || 420;
    var rows = stageState.prompterRows || [];
    var targetEl = null;
    if (stageState.prompterFocusIdx >= 0 && stageState.prompterFocusIdx < rows.length) {
      targetEl = rows[stageState.prompterFocusIdx];
    } else if (stageState.prompterFocusIdx === -2) {
      targetEl = document.getElementById('karPrompterFinale');
    }
    if (!targetEl) {
      rail.style.transform = 'translate3d(0,0,0)';
      return;
    }
    var focalRatio = stageState.prompterFocalRatio || 0.36;
    var offsetY = Math.round(containerH * focalRatio - targetEl.offsetTop);
    if (instant) {
      rail.classList.add('no-anim');
      rail.style.transform = 'translate3d(0,' + offsetY + 'px,0)';
      void rail.offsetHeight;
      rail.classList.remove('no-anim');
    } else {
      rail.style.transform = 'translate3d(0,' + offsetY + 'px,0)';
    }
  }

  function syncPrompterRailState(activeIdx, nextIdx, lines, instant) {
    var rows = stageState.prompterRows || [];
    var finaleEl = document.getElementById('karPrompterFinale');
    if (!rows.length) {
      cachedWordRanges = [];
      cachedActiveWordSpans = null;
      stageState.prompterFocusIdx = -1;
      repositionPrompterRail(true);
      return;
    }

    var isFinale = (activeIdx === -1 && nextIdx === -1);
    if (finaleEl) finaleEl.classList.toggle('is-active', isFinale);

    if (activeIdx >= 0) {
      for (var i = 0; i < rows.length; i++) {
        var row = rows[i];
        var diff = i - activeIdx;
        var mineCls = row.getAttribute('data-mine') === '1' ? ' is-mine' : '';
        if (diff < 0) {
          row.className = 'gm-lrow is-past';
          applyRowWordState(row, 'done');
        } else if (diff === 0) {
          row.className = 'gm-lrow is-active' + mineCls;
          applyRowWordState(row, 'active');
        } else if (diff === 1) {
          row.className = 'gm-lrow is-next-1';
          applyRowWordState(row, 'clean');
        } else if (diff === 2) {
          row.className = 'gm-lrow is-next-2';
          applyRowWordState(row, 'clean');
        } else if (diff === 3) {
          row.className = 'gm-lrow is-next-3';
          applyRowWordState(row, 'clean');
        } else {
          row.className = 'gm-lrow is-far';
          applyRowWordState(row, 'clean');
        }
      }
      var activeRowEl = rows[activeIdx] || null;
      cachedWordRanges = lines[activeIdx] ? computeWordRanges(lines[activeIdx].text) : [];
      cachedActiveWordSpans = activeRowEl ? activeRowEl.querySelectorAll('.kar-word') : null;
      stageState.prompterFocusIdx = activeIdx;
      stageState.prompterFocalRatio = 0.36;
    } else if (nextIdx >= 0) {
      for (var j = 0; j < rows.length; j++) {
        var rj = rows[j];
        var dj = j - nextIdx;
        if (dj < 0) { rj.className = 'gm-lrow is-past'; applyRowWordState(rj, 'done'); }
        else if (dj === 0) { rj.className = 'gm-lrow is-next-1'; applyRowWordState(rj, 'clean'); }
        else if (dj === 1) { rj.className = 'gm-lrow is-next-2'; applyRowWordState(rj, 'clean'); }
        else if (dj === 2) { rj.className = 'gm-lrow is-next-3'; applyRowWordState(rj, 'clean'); }
        else { rj.className = 'gm-lrow is-far'; applyRowWordState(rj, 'clean'); }
      }
      cachedWordRanges = [];
      cachedActiveWordSpans = null;
      stageState.prompterFocusIdx = nextIdx;
      stageState.prompterFocalRatio = 0.36;
    } else {
      for (var k = 0; k < rows.length; k++) {
        rows[k].className = 'gm-lrow is-past';
        applyRowWordState(rows[k], 'done');
      }
      cachedWordRanges = [];
      cachedActiveWordSpans = null;
      stageState.prompterFocusIdx = -2;
      stageState.prompterFocalRatio = 0.40;
    }

    repositionPrompterRail(Boolean(instant));
  }

  if (!window.__karPrompterResizeBound) {
    window.__karPrompterResizeBound = true;
    window.addEventListener('resize', function () {
      if (document.getElementById('karPrompterRail') && !stageMinimized) {
        repositionPrompterRail(true);
      }
      var wheelEl = document.getElementById('gmMoodWheel');
      if (wheelEl) updateMoodWheelArc(wheelEl);
    });
  }

  function singingStageFrame() {
    stageState.rafId = 0;
    var snap = API.getSnap();
    if (!snap || !snap.game || snap.game.phase !== 'singing') return;
    var ng = normGame(snap.game);
    var tr = ng.track;
    var meId = API.me().playerId;
    var lines = (tr && tr.lines) || [];

    var railRebuilt = ensurePrompterRailBuilt(snap, ng, false);
    if (ng.syncRev !== stageState.appliedSyncRev || Boolean(ng.isPaused) !== stageState.globalPaused) {
      applyGlobalPlaybackSync(ng);
    }

    // 0) Phase 1: Automatic Pre-Start Sync Barrier ('preparing') — NEVER start playback or 3-2-1 early!
    if (ng.syncStage === 'preparing') {
      runPreStartSyncHandshake(ng);
      updatePrepBarrierOverlayDom(snap, ng);
      if (lines.length && (railRebuilt || stageState.prompterFocusIdx === -1)) {
        syncPrompterRailState(-1, 0, lines, true);
      }
      sampleVoiceLevels();
      stageState.rafId = requestAnimationFrame(singingStageFrame);
      return;
    }
    updatePrepBarrierOverlayDom(snap, ng);

    // 1) Synchronized 3-2-1 Lead-In Countdown (Phase 2: 'playing', media ALREADY buffered at 0:00!)
    var serverNow = Date.now() + serverClockOffsetMs;
    var trackLeadMs = computeLocalTrackLeadMs();
    var leadMs = stageState.startedAtMs ? (stageState.startedAtMs - trackLeadMs - serverNow) : 0;
    var cdOv = document.getElementById('karStageCountdown');
    if (!stageState.globalPaused && leadMs > 30 && !stageState.audioStarted) {
      var cdNum = Math.max(1, Math.min(3, Math.ceil(leadMs / 1000)));
      if (cdNum !== stageState.lastCountdownNum) {
        stageState.lastCountdownNum = cdNum;
        API.sfx.tick();
      }
      if (cdOv) {
        cdOv.textContent = String(cdNum);
        cdOv.classList.remove('hidden');
      }
      if (lines.length && (railRebuilt || stageState.prompterFocusIdx === -1)) {
        syncPrompterRailState(-1, 0, lines, true);
      }
      var spotCd = document.getElementById('karSpotlightTxt');
      if (spotCd) spotCd.textContent = 'Старт через ' + cdNum + '…';
      sampleVoiceLevels();
      stageState.rafId = requestAnimationFrame(singingStageFrame);
      return;
    }
    if (cdOv && !cdOv.classList.contains('hidden')) cdOv.classList.add('hidden');

    if (!stageState.globalPaused && !stageState.audioStarted) {
      launchActualMediaPlayback(ng, Math.max(0, getLocalExpectedTrackSec()), false);
    }

    // Periodic 6s live voice telemetry heartbeat (only posts when delay shifts >= 30ms or route changes)
    var wallNow = Date.now();
    if (ng.syncStage === 'playing' && wallNow - stageState.lastTelemetrySentAtMs >= 6000) {
      stageState.lastTelemetrySentAtMs = wallNow;
      var curTel = computeMyVoiceTelemetry();
      if (
        stageState.lastTelemetryVoiceDelayMs < 0 ||
        Math.abs(curTel.voiceDelayMs - stageState.lastTelemetryVoiceDelayMs) >= 30 ||
        (curTel.route && curTel.route !== stageState.lastTelemetryRoute)
      ) {
        stageState.lastTelemetryVoiceDelayMs = curTel.voiceDelayMs;
        stageState.lastTelemetryRoute = curTel.route;
        API.act('voice_telemetry', {
          rttMs: curTel.rttMs,
          voiceDelayMs: curTel.voiceDelayMs,
          route: curTel.route,
        }).catch(function () {});
      }
    }

    // 2) Master Playback Clock + Tight Beat-Locked Continuous Micro-PLL (with Server-Calibrated Beat-Lead!)
    var rawT = 0;
    if (stageState.globalPaused) {
      rawT = stageState.pausedAtSec;
    } else {
      var expectedSec = stageState.startedAtMs ? getLocalExpectedTrackSec() : 0;
      if (tr && tr.audioSource === 'rutube') {
        if (stageState.rtAdPlaying) {
          rawT = stageState.rtLastTime || 0;
        } else if (stageState.rtPlaying && stageState.rtLastPerf > 0) {
          rawT = stageState.rtLastTime + Math.min(0.45, (performance.now() - stageState.rtLastPerf) / 1000);
          if (
            stageState.rtReady && rawT > 0.15 && Math.abs(expectedSec - rawT) > 0.32 &&
            (Date.now() - stageState.lastIframeResyncMs) >= 2400 && expectedSec < stageState.durationSec - 1
          ) {
            stageState.lastIframeResyncMs = Date.now();
            stageState.suppressSyncUntilMs = Math.max(stageState.suppressSyncUntilMs, Date.now() + 900);
            stageState.rtLastTime = expectedSec;
            stageState.rtLastPerf = performance.now();
            sendRutubeCmd('player:setCurrentTime', { time: expectedSec });
            rawT = expectedSec;
          }
        } else if (stageState.rtLastTime > 0) {
          rawT = stageState.rtLastTime;
        } else {
          rawT = 0;
        }
        updatePipHintDom();
      } else if (tr && tr.audioSource === 'youtube' && stageState.ytPlayer && stageState.ytReady && typeof stageState.ytPlayer.getCurrentTime === 'function') {
        try {
          var ytT = stageState.ytPlayer.getCurrentTime();
          if (isFinite(ytT) && ytT >= 0) rawT = ytT;
          var ytDur = stageState.ytPlayer.getDuration ? stageState.ytPlayer.getDuration() : 0;
          if (isFinite(ytDur) && ytDur > 3) stageState.durationSec = ytDur;
          if (
            rawT > 0.15 && Math.abs(expectedSec - rawT) > 0.32 &&
            (Date.now() - stageState.lastIframeResyncMs) >= 2400 && expectedSec < stageState.durationSec - 1
          ) {
            stageState.lastIframeResyncMs = Date.now();
            stageState.suppressSyncUntilMs = Math.max(stageState.suppressSyncUntilMs, Date.now() + 900);
            stageState.ytPlayer.seekTo(expectedSec, true);
            rawT = expectedSec;
          }
        } catch (e) {
          rawT = (performance.now() - stageState.playStartPerfMs) / 1000;
        }
      } else if (tr && tr.audioUrl && dsp.audioEl && dsp.currentSrc && !stageState.autoplayBlocked) {
        rawT = dsp.audioEl.currentTime || 0;
        if (isFinite(dsp.audioEl.duration) && dsp.audioEl.duration > 2 && tr.audioSource !== 'preview') {
          stageState.durationSec = dsp.audioEl.duration;
        }
        if (stageState.audioStarted && !dsp.audioEl.paused && !dsp.audioEl.ended) {
          var audioDrift = expectedSec - rawT;
          if (Math.abs(audioDrift) > 0.65 && isFinite(dsp.audioEl.duration) && expectedSec < dsp.audioEl.duration - 0.5) {
            stageState.suppressSyncUntilMs = Math.max(stageState.suppressSyncUntilMs, Date.now() + 900);
            try { dsp.audioEl.currentTime = expectedSec; dsp.audioEl.playbackRate = 1.0; rawT = expectedSec; } catch (e) {}
          } else if (Math.abs(audioDrift) > 0.025) {
            var targetRate = Math.max(0.97, Math.min(1.03, 1.0 + audioDrift * 0.25));
            if (Math.abs(dsp.audioEl.playbackRate - targetRate) > 0.002) dsp.audioEl.playbackRate = targetRate;
          } else if (Math.abs(audioDrift) <= 0.015 && Math.abs(dsp.audioEl.playbackRate - 1.0) > 0.002) {
            dsp.audioEl.playbackRate = 1.0;
          }
        }
      } else {
        rawT = Math.max(0, expectedSec || ((performance.now() - stageState.playStartPerfMs) / 1000));
      }
    }

    stageState.currentT = rawT;
    // Lyrics stay 100% locked to local backing music (which already carries singer beat-lead!)
    var lyricT = rawT + stageState.syncOffsetSec;

    // 3) Razor-Thin Progress Bar + Timecodes + Mini-Player Bar
    var pct = Math.max(0, Math.min(100, (rawT / Math.max(1, stageState.durationSec)) * 100));
    var pctStr = pct.toFixed(2) + '%';
    var miniFill = document.getElementById('gmMiniBarFill');
    if (miniFill) miniFill.style.width = pctStr;

    if (!stageMinimized) {
      var barFill = document.getElementById('karStageBarFill');
      if (barFill) barFill.style.width = pctStr;
      var elEl = document.getElementById('karStageElapsed');
      if (elEl) elEl.textContent = fmtSec(rawT);
      var totEl = document.getElementById('karStageTotal');
      if (totEl) totEl.textContent = fmtSec(stageState.durationSec);
    }

    // 4) Strict Non-Overlapping Active & Next Line Selection
    var activeIdx = -1;
    var nextIdx = -1;
    for (var i = 0; i < lines.length; i++) {
      var lineStart = lines[i].startSec;
      var nextStart = (i + 1 < lines.length) ? lines[i + 1].startSec : Infinity;
      var lineEnd = Math.min(lines[i].endSec, nextStart - 0.01);
      if (lyricT >= lineStart && lyricT < nextStart) {
        if (lyricT <= lineEnd) activeIdx = i;
        else nextIdx = i + 1 < lines.length ? i + 1 : -1;
        break;
      }
      if (lyricT < lineStart) {
        nextIdx = i;
        break;
      }
    }
    if (activeIdx >= 0) nextIdx = activeIdx + 1 < lines.length ? activeIdx + 1 : -1;
    var activeLine = activeIdx >= 0 ? lines[activeIdx] : null;
    var nextLine = nextIdx >= 0 ? lines[nextIdx] : null;

    // 5) Auto-Gate & FX-Roulette Live Auto-FX Switcher
    var isChorus = Boolean(activeLine && (activeLine.isChorus || activeLine.singerId === 'ALL'));
    var activeSinger = activeLine && !isChorus ? findPlayer(snap, activeLine.singerId) : null;
    var isMyTurn = Boolean(activeLine && (isChorus || activeLine.singerId === meId));
    var myNextSoon = Boolean(nextLine && (nextLine.isChorus || nextLine.singerId === 'ALL' || nextLine.singerId === meId) && (nextLine.startSec - lyricT) <= 1.6);

    var wantGateOpen = isMyTurn || myNextSoon || !activeLine;
    if (rtc.autoGateOpen !== wantGateOpen) {
      rtc.autoGateOpen = wantGateOpen;
      updateMicRoutingGains();
    }

    if (ng.distributionMode === 'fx_roulette') {
      if (activeLine && (activeLine.assignedTo === meId || activeLine.singerId === meId || activeLine.assignedTo === 'ALL' || isChorus)) {
        var effectiveFx = activeLine.fxTag || '';
        if (!effectiveFx) {
          for (var fi = activeIdx - 1; fi >= 0; fi--) {
            if (lines[fi].singerId !== activeLine.singerId) break;
            if (lines[fi].fxTag) { effectiveFx = lines[fi].fxTag; break; }
          }
        }
        if (effectiveFx) {
          if (!rtc.rouletteActive) {
            rtc.manualVoiceFx = rtc.voiceFx;
            rtc.rouletteActive = true;
          }
          if (rtc.voiceFx !== effectiveFx) {
            setVoiceFx(effectiveFx, { autoRoulette: true, silent: true });
          }
        }
      }
    } else if (rtc.rouletteActive) {
      restoreManualVoiceFxIfRoulette();
    }

    // 6) Prompter Scroll & 60 FPS Word Sweep (skipped while minimized!)
    if (!stageMinimized) {
      var renderKey = activeIdx + ':' + nextIdx + ':' + (activeLine ? activeLine.singerId : '') + ':' + (stageState.rtAdPlaying ? 'ad' : 'ok');
      if (stageState.activeLineRenderKey !== renderKey) {
        stageState.activeLineRenderKey = renderKey;
        stageState.activeLineIdx = activeIdx;
        stageState.lastIntroSec = -1;

        var ctxPill = document.getElementById('karStageCtxPill');
        var spotTxt = document.getElementById('karSpotlightTxt');
        if (ctxPill && spotTxt) {
          ctxPill.className = 'gm-stage-ctx';
          if (activeLine && !isChorus && activeLine.singerId === meId) ctxPill.classList.add('my-turn');
          if (isChorus) ctxPill.classList.add('chorus');
          if (stageState.rtAdPlaying) {
            spotTxt.textContent = 'Реклама Rutube';
          } else if (!lines.length) {
            spotTxt.textContent = 'Свободное пение';
          } else if (!activeLine && nextLine) {
            var wSec = Math.max(0, Math.ceil(nextLine.startSec - lyricT));
            stageState.lastIntroSec = wSec;
            spotTxt.textContent = (nextIdx === 0 ? 'Вступление' : 'Проигрыш') + (wSec > 0 ? (' · ' + wSec + 'с') : '');
          } else if (isChorus) {
            spotTxt.textContent = 'Поём хором';
          } else if (activeSinger) {
            spotTxt.textContent = activeSinger.playerId === meId ? 'Твой выход' : ('Поёт · ' + activeSinger.name);
          } else {
            spotTxt.textContent = 'Финал';
          }
        }

        var fxTagEl = document.getElementById('karStageFxTag');
        if (fxTagEl) {
          var badgeTxt = activeLine
            ? (activeLine.fxTag ? (activeLine.challenge || ('FX: ' + findVoiceFxPreset(activeLine.fxTag).badge)) : stripLeadingSymbols(activeLine.challenge))
            : '';
          if (badgeTxt) {
            fxTagEl.textContent = badgeTxt;
            fxTagEl.classList.remove('hidden');
          } else {
            fxTagEl.classList.add('hidden');
          }
        }

        syncPrompterRailState(activeIdx, nextIdx, lines, railRebuilt);

        document.querySelectorAll('[data-kar-singer]').forEach(function (chip) {
          var pid = chip.getAttribute('data-kar-singer');
          chip.classList.toggle('singing', Boolean(activeLine && (isChorus || activeLine.singerId === pid)));
        });
      }

      var introBar = document.getElementById('karIntroBar');
      var introFill = document.getElementById('karIntroBarFill');
      if (activeLine && cachedWordRanges.length && cachedActiveWordSpans && cachedActiveWordSpans.length) {
        if (introBar) introBar.classList.add('hidden');
        var effEnd = Math.min(activeLine.endSec, nextLine ? (nextLine.startSec - 0.04) : activeLine.endSec);
        var lineDur = Math.max(0.45, effEnd - activeLine.startSec);
        var attackMargin = Math.min(0.06, lineDur * 0.06);
        var sweepSpan = Math.max(0.35, lineDur - attackMargin);
        var clamped = Math.max(0, Math.min(1, (lyricT - activeLine.startSec - attackMargin) / sweepSpan));
        for (var wi = 0; wi < cachedActiveWordSpans.length; wi++) {
          var rng = cachedWordRanges[wi];
          var spEl = cachedActiveWordSpans[wi];
          if (!rng) continue;
          if (clamped >= rng.e) {
            if (spEl.className !== 'kar-word done') spEl.className = 'kar-word done';
            spEl.style.setProperty('--wfill', '100%');
          } else if (clamped > rng.s) {
            var wPct = Math.max(0, Math.min(100, ((clamped - rng.s) / Math.max(0.005, rng.e - rng.s)) * 100));
            if (spEl.className !== 'kar-word sweeping') spEl.className = 'kar-word sweeping';
            spEl.style.setProperty('--wfill', wPct.toFixed(2) + '%');
          } else {
            if (spEl.className !== 'kar-word') spEl.className = 'kar-word';
            spEl.style.setProperty('--wfill', '0%');
          }
        }
      } else if (!activeLine && nextLine && !stageState.rtAdPlaying) {
        var dtWait = nextLine.startSec - lyricT;
        if (introBar && introFill) {
          if (dtWait > 0 && dtWait <= 6.5) {
            introBar.classList.remove('hidden');
            introFill.style.width = Math.max(0, Math.min(100, (1 - dtWait / 6.5) * 100)).toFixed(1) + '%';
          } else {
            introBar.classList.add('hidden');
          }
        }
      } else if (introBar) {
        introBar.classList.add('hidden');
      }

      if (nextLine && stageState.prompterRows && stageState.prompterRows[nextIdx]) {
        var dtNext = nextLine.startSec - lyricT;
        stageState.prompterRows[nextIdx].classList.toggle('is-soon', dtNext > 0 && dtNext <= 2.2);
      }
    }

    // 7) Voice Levels, Energy Telemetry & Live Rings
    sampleVoiceLevels();
    var liveEnMap = ng.liveEnergy || {};
    document.querySelectorAll('[data-kar-ring]').forEach(function (ring) {
      var pid = ring.getAttribute('data-kar-ring');
      var rtcLv = rtc.remoteLevels[pid] || 0;
      var srvLv = liveEnMap[pid] ? (Number(liveEnMap[pid].level || 0) / 100) : 0;
      ring.style.setProperty('--vlvl', Math.max(rtcLv, srvLv).toFixed(3));
    });
    document.querySelectorAll('[data-kar-mic-fill]').forEach(function (f) {
      f.style.width = Math.round(rtc.localLevel * 100) + '%';
    });

    if (rtc.micEnabled && !rtc.micMuted) {
      var instantEnergy = Math.min(100, Math.round(rtc.localLevel * 115));
      if (instantEnergy >= 8) postVocalEnergyThrottled(instantEnergy);
      if (isMyTurn) {
        stageState.energySamples += 1;
        stageState.energySum += Math.min(1, rtc.localLevel * 1.45);
        stageState.energyScore = Math.min(100, Math.round((stageState.energySum / Math.max(1, stageState.energySamples)) * 100));
      }
    }

    var noteEl = document.getElementById('karMyNoteVal');
    if (noteEl) noteEl.textContent = rtc.micEnabled ? stageState.lastNote : '—';
    var scoreEl = document.getElementById('karMyEnergyScore');
    if (scoreEl) scoreEl.textContent = stageState.energyScore + '%';

    stageState.rafId = requestAnimationFrame(singingStageFrame);
  }

  function renderStageDrawerBody(snap, ng, isHost) {
    var body = document.getElementById('gmStageDrawerBody');
    if (!body) return;
    var q = ng.queue || [];
    var meId = API.me().playerId;

    if (stageDrawerTab === 'voice') {
      body.innerHTML =
        '<div style="display:flex;flex-direction:column;gap:12px">' +
          '<div class="gm-singers-row" id="karSingersDock">' + buildSingersDockHtml(snap) + '</div>' +
          '<div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap">' +
            '<button type="button" class="kar-mic-toggle' + (rtc.micEnabled && !rtc.micMuted ? ' on' : (rtc.micEnabled ? ' muted' : '')) + '" data-kar-mic-toggle="1">' +
              '<span class="kar-mic-left">' +
                '<span data-kar-mic-ico="1">' + ((rtc.micEnabled && rtc.micMuted) ? ICONS.micOff : ICONS.mic) + '</span>' +
                '<span data-kar-mic-lbl="1">' + (!rtc.micEnabled ? 'Включить микрофон' : (rtc.micMuted ? 'Микрофон на паузе' : 'В эфире')) + '</span>' +
              '</span>' +
              '<span class="kar-mic-meter"><span class="kar-mic-meter-fill" data-kar-mic-fill="1"></span></span>' +
            '</button>' +
            '<button type="button" class="gm-pill-btn' + (rtc.micEnabled && rtc.micMuted ? ' active' : '') + '" data-kar-mute-btn="1"' + (rtc.micEnabled ? '' : ' disabled') + '>' + (rtc.micMuted ? 'Вкл. голос' : 'Мьют') + '</button>' +
            '<button type="button" class="gm-pill-btn' + (rtc.reverbOn || rtc.voiceFx === 'concert' ? ' active' : '') + '" data-kar-reverb-btn="1">' + ICONS.wave + '<span>Эхо</span></button>' +
            '<button type="button" class="gm-pill-btn' + (rtc.monitorOn ? ' active' : '') + '" data-kar-monitor-btn="1">' + ICONS.headphones + '<span>Слышать себя</span></button>' +
            '<button type="button" class="gm-pill-btn' + (rtc.autoGateOn ? ' active' : '') + '" data-kar-gate-btn="1">' + (rtc.autoGateOn ? 'Авто-гейт: ВКЛ' : 'Авто-гейт') + '</button>' +
            '<button type="button" class="gm-pill-btn' + (rtc.rawMicMode ? ' active' : '') + '" data-kar-raw-mic="1" title="Отключить браузерное эхоподавление для наушников (-40 мс задержки)">' + ICONS.headphones + '<span>Наушники (0 мс)</span></button>' +
            '<button type="button" class="gm-btn-yellow" data-kar-unlock-voice="1" style="display:' + (rtc.autoplayBlocked ? 'inline-flex' : 'none') + ';height:32px;padding:0 12px;font-size:11.5px">' + ICONS.volume + '<span>Звук друзей</span></button>' +
            '<span style="font-family:var(--mono);font-size:11px;color:#8a8a96;margin-left:auto">Нота <b id="karMyNoteVal" style="color:#ffffff">' + API.esc(rtc.micEnabled ? stageState.lastNote : '—') + '</b> · Драйв <b id="karMyEnergyScore" style="color:#ffdb4d">' + stageState.energyScore + '%</b></span>' +
          '</div>' +
          buildVoiceFxHtml(false) +
        '</div>';
      bindCommonVoiceButtons(body);
      refreshVoiceUiBadges();
      return;
    }

    if (stageDrawerTab === 'server') {
      body.innerHTML =
        '<div style="display:flex;flex-direction:column;gap:14px">' +
          buildVoiceServerControlsHtml() +
          '<div style="display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap;padding-top:10px;border-top:1px solid rgba(255,255,255,0.08)">' +
            '<div class="gm-nudge-group">' +
              '<span style="font-family:var(--mono);font-size:10px;color:#8a8a96;padding:0 5px">ТЕКСТ</span>' +
              '<button type="button" class="gm-nudge-btn" data-kar-off="-0.5">-0.5</button>' +
              '<button type="button" class="gm-nudge-btn" data-kar-off="-0.2">-0.2</button>' +
              '<span class="gm-nudge-val" id="karLiveOffVal" title="Сбросить в 0.0с">' + fmtOffset(stageState.syncOffsetSec) + '</span>' +
              '<button type="button" class="gm-nudge-btn" data-kar-off="0.2">+0.2</button>' +
              '<button type="button" class="gm-nudge-btn" data-kar-off="0.5">+0.5</button>' +
            '</div>' +
            '<div style="display:flex;align-items:center;gap:14px;flex-wrap:wrap">' +
              '<label class="gm-slider-wrap"><span>Музыка</span><input type="range" class="gm-slider" id="karTrackVol" min="0" max="100" value="' + Math.round(stageState.trackVolume * 100) + '"><span id="karTrackVolVal">' + Math.round(stageState.trackVolume * 100) + '%</span></label>' +
              '<label class="gm-slider-wrap"><span>Голоса</span><input type="range" class="gm-slider" id="karVoicesVol" min="0" max="100" value="' + Math.round(stageState.voicesVolume * 100) + '"><span id="karVoicesVolVal">' + Math.round(stageState.voicesVolume * 100) + '%</span></label>' +
            '</div>' +
          '</div>' +
        '</div>';
      bindCommonVoiceButtons(body);
      refreshVoiceUiBadges();

      var syncValEl = body.querySelector('#karLiveOffVal');
      var applyOffset = function (nextOff) {
        stageState.syncOffsetSec = Number(Math.max(-10, Math.min(60, nextOff)).toFixed(1));
        if (syncValEl) syncValEl.textContent = fmtOffset(stageState.syncOffsetSec);
        if (isHost) API.act('set_config', { lyricsOffsetSec: stageState.syncOffsetSec });
      };
      body.querySelectorAll('[data-kar-off]').forEach(function (btn) {
        btn.addEventListener('click', function () {
          API.sfx.click();
          applyOffset(stageState.syncOffsetSec + Number(btn.getAttribute('data-kar-off') || 0));
        });
      });
      if (syncValEl) syncValEl.addEventListener('click', function () { API.sfx.click(); applyOffset(0); });

      var tVol = body.querySelector('#karTrackVol');
      var tVolVal = body.querySelector('#karTrackVolVal');
      if (tVol) tVol.addEventListener('input', function () {
        var v = Number(tVol.value);
        setTrackMasterVolume(v / 100);
        if (tVolVal) tVolVal.textContent = Math.round(v) + '%';
      });
      var vVol = body.querySelector('#karVoicesVol');
      var vVolVal = body.querySelector('#karVoicesVolVal');
      if (vVol) vVol.addEventListener('input', function () {
        var v = Number(vVol.value);
        setRemoteVoicesVolume(v / 100);
        if (vVolVal) vVolVal.textContent = Math.round(v) + '%';
      });
      return;
    }

    // Tab 3: Queue & Round Controls
    body.innerHTML =
      '<div style="display:flex;flex-direction:column;gap:12px">' +
        '<div style="display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap">' +
          '<span style="font-size:13px;font-weight:700;color:#ffffff">Очередь вечера (' + q.length + ')</span>' +
          '<div style="display:flex;gap:8px;flex-wrap:wrap">' +
            (isHost
              ? '<button type="button" class="gm-pill-btn" id="gmDrwRestartBtn">' + ICONS.repeat + '<span>Сначала</span></button>' +
                '<button type="button" class="gm-btn-yellow" id="gmDrwVoteBtn" style="height:34px;padding:0 14px;font-size:12px">' + ICONS.trophy + '<span>Завершить и голосовать</span></button>'
              : '<span style="font-size:12px;color:#8a8a96">Управление раундом у хоста</span>') +
          '</div>' +
        '</div>' +
        (q.length
          ? '<div class="gm-track-list" id="gmDrwQueueList">' +
              q.map(function (item, idx) {
                return buildTrackRowHtml(item, {
                  rank: idx + 1,
                  queue: q,
                  queueId: item.queueId,
                  addedByName: item.addedByName,
                  canRemove: isHost || item.addedById === meId,
                });
              }).join('') +
            '</div>'
          : '<div style="font-size:12.5px;color:#8a8a96;padding:10px 0">Очередь пуста — сверните сцену кнопкой «v» сверху, чтобы добавить следующие песни!</div>') +
      '</div>';

    if (q.length) bindTrackListInteractions(body.querySelector('#gmDrwQueueList'), q);
    var rBtn = body.querySelector('#gmDrwRestartBtn');
    if (rBtn) rBtn.addEventListener('click', function () { API.sfx.click(); API.act('sing_again', {}); });
    var vBtn = body.querySelector('#gmDrwVoteBtn');
    if (vBtn) vBtn.addEventListener('click', function () {
      API.sfx.pop();
      stopSingingLoop(true);
      API.act('stop_to_vote', {});
    });
  }

  function mountSingingStage(root, snap, ng, isHost) {
    stopCatalogPreview();
    stopWaveAnim();
    var tr = ng.track || normTrack({});
    var meta = getTrackMediaMeta(tr);
    var isRt = Boolean(tr.audioSource === 'rutube' && (meta.rutubeId || meta.rutubeMinusId));
    var isYt = Boolean(tr.audioSource === 'youtube' && (meta.youtubeId || meta.youtubeMinusId));

    stageShowVideo = false;
    stageState.activeLineRenderKey = '';
    stageState.syncOffsetSec = ng.offsetSec || 0;
    stageState.vocalMode = ng.vocalMode || 'plus';
    stageState.rtReady = false;
    stageState.rtPlaying = false;
    stageState.rtLastTime = 0;
    stageState.rtLastPerf = 0;
    stageState.rtAdPlaying = false;
    stageState.rtPendingSeekSec = 0;
    stageState.rtVideoId = isRt ? pickActiveRutubeVideoId(tr, stageState.vocalMode) : '';

    var videoLayerHtml = '';
    if (isRt && stageState.rtVideoId) {
      videoLayerHtml =
        '<div class="gm-stage-video-layer">' +
          '<iframe id="karRutubeIframe" src="https://rutube.ru/play/embed/' + encodeURIComponent(stageState.rtVideoId) + '/" allow="autoplay; encrypted-media; clipboard-write; fullscreen" allowfullscreen></iframe>' +
        '</div>' +
        '<button type="button" class="gm-video-toggle" id="karToggleVideoBtn">Видео</button>' +
        '<div class="gm-pip-hint hidden" id="karPipHint"></div>';
    } else if (isYt) {
      videoLayerHtml =
        '<div class="gm-stage-video-layer"><div id="karYtStageHost"></div></div>' +
        '<button type="button" class="gm-video-toggle" id="karToggleVideoBtn">Видео</button>' +
        '<div class="gm-pip-hint hidden" id="karPipHint"></div>';
    }

    var oldOv = document.getElementById('karStageOverlay');
    if (oldOv && oldOv.parentNode) oldOv.parentNode.removeChild(oldOv);

    var ov = document.createElement('div');
    ov.id = 'karStageOverlay';
    ov.className = 'gm-stage-overlay' + (stageMinimized ? ' minimized' : '') + (ng.isPaused ? ' is-paused' : '');
    var qCount = (ng.queue && ng.queue.length) || 0;
    var activePreset = findVoiceFxPreset(rtc.voiceFx);
    var capDotShow = rtc.micEnabled || rtc.voiceFx !== 'clean';

    ov.innerHTML =
      '<div class="kar-unlock-ov hidden" id="karUnlockOv">' +
        '<div style="color:#ffeb00">' + ICONS.volume + '</div>' +
        '<div style="font-family:var(--body),\'Manrope\',system-ui,sans-serif;font-size:18px;font-weight:800;color:#ffffff">Нажмите, чтобы включить звук сцены</div>' +
        '<button type="button" class="gm-btn-yellow" id="karUnlockAudioBtn">' + ICONS.play + '<span>Включить звук</span></button>' +
      '</div>' +

      /* Top Minimal Bar (Whisper Mode Pill Left, ONLY ONE 38x38 Borderless v Circle Right — 1:1 Ref 2!) */
      '<div class="gm-stage-top">' +
        '<div class="gm-stage-ctx" id="karStageCtxPill">' +
          '<span class="gm-stage-ctx-mode">' + API.esc(findDistModeLabel(ng.distributionMode)) + '</span>' +
          '<span class="gm-stage-ctx-sep">·</span>' +
          '<span id="karSpotlightTxt" style="white-space:nowrap;overflow:hidden;text-overflow:ellipsis">' + (ng.syncStage === 'preparing' ? 'Синхронизация…' : 'Подготовка…') + '</span>' +
          '<span class="gm-stage-fx-tag hidden" id="karStageFxTag"></span>' +
        '</div>' +
        '<div class="gm-stage-topr">' +
          '<button type="button" class="gm-stage-close" id="karStageCollapseBtn" title="Свернуть к каталогу Giga Music">' + ICONS.chevDown + '</button>' +
        '</div>' +
      '</div>' +

      /* Global Sync Pause Pill (ONLY visible when paused!) */
      '<div class="gm-pause-banner' + (ng.isPaused ? '' : ' hidden') + '" id="karPauseBanner">' +
        '<span id="karPauseText">На паузе</span>' +
        '<button type="button" class="gm-btn-yellow" id="karResumeAllBtn" style="height:28px;padding:0 12px;font-size:11.5px">' + ICONS.play + '<span>Продолжить</span></button>' +
      '</div>' +

      /* Two-Column Centered Fullscreen Stage (1:1 Ref 2!) */
      '<div class="gm-stage-body">' +
        '<div class="gm-stage-grid">' +
          /* LEFT COLUMN: Large Square Cover + Centered Title/Artist + Razor-Thin Seek Bar (Silence at Rest!) */
          '<div class="gm-stage-left">' +
            '<div class="gm-stage-cover" id="karStageCoverBox">' +
              (tr.artworkUrl
                ? '<img class="gm-stage-cover-img" id="karStageCoverImg" src="' + API.esc(tr.artworkUrl) + '" alt="" decoding="async" referrerpolicy="no-referrer">'
                : '<div class="gm-stage-cover-img gm-stage-cover-ph">' + ICONS.music + '</div>') +
              videoLayerHtml +
              '<div class="gm-prep-ov' + (ng.syncStage === 'preparing' ? '' : ' hidden') + '" id="karStagePrepOv">' +
                '<div class="gm-prep-ring"></div>' +
                '<div class="gm-prep-title" id="karStagePrepTitle">Синхронизация…</div>' +
                '<div class="gm-prep-players" id="karStagePrepPlayers"></div>' +
              '</div>' +
              '<div class="gm-countdown-ov hidden" id="karStageCountdown">3</div>' +
            '</div>' +

            '<div class="gm-stage-meta">' +
              '<div class="gm-stage-title"><span>' + API.esc(tr.title) + '</span>' + (tr.explicit ? '<span class="gm-e-badge" title="Explicit">E</span>' : '') + '</div>' +
              '<button type="button" class="gm-stage-artist" id="karStageArtistBtn">' + API.esc(tr.artist) + '</button>' +
            '</div>' +

            '<div class="gm-seek-hit" id="karProgressBar" title="Нажмите для синхронной перемотки">' +
              '<div class="gm-seek-track"><div class="gm-seek-fill" id="karStageBarFill"></div></div>' +
            '</div>' +
            '<div class="gm-stage-times">' +
              '<span id="karStageElapsed">0:00</span>' +
              '<span id="karStageTotal">' + fmtSec(ng.effectiveDurationSec || tr.durationSec) + '</span>' +
            '</div>' +

            '<div class="gm-stage-ctrl">' +
              (isHost ? '<button type="button" class="gm-st-btn" id="karRestartSongBtn" title="Сначала">' + ICONS.prev + '</button>' : '') +
              '<button type="button" class="gm-st-btn primary" id="karPauseBtn" title="Пауза / Продолжить для всех">' + (ng.isPaused ? ICONS.play : ICONS.pause) + '</button>' +
              (isHost && qCount > 0 ? '<button type="button" class="gm-st-btn" id="karNextQueueBtn" title="Следующий из очереди">' + ICONS.next + '</button>' : '') +
              '<div class="gm-vocal-mini">' +
                VOCAL_MODES.map(function (m) {
                  return '<button type="button" class="' + (stageState.vocalMode === m.id ? 'active' : '') + '" data-kar-live-vocal="' + m.id + '">' + m.shortLabel + '</button>';
                }).join('') +
              '</div>' +
              (isHost ? '<button type="button" class="gm-st-btn" id="karFinishSingingBtn" title="Завершить и перейти к голосованию">' + ICONS.trophy + '</button>' : '') +
            '</div>' +
          '</div>' +

          /* RIGHT COLUMN: Hero Multi-Line Synced Lyrics */
          '<div class="gm-prompter" id="karPrompter">' +
            '<div class="gm-intro-bar hidden" id="karIntroBar"><div class="gm-intro-bar-fill" id="karIntroBarFill"></div></div>' +
            '<div class="gm-prompter-rail" id="karPrompterRail">' +
              buildPrompterRailHtml(snap, ng, API.me().playerId) +
            '</div>' +
          '</div>' +
        '</div>' +
      '</div>' +

      /* Frosted 3-Tab Party & Studio Drawer anchored above compact capsule */
      '<div class="gm-stage-drawer' + (stageDrawerOpen ? '' : ' hidden') + '" id="gmStageDrawer">' +
        '<div style="display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap">' +
          '<div class="gm-subtabs">' +
            '<button type="button" class="gm-subtab' + (stageDrawerTab === 'voice' ? ' active' : '') + '" data-gm-dtab="voice">Голос и FX</button>' +
            '<button type="button" class="gm-subtab' + (stageDrawerTab === 'server' ? ' active' : '') + '" data-gm-dtab="server">Сервер и Синхрон</button>' +
            '<button type="button" class="gm-subtab' + (stageDrawerTab === 'queue' ? ' active' : '') + '" data-gm-dtab="queue">Очередь и Раунд</button>' +
          '</div>' +
          '<div style="display:flex;align-items:center;gap:6px">' +
            '<button type="button" class="gm-pill-btn" id="gmDrawerChatBtn" style="padding:5px 10px;font-size:11.5px">' + ICONS.chat + '<span>Чат комнаты</span></button>' +
            '<button type="button" class="gm-ico-btn" id="gmStageDrawerClose" title="Закрыть">' + ICONS.chevDown + '</button>' +
          '</div>' +
        '</div>' +
        '<div id="gmStageDrawerBody"></div>' +
      '</div>' +

      /* Compact Bottom-Center ^ [users] Capsule (1:1 Ref 2! Unfolds Quick Mic/FX/Route on hover or open) */
      '<div class="gm-capsule' + (stageDrawerOpen ? ' open' : '') + '" id="gmStageCapsule">' +
        '<button type="button" class="gm-cap-main" id="gmStageCapsuleToggle" title="Панель голоса, FX и очереди">' +
          ICONS.chevUp + ICONS.users +
          '<span class="gm-cap-dot' + (capDotShow ? '' : ' hidden') + (rtc.micEnabled && rtc.micMuted ? ' muted' : (!rtc.micMuted && rtc.voiceFx !== 'clean' ? ' fx' : '')) + '" data-kar-cap-dot="1"></span>' +
        '</button>' +
        '<div class="gm-cap-extra">' +
          '<span class="gm-cap-div"></span>' +
          '<button type="button" class="gm-cap-btn' + (rtc.micEnabled && !rtc.micMuted ? ' on' : (rtc.micEnabled ? ' muted' : '')) + '" data-kar-mic-toggle="1" title="Микрофон">' +
            '<span data-kar-mic-ico="1">' + ((rtc.micEnabled && rtc.micMuted) ? ICONS.micOff : ICONS.mic) + '</span>' +
          '</button>' +
          '<button type="button" class="gm-cap-btn" id="gmCapFxBtn" title="Голосовые эффекты">' +
            '<span data-kar-fx-cur="1">' + API.esc(rtc.rouletteActive ? ('AUTO: ' + activePreset.label) : activePreset.label) + '</span>' +
          '</button>' +
          '<button type="button" class="gm-cap-btn" id="gmCapSrvBtn" title="Сервер голоса и пинг">' +
            '<span class="kar-srv-dot" data-kar-srv-dot="1"></span>' +
            '<span data-kar-voice-status="1">' + API.esc(computeVoiceStatusText()) + '</span>' +
          '</button>' +
        '</div>' +
      '</div>';

    document.body.appendChild(ov);
    syncBodyStageOpenClass(!stageMinimized);
    applyStageAmbientColor(tr);
    bindCommonVoiceButtons(ov);
    renderStageDrawerBody(snap, ng, isHost);
    refreshVoiceUiBadges();

    // Resilient Stage Cover Fallback (retry without referrerpolicy, then sleek placeholder — never an empty dark square!)
    var covImg = ov.querySelector('#karStageCoverImg');
    if (covImg && tr.artworkUrl) {
      covImg.addEventListener('error', function () {
        if (!covImg.getAttribute('data-retried')) {
          covImg.setAttribute('data-retried', '1');
          covImg.removeAttribute('referrerpolicy');
          covImg.src = tr.artworkUrl;
        } else if (covImg.parentNode) {
          var ph = document.createElement('div');
          ph.className = 'gm-stage-cover-img gm-stage-cover-ph';
          ph.innerHTML = ICONS.music;
          covImg.parentNode.replaceChild(ph, covImg);
        }
      });
    }

    // Wire stage controls
    var colBtn = ov.querySelector('#karStageCollapseBtn');
    if (colBtn) colBtn.addEventListener('click', function () { API.sfx.click(); setStageMinimized(true); });
    var drwChatBtn = ov.querySelector('#gmDrawerChatBtn');
    if (drwChatBtn) drwChatBtn.addEventListener('click', function () { API.sfx.click(); API.toggleDrawer(); });
    var artBtn = ov.querySelector('#karStageArtistBtn');
    if (artBtn) artBtn.addEventListener('click', function () {
      openArtistDrilldown(tr.artist, '', tr.artworkUrl || '');
    });
    var vTog = ov.querySelector('#karToggleVideoBtn');
    if (vTog) vTog.addEventListener('click', function () {
      stageShowVideo = !stageShowVideo;
      syncStageCoverVideoDom(false);
    });

    var pauseBtn = ov.querySelector('#karPauseBtn');
    if (pauseBtn) pauseBtn.addEventListener('click', function () { API.sfx.click(); toggleGlobalPause(); });
    var resAll = ov.querySelector('#karResumeAllBtn');
    if (resAll) resAll.addEventListener('click', function () { API.sfx.click(); API.act('resume_track', {}); });
    var rSong = ov.querySelector('#karRestartSongBtn');
    if (rSong) rSong.addEventListener('click', function () { API.sfx.click(); API.act('sing_again', {}); });
    var finBtn = ov.querySelector('#karFinishSingingBtn');
    if (finBtn) finBtn.addEventListener('click', function () {
      API.sfx.pop();
      stopSingingLoop(true);
      API.act('stop_to_vote', {});
    });
    var nxtQ = ov.querySelector('#karNextQueueBtn');
    if (nxtQ) nxtQ.addEventListener('click', function () {
      var curS = API.getSnap();
      var curQ = (curS && curS.game && curS.game.queue) || [];
      if (curQ[0]) loadAndSingTrack(curQ[0], curQ[0].queueId, false);
    });

    // Clickable razor-thin progress bar -> Global sync seek!
    var progBar = ov.querySelector('#karProgressBar');
    if (progBar) {
      progBar.addEventListener('click', function (ev) {
        var rect = progBar.getBoundingClientRect();
        if (!rect || rect.width <= 0) return;
        var ratio = Math.max(0, Math.min(1, (ev.clientX - rect.left) / rect.width));
        API.sfx.click();
        API.act('seek_track', { positionSec: Number((ratio * Math.max(1, stageState.durationSec)).toFixed(2)) });
      });
    }

    // Delegated click-to-seek on ANY lyric line!
    var railEl = ov.querySelector('#karPrompterRail');
    if (railEl) {
      railEl.addEventListener('click', function (ev) {
        var row = ev.target && ev.target.closest ? ev.target.closest('.gm-lrow') : null;
        if (!row) return;
        var idx = parseInt(row.getAttribute('data-line-idx') || '-1', 10);
        var curS = API.getSnap();
        var curNg = curS && curS.game ? normGame(curS.game) : ng;
        var lns = (curNg.track && curNg.track.lines) || [];
        if (idx >= 0 && idx < lns.length) {
          var targetPos = Math.max(0, Number((lns[idx].startSec - stageState.syncOffsetSec).toFixed(2)));
          API.sfx.click();
          API.act('seek_track', { positionSec: targetPos });
        }
      });
    }

    // Vocal mode pills (Плюс / Бэки / Минус)
    ov.querySelectorAll('[data-kar-live-vocal]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var vm = btn.getAttribute('data-kar-live-vocal') || 'plus';
        applyVocalModeDsp(vm, false);
        API.sfx.click();
        ov.querySelectorAll('[data-kar-live-vocal]').forEach(function (b) {
          b.classList.toggle('active', b.getAttribute('data-kar-live-vocal') === vm);
        });
        var curS = API.getSnap();
        var curNg = curS && curS.game ? normGame(curS.game) : ng;
        if (curNg.track && curNg.track.audioSource === 'rutube') syncStageRutubeVocalMode(curNg, true);
        else if (curNg.track && curNg.track.audioSource === 'youtube') syncStageYoutubeVocalMode(curNg, true);
        else API.toast('Дорожка: ' + (vm === 'minus' ? 'Минус (DSP)' : (vm === 'backing' ? 'С бэками' : 'Оригинал')));
        if (isHost) API.act('set_config', { vocalMode: vm });
      });
    });

    // Capsule & Drawer tabs
    var toggleDrawer = function (forceOpen, tabId) {
      if (tabId) stageDrawerTab = tabId;
      stageDrawerOpen = forceOpen !== undefined ? forceOpen : !stageDrawerOpen;
      var drw = ov.querySelector('#gmStageDrawer');
      var cap = ov.querySelector('#gmStageCapsule');
      if (drw) drw.classList.toggle('hidden', !stageDrawerOpen);
      if (cap) cap.classList.toggle('open', stageDrawerOpen);
      ov.classList.toggle('drawer-open', stageDrawerOpen);
      ov.querySelectorAll('[data-gm-dtab]').forEach(function (b) {
        b.classList.toggle('active', b.getAttribute('data-gm-dtab') === stageDrawerTab);
      });
      if (stageDrawerOpen) {
        var curS = API.getSnap();
        var curNg = curS && curS.game ? normGame(curS.game) : ng;
        renderStageDrawerBody(curS || snap, curNg, Boolean(curS && curS.hostId === API.me().playerId));
      }
    };
    var capTog = ov.querySelector('#gmStageCapsuleToggle');
    if (capTog) capTog.addEventListener('click', function () { API.sfx.click(); toggleDrawer(); });
    var drwClose = ov.querySelector('#gmStageDrawerClose');
    if (drwClose) drwClose.addEventListener('click', function () { API.sfx.click(); toggleDrawer(false); });
    var capFx = ov.querySelector('#gmCapFxBtn');
    if (capFx) capFx.addEventListener('click', function () { API.sfx.click(); toggleDrawer(true, 'voice'); });
    var capSrv = ov.querySelector('#gmCapSrvBtn');
    if (capSrv) capSrv.addEventListener('click', function () { API.sfx.click(); toggleDrawer(true, 'server'); });
    ov.querySelectorAll('[data-gm-dtab]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        API.sfx.click();
        toggleDrawer(true, btn.getAttribute('data-gm-dtab') || 'voice');
      });
    });

    var unlockBtn = ov.querySelector('#karUnlockAudioBtn');
    if (unlockBtn) {
      unlockBtn.addEventListener('click', function () {
        var ctx = getAudioCtx();
        if (ctx) ctx.resume().catch(function () {});
        resumeAllRemoteVoices();
        var cur = API.getSnap();
        startSingingMedia(cur && cur.game ? normGame(cur.game) : ng, true);
      });
    }

    stageState.prompterRailSig = computePrompterRailSig(snap, ng);
    stageState.prompterFocusIdx = -1;
    stageState.lastIntroSec = -1;
    indexPrompterRows();
    requestAnimationFrame(function () {
      var mountLines = (tr && tr.lines) || [];
      if (stageState.activeLineIdx >= 0) repositionPrompterRail(true);
      else syncPrompterRailState(-1, mountLines.length ? 0 : -1, mountLines, true);
    });

    stageState.seq = ng.playbackSeq;
    stageState.trackId = tr.id;
    startSingingMedia(ng, false);
  }

  // ── 16. VOTING & RESULTS PODIUM (GIGA MUSIC #000000 + #ffeb00) ──
  function timerPillHtml(endsAtMs) {
    if (!endsAtMs) return '';
    return '<span class="p-timer" style="background:rgba(255,235,0,0.14);border-color:rgba(255,235,0,0.45);color:#ffeb00" data-countdown-ms="' + endsAtMs + '">' + API.fmtTimer(API.timeLeftSec(endsAtMs)) + '</span>';
  }

  function buildCandidateList(snap, ng, meId) {
    if (ng.voteCandidates && ng.voteCandidates.length) return ng.voteCandidates;
    var lines = (ng.track && ng.track.lines) || [];
    var players = snap.players || [];
    return players.map(function (p) {
      var cnt = 0;
      for (var i = 0; i < lines.length; i++) {
        if (lines[i].singerId === p.playerId || lines[i].singerId === 'ALL') cnt += 1;
      }
      var energy = (p.playerId === meId ? stageState.energyScore : (68 + ((p.name.length * 11) % 28)));
      return {
        playerId: p.playerId,
        name: p.name,
        avatar: p.avatar,
        color: p.color,
        linesCount: cnt,
        energy: energy,
        canPick: players.length <= 1 || p.playerId !== meId,
      };
    });
  }

  function renderVoting(vp, snap, ng, isHost) {
    var meId = API.me().playerId;
    var candidates = buildCandidateList(snap, ng, meId);
    var votedCount = (ng.votedPlayerIds || []).length;
    var totalPlayers = (snap.players || []).length;

    vp.innerHTML =
      '<div class="gm-panel">' +
        '<div class="gm-page-head" style="margin-bottom:14px">' +
          '<div>' +
            '<div style="font-family:var(--mono);font-size:11px;text-transform:uppercase;letter-spacing:0.12em;color:#ffdb4d">Голосование · Раунд ' + ng.roundNumber + '</div>' +
            '<h1 class="gm-page-title" style="margin-top:4px">Звезда выступления</h1>' +
            '<div class="gm-page-sub">Проголосовали: <b style="color:#ffffff">' + votedCount + ' / ' + totalPlayers + '</b> · Выберите лучшего вокалиста</div>' +
          '</div>' +
          '<div style="display:flex;align-items:center;gap:10px;flex-wrap:wrap">' +
            timerPillHtml(ng.phaseEndsAtMs) +
          '</div>' +
        '</div>' +

        '<div class="gm-star-grid">' +
          candidates.map(function (c) {
            var picked = ng.myVote === c.playerId;
            var canPick = c.canPick !== undefined ? c.canPick : (totalPlayers <= 1 || c.playerId !== meId);
            var rawEn = c.peakEnergy || c.avgEnergy || c.energy || c.energyScore || 0;
            var energyPct = Math.max(10, Math.min(100, Math.round(Number(rawEn) || 45)));
            var linesNum = Number(c.assignedLines != null ? c.assignedLines : (c.linesCount || c.linesSung || 0));
            var init = String(c.name || 'G').trim().slice(0, 1).toUpperCase() || 'G';
            return '<button type="button" class="gm-star-card' + (canPick ? ' clickable' : '') + (picked ? ' picked' : '') + '" data-kar-vote="' + API.esc(c.playerId) + '"' + (canPick ? '' : ' disabled') + '>' +
              '<div class="gm-card-h">' +
                '<span class="kar-av-ring" style="background:' + API.esc(c.color || '#ffdb4d') + ';width:40px;height:40px;font-size:16px">' + API.esc(init) + '</span>' +
                '<span style="color:' + (picked ? '#ffdb4d' : '#5c5c68') + '">' + (picked ? ICONS.starFill : ICONS.star) + '</span>' +
              '</div>' +
              '<div style="font-family:var(--body),\'Manrope\',system-ui,sans-serif;font-size:15px;font-weight:800;color:#ffffff">' + API.esc(c.name) + '</div>' +
              '<div style="font-family:var(--mono);font-size:11px;color:#8a8a96">Строк: ' + linesNum + ' · Пик: ' + energyPct + '%' + (c.vocalPoints ? (' · +' + Number(c.vocalPoints)) : '') + '</div>' +
              '<div class="gm-energy-track"><div class="gm-energy-fill" style="width:' + energyPct + '%"></div></div>' +
              '<div style="font-size:12px;font-weight:700;color:' + (picked ? '#ffdb4d' : '#a0a0ae') + '">' +
                (picked ? 'Голос отдан' : (canPick ? 'Отдать голос' : 'Ваше выступление')) +
              '</div>' +
            '</button>';
          }).join('') +
        '</div>' +

        '<div style="display:flex;justify-content:center;margin-top:22px">' +
          (isHost
            ? '<button type="button" class="gm-btn-yellow" id="karFinishVoteBtn">' + ICONS.trophy + '<span>Подвести итоги</span></button>'
            : '<span style="font-family:var(--mono);font-size:11.5px;color:#8a8a96">Итоги появятся, когда все проголосуют</span>') +
        '</div>' +
      '</div>';

    vp.querySelectorAll('[data-kar-vote]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        playApplauseSfx();
        API.act('cast_vote', { targetPlayerId: btn.getAttribute('data-kar-vote') });
      });
    });
    var fBtn = vp.querySelector('#karFinishVoteBtn');
    if (fBtn) fBtn.addEventListener('click', function () { playApplauseSfx(); API.act('finish_voting', {}); });
  }

  function renderResults(vp, snap, ng, isHost) {
    var results = ng.roundResults || [];
    var board = ng.leaderboard || [];
    var tr = ng.track;
    var q = ng.queue || [];
    var winners = results.filter(function (r) { return r.isStarWinner || r.isWinner || r.isStar || r.rank === 1; });
    if (!winners.length && results.length) winners = [results[0]];

    var podiumList = (board.length ? board : results).slice(0, 3);
    var podiumOrdered = podiumList.length >= 2 ? [podiumList[1], podiumList[0], podiumList[2]].filter(Boolean) : podiumList;

    vp.innerHTML =
      '<div class="gm-panel" style="display:flex;flex-direction:column;gap:20px">' +
        '<div style="text-align:center;display:flex;flex-direction:column;align-items:center;gap:6px">' +
          '<div style="font-family:var(--mono);font-size:11px;text-transform:uppercase;letter-spacing:0.12em;color:#ffdb4d">Итоги раунда ' + ng.roundNumber + '</div>' +
          '<h1 class="gm-page-title">Подиум Giga Music</h1>' +
          (winners.length
            ? '<div class="gm-page-sub">Звезда за <span style="color:#ffffff">«' + API.esc(tr ? tr.title : 'трек') + '»</span> — <b style="color:#ffdb4d">' +
                API.esc(winners.map(function (w) { return w.name; }).join(', ')) +
              '</b></div>'
            : '<div class="gm-page-sub">Выступление завершено — аплодисменты всем!</div>') +
        '</div>' +

        (podiumOrdered.length
          ? '<div class="gm-podium">' +
              podiumOrdered.map(function (p, idx) {
                var rank = Number(p.rank || (podiumList.indexOf(p) + 1) || (idx + 1));
                var rCls = 'r' + Math.min(3, Math.max(1, rank));
                var matchedRes = null;
                for (var ri = 0; ri < results.length; ri++) {
                  if (results[ri].playerId === p.playerId) { matchedRes = results[ri]; break; }
                }
                var en = Math.max(15, Math.min(100, Number((matchedRes && (matchedRes.peakEnergy || matchedRes.avgEnergy)) || p.peakEnergy || (92 - rank * 6))));
                var init = String(p.name || 'G').trim().slice(0, 1).toUpperCase() || 'G';
                return '<div class="gm-pod ' + rCls + '">' +
                  '<div style="font-family:var(--mono);font-size:11px;font-weight:800;color:' + (rank === 1 ? '#ffdb4d' : '#8a8a96') + '">#' + rank + ' МЕСТО</div>' +
                  '<div style="display:grid;place-items:center;margin:10px 0 8px">' +
                    '<span class="kar-av-ring" style="background:' + API.esc(p.color || '#ffdb4d') + ';width:46px;height:46px;font-size:18px">' + API.esc(init) + '</span>' +
                  '</div>' +
                  '<div style="font-family:var(--body),\'Manrope\',system-ui,sans-serif;font-size:15px;font-weight:800;color:#ffffff">' + API.esc(p.name) + '</div>' +
                  '<div style="font-family:var(--mono);font-size:20px;font-weight:800;color:#ffdb4d;margin-top:4px">' + Number(p.score != null ? p.score : (p.pointsEarned || 0)) + ' очк.</div>' +
                  '<div style="font-family:var(--mono);font-size:11px;color:#8a8a96;margin-top:4px">Звёзд: ' + Number(p.stars || 0) + ' · Драйв ' + en + '%</div>' +
                  '<div class="gm-energy-track" style="margin-top:8px"><div class="gm-energy-fill" style="width:' + en + '%"></div></div>' +
                '</div>';
              }).join('') +
            '</div>'
          : '') +

        (results.length
          ? '<div class="gm-star-grid" style="margin-top:0">' +
              results.map(function (r) {
                var isWin = Boolean(r.isStarWinner || r.isWinner || r.isStar || r.rank === 1);
                var en = Math.max(12, Math.min(100, Number(r.peakEnergy || r.avgEnergy || 72)));
                var cleanAward = stripLeadingSymbols(r.award || (isWin ? 'Звезда Караоке' : 'Вокалист'));
                var init = String(r.name || 'G').trim().slice(0, 1).toUpperCase() || 'G';
                return '<div class="gm-star-card' + (isWin ? ' winner' : '') + '">' +
                  '<div class="gm-card-h">' +
                    '<span class="kar-av-ring" style="background:' + API.esc(r.color || '#ffdb4d') + ';width:34px;height:34px;font-size:14px">' + API.esc(init) + '</span>' +
                    '<span class="gm-tag lrc">' + API.esc(cleanAward) + '</span>' +
                  '</div>' +
                  '<div style="font-family:var(--body),\'Manrope\',system-ui,sans-serif;font-size:14px;font-weight:800;color:#ffffff">' + API.esc(r.name) + '</div>' +
                  '<div class="gm-energy-track"><div class="gm-energy-fill" style="width:' + en + '%"></div></div>' +
                  '<div class="gm-card-h" style="font-family:var(--mono);font-size:11px;color:#8a8a96">' +
                    '<span>Голосов: ' + Number(r.votes || 0) + ' · ' + en + '%</span>' +
                    '<span style="color:#34d399;font-weight:800">+' + Number(r.pointsEarned || 0) + '</span>' +
                  '</div>' +
                '</div>';
              }).join('') +
            '</div>'
          : '') +

        '<div style="display:flex;align-items:center;justify-content:center;gap:10px;flex-wrap:wrap;padding-top:12px;border-top:1px solid rgba(255,255,255,0.08)">' +
          (isHost && q.length
            ? '<button type="button" class="gm-btn-yellow" id="karNextQueuedResBtn">' + ICONS.next + '<span>Следующий из очереди: ' + API.esc(q[0].title) + '</span></button>'
            : '') +
          (isHost
            ? '<button type="button" class="gm-btn-yellow" id="karSingAgainBtn">' + ICONS.waveNav + '<span>В Giga Music</span></button>' +
              '<button type="button" class="gm-btn-ghost" id="karEncoreBtn">' + ICONS.repeat + '<span>На бис</span></button>'
            : '<span style="font-family:var(--mono);font-size:11.5px;color:#8a8a96">Ожидаем следующий трек от хоста</span>') +
          '<button type="button" class="gm-btn-ghost" id="karApplauseBtn">' + ICONS.starFill + '<span>Аплодисменты</span></button>' +
        '</div>' +
      '</div>';

    var nqBtn = vp.querySelector('#karNextQueuedResBtn');
    if (nqBtn && q[0]) nqBtn.addEventListener('click', function () { loadAndSingTrack(q[0], q[0].queueId, false); });
    var againBtn = vp.querySelector('#karSingAgainBtn');
    if (againBtn) againBtn.addEventListener('click', function () { API.sfx.day(); API.act('back_to_lobby', {}); });
    var encoreBtn = vp.querySelector('#karEncoreBtn');
    if (encoreBtn) encoreBtn.addEventListener('click', function () { stageMinimized = false; API.sfx.reveal(); API.act('sing_again', {}); });
    var appBtn = vp.querySelector('#karApplauseBtn');
    if (appBtn) appBtn.addEventListener('click', function () { playApplauseSfx(); });
  }

  // ── 17. Keyboard Shortcuts (Space = Global Pause/Resume, M = Mic Mute, Esc = Minimize/Close Drawer) ──
  document.addEventListener('keydown', function (e) {
    if (e.ctrlKey || e.altKey || e.metaKey) return;
    var snap = API.getSnap();
    if (!snap || snap.gameId !== 'karaoke' || !snap.game) return;
    var ae = document.activeElement;
    var tag = ae && ae.tagName;
    if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || (ae && ae.isContentEditable)) return;

    if (snap.game.phase === 'singing') {
      if (e.key === 'Escape') {
        if (stageDrawerOpen) {
          stageDrawerOpen = false;
          var drw = document.getElementById('gmStageDrawer');
          var cap = document.getElementById('gmStageCapsule');
          var ovEsc = document.getElementById('karStageOverlay');
          if (drw) drw.classList.add('hidden');
          if (cap) cap.classList.remove('open');
          if (ovEsc) ovEsc.classList.remove('drawer-open');
        } else if (!stageMinimized) {
          setStageMinimized(true);
        }
        return;
      }
      if ((e.code === 'Space' || e.key === ' ') && tag !== 'BUTTON' && tag !== 'A') {
        e.preventDefault();
        API.sfx.click();
        toggleGlobalPause();
        return;
      }
    }
    if ((e.key === 'm' || e.key === 'M' || e.key === 'ь' || e.key === 'Ь') && rtc.micEnabled) {
      e.preventDefault();
      rtc.micMuted = !rtc.micMuted;
      updateMicRoutingGains();
      evaluateVoiceRelayNeed();
      API.sfx.click();
      refreshVoiceUiBadges();
    }
  });

  // ── 18. Main Lifecycle Dispatcher (Zero-Reset Shell + Persistent Fullscreen Stage!) ──
  function renderKaraoke(root, snap) {
    if (!snap || !snap.game) return;
    if (snap.serverNowMs && rtc.serverRttMs === null) {
      serverClockOffsetMs = snap.serverNowMs - Date.now();
    }
    if (!clockCalibStarted) {
      clockCalibStarted = true;
      calibrateServerClock();
      clockCalibTimer = setInterval(calibrateServerClock, 20000);
    }
    ensureRtcSignalingConnected();

    var ng = normGame(snap.game);
    var me = API.me();
    var isHost = snap.hostId === me.playerId;

    // Ensure Giga Music persistent shell is mounted ONCE
    if (!root.querySelector('#gmAppShell')) {
      mountGigaShell(root, snap, ng, isHost);
    }
    syncSidebarProfileDom(snap);

    // Phase transitions
    if (ng.phase !== lastPhase) {
      if (lastPhase === 'singing') {
        stopSingingLoop(true);
        stageMinimized = false;
        syncBodyStageOpenClass(false);
      }
      if (ng.phase === 'singing') {
        stopCatalogPreview();
        stopTrackAudio();
        stageMinimized = false;
        API.sfx.reveal();
      } else if (ng.phase === 'voting') {
        API.sfx.pop();
      } else if (ng.phase === 'results') {
        playApplauseSfx();
      }
      lastPhase = ng.phase;
      mountedPhaseKey = '';
      lastSig = '';
      renderActiveNavPane();
      renderMiniPlayer(snap, ng, isHost);
    }

    // SINGING PHASE: Keep #gmAppShell mounted underneath + mount/patch #karStageOverlay cleanly!
    if (ng.phase === 'singing') {
      var sKey = 'sing:' + ng.roundNumber + ':' + (ng.track ? (ng.track.id + ':' + ng.track.audioSource) : '') + ':' + (isHost ? 1 : 0);
      var qBadgeS = document.getElementById('gmQueueBadge');
      var qLenS = (ng.queue && ng.queue.length) || 0;
      if (qBadgeS) { qBadgeS.textContent = String(qLenS); qBadgeS.classList.toggle('hidden', qLenS === 0); }
      var capCnt = document.getElementById('gmCapCount');
      if (capCnt) capCnt.textContent = String((snap.players && snap.players.length) || 1);

      if (mountedPhaseKey === sKey && document.getElementById('karStageOverlay')) {
        if (ng.vocalMode !== stageState.vocalMode) {
          applyVocalModeDsp(ng.vocalMode, false);
          document.querySelectorAll('[data-kar-live-vocal]').forEach(function (b) {
            b.classList.toggle('active', b.getAttribute('data-kar-live-vocal') === ng.vocalMode);
          });
          if (ng.track && ng.track.audioSource === 'rutube') syncStageRutubeVocalMode(ng, false);
          else if (ng.track && ng.track.audioSource === 'youtube') syncStageYoutubeVocalMode(ng, false);
        }
        if (Math.abs((ng.offsetSec || 0) - stageState.syncOffsetSec) > 0.05) {
          stageState.syncOffsetSec = ng.offsetSec || 0;
          var oEl = document.getElementById('karLiveOffVal');
          if (oEl) oEl.textContent = fmtOffset(stageState.syncOffsetSec);
        }
        if (ng.playbackSeq !== stageState.seq) {
          stageState.seq = ng.playbackSeq;
          stageState.suppressSyncUntilMs = Date.now() + 900;
          if (dsp.audioEl) {
            try { dsp.audioEl.pause(); dsp.audioEl.playbackRate = 1.0; } catch (e) {}
          }
          if (stageState.rtReady) sendRutubeCmd('player:pause', {});
          if (stageState.ytPlayer && stageState.ytReady) {
            try { stageState.ytPlayer.pauseVideo(); } catch (e) {}
          }
          stageState.rtPrebufferDone = false;
          startSingingMedia(ng, false);
        } else if (ng.syncRev !== stageState.appliedSyncRev || Boolean(ng.isPaused) !== stageState.globalPaused) {
          applyGlobalPlaybackSync(ng);
          refreshVoiceUiBadges();
        } else {
          updatePrepBarrierOverlayDom(snap, ng);
          refreshVoiceUiBadges();
        }
        var dockEl = document.getElementById('karSingersDock');
        if (dockEl && dockEl.querySelectorAll('[data-kar-singer]').length !== (snap.players || []).length) {
          dockEl.innerHTML = buildSingersDockHtml(snap);
        }
        if (stageDrawerOpen && stageDrawerTab === 'queue') {
          var qSig = (ng.queue || []).map(function (qi) { return qi.queueId; }).join(',');
          if (qSig !== lastSig) {
            lastSig = qSig;
            renderStageDrawerBody(snap, ng, isHost);
          }
        }
        return;
      }
      mountedPhaseKey = sKey;
      mountSingingStage(root, snap, ng, isHost);
      renderMiniPlayer(snap, ng, isHost);
      return;
    }

    // LOBBY / VOTING / RESULTS: deduplicate by relevant state signature (excludes snap.chat!)
    var stateSig = JSON.stringify({
      p: ng.phase,
      h: isHost,
      me: me.playerId,
      r: ng.roundNumber,
      as: ng.assignmentSeed,
      dm: ng.distributionMode,
      vm: ng.vocalMode,
      ex: ng.expressMode,
      off: ng.offsetSec,
      tr: ng.track ? (ng.track.id + ':' + ng.track.audioSource + ':' + ng.track.lines.length) : '',
      q: (ng.queue || []).map(function (qi) { return qi.queueId; }),
      mv: ng.myVote,
      vp: ng.votedPlayerIds,
      rr: ng.roundResults,
      lb: ng.leaderboard,
      pl: (snap.players || []).map(function (p) { return p.playerId + ':' + p.name; }),
    });
    if (stateSig === lastSig) return;
    lastSig = stateSig;
    patchGigaShellInPlace(snap, ng, isHost);
  }

  if (typeof API.onCustomEvent === 'function') {
    API.onCustomEvent('karaoke_energy', function (ev) {
      if (!ev || !ev.playerId || ev.playerId === API.me().playerId) return;
      var lv = Math.max(0, Math.min(1, Number(ev.energy || 0) / 100));
      rtc.remoteLevels[ev.playerId] = Math.max(rtc.remoteLevels[ev.playerId] || 0, lv);
    });
  }

  API.registerRenderer('karaoke', {
    render: renderKaraoke,
    onTick: function () {
      if (document.body && document.body.getAttribute('data-game') !== 'karaoke') {
        syncBodyStageOpenClass(false);
        stopCatalogPreview();
        stopWaveAnim();
        if (stageState.playing) {
          stopSingingLoop(true);
        } else {
          var staleOv = document.getElementById('karStageOverlay');
          if (staleOv && staleOv.parentNode) staleOv.parentNode.removeChild(staleOv);
        }
        return;
      }
      if (rtc.micEnabled) {
        sampleVoiceLevels();
        document.querySelectorAll('[data-kar-mic-fill]').forEach(function (f) {
          f.style.width = Math.round(rtc.localLevel * 100) + '%';
        });
      }
    },
  });
})();
`;
