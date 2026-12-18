/**
 * Клиентский скрипт для вирусной голосовой игры «🎬 Студия Дубляжа» (`dub`, `/games/dub`).
 * - Поиск реальных видеоклипов в интернете (Internet Archive + Wikimedia Commons)
 * - Вставка YouTube / Shorts / MP4 ссылок и Drag & Drop своего видео
 * - 10 встроенных сцен с 60 FPS анимированным киносценическим Canvas-рендерером
 * - Реальная запись микрофона (MediaRecorder + live Canvas VU-метр)
 * - 5 WebAudio-фильтров голоса без рассинхрона + 6 синтезированных SFX-кнопок саундборда
 * - Фолбэк без микрофона (редактор реплик + Web Speech TTS)
 * - Синхронная премьера со сведением всех голосов, SFX, субтитрами и премией «Оскар»
 *
 * Vanilla ES2020, без внешних зависимостей, `lastSig`-защита от сброса UI/записи при чате.
 */

export const DUB_CLIENT_SCRIPT = String.raw`(function () {
  var API = window.PARTY_API;
  if (!API) return;

  // ── 1. Inject Bespoke «● ON AIR» Warm Cinema-Booth Graphite CSS ──
  API.injectStyle('dubExtraCss',
    '.dub-studio-head{display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap;' +
    'padding:9px 14px;border-radius:14px;background:linear-gradient(135deg,#241419 0%,#161114 68%,#1e1518 100%);' +
    'border:1.5px solid rgba(239,68,68,0.48);box-shadow:0 12px 30px rgba(0,0,0,0.52),inset 0 1px 0 rgba(245,158,11,0.18)}' +
    '.dub-booth-wrap{display:flex;flex-direction:column;gap:8px}' +
    '.dub-ico{width:15px;height:15px;flex-shrink:0;display:inline-block;vertical-align:-2px}' +
    '.dub-ico-sm{width:13px;height:13px;flex-shrink:0;display:inline-block;vertical-align:-2px}' +
    '.dub-ico-xs{width:12px;height:12px;flex-shrink:0;display:inline-block;vertical-align:-1px}' +
    '.dub-ico-lg{width:18px;height:18px;flex-shrink:0;display:inline-block;vertical-align:-3px}' +
    '.dub-ico-xl{width:34px;height:34px;flex-shrink:0;display:inline-block}' +
    '.dub-role-dot{width:7px;height:7px;border-radius:50%;display:inline-block;flex-shrink:0}' +
    '.dub-role-num{display:inline-flex;align-items:center;gap:5px;font-family:var(--mono);font-size:10px;font-weight:800;letter-spacing:0.1em;text-transform:uppercase}' +
    '.dub-scene-idx{display:inline-flex;align-items:center;gap:6px;font-family:var(--mono);font-size:10px;font-weight:800;letter-spacing:0.1em;text-transform:uppercase;color:#fbbf24}' +
    '.dub-actor-monogram{width:34px;height:34px;border-radius:9px;display:grid;place-items:center;font-family:var(--display);font-size:14px;font-weight:800;color:#0b080a;border:1.5px solid rgba(255,246,232,0.45);flex-shrink:0}' +
    '.dub-spin{display:inline-block;width:13px;height:13px;border:2px solid rgba(255,255,255,0.28);border-top-color:currentColor;border-radius:50%;animation:dubSpin 0.72s linear infinite;flex-shrink:0}' +
    '@keyframes dubSpin{to{transform:rotate(360deg)}}' +
    '.dub-onair-pill{display:inline-flex;align-items:center;gap:8px;padding:6px 13px;border-radius:999px;' +
    'background:rgba(239,68,68,0.18);border:1.5px solid #ef4444;color:#fecaca;font-family:var(--mono);' +
    'font-size:11.5px;font-weight:800;letter-spacing:0.08em;box-shadow:0 0 22px rgba(239,68,68,0.34)}' +
    '.dub-onair-dot{width:9px;height:9px;border-radius:50%;background:#ef4444;box-shadow:0 0 12px #ef4444;' +
    'animation:dubPulseRed 1s ease-in-out infinite alternate}' +
    '.dub-onair-pill.premiere{background:rgba(245,158,11,0.2);border-color:#f59e0b;color:#fef3c7;' +
    'box-shadow:0 0 24px rgba(245,158,11,0.34)}' +
    '.dub-onair-pill.premiere .dub-onair-dot{background:#f59e0b;box-shadow:0 0 12px #f59e0b}' +
    '@keyframes dubPulseRed{from{opacity:0.4;transform:scale(0.85)}to{opacity:1;transform:scale(1.18)}}' +

    /* ── Interactive SVG Cinema Clapperboard Lobby Hero ── */
    '.dub-clapper-hero{position:relative;display:flex;align-items:center;justify-content:space-between;gap:18px;flex-wrap:wrap;' +
    'padding:16px 18px;border-radius:16px;' +
    'background:radial-gradient(circle at 12% 0%,rgba(245,158,11,0.16),transparent 52%),radial-gradient(circle at 90% 100%,rgba(239,68,68,0.16),transparent 54%),linear-gradient(145deg,#20171c 0%,#161114 66%,#1d1317 100%);' +
    'border:1.5px solid rgba(245,158,11,0.48);box-shadow:0 16px 38px rgba(0,0,0,0.58),inset 0 1px 0 rgba(254,243,199,0.14)}' +
    '.dub-clapper-left{display:flex;align-items:center;gap:16px;flex:1;min-width:250px}' +
    '.dub-clapper-trigger{position:relative;flex-shrink:0;padding:0;border:0;background:transparent;cursor:pointer;' +
    'filter:drop-shadow(0 10px 18px rgba(0,0,0,0.6));transition:transform 0.12s}' +
    '.dub-clapper-trigger:hover{transform:scale(1.04)}' +
    '.dub-clapper-svg{display:block;width:116px;height:106px;overflow:visible}' +
    '.dub-clap-arm{transform-box:view-box;transform-origin:16px 38px;transform:rotate(-14deg);' +
    'transition:transform 0.13s cubic-bezier(0.22,1,0.36,1)}' +
    '.dub-clapper-svg.snapped .dub-clap-arm{transform:rotate(0deg)}' +
    '.dub-slate-info{display:flex;flex-direction:column;gap:5px;min-width:0;flex:1}' +
    '.dub-slate-grid{display:flex;align-items:center;gap:6px;flex-wrap:wrap}' +
    '.dub-slate-title{margin:0;font-family:var(--display);font-size:clamp(19px,2.5vw,26px);font-weight:700;letter-spacing:0.03em;text-transform:uppercase;color:#fef3c7;line-height:1.15}' +
    '.dub-slate-desc{font-size:12px;color:#c7b5bd;line-height:1.38}' +
    '.dub-slate-chips{display:flex;gap:6px;flex-wrap:wrap;margin-top:2px}' +
    '.dub-slate-chip{display:inline-flex;align-items:center;gap:5px;padding:3px 9px;border-radius:6px;' +
    'background:rgba(13,9,11,0.82);border:1px solid rgba(245,158,11,0.3);font-family:var(--mono);font-size:10.5px;font-weight:700;color:#fde68a}' +
    '.dub-clapper-cta{display:flex;flex-direction:column;align-items:flex-end;gap:8px}' +
    '.dub-motor-btn{display:inline-flex;align-items:center;justify-content:center;gap:9px;padding:14px 26px;border-radius:14px;cursor:pointer;' +
    'border:2px solid #fca5a5;background:linear-gradient(180deg,#ef4444 0%,#dc2626 56%,#991b1b 100%);color:#fff;' +
    'font-family:var(--display);font-size:clamp(16px,2vw,20px);font-weight:700;letter-spacing:0.07em;text-transform:uppercase;' +
    'box-shadow:0 6px 0 #5b1014,0 12px 30px rgba(239,68,68,0.44),inset 0 1px 0 rgba(255,255,255,0.38);' +
    'transition:transform 0.08s,box-shadow 0.08s,filter 0.14s}' +
    '.dub-motor-btn:hover:not(:disabled){filter:brightness(1.1);transform:translateY(-2px);box-shadow:0 8px 0 #5b1014,0 16px 36px rgba(239,68,68,0.56)}' +
    '.dub-motor-btn:active:not(:disabled){transform:translateY(4px);box-shadow:0 2px 0 #5b1014,0 4px 12px rgba(239,68,68,0.36)}' +
    '.dub-motor-btn:disabled{opacity:0.6;cursor:wait}' +
    '.dub-btn-dot{width:10px;height:10px;border-radius:50%;background:#fff;box-shadow:0 0 0 2px rgba(255,255,255,0.28);display:inline-block;flex-shrink:0}' +

    '.dub-tabs{display:flex;gap:6px;flex-wrap:wrap}' +
    '.dub-tab{display:inline-flex;align-items:center;gap:7px;padding:8px 14px;border-radius:10px;border:1.5px solid rgba(245,158,11,0.22);' +
    'background:#20171c;color:#e7d7d0;font-size:12px;font-weight:800;cursor:pointer;' +
    'transition:transform 0.1s,border-color 0.14s,background 0.14s,color 0.14s}' +
    '.dub-tab:hover{border-color:#f59e0b;color:#fef3c7;transform:translateY(-1px)}' +
    '.dub-tab.active{background:linear-gradient(135deg,#ef4444,#f59e0b);color:#160b08;border-color:transparent;' +
    'box-shadow:0 6px 18px rgba(239,68,68,0.32)}' +
    '.dub-search-form{display:flex;align-items:stretch;gap:8px;flex-wrap:nowrap}' +
    '.dub-search-form .p-input{flex:1;min-width:0;height:42px;padding:0 13px}' +
    '.dub-search-btn{white-space:nowrap;flex-shrink:0;height:42px;padding:0 16px}' +

    '.dub-scene-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(215px,1fr));gap:9px;max-height:310px;overflow-y:auto;padding-right:4px}' +
    '.dub-scene-card{position:relative;display:flex;flex-direction:column;gap:5px;padding:11px 12px;' +
    'border-radius:12px;border:1.5px solid rgba(255,240,225,0.12);' +
    'background:linear-gradient(155deg,#20171c 0%,#161114 100%);' +
    'text-align:left;cursor:pointer;transition:transform 0.12s,border-color 0.16s,box-shadow 0.16s}' +
    '.dub-scene-card:hover:not(:disabled){transform:translateY(-2px);border-color:#f59e0b;box-shadow:0 10px 24px rgba(0,0,0,0.45)}' +
    '.dub-scene-card.active{border-color:#ef4444;background:linear-gradient(155deg,#35161c 0%,#1e1216 100%);' +
    'box-shadow:0 0 0 2px rgba(239,68,68,0.38),0 12px 26px rgba(239,68,68,0.2)}' +
    '.dub-scene-card:disabled{cursor:default;opacity:0.86}' +
    '.dub-cat-pill{font-family:var(--mono);font-size:10px;font-weight:800;padding:2px 7px;border-radius:999px;' +
    'background:rgba(245,158,11,0.16);border:1px solid rgba(245,158,11,0.48);color:#fde68a}' +
    '.dub-role-chip{display:inline-flex;align-items:center;gap:5px;padding:3px 8px;border-radius:6px;' +
    'font-family:var(--mono);font-size:10px;font-weight:700;letter-spacing:0.02em;background:rgba(255,244,230,0.06);border:1px solid rgba(255,244,230,0.18);color:#faf5f0}' +

    '.dub-search-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(225px,1fr));gap:10px;max-height:340px;overflow-y:auto;padding-right:4px}' +
    '.dub-topic-chips{display:flex;gap:6px;flex-wrap:wrap}' +
    '.dub-topic-chip{padding:5px 10px;border-radius:999px;border:1.5px solid rgba(245,158,11,0.28);' +
    'background:#1b1317;color:#f5e6dc;font-size:11.5px;font-weight:800;cursor:pointer;' +
    'transition:transform 0.1s,border-color 0.14s,background 0.14s,color 0.14s}' +
    '.dub-topic-chip:hover{border-color:#f59e0b;color:#fef3c7;transform:translateY(-1px);background:#281b21}' +
    '.dub-topic-chip.active{background:linear-gradient(135deg,#ef4444,#f59e0b);color:#160b08;border-color:transparent;' +
    'box-shadow:0 4px 14px rgba(245,158,11,0.34)}' +
    '.dub-script-area{width:100%;min-height:132px;resize:vertical;padding:10px 12px;border-radius:11px;' +
    'border:1.5px solid rgba(245,158,11,0.28);background:#0f0a0c;color:#faf5f0;' +
    'font-family:var(--mono);font-size:12px;line-height:1.48;outline:none}' +
    '.dub-script-area:focus{border-color:#f59e0b;box-shadow:0 0 0 3px rgba(245,158,11,0.18)}' +
    '.dub-script-hint{font-size:11.5px;color:#d6c4cc;line-height:1.42;padding:8px 11px;border-radius:10px;' +
    'background:rgba(245,158,11,0.08);border:1px solid rgba(245,158,11,0.24)}' +
    '#dubScriptDrawer > summary::after{content:"Редактор ▾"}' +
    '#dubScriptDrawer[open] > summary::after{content:"Свернуть ▴"}' +
    '.dub-clip-card{display:flex;flex-direction:column;gap:7px;padding:10px;border-radius:12px;' +
    'background:#161114;border:1.5px solid rgba(245,158,11,0.2);transition:border-color 0.14s,transform 0.12s}' +
    '.dub-clip-card:hover{border-color:#f59e0b;transform:translateY(-2px)}' +
    '.dub-clip-thumb-wrap{position:relative;width:100%;aspect-ratio:16/9;border-radius:8px;overflow:hidden;' +
    'background:radial-gradient(circle at 50% 45%,#2c1922 0%,#150e12 72%,#0d090b 100%);' +
    'border:1px solid rgba(245,158,11,0.24);display:grid;place-items:center}' +
    '.dub-clip-thumb-wrap::before,.dub-clip-thumb-wrap::after{content:"";position:absolute;left:0;right:0;height:6px;z-index:1;pointer-events:none;' +
    'background:repeating-linear-gradient(90deg,transparent 0 6px,rgba(245,158,11,0.22) 6px 12px,transparent 12px 18px)}' +
    '.dub-clip-thumb-wrap::before{top:3px}.dub-clip-thumb-wrap::after{bottom:3px}' +
    '.dub-clip-thumb-wrap.loading .dub-reel-ph{animation:dubReelPulse 1.5s ease-in-out infinite}' +
    '@keyframes dubReelPulse{0%,100%{opacity:0.48;transform:scale(0.96)}50%{opacity:0.95;transform:scale(1.04)}}' +
    '.dub-reel-ph{display:flex;flex-direction:column;align-items:center;gap:4px;color:rgba(253,230,138,0.72);pointer-events:none;z-index:1}' +
    '.dub-reel-ph span{font-family:var(--mono);font-size:9.5px;font-weight:800;letter-spacing:0.1em;text-transform:uppercase;color:rgba(245,158,11,0.68)}' +
    '.dub-clip-thumb{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;display:block;z-index:2;opacity:0;transition:opacity 0.28s ease}' +
    '.dub-clip-thumb.loaded{opacity:1}' +
    '.dub-yt-fallback{position:absolute;inset:0;z-index:9;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:8px;padding:18px;text-align:center;' +
    'background:radial-gradient(circle at 50% 35%,rgba(239,68,68,0.16),rgba(13,9,11,0.95) 72%)}' +
    '.dub-yt-fallback-title{font-family:var(--display);font-size:15px;font-weight:800;color:#fef3c7}' +
    '.dub-yt-fallback-desc{max-width:460px;font-size:12px;color:#d6c4cc;line-height:1.45}' +

    '.dub-dropzone{position:relative;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:6px;' +
    'padding:16px 14px;border-radius:14px;text-align:center;cursor:pointer;' +
    'border:2px dashed rgba(245,158,11,0.52);background:linear-gradient(135deg,rgba(239,68,68,0.1),rgba(245,158,11,0.07));' +
    'transition:border-color 0.15s,background 0.15s}' +
    '.dub-dropzone:hover,.dub-dropzone.drag-over{border-color:#fde047;background:linear-gradient(135deg,rgba(239,68,68,0.18),rgba(245,158,11,0.15))}' +
    '.dub-dropzone input[type=file]{position:absolute;inset:0;opacity:0;cursor:pointer;width:100%;height:100%}' +

    /* ── Director's Chairs (Role Slots with Canvas Backrest + Brass Actor Nameplate) ── */
    '.dub-role-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(196px,1fr));gap:10px}' +
    '.dub-role-card{position:relative;display:flex;flex-direction:column;gap:0;padding:0;border-radius:13px;overflow:hidden;cursor:pointer;' +
    'text-align:left;background:#161114;border:2px solid rgba(245,158,11,0.24);' +
    'box-shadow:0 8px 20px rgba(0,0,0,0.45);transition:transform 0.12s,border-color 0.16s,box-shadow 0.16s}' +
    '.dub-role-card:hover{transform:translateY(-3px);border-color:#f59e0b;box-shadow:0 12px 26px rgba(0,0,0,0.55)}' +
    '.dub-role-card.mine{background:#231419;box-shadow:0 0 24px rgba(239,68,68,0.32),0 10px 24px rgba(0,0,0,0.55)}' +
    '.dub-chair-back{position:relative;display:flex;flex-direction:column;gap:5px;padding:10px 12px 11px;' +
    'background:linear-gradient(180deg,#261b20 0%,#1b1317 100%);border-bottom:2px dashed rgba(245,158,11,0.28)}' +
    '.dub-chair-back::before,.dub-chair-back::after{content:"";position:absolute;top:0;bottom:0;width:6px;' +
    'background:linear-gradient(180deg,#4a3326,#2d1d16)}' +
    '.dub-chair-back::before{left:0}.dub-chair-back::after{right:0}' +
    '.dub-chair-title{font-family:var(--display);font-size:14px;font-weight:700;letter-spacing:0.04em;text-transform:uppercase;color:#fef3c7;padding:0 4px}' +
    '.dub-chair-plate{display:flex;flex-direction:column;gap:5px;padding:9px 12px 10px;background:linear-gradient(180deg,#161114,#110c0f);min-height:46px;justify-content:center}' +
    '.dub-chair-plate-lbl{font-family:var(--mono);font-size:9px;font-weight:800;letter-spacing:0.12em;text-transform:uppercase;color:#a89098}' +
    '.dub-chair-empty{font-family:var(--mono);font-size:10.5px;font-weight:700;color:#8f7880;letter-spacing:0.04em}' +

    /* ── Physical «● REC / ON AIR» Studio Wall Lightbox ── */
    '.dub-rec-lightbox{position:relative;display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap;' +
    'padding:6px 14px;border-radius:11px;' +
    'background:linear-gradient(180deg,#231a1e 0%,#140e11 100%);' +
    'border:2px solid #3d2c33;box-shadow:0 10px 22px rgba(0,0,0,0.6),inset 0 1px 0 rgba(255,255,255,0.1)}' +
    '.dub-rec-lens{flex:1;min-width:190px;display:flex;align-items:center;justify-content:center;gap:10px;' +
    'padding:6px 14px;border-radius:7px;border:2px solid #3a191f;' +
    'background:linear-gradient(180deg,#241014 0%,#18090c 100%);' +
    'color:rgba(239,68,68,0.38);font-family:var(--display);font-size:clamp(14px,1.9vw,19px);font-weight:700;letter-spacing:0.18em;text-transform:uppercase;' +
    'box-shadow:inset 0 3px 10px rgba(0,0,0,0.85);transition:background 0.2s,color 0.2s,box-shadow 0.22s,border-color 0.2s}' +
    '.dub-rec-bulb{width:11px;height:11px;border-radius:50%;background:#4c151b;border:1.5px solid rgba(255,255,255,0.16);transition:background 0.2s,box-shadow 0.2s}' +
    '.dub-rec-lightbox.is-live{border-color:rgba(239,68,68,0.8)}' +
    '.dub-rec-lightbox.is-live .dub-rec-lens{border-color:#fca5a5;' +
    'background:linear-gradient(180deg,#ff3b3b 0%,#dc2626 58%,#991b1b 100%);color:#fff7f7;' +
    'text-shadow:0 0 16px rgba(255,255,255,0.85);' +
    'box-shadow:0 0 28px rgba(239,68,68,0.88),0 0 64px rgba(220,38,38,0.48),inset 0 0 20px rgba(255,235,235,0.42)}' +
    '.dub-rec-lightbox.is-live .dub-rec-bulb{background:#ffffff;box-shadow:0 0 14px #fff,0 0 28px #fef08a;animation:dubPulseRed 0.55s ease-in-out infinite alternate}' +
    '.dub-rec-lightbox.is-countdown .dub-rec-lens{border-color:#f59e0b;background:linear-gradient(180deg,#78350f,#451a03);color:#fde68a;box-shadow:0 0 22px rgba(245,158,11,0.45)}' +
    '.dub-rec-lightbox.is-countdown .dub-rec-bulb{background:#fbbf24;box-shadow:0 0 12px #fbbf24}' +
    '.dub-rec-lightbox.is-preview .dub-rec-lens{border-color:#f59e0b;color:#fde68a;background:linear-gradient(180deg,#2c1e12,#1a120b)}' +
    '.dub-rec-state-tag{font-family:var(--mono);font-size:10.5px;font-weight:800;letter-spacing:0.12em;padding:5px 10px;border-radius:6px;' +
    'background:#0d090b;border:1px solid rgba(245,158,11,0.32);color:#c7b5bd;text-transform:uppercase}' +
    '.dub-rec-lightbox.is-live .dub-rec-state-tag{border-color:#ef4444;color:#fecaca;background:rgba(127,29,29,0.55)}' +

    '.dub-film-frame{position:relative;border-radius:14px;overflow:hidden;background:#0b0709;' +
    'border:2px solid rgba(245,158,11,0.3);box-shadow:0 18px 42px rgba(0,0,0,0.68);padding:11px 0}' +
    '.dub-film-frame::before,.dub-film-frame::after{content:"";position:absolute;left:0;right:0;height:10px;z-index:4;' +
    'background:repeating-linear-gradient(90deg,#0c080a 0px,#0c080a 10px,rgba(245,158,11,0.22) 10px,rgba(245,158,11,0.22) 22px,#0c080a 22px,#0c080a 34px);' +
    'border-top:1px solid rgba(255,255,255,0.08);border-bottom:1px solid rgba(255,255,255,0.08)}' +
    '.dub-film-frame::before{top:0}.dub-film-frame::after{bottom:0}' +
    '.dub-stage-inner{position:relative;width:100%;height:clamp(230px,37vh,360px);background:#0a0608;overflow:hidden}' +
    '.dub-stage-inner canvas,.dub-stage-inner video,.dub-yt-host{position:absolute;inset:0;width:100%;height:100%;display:block;object-fit:contain;background:#000}' +
    '.dub-stage-hud{position:absolute;top:10px;left:12px;right:12px;z-index:8;display:flex;justify-content:space-between;align-items:center;pointer-events:none}' +
    '.dub-tc{font-family:var(--mono);font-variant-numeric:tabular-nums;font-size:11px;font-weight:800;padding:4px 9px;border-radius:8px;' +
    'background:rgba(14,9,11,0.78);border:1px solid rgba(245,158,11,0.28);color:#fef3c7}' +
    '.dub-countdown-ov{position:absolute;inset:0;z-index:12;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:8px;' +
    'background:rgba(14,8,10,0.76);backdrop-filter:blur(4px);text-align:center;padding:16px}' +
    '.dub-countdown-num{font-family:var(--display);font-size:clamp(42px,8vw,78px);font-weight:800;color:#fde047;' +
    'text-shadow:0 0 34px rgba(245,158,11,0.75)}' +
    '.dub-sfx-pop{position:absolute;top:48px;right:14px;z-index:11;padding:6px 12px;border-radius:999px;' +
    'background:linear-gradient(135deg,#ef4444,#f59e0b);color:#fff;font-family:var(--display);font-size:13px;font-weight:800;' +
    'box-shadow:0 8px 22px rgba(0,0,0,0.55);pointer-events:none;opacity:0;transform:scale(0.8);transition:opacity 0.15s,transform 0.15s}' +
    '.dub-sfx-pop.on{opacity:1;transform:scale(1)}' +
    '.dub-sub-overlay{position:absolute;left:14px;right:14px;bottom:14px;z-index:10;pointer-events:none;' +
    'display:flex;flex-direction:column;align-items:center;text-align:center;gap:5px}' +
    '.dub-sub-pill{display:inline-flex;align-items:center;gap:7px;padding:4px 11px;border-radius:999px;' +
    'background:rgba(16,11,14,0.88);border:1.5px solid rgba(245,158,11,0.34);font-size:11px;font-weight:800;color:#fff}' +
    '.dub-sub-line{max-width:92%;padding:8px 15px;border-radius:12px;background:rgba(14,9,11,0.88);' +
    'border:1.5px solid rgba(245,158,11,0.22);font-family:var(--display);font-size:clamp(13px,1.9vw,19px);' +
    'font-weight:700;color:#fff;line-height:1.35;text-shadow:0 2px 10px rgba(0,0,0,0.85)}' +

    '.dub-prompter{position:relative;padding:10px 14px;border-radius:13px;' +
    'background:linear-gradient(160deg,#20171c 0%,#161114 100%);' +
    'border:2px solid rgba(245,158,11,0.24);display:flex;flex-direction:column;gap:5px;transition:border-color 0.16s,box-shadow 0.16s}' +
    '.dub-prompter.my-turn{border-color:#ef4444;box-shadow:0 0 32px rgba(239,68,68,0.34)}' +
    '.dub-prompter-main{font-family:var(--display);font-size:clamp(15px,2.1vw,22px);font-weight:700;line-height:1.28;color:#fef3c7;min-height:28px}' +
    '.dub-prompter-next{font-size:11.5px;color:#c7b5bd;display:flex;align-items:center;gap:8px;flex-wrap:wrap}' +
    '.dub-cue-bar{width:100%;height:5px;border-radius:999px;background:rgba(255,255,255,0.09);overflow:hidden}' +
    '.dub-cue-bar-fill{height:100%;width:0%;border-radius:999px;background:linear-gradient(90deg,#ef4444,#f59e0b)}' +

    '.dub-timeline{position:relative;padding:8px 10px;border-radius:13px;background:#140e11;' +
    'border:1.5px solid rgba(245,158,11,0.2);display:flex;flex-direction:column;gap:4px;overflow:hidden}' +
    '.dub-tl-row{display:grid;grid-template-columns:148px minmax(0,1fr);gap:10px;align-items:center}' +
    '.dub-tl-track-lbl{min-width:0;max-width:148px;font-size:11px;font-weight:800;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;padding-right:2px}' +
    '.dub-tl-lane{position:relative;height:22px;border-radius:6px;background:rgba(255,244,230,0.04);overflow:hidden}' +
    '.dub-tl-cue{position:absolute;top:2px;bottom:2px;border-radius:5px;padding:0 5px;font-family:var(--mono);font-size:10px;font-weight:800;' +
    'color:#140c0f;display:inline-flex;align-items:center;justify-content:center;overflow:hidden;white-space:nowrap;opacity:0.92;cursor:default;' +
    'transition:opacity 0.14s,transform 0.12s,box-shadow 0.14s}' +
    '.dub-tl-cue:hover{opacity:1;z-index:4;box-shadow:0 0 0 1.5px rgba(255,255,255,0.85)}' +
    '.dub-tl-cue.active{opacity:1;box-shadow:0 0 0 2px #fff;z-index:3}' +
    '.dub-tl-sfx-lane{position:relative;height:18px;border-radius:6px;background:rgba(245,158,11,0.08)}' +
    '.dub-tl-sfx-dot{position:absolute;top:2px;transform:translateX(-50%);display:inline-flex;align-items:center;justify-content:center;color:#fbbf24;pointer-events:none}' +
    '.dub-playhead-rail{position:absolute;top:0;bottom:0;left:168px;right:10px;pointer-events:none}' +
    '.dub-playhead{position:absolute;top:0;bottom:0;left:0%;width:2px;background:#ef4444;box-shadow:0 0 10px #ef4444;z-index:6;pointer-events:none}' +

    /* ── Warm Graphite Mixing Console + Akai MPC-Style Hardware SFX Pads ── */
    '.dub-console{display:flex;flex-direction:column;gap:10px;padding:12px 14px;border-radius:14px;' +
    'background:linear-gradient(160deg,#20171c 0%,#161114 70%,#120d10 100%);border:1.5px solid rgba(245,158,11,0.28);' +
    'box-shadow:0 14px 34px rgba(0,0,0,0.52),inset 0 1px 0 rgba(254,243,199,0.1)}' +
    '.dub-vu-wrap{display:flex;align-items:center;gap:10px;padding:7px 12px;border-radius:10px;' +
    'background:#110c0f;border:1px solid rgba(245,158,11,0.22);box-shadow:inset 0 2px 8px rgba(0,0,0,0.7)}' +
    '.dub-vu-canvas{flex:1;height:22px;border-radius:5px;background:#0a0709;display:block}' +
    '.dub-fx-grid{display:flex;gap:6px;flex-wrap:wrap}' +
    '.dub-fx-btn{display:inline-flex;align-items:center;gap:6px;padding:7px 11px;border-radius:10px;border:1.5px solid rgba(245,158,11,0.22);' +
    'background:#1a1216;color:#e7d7d0;font-size:12px;font-weight:800;cursor:pointer;transition:transform 0.1s,border-color 0.14s,background 0.14s}' +
    '.dub-fx-btn:hover{border-color:#f59e0b;color:#fef3c7;transform:translateY(-1px)}' +
    '.dub-fx-btn.active{background:linear-gradient(135deg,#ef4444,#f59e0b);color:#160b08;border-color:transparent}' +
    '.dub-sfx-bank{padding:10px;border-radius:13px;background:#110c0f;border:1.5px solid rgba(245,158,11,0.22);' +
    'box-shadow:inset 0 3px 12px rgba(0,0,0,0.75)}' +
    '.dub-sfx-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(132px,1fr));gap:9px}' +
    '.dub-sfx-pad{position:relative;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:4px;' +
    'min-height:74px;padding:12px 10px 10px;border-radius:10px;border:2px solid rgba(245,158,11,0.48);' +
    'background:linear-gradient(170deg,#2d2227 0%,#1f161b 60%,#181014 100%);color:#fef3c7;' +
    'font-size:12px;font-weight:800;cursor:pointer;user-select:none;' +
    'box-shadow:0 5px 0 #090608,inset 0 1px 0 rgba(255,255,255,0.14),inset 0 0 14px rgba(245,158,11,0.12);' +
    'transition:transform 0.06s,box-shadow 0.08s,border-color 0.08s,background 0.08s}' +
    '.dub-sfx-pad:hover{border-color:#fbbf24;background:linear-gradient(170deg,#38272e 0%,#24191f 100%);' +
    'box-shadow:0 5px 0 #090608,0 0 16px rgba(245,158,11,0.24),inset 0 0 18px rgba(245,158,11,0.18)}' +
    '.dub-sfx-pad:active,.dub-sfx-pad.hit{transform:translateY(4px);border-color:#fef08a;' +
    'background:radial-gradient(circle,rgba(245,158,11,0.52) 0%,rgba(239,68,68,0.34) 65%,#281316 100%);' +
    'box-shadow:0 1px 0 #090608,0 0 24px rgba(245,158,11,0.68),inset 0 0 20px rgba(254,240,138,0.4)}' +
    '.dub-pad-key{position:absolute;top:5px;left:6px;min-width:19px;height:18px;padding:0 5px;border-radius:4px;' +
    'display:grid;place-items:center;font-family:var(--mono);font-size:10px;font-weight:800;' +
    'background:#0d090b;border:1px solid rgba(245,158,11,0.55);color:#fbbf24}' +
    '.dub-sfx-pad.hit .dub-pad-key{background:#fbbf24;color:#140b08;border-color:#fff}' +
    '.dub-pad-em{font-size:21px;line-height:1}' +
    '.dub-pad-lbl{font-size:11.5px;font-weight:800;letter-spacing:0.01em}' +

    '.dub-cast-strip{display:flex;gap:8px;flex-wrap:wrap}' +
    '.dub-cast-pill{display:inline-flex;align-items:center;gap:7px;padding:7px 11px;border-radius:11px;' +
    'background:#1a1216;border:1.5px solid rgba(245,158,11,0.2);font-size:12px;font-weight:700;transition:border-color 0.14s,box-shadow 0.14s,transform 0.14s}' +
    '.dub-cast-pill.ready{border-color:rgba(52,211,153,0.58);background:rgba(16,185,129,0.12)}' +
    '.dub-cast-pill.speaking{border-color:#fbbf24;box-shadow:0 0 20px rgba(245,158,11,0.45);transform:translateY(-2px)}' +

    /* ── Golden Oscar Voting & Studio Podium Cards ── */
    '.dub-oscar-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(225px,1fr));gap:12px}' +
    '.dub-oscar-card{position:relative;display:flex;flex-direction:column;gap:8px;padding:15px 16px;border-radius:15px;' +
    'background:linear-gradient(155deg,#271b14 0%,#161114 78%);' +
    'border:2px solid rgba(245,158,11,0.34);transition:transform 0.12s,border-color 0.16s,box-shadow 0.16s}' +
    '.dub-oscar-card.clickable{cursor:pointer}' +
    '.dub-oscar-card.clickable:hover{transform:translateY(-3px);border-color:#fbbf24;box-shadow:0 12px 28px rgba(245,158,11,0.24)}' +
    '.dub-oscar-card.picked,.dub-oscar-card.winner{border-color:#fde047;' +
    'background:linear-gradient(155deg,#452910 0%,#221518 76%,#161114 100%);' +
    'box-shadow:0 0 30px rgba(250,204,21,0.34)}' +
    '.dub-oscar-stat{display:inline-flex;align-items:center;justify-content:center;flex-shrink:0;transition:transform 0.16s,filter 0.16s}' +
    '.dub-oscar-card.picked .dub-oscar-stat,.dub-oscar-card.winner .dub-oscar-stat{transform:scale(1.08);filter:drop-shadow(0 0 12px rgba(250,204,21,0.78))}' +
    '.dub-podium{display:grid;grid-template-columns:repeat(auto-fit,minmax(175px,1fr));gap:12px}' +
    '.dub-pod-card{padding:16px;border-radius:15px;text-align:center;background:linear-gradient(180deg,#20171c,#140e11);border:2px solid rgba(245,158,11,0.22)}' +
    '.dub-pod-card.r1{border-color:#fde047;background:linear-gradient(160deg,#4a2c0f 0%,#211518 68%,#161114 100%);box-shadow:0 0 32px rgba(250,204,21,0.28)}' +
    '.dub-pod-card.r2{border-color:#d6d3d1;background:linear-gradient(160deg,#2b2428 0%,#161114 100%)}' +
    '.dub-pod-card.r3{border-color:#ea580c;background:linear-gradient(160deg,#351d15 0%,#161114 100%)}' +
    '.dub-react-row{display:flex;gap:8px;flex-wrap:wrap;justify-content:center}' +
    '.dub-react-pill{padding:8px 14px;border-radius:999px;border:1.5px solid rgba(245,158,11,0.24);' +
    'background:#20171c;font-size:17px;cursor:pointer;transition:transform 0.1s,border-color 0.14s}' +
    '.dub-react-pill:hover{transform:scale(1.14);border-color:#f59e0b}' +
    '@media(max-width:680px){.dub-clapper-cta{width:100%;align-items:stretch}.dub-motor-btn{width:100%}.dub-tl-row{grid-template-columns:112px minmax(0,1fr);gap:8px}.dub-tl-track-lbl{max-width:112px}.dub-playhead-rail{left:132px}}'
  );

  // ── 2. Minimal Inline SVG Studio Icons & Constants ──
  var DUB_ICON_PATHS = {
    film: '<rect x="2" y="4" width="20" height="16" rx="2"/><line x1="7" y1="4" x2="7" y2="20"/><line x1="17" y1="4" x2="17" y2="20"/><line x1="2" y1="9" x2="7" y2="9"/><line x1="2" y1="15" x2="7" y2="15"/><line x1="17" y1="9" x2="22" y2="9"/><line x1="17" y1="15" x2="22" y2="15"/>',
    search: '<circle cx="11" cy="11" r="7"/><line x1="21" y1="21" x2="16.65" y2="16.65"/>',
    link: '<path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71"/><path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71"/>',
    shuffle: '<polyline points="16 3 21 3 21 8"/><line x1="4" y1="20" x2="21" y2="3"/><polyline points="21 16 21 21 16 21"/><line x1="15" y1="15" x2="21" y2="21"/><line x1="4" y1="4" x2="9" y2="9"/>',
    mic: '<path d="M12 2a3 3 0 0 0-3 3v7a3 3 0 0 0 6 0V5a3 3 0 0 0-3-3z"/><path d="M19 10v2a7 7 0 0 1-14 0v-2"/><line x1="12" y1="19" x2="12" y2="22"/>',
    clipboard: '<rect x="8" y="2" width="8" height="4" rx="1"/><path d="M16 4h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2"/>',
    check: '<polyline points="20 6 9 17 4 12"/>',
    headphones: '<path d="M3 18v-6a9 9 0 0 1 18 0v6"/><path d="M21 19a2 2 0 0 1-2 2h-1a2 2 0 0 1-2-2v-3a2 2 0 0 1 2-2h3zM3 19a2 2 0 0 0 2 2h1a2 2 0 0 0 2-2v-3a2 2 0 0 0-2-2H3z"/>',
    keyboard: '<rect x="2" y="6" width="20" height="12" rx="2"/><line x1="6" y1="10" x2="6.01" y2="10"/><line x1="10" y1="10" x2="10.01" y2="10"/><line x1="14" y1="10" x2="14.01" y2="10"/><line x1="18" y1="10" x2="18.01" y2="10"/><line x1="8" y1="14" x2="16" y2="14"/>',
    stop: '<rect x="5" y="5" width="14" height="14" rx="2" fill="currentColor"/>',
    play: '<polygon points="6 4 20 12 6 20 6 4" fill="currentColor"/>',
    refresh: '<polyline points="1 4 1 10 7 10"/><path d="M3.51 15a9 9 0 1 0 2.13-9.36L1 10"/>',
    download: '<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/>',
    volume: '<polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/><path d="M15.54 8.46a5 5 0 0 1 0 7.07"/><path d="M19.07 4.93a10 10 0 0 1 0 14.14"/>',
    mute: '<polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/><line x1="23" y1="9" x2="17" y2="15"/><line x1="17" y1="9" x2="23" y2="15"/>',
    trophy: '<path d="M6 9H4.5a2.5 2.5 0 0 1 0-5H6"/><path d="M18 9h1.5a2.5 2.5 0 0 0 0-5H18"/><path d="M4 22h16"/><path d="M10 14.66V17c0 .55-.47.98-.97 1.21C7.85 18.75 7 20.24 7 22"/><path d="M14 14.66V17c0 .55.47.98.97 1.21C16.15 18.75 17 20.24 17 22"/><path d="M18 2H6v7a6 6 0 0 0 12 0V2Z"/>',
    users: '<path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/>',
    book: '<path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"/><path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z"/>',
    spark: '<path d="M12 2l2.4 7.2L22 12l-7.6 2.8L12 22l-2.4-7.2L2 12l7.6-2.8z"/>',
    home: '<path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/><polyline points="9 22 9 12 15 12 15 22"/>',
    arrowRight: '<line x1="5" y1="12" x2="19" y2="12"/><polyline points="12 5 19 12 12 19"/>',
    arrowLeft: '<line x1="19" y1="12" x2="5" y2="12"/><polyline points="12 19 5 12 12 5"/>',
    trash: '<polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"/><path d="M10 11v6"/><path d="M14 11v6"/>',
    upload: '<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="17 8 12 3 7 8"/><line x1="12" y1="3" x2="12" y2="15"/>',
    radio: '<path d="M4.9 19.1C1 15.2 1 8.8 4.9 4.9"/><path d="M7.8 16.2c-2.3-2.3-2.3-6.1 0-8.5"/><circle cx="12" cy="12" r="2"/><path d="M16.2 7.8c2.3 2.3 2.3 6.1 0 8.5"/><path d="M19.1 4.9C23 8.8 23 15.1 19.1 19"/>',
    wave: '<path d="M2 12h2l2-5 3 10 3-13 3 11 2-3h5"/>',
    bass: '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="3"/><line x1="12" y1="3" x2="12" y2="5"/>',
    pitch: '<polyline points="23 6 13.5 15.5 8.5 10.5 1 18"/><polyline points="17 6 23 6 23 12"/>',
    boom: '<polygon points="12 2 15 8.5 22 9.5 17 14 18.5 21 12 17.5 5.5 21 7 14 2 9.5 9 8.5 12 2"/>',
    clap: '<path d="M7 11v8a2 2 0 0 0 2 2h6a2 2 0 0 0 2-2v-8"/><path d="M7 11V7a1 1 0 0 1 2 0v4"/><path d="M9 11V5a1 1 0 0 1 2 0v6"/><path d="M11 11V4a1 1 0 0 1 2 0v7"/><path d="M13 11V6a1 1 0 0 1 2 0v5"/>',
    bolt: '<polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2"/>',
    alert: '<circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/>',
    reel: '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="2.2"/><circle cx="12" cy="6.8" r="1.2"/><circle cx="16.5" cy="14.5" r="1.2"/><circle cx="7.5" cy="14.5" r="1.2"/>',
    clock: '<circle cx="12" cy="12" r="9"/><polyline points="12 7 12 12 15.5 14"/>',
    tv: '<rect x="2" y="7" width="20" height="15" rx="2"/><polyline points="17 2 12 7 7 2"/>',
    sliders: '<line x1="4" y1="21" x2="4" y2="14"/><line x1="4" y1="10" x2="4" y2="3"/><line x1="12" y1="21" x2="12" y2="12"/><line x1="12" y1="8" x2="12" y2="3"/><line x1="20" y1="21" x2="20" y2="16"/><line x1="20" y1="12" x2="20" y2="3"/><line x1="1" y1="14" x2="7" y2="14"/><line x1="9" y1="8" x2="15" y2="8"/><line x1="17" y1="16" x2="23" y2="16"/>',
    star: '<polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/>',
  };

  function dubIcon(name, cls) {
    var path = DUB_ICON_PATHS[name] || DUB_ICON_PATHS.film;
    return '<svg class="' + (cls || 'dub-ico') + '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + path + '</svg>';
  }

  function dubRoleCode(idx) {
    var n = Number(idx || 0) + 1;
    return (n < 10 ? '0' : '') + n;
  }

  function dubInitial(name) {
    var s = String(name || 'A').trim();
    return s ? s.slice(0, 1).toUpperCase() : 'A';
  }

  function sceneIconName(sc) {
    var cat = String((sc && sc.category) || '').toLowerCase();
    if (cat.indexOf('тв') !== -1 || cat.indexOf('новост') !== -1 || cat.indexOf('шоу') !== -1) return 'tv';
    if (cat.indexOf('экшен') !== -1 || cat.indexOf('фантаст') !== -1 || cat.indexOf('аниме') !== -1) return 'bolt';
    if (cat.indexOf('драм') !== -1 || cat.indexOf('нуар') !== -1 || cat.indexOf('трилл') !== -1) return 'reel';
    if (cat.indexOf('комед') !== -1 || cat.indexOf('офис') !== -1) return 'mic';
    return 'film';
  }

  var VOICE_FX_LIST = [
    { id: 'none', icon: 'mic', label: 'Обычный' },
    { id: 'villain', icon: 'bass', label: 'Бас злодея' },
    { id: 'chipmunk', icon: 'pitch', label: 'Бурундук' },
    { id: 'radio', icon: 'radio', label: 'Рация' },
    { id: 'cave', icon: 'wave', label: 'Эхо' },
  ];

  var SFX_LIST = [
    { id: 'boom', icon: 'boom', emoji: '💥', label: 'Взрыв' },
    { id: 'laugh', icon: 'spark', emoji: '👏', label: 'Смех' },
    { id: 'slap', icon: 'clap', emoji: '🖐️', label: 'Пощёчина' },
    { id: 'dun', icon: 'bolt', emoji: '🎻', label: 'Дун-дун-дун' },
    { id: 'scream', icon: 'wave', emoji: '😱', label: 'Крик' },
    { id: 'fail', icon: 'alert', emoji: '🎺', label: 'Фейл' },
  ];

  var SFX_MAP = {};
  SFX_LIST.forEach(function (item) { SFX_MAP[item.id] = item; });

  var FX_LABEL_MAP = {};
  VOICE_FX_LIST.forEach(function (item) { FX_LABEL_MAP[item.id] = item.label; });

  var SEARCH_TOPIC_CHIPS = [
    { label: 'Мультики', q: 'мультики' },
    { label: 'Космос', q: 'космос' },
    { label: 'Нуар', q: 'нуар' },
    { label: 'Комедия', q: 'комедия' },
    { label: 'Котики', q: 'котики' },
    { label: 'Фантастика', q: 'фантастика' },
    { label: 'Ретро-реклама', q: 'реклама' },
    { label: 'Экшен', q: 'экшен' },
  ];

  var SCRIPT_EMOTIONS = [
    'Пафосное вступление',
    'Резкое удивление',
    'Подозрительный шёпот',
    'Бурный спор',
    'Ироничный сарказм',
    'Эпический финал',
  ];

  var COMEDY_SCRIPT_PACKS = [
    {
      name: 'Созвон в Zoom с гусем',
      lines: [
        '1: Коллеги, вы меня слышите? Кажется, я случайно включил фильтр картошки.',
        '2: Слышим отлично, но почему позади тебя бежит разъярённый гусь?!',
        '3: Тем временем начальник уверен, что это презентация квартального отчёта.',
        '1: Спокойно! Это не гусь, это наш новый тимлид по срочным задачам!',
        '2: Подожди... он только что съел твою клавиатуру и нажал «Уволить всех»!',
        '3: Итог созвона: бюджет спасён, премия единогласно ушла гусю.',
      ],
    },
    {
      name: 'Доставка пиццы любой ценой',
      lines: [
        '1: Алло, курьер? Вы обещали пиццу за тридцать минут, а прошло два дня!',
        '2: Брат, не кричи! Я по пути попал в боевик и отбиваюсь коробкой!',
        '3: По данным навигатора, пицца «Четыре сыра» только что пересекла границу.',
        '1: Мне плевать на сюжет! Главное — чтобы сырный бортик не остыл!',
        '2: Всё, держись, захожу на посадку прямо через твоё окно!',
        '3: Пять звёзд за скорость, ноль звёзд за выбитую раму.',
      ],
    },
    {
      name: 'Секретный агент и список тёщи',
      lines: [
        '1: Агент Ноль-Семь, ты добыл секретные коды запуска?!',
        '2: Почти! Я перепутал конверты и выкрал список покупок моей тёщи.',
        '3: В штабе повисла звенящая тишина. Сыр по акции был важнее мира.',
        '1: Давай сюда! Хм... «кефир, укроп, пакет не брать» — это шифр?!',
        '2: Нет, босс, это приказ! Если вернусь без укропа — миссия провалена!',
        '3: Так началась самая опасная спецоперация в истории гастронома.',
      ],
    },
    {
      name: 'Кот захватил квартиру',
      lines: [
        '1: Хватит! Кто опять поставил будильник на четыре утра и уронил фикус?!',
        '2: Мяу! Это был плановый тест гравитации, кожаный! А теперь неси корм!',
        '3: Учёные доказали: в три ночи интеллект кота обходит законы физики.',
        '1: Но у тебя же полная миска! Просто в середине видно донышко!',
        '2: Видно донышко — значит еды НЕТ! Вызываю адвоката по правам пушистых!',
        '3: В тот вечер человек снова проиграл переговоры всухую.',
      ],
    },
    {
      name: 'Пафосный трейлер похода за хлебом',
      lines: [
        '3: В мире, где кончилась гречка... только двое осмелились выйти из дома.',
        '1: Не оглядывайся! До закрытия магазина осталось ровно три минуты!',
        '2: Я не могу бежать быстрее — я выскочил в тапках на босу ногу!',
        '3: Одно неверное движение — и ужин отменится навсегда.',
        '1: Вижу кассу! Бросай мне батон, я прикрою очередь!',
        '2: Стой... кассир спросил про пакет?! — НЕТ, БЕЖИМ ТАК!',
      ],
    },
    {
      name: 'Инопланетяне в маршрутке',
      lines: [
        '1: Командир, мы замаскировались под землян. Никто ничего не подозревает!',
        '2: Задняя площадка, за проезд передаём! И щупальца с поручня убери!',
        '3: Межгалактическое вторжение впервые столкнулось с водителем маршрутки.',
        '1: У нас нет наличных! Принимаете оплату тёмной материей?!',
        '2: Хоть антивеществом, но сдачу с пяти тысяч я всё равно не дам!',
        '3: В ту же секунду тарелка развернулась обратно на Марс.',
      ],
    },
  ];

  var lastSig = '';
  var lastPhase = '';
  var mountedPhaseKey = '';
  var serverClockOffsetMs = 0;

  // Lobby local UI state (preserved across snapshots/chat)
  var lobbyTab = 'builtin'; // 'builtin' | 'search' | 'custom'
  var searchQuery = '';
  var searchLoading = false;
  var searchAutoLoaded = false;
  var searchSeq = 0;
  var searchResults = [];
  var searchError = '';
  var customUrlVal = '';
  var customTitleVal = '';
  var customStartVal = '0';
  var customDurVal = '25';
  var uploadingVideo = false;
  var uploadVideoStatus = '';
  var rulesDrawerOpen = false;
  var scriptDrawerOpen = false;
  var scriptDraft = '';
  var comedyPresetIdx = 0;
  var transcribingWhisper = false;
  var currentLobbyScene = null;
  var startingGame = false;

  // Client-side WebM exporter state
  var exportState = {
    active: false,
    label: '',
    cancel: null,
  };

  // Recording booth local state
  var recState = {
    mode: 'mic', // 'mic' | 'text'
    isRecording: false,
    isPreviewing: false,
    isCountingDown: false,
    countdownText: '',
    uploadingTake: false,
    submitted: false,
    voiceFx: 'none',
    sfxCues: [],
    textLines: {},
    recordedBlob: null,
    recordedMime: 'audio/webm',
    recordedUrl: '',
    recordedDuration: 0,
    currentT: 0,
    rafId: 0,
    countdownTimer: 0,
    mediaStream: null,
    mediaRecorder: null,
    recChunks: [],
    analyser: null,
    micSource: null,
    previewSources: [],
    firedSfxIdx: {},
    spokenCueIds: {},
    ytPlayer: null,
    ytReady: false,
    ytTimeoutTimer: 0,
    playStartPerfMs: 0,
    activeSfxPopTimer: 0,
  };

  // Premiere local state
  var premState = {
    seq: -1,
    playing: false,
    loadingAudio: false,
    autoplayBlocked: false,
    currentT: 0,
    rafId: 0,
    leadTimer: 0,
    playStartPerfMs: 0,
    activeSources: [],
    firedSfxKeys: {},
    spokenKeys: {},
    ytPlayer: null,
    ytReady: false,
    ytTimeoutTimer: 0,
    sfxPopTimer: 0,
  };

  // Shared WebAudio & AudioBuffer cache
  var dubAudioCtx = null;
  var audioBufferCache = {};
  var ytApiLoaded = false;
  var ytApiLoading = false;
  var ytApiFailed = false;
  var ytApiCallbacks = [];
  var YT_API_TIMEOUT_MS = 6000;

  function getDubAudioCtx() {
    if (!dubAudioCtx) {
      var Ctx = window.AudioContext || window.webkitAudioContext;
      if (Ctx) dubAudioCtx = new Ctx();
    }
    if (dubAudioCtx && dubAudioCtx.state === 'suspended') {
      dubAudioCtx.resume().catch(function () {});
    }
    return dubAudioCtx;
  }

  function showYoutubeTimeoutNotice(hostId, isHost) {
    var hostEl = document.getElementById(hostId);
    if (!hostEl || hostEl.querySelector('.dub-yt-fallback')) return;
    var notice = document.createElement('div');
    notice.className = 'dub-yt-fallback';
    notice.innerHTML =
      '<div style="color:#f59e0b">' + dubIcon('alert', 'dub-ico-lg') + '</div>' +
      '<div class="dub-yt-fallback-title">YouTube-плеер не ответил за 6 секунд</div>' +
      '<div class="dub-yt-fallback-desc">В вашем регионе YouTube API может быть заблокирован или замедлен. Загрузи ролик файлом (<b>.mp4 / .webm</b>) или выбери одну из <b>10 встроенных сцен</b> в лобби — суфлёр и запись работают даже без видео!</div>' +
      (isHost ? '<button type="button" class="p-btn p-btn-gold p-btn-sm" data-dub-yt-lobby="1">' + dubIcon('home') + ' Выбрать сцену или загрузить файл</button>' : '');
    hostEl.appendChild(notice);
    var lbBtn = notice.querySelector('[data-dub-yt-lobby]');
    if (lbBtn) {
      lbBtn.addEventListener('click', function () {
        API.sfx.click();
        API.act('back_to_lobby', {});
      });
    }
    API.toast('YouTube API не отвечает (6с) — попробуй загрузку .mp4/.webm или встроенные сцены!');
  }

  function loadYoutubeApi(cb, onFail) {
    if (window.YT && window.YT.Player) {
      ytApiLoaded = true;
      ytApiFailed = false;
      cb();
      return;
    }
    if (ytApiFailed) {
      if (typeof onFail === 'function') onFail();
      return;
    }
    var settled = false;
    var timer = setTimeout(function () {
      if (settled || ytApiLoaded) return;
      settled = true;
      if (typeof onFail === 'function') onFail();
    }, YT_API_TIMEOUT_MS);

    ytApiCallbacks.push({
      ok: function () {
        if (settled) return;
        settled = true;
        clearTimeout(timer);
        cb();
      },
      fail: function () {
        if (settled) return;
        settled = true;
        clearTimeout(timer);
        if (typeof onFail === 'function') onFail();
      },
    });
    if (ytApiLoading) return;
    ytApiLoading = true;
    var prev = window.onYouTubeIframeAPIReady;
    window.onYouTubeIframeAPIReady = function () {
      ytApiLoaded = true;
      ytApiFailed = false;
      if (typeof prev === 'function') {
        try { prev(); } catch (e) {}
      }
      var list = ytApiCallbacks.slice();
      ytApiCallbacks = [];
      list.forEach(function (entry) {
        try { entry.ok(); } catch (e) {}
      });
    };
    var tag = document.createElement('script');
    tag.src = 'https://www.youtube.com/iframe_api';
    tag.async = true;
    tag.onerror = function () {
      ytApiLoading = false;
      ytApiFailed = true;
      var list = ytApiCallbacks.slice();
      ytApiCallbacks = [];
      list.forEach(function (entry) {
        try { entry.fail(); } catch (e) {}
      });
    };
    document.head.appendChild(tag);
  }

  // ── 3. Synthesized WebAudio SFX Soundboard (0 External MP3s) ──
  function makeNoiseBuffer(ctx, durSec) {
    var len = Math.max(1, Math.floor(ctx.sampleRate * durSec));
    var buf = ctx.createBuffer(1, len, ctx.sampleRate);
    var data = buf.getChannelData(0);
    for (var i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
    return buf;
  }

  function playDubSfx(sfxId, targetCtx, targetDest) {
    var ctx = targetCtx || getDubAudioCtx();
    if (!ctx) return;
    var dest = targetDest || ctx.destination;
    var t0 = ctx.currentTime;

    if (sfxId === 'boom') {
      // Deep explosion sub + filtered noise burst
      var osc = ctx.createOscillator();
      var gOsc = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(135, t0);
      osc.frequency.exponentialRampToValueAtTime(28, t0 + 0.62);
      gOsc.gain.setValueAtTime(0.42, t0);
      gOsc.gain.exponentialRampToValueAtTime(0.001, t0 + 0.68);
      osc.connect(gOsc); gOsc.connect(dest);
      osc.start(t0); osc.stop(t0 + 0.7);

      var ns = ctx.createBufferSource();
      ns.buffer = makeNoiseBuffer(ctx, 0.75);
      var lp = ctx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.setValueAtTime(920, t0);
      lp.frequency.exponentialRampToValueAtTime(110, t0 + 0.7);
      var gNs = ctx.createGain();
      gNs.gain.setValueAtTime(0.36, t0);
      gNs.gain.exponentialRampToValueAtTime(0.001, t0 + 0.74);
      ns.connect(lp); lp.connect(gNs); gNs.connect(dest);
      ns.start(t0); ns.stop(t0 + 0.75);
      return;
    }

    if (sfxId === 'laugh') {
      // Sitcom clap / chuckle burst + bouncy rimshot
      var claps = [0, 0.08, 0.16, 0.25, 0.34, 0.44];
      claps.forEach(function (dt, idx) {
        var n = ctx.createBufferSource();
        n.buffer = makeNoiseBuffer(ctx, 0.09);
        var bp = ctx.createBiquadFilter();
        bp.type = 'bandpass';
        bp.frequency.setValueAtTime(1100 + idx * 140, t0 + dt);
        bp.Q.setValueAtTime(1.8, t0 + dt);
        var gn = ctx.createGain();
        gn.gain.setValueAtTime(0.22, t0 + dt);
        gn.gain.exponentialRampToValueAtTime(0.001, t0 + dt + 0.085);
        n.connect(bp); bp.connect(gn); gn.connect(dest);
        n.start(t0 + dt); n.stop(t0 + dt + 0.09);

        var o = ctx.createOscillator();
        var go = ctx.createGain();
        o.type = 'triangle';
        o.frequency.setValueAtTime(340 + (idx % 2) * 90, t0 + dt);
        o.frequency.exponentialRampToValueAtTime(220, t0 + dt + 0.07);
        go.gain.setValueAtTime(0.09, t0 + dt);
        go.gain.exponentialRampToValueAtTime(0.001, t0 + dt + 0.08);
        o.connect(go); go.connect(dest);
        o.start(t0 + dt); o.stop(t0 + dt + 0.09);
      });
      return;
    }

    if (sfxId === 'slap') {
      // Crisp comic slap crack + punch thud
      var crack = ctx.createBufferSource();
      crack.buffer = makeNoiseBuffer(ctx, 0.14);
      var hp = ctx.createBiquadFilter();
      hp.type = 'highpass';
      hp.frequency.setValueAtTime(1400, t0);
      var gc = ctx.createGain();
      gc.gain.setValueAtTime(0.45, t0);
      gc.gain.exponentialRampToValueAtTime(0.001, t0 + 0.13);
      crack.connect(hp); hp.connect(gc); gc.connect(dest);
      crack.start(t0); crack.stop(t0 + 0.14);

      var thud = ctx.createOscillator();
      var gt = ctx.createGain();
      thud.type = 'sine';
      thud.frequency.setValueAtTime(260, t0);
      thud.frequency.exponentialRampToValueAtTime(70, t0 + 0.12);
      gt.gain.setValueAtTime(0.32, t0);
      gt.gain.exponentialRampToValueAtTime(0.001, t0 + 0.13);
      thud.connect(gt); gt.connect(dest);
      thud.start(t0); thud.stop(t0 + 0.14);
      return;
    }

    if (sfxId === 'dun') {
      // Dramatic DUN-DUN-DUUUN!
      var notes = [
        { f: 146.83, t: 0, d: 0.22 },
        { f: 138.59, t: 0.24, d: 0.22 },
        { f: 130.81, t: 0.48, d: 0.72 },
      ];
      notes.forEach(function (n) {
        [1, 1.5, 2].forEach(function (mult, mi) {
          var o = ctx.createOscillator();
          var f = ctx.createBiquadFilter();
          var g = ctx.createGain();
          o.type = mi === 0 ? 'sawtooth' : 'triangle';
          o.frequency.setValueAtTime(n.f * mult, t0 + n.t);
          f.type = 'lowpass';
          f.frequency.setValueAtTime(980, t0 + n.t);
          g.gain.setValueAtTime(mi === 0 ? 0.18 : 0.08, t0 + n.t);
          g.gain.exponentialRampToValueAtTime(0.001, t0 + n.t + n.d);
          o.connect(f); f.connect(g); g.connect(dest);
          o.start(t0 + n.t); o.stop(t0 + n.t + n.d + 0.02);
        });
      });
      return;
    }

    if (sfxId === 'scream') {
      // Dramatic cartoon/Wilhelm synth shriek
      var o1 = ctx.createOscillator();
      var lfo = ctx.createOscillator();
      var lfoG = ctx.createGain();
      var g1 = ctx.createGain();
      o1.type = 'sawtooth';
      o1.frequency.setValueAtTime(520, t0);
      o1.frequency.exponentialRampToValueAtTime(1180, t0 + 0.18);
      o1.frequency.exponentialRampToValueAtTime(640, t0 + 0.62);
      lfo.frequency.setValueAtTime(22, t0);
      lfoG.gain.setValueAtTime(48, t0);
      lfo.connect(lfoG); lfoG.connect(o1.frequency);
      var bp2 = ctx.createBiquadFilter();
      bp2.type = 'bandpass';
      bp2.frequency.setValueAtTime(1400, t0);
      bp2.Q.setValueAtTime(2.2, t0);
      g1.gain.setValueAtTime(0.24, t0);
      g1.gain.exponentialRampToValueAtTime(0.001, t0 + 0.66);
      o1.connect(bp2); bp2.connect(g1); g1.connect(dest);
      o1.start(t0); lfo.start(t0);
      o1.stop(t0 + 0.68); lfo.stop(t0 + 0.68);
      return;
    }

    if (sfxId === 'fail') {
      // Sad trombone wah-wah-wah-waaaah
      var seq = [
        { f: 233.08, t: 0, d: 0.24, end: 226 },
        { f: 220.0, t: 0.26, d: 0.24, end: 213 },
        { f: 207.65, t: 0.52, d: 0.24, end: 201 },
        { f: 196.0, t: 0.78, d: 0.66, end: 174 },
      ];
      seq.forEach(function (s) {
        var o = ctx.createOscillator();
        var lp3 = ctx.createBiquadFilter();
        var g = ctx.createGain();
        o.type = 'sawtooth';
        o.frequency.setValueAtTime(s.f, t0 + s.t);
        o.frequency.linearRampToValueAtTime(s.end, t0 + s.t + s.d);
        lp3.type = 'lowpass';
        lp3.frequency.setValueAtTime(860, t0 + s.t);
        g.gain.setValueAtTime(0.16, t0 + s.t);
        g.gain.exponentialRampToValueAtTime(0.001, t0 + s.t + s.d);
        o.connect(lp3); lp3.connect(g); g.connect(dest);
        o.start(t0 + s.t); o.stop(t0 + s.t + s.d + 0.02);
      });
    }
  }

  // ── 4. WebAudio Voice FX Graph (Zero-Drift Timeline Sync!) ──
  function makeDistortionCurve(amount) {
    var samples = 2048;
    var curve = new Float32Array(samples);
    var deg = Math.PI / 180;
    for (var i = 0; i < samples; i++) {
      var x = (i * 2) / samples - 1;
      curve[i] = ((3 + amount) * x * 20 * deg) / (Math.PI + amount * Math.abs(x));
    }
    return curve;
  }

  function playBufferWithVoiceFx(ctx, buffer, fxType, offsetSec, trackNodesOut, targetDest) {
    var src = ctx.createBufferSource();
    src.buffer = buffer;
    var cleanupOscs = [];
    var dest = targetDest || ctx.destination;

    if (fxType === 'villain') {
      var lowShelf = ctx.createBiquadFilter();
      lowShelf.type = 'lowshelf';
      lowShelf.frequency.value = 180;
      lowShelf.gain.value = 14;

      var lowPass = ctx.createBiquadFilter();
      lowPass.type = 'lowpass';
      lowPass.frequency.value = 1150;

      var shaper = ctx.createWaveShaper();
      shaper.curve = makeDistortionCurve(28);

      var ringGain = ctx.createGain();
      ringGain.gain.value = 0.85;
      var ringOsc = ctx.createOscillator();
      ringOsc.type = 'sine';
      ringOsc.frequency.value = 46;
      var ringDepth = ctx.createGain();
      ringDepth.gain.value = 0.24;
      ringOsc.connect(ringDepth);
      ringDepth.connect(ringGain.gain);
      ringOsc.start();
      cleanupOscs.push(ringOsc);

      var outG = ctx.createGain();
      outG.gain.value = 1.25;
      src.connect(lowShelf);
      lowShelf.connect(lowPass);
      lowPass.connect(shaper);
      shaper.connect(ringGain);
      ringGain.connect(outG);
      outG.connect(dest);
    } else if (fxType === 'chipmunk') {
      var hp = ctx.createBiquadFilter();
      hp.type = 'highpass';
      hp.frequency.value = 440;

      var peak1 = ctx.createBiquadFilter();
      peak1.type = 'peaking';
      peak1.frequency.value = 2150;
      peak1.Q.value = 1.6;
      peak1.gain.value = 12;

      var peak2 = ctx.createBiquadFilter();
      peak2.type = 'peaking';
      peak2.frequency.value = 3400;
      peak2.Q.value = 2.2;
      peak2.gain.value = 9;

      var delay = ctx.createDelay(0.05);
      delay.delayTime.value = 0.004;
      var lfo = ctx.createOscillator();
      lfo.type = 'sine';
      lfo.frequency.value = 19;
      var lfoG = ctx.createGain();
      lfoG.gain.value = 0.0014;
      lfo.connect(lfoG);
      lfoG.connect(delay.delayTime);
      lfo.start();
      cleanupOscs.push(lfo);

      var outC = ctx.createGain();
      outC.gain.value = 1.2;
      src.connect(hp);
      hp.connect(peak1);
      peak1.connect(peak2);
      peak2.connect(delay);
      delay.connect(outC);
      outC.connect(dest);
    } else if (fxType === 'radio') {
      var bp = ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.value = 1500;
      bp.Q.value = 2.5;

      var clip = ctx.createWaveShaper();
      clip.curve = makeDistortionCurve(70);

      var outR = ctx.createGain();
      outR.gain.value = 1.08;
      src.connect(bp);
      bp.connect(clip);
      clip.connect(outR);
      outR.connect(dest);
    } else if (fxType === 'cave') {
      var dry = ctx.createGain();
      dry.gain.value = 0.9;

      var dly = ctx.createDelay(0.6);
      dly.delayTime.value = 0.22;
      var fbLp = ctx.createBiquadFilter();
      fbLp.type = 'lowpass';
      fbLp.frequency.value = 1750;
      var fb = ctx.createGain();
      fb.gain.value = 0.44;
      var wet = ctx.createGain();
      wet.gain.value = 0.56;

      src.connect(dry);
      dry.connect(dest);
      src.connect(dly);
      dly.connect(fbLp);
      fbLp.connect(fb);
      fb.connect(dly);
      fbLp.connect(wet);
      wet.connect(dest);
    } else {
      var cleanG = ctx.createGain();
      cleanG.gain.value = 1.18;
      src.connect(cleanG);
      cleanG.connect(dest);
    }

    var safeOffset = Math.max(0, offsetSec || 0);
    if (safeOffset < buffer.duration) {
      src.start(0, safeOffset);
    }
    var handle = {
      stop: function () {
        try { src.stop(); } catch (e) {}
        cleanupOscs.forEach(function (o) {
          try { o.stop(); } catch (e) {}
        });
      },
    };
    if (trackNodesOut) trackNodesOut.push(handle);
    return handle;
  }

  function decodeUrlToBuffer(url) {
    if (!url) return Promise.resolve(null);
    if (audioBufferCache[url]) return Promise.resolve(audioBufferCache[url]);
    var ctx = getDubAudioCtx();
    if (!ctx) return Promise.resolve(null);
    return fetch(url)
      .then(function (r) {
        if (!r.ok) throw new Error('HTTP ' + r.status);
        return r.arrayBuffer();
      })
      .then(function (ab) {
        return ctx.decodeAudioData(ab.slice(0));
      })
      .then(function (decoded) {
        audioBufferCache[url] = decoded;
        return decoded;
      })
      .catch(function () {
        return null;
      });
  }

  function speakTtsLine(text, voiceFx) {
    if (!text || !window.speechSynthesis) return;
    try {
      var u = new SpeechSynthesisUtterance(text);
      u.lang = 'ru-RU';
      if (voiceFx === 'villain') { u.pitch = 0.45; u.rate = 0.88; }
      else if (voiceFx === 'chipmunk') { u.pitch = 1.85; u.rate = 1.24; }
      else if (voiceFx === 'radio') { u.pitch = 1.1; u.rate = 1.12; }
      else if (voiceFx === 'cave') { u.pitch = 0.72; u.rate = 0.84; }
      else { u.pitch = 1.0; u.rate = 1.04; }
      window.speechSynthesis.speak(u);
    } catch (e) {}
  }

  // ── 5. 60 FPS Canvas Animated Cinema Renderer (Built-in Scenes) ──
  function findActiveCue(scene, tSec) {
    var cues = (scene && scene.cues) || [];
    for (var i = 0; i < cues.length; i++) {
      if (tSec >= cues[i].startSec && tSec <= cues[i].endSec) return cues[i];
    }
    return null;
  }

  function findNextCue(scene, tSec) {
    var cues = (scene && scene.cues) || [];
    for (var i = 0; i < cues.length; i++) {
      if (cues[i].startSec > tSec) return cues[i];
    }
    return null;
  }

  function traceRoundRect(ctx, x, y, w, h, r) {
    var rad = Math.min(r, w / 2, h / 2);
    ctx.beginPath();
    ctx.moveTo(x + rad, y);
    ctx.lineTo(x + w - rad, y);
    ctx.quadraticCurveTo(x + w, y, x + w, y + rad);
    ctx.lineTo(x + w, y + h - rad);
    ctx.quadraticCurveTo(x + w, y + h, x + w - rad, y + h);
    ctx.lineTo(x + rad, y + h);
    ctx.quadraticCurveTo(x, y + h, x, y + h - rad);
    ctx.lineTo(x, y + rad);
    ctx.quadraticCurveTo(x, y, x + rad, y);
    ctx.closePath();
  }

  function drawBuiltinCinemaScene(canvas, scene, tSec, activeCue, energy, modeBadge) {
    if (!canvas || !scene) return;
    var ctx = canvas.getContext('2d');
    if (!ctx) return;
    var W = 640;
    var H = 360;
    if (canvas.width !== W) canvas.width = W;
    if (canvas.height !== H) canvas.height = H;

    var sid = scene.id || 'space_crisis';
    ctx.save();

    // 1. Thematic animated cinema backdrop
    if (sid === 'space_crisis') {
      var g1 = ctx.createLinearGradient(0, 0, 0, H);
      g1.addColorStop(0, '#040818');
      g1.addColorStop(1, '#120826');
      ctx.fillStyle = g1;
      ctx.fillRect(0, 0, W, H);
      // Warp stars
      for (var s = 0; s < 55; s++) {
        var ang = (s * 137.5) * Math.PI / 180;
        var dist = ((s * 23 + tSec * 140) % 340);
        var sx = W / 2 + Math.cos(ang) * dist;
        var sy = H * 0.44 + Math.sin(ang) * dist * 0.65;
        ctx.strokeStyle = 'rgba(186,230,253,' + Math.min(0.9, dist / 240) + ')';
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.moveTo(sx, sy);
        ctx.lineTo(sx + Math.cos(ang) * 14, sy + Math.sin(ang) * 9);
        ctx.stroke();
      }
      // Red alert klaxon pulse
      var alarm = 0.14 + 0.14 * Math.sin(tSec * 7.5);
      ctx.fillStyle = 'rgba(239,68,68,' + alarm.toFixed(3) + ')';
      ctx.fillRect(0, 0, W, H);
      // Bridge console
      ctx.fillStyle = '#0f172a';
      ctx.fillRect(0, H - 56, W, 56);
      for (var b = 0; b < 14; b++) {
        ctx.fillStyle = ((Math.floor(tSec * 4) + b) % 3 === 0) ? '#ef4444' : '#38bdf8';
        ctx.fillRect(28 + b * 42, H - 40, 26, 10);
      }
    } else if (sid === 'noir_alley') {
      var g2 = ctx.createLinearGradient(0, 0, 0, H);
      g2.addColorStop(0, '#090d16');
      g2.addColorStop(1, '#1b2434');
      ctx.fillStyle = g2;
      ctx.fillRect(0, 0, W, H);
      // Flickering neon sign
      var flick = Math.sin(tSec * 17) > -0.7 ? 1 : 0.3;
      ctx.fillStyle = 'rgba(244,63,94,' + (0.28 * flick) + ')';
      ctx.fillRect(42, 46, 128, 36);
      ctx.strokeStyle = 'rgba(251,113,133,' + flick + ')';
      ctx.lineWidth = 2;
      ctx.strokeRect(42, 46, 128, 36);
      ctx.fillStyle = 'rgba(255,228,230,' + flick + ')';
      ctx.font = 'bold 14px monospace';
      ctx.fillText('NOIR CAFE', 62, 69);
      // Slanted rain
      ctx.strokeStyle = 'rgba(148,163,184,0.34)';
      ctx.lineWidth = 1.2;
      for (var r = 0; r < 60; r++) {
        var rx = ((r * 37 + tSec * 120) % (W + 80)) - 40;
        var ry = ((r * 59 + tSec * 390) % (H + 40)) - 20;
        ctx.beginPath();
        ctx.moveTo(rx, ry);
        ctx.lineTo(rx - 8, ry + 22);
        ctx.stroke();
      }
    } else if (sid === 'anime_boss') {
      var g3 = ctx.createRadialGradient(W / 2, H / 2, 20, W / 2, H / 2, 360);
      g3.addColorStop(0, '#3b0764');
      g3.addColorStop(0.55, '#1e1b4b');
      g3.addColorStop(1, '#090514');
      ctx.fillStyle = g3;
      ctx.fillRect(0, 0, W, H);
      // Rotating manga speedlines
      ctx.save();
      ctx.translate(W / 2, H / 2);
      ctx.rotate(tSec * 0.65);
      for (var k = 0; k < 36; k++) {
        var a = (k / 36) * Math.PI * 2;
        ctx.strokeStyle = k % 2 === 0 ? 'rgba(56,189,248,0.28)' : 'rgba(168,85,247,0.3)';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(Math.cos(a) * 95, Math.sin(a) * 95);
        ctx.lineTo(Math.cos(a) * 420, Math.sin(a) * 420);
        ctx.stroke();
      }
      ctx.restore();
    } else if (sid === 'breaking_news') {
      var g4 = ctx.createLinearGradient(0, 0, W, H);
      g4.addColorStop(0, '#0f172a');
      g4.addColorStop(0.55, '#1e3a8a');
      g4.addColorStop(1, '#7f1d1d');
      ctx.fillStyle = g4;
      ctx.fillRect(0, 0, W, H);
      // Storm streaks on right half
      ctx.strokeStyle = 'rgba(224,242,254,0.3)';
      ctx.lineWidth = 2;
      for (var w = 0; w < 22; w++) {
        var wx = ((w * 63 + tSec * 420) % W);
        var wy = 50 + (w * 19) % 210;
        ctx.beginPath();
        ctx.moveTo(wx, wy);
        ctx.lineTo(wx + 48, wy - 10);
        ctx.stroke();
      }
      // Breaking News ticker bar
      ctx.fillStyle = '#dc2626';
      ctx.fillRect(0, H - 40, W, 28);
      ctx.fillStyle = '#facc15';
      ctx.fillRect(0, H - 40, 118, 28);
      ctx.fillStyle = '#111827';
      ctx.font = 'bold 12px monospace';
      ctx.fillText('LIVE · СРОЧНО', 10, H - 22);
      ctx.fillStyle = '#ffffff';
      var tickerX = W - ((tSec * 90) % (W + 460));
      ctx.fillText('МЕГА-ШТОРМ НАКРЫЛ ГОРОД +++ БАРСИК ВЫШЕЛ ЗА ХЛЕБОМ +++ ДИВАН НА ОРБИТЕ +++', tickerX, H - 22);
    } else if (sid === 'dream_interview') {
      var g5 = ctx.createLinearGradient(0, 0, 0, H);
      g5.addColorStop(0, '#1e1b4b');
      g5.addColorStop(1, '#0f172a');
      ctx.fillStyle = g5;
      ctx.fillRect(0, 0, W, H);
      // Office skyline windows
      ctx.fillStyle = 'rgba(148,163,184,0.12)';
      for (var c = 0; c < 8; c++) {
        ctx.fillRect(28 + c * 76, 36, 54, 150);
      }
      // Floating thought bubbles
      for (var tb = 0; tb < 6; tb++) {
        var bx = 90 + tb * 95 + Math.sin(tSec * 2 + tb) * 12;
        var by = 78 + Math.cos(tSec * 1.7 + tb) * 14;
        ctx.fillStyle = 'rgba(244,63,94,0.16)';
        ctx.beginPath();
        ctx.arc(bx, by, 14 + (tb % 3) * 5, 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (sid === 'gamer_court') {
      var g6 = ctx.createLinearGradient(0, 0, 0, H);
      g6.addColorStop(0, '#2a180a');
      g6.addColorStop(1, '#120b08');
      ctx.fillStyle = g6;
      ctx.fillRect(0, 0, W, H);
      // Projector evidence screen
      ctx.fillStyle = 'rgba(15,23,42,0.88)';
      ctx.fillRect(W / 2 - 120, 32, 240, 62);
      ctx.strokeStyle = '#facc15';
      ctx.lineWidth = 2;
      ctx.strokeRect(W / 2 - 120, 32, 240, 62);
      ctx.fillStyle = '#ef4444';
      ctx.font = 'bold 18px monospace';
      ctx.textAlign = 'center';
      ctx.fillText('УЛИКА #1: KDA 0 / 14 / 0', W / 2, 68);
      ctx.textAlign = 'left';
    } else if (sid === 'rain_romance') {
      var g7 = ctx.createLinearGradient(0, 0, 0, H);
      g7.addColorStop(0, '#13162d');
      g7.addColorStop(1, '#2d132c');
      ctx.fillStyle = g7;
      ctx.fillRect(0, 0, W, H);
      // Warm bokeh street lights + headlights
      var bokeh = [
        { x: 110, y: 80, r: 34, c: 'rgba(250,204,21,0.22)' },
        { x: 520, y: 92, r: 42, c: 'rgba(244,114,182,0.2)' },
        { x: 320 + Math.sin(tSec * 1.4) * 40, y: 120, r: 26, c: 'rgba(251,146,60,0.28)' },
      ];
      bokeh.forEach(function (bk) {
        ctx.fillStyle = bk.c;
        ctx.beginPath();
        ctx.arc(bk.x, bk.y, bk.r, 0, Math.PI * 2);
        ctx.fill();
      });
      ctx.strokeStyle = 'rgba(191,219,254,0.34)';
      for (var rn = 0; rn < 50; rn++) {
        var rnx = (rn * 29 + tSec * 70) % W;
        var rny = (rn * 47 + tSec * 360) % H;
        ctx.beginPath();
        ctx.moveTo(rnx, rny);
        ctx.lineTo(rnx - 4, rny + 18);
        ctx.stroke();
      }
    } else if (sid === 'useless_gadget') {
      var g8 = ctx.createLinearGradient(0, 0, W, H);
      g8.addColorStop(0, '#312e81');
      g8.addColorStop(0.5, '#701a75');
      g8.addColorStop(1, '#9a3412');
      ctx.fillStyle = g8;
      ctx.fillRect(0, 0, W, H);
      // Spinning price starburst
      ctx.save();
      ctx.translate(W - 95, 78);
      ctx.rotate(Math.sin(tSec * 4) * 0.16);
      ctx.fillStyle = '#facc15';
      ctx.beginPath();
      ctx.arc(0, 0, 44, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#991b1b';
      ctx.font = 'bold 14px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('9 999 ₽', 0, 5);
      ctx.restore();
      ctx.textAlign = 'left';
    } else if (sid === 'kitchen_fire') {
      var g9 = ctx.createLinearGradient(0, 0, 0, H);
      g9.addColorStop(0, '#1c0b0b');
      g9.addColorStop(1, '#7c2d12');
      ctx.fillStyle = g9;
      ctx.fillRect(0, 0, W, H);
      // Stylized rising flames
      for (var fl = 0; fl < 16; fl++) {
        var fx = fl * 44 + 12;
        var fh = 55 + Math.sin(tSec * 9 + fl * 1.4) * 24;
        ctx.fillStyle = fl % 2 === 0 ? 'rgba(239,68,68,0.48)' : 'rgba(250,204,21,0.42)';
        ctx.beginPath();
        ctx.moveTo(fx - 26, H);
        ctx.quadraticCurveTo(fx, H - fh * 1.5, fx + 26, H);
        ctx.fill();
      }
    } else {
      // heist_century or generic vault stage
      var g10 = ctx.createLinearGradient(0, 0, 0, H);
      g10.addColorStop(0, '#090d18');
      g10.addColorStop(1, '#181828');
      ctx.fillStyle = g10;
      ctx.fillRect(0, 0, W, H);
      // Crisscrossing red vault lasers
      ctx.strokeStyle = 'rgba(239,68,68,0.65)';
      ctx.lineWidth = 2;
      for (var lz = 0; lz < 6; lz++) {
        var ly1 = 42 + lz * 46 + Math.sin(tSec * 2.5 + lz) * 16;
        var ly2 = 300 - lz * 40 + Math.cos(tSec * 2 + lz) * 16;
        ctx.beginPath();
        ctx.moveTo(0, ly1);
        ctx.lineTo(W, ly2);
        ctx.stroke();
      }
    }

    // 2. Expressive Animated Character Silhouettes on Stage
    var roles = scene.roles || [];
    var count = Math.max(1, roles.length);
    var spacing = W / (count + 1);
    var activeIdx = activeCue ? activeCue.roleIndex : -1;

    for (var ri = 0; ri < count; ri++) {
      var role = roles[ri];
      var isSpeaking = ri === activeIdx;
      var cx = spacing * (ri + 1);
      var bob = Math.sin(tSec * (isSpeaking ? 9 : 2.6) + ri * 1.9) * (isSpeaking ? 5 : 2.5);
      var cy = H * 0.57 + bob;
      var scale = isSpeaking ? 1.13 : 0.92;
      var col = role.color || '#ef4444';

      // Spotlight cone for speaking character
      if (isSpeaking) {
        var cone = ctx.createLinearGradient(cx, 0, cx, H);
        cone.addColorStop(0, 'rgba(255,255,255,0.28)');
        cone.addColorStop(1, 'rgba(255,255,255,0.01)');
        ctx.fillStyle = cone;
        ctx.beginPath();
        ctx.moveTo(cx - 26, 0);
        ctx.lineTo(cx + 26, 0);
        ctx.lineTo(cx + 108, H);
        ctx.lineTo(cx - 108, H);
        ctx.closePath();
        ctx.fill();
      }

      ctx.save();
      ctx.translate(cx, cy);
      ctx.scale(scale, scale);

      // Speaking soundwave rings
      if (isSpeaking) {
        var pulse = (tSec * 3) % 1;
        ctx.strokeStyle = col;
        ctx.globalAlpha = (1 - pulse) * 0.72;
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(0, -18, 44 + pulse * 36, 0, Math.PI * 2);
        ctx.stroke();
        ctx.globalAlpha = 1;
      }

      // Shoulders silhouette
      ctx.fillStyle = isSpeaking ? '#131d36' : 'rgba(11,17,32,0.85)';
      ctx.strokeStyle = isSpeaking ? col : 'rgba(255,255,255,0.24)';
      ctx.lineWidth = isSpeaking ? 3.5 : 2;
      traceRoundRect(ctx, -44, 20, 88, 62, 26);
      ctx.fill();
      ctx.stroke();

      // Head circle
      ctx.beginPath();
      ctx.arc(0, -18, 36, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Eyes
      ctx.fillStyle = isSpeaking ? '#fff' : '#94a3b8';
      ctx.beginPath();
      ctx.arc(-12, -24, 4.2, 0, Math.PI * 2);
      ctx.arc(12, -24, 4.2, 0, Math.PI * 2);
      ctx.fill();

      // Animated Mouth (reacts dynamically on active cue & mic/audio energy)
      var mouthOpen = isSpeaking
        ? (5 + Math.abs(Math.sin(tSec * 18 + ri)) * 10 + (energy || 0) * 8)
        : 2;
      ctx.fillStyle = isSpeaking ? col : '#64748b';
      ctx.beginPath();
      ctx.ellipse(0, -4, isSpeaking ? 12 : 7, Math.min(16, mouthOpen), 0, 0, Math.PI * 2);
      ctx.fill();

      // Role Number Crest (clean 35mm cinema typography)
      ctx.font = 'bold 13px monospace';
      ctx.fillStyle = isSpeaking ? '#fef3c7' : '#94a3b8';
      ctx.textAlign = 'center';
      ctx.fillText('R' + dubRoleCode(ri), 0, 56);

      // Role Name Plate
      ctx.fillStyle = isSpeaking ? col : 'rgba(15,23,42,0.88)';
      traceRoundRect(ctx, -58, 74, 116, 22, 9);
      ctx.fill();
      ctx.fillStyle = isSpeaking ? '#080e1a' : '#e2e8f0';
      ctx.font = 'bold 11px sans-serif';
      var shortName = (role.name || '').length > 16 ? role.name.slice(0, 15) + '…' : (role.name || '');
      ctx.fillText(shortName, 0, 89);

      // Emotion tag floating above speaking character
      if (isSpeaking && activeCue && activeCue.emotion) {
        ctx.fillStyle = 'rgba(0,0,0,0.78)';
        traceRoundRect(ctx, -72, -82, 144, 22, 11);
        ctx.fill();
        ctx.strokeStyle = col;
        ctx.lineWidth = 1.5;
        ctx.stroke();
        ctx.fillStyle = '#fef08a';
        ctx.font = 'bold 11px sans-serif';
        ctx.fillText(activeCue.emotion.slice(0, 20), 0, -67);
      }

      ctx.restore();
    }

    // 3. Cinema letterbox vignette & tally badge
    ctx.fillStyle = 'rgba(0,0,0,0.45)';
    ctx.fillRect(0, 0, W, 24);
    ctx.fillStyle = '#e2e8f0';
    ctx.font = 'bold 11px monospace';
    ctx.textAlign = 'center';
    ctx.fillText((scene.title || '').toUpperCase().slice(0, 32), W / 2, 16);
    ctx.restore();
  }

  // ── 6. Helpers ──
  function fmtSec(sec) {
    var s = Math.max(0, Number(sec) || 0);
    var m = Math.floor(s / 60);
    var rem = (s % 60).toFixed(1);
    if (Number(rem) < 10) rem = '0' + rem;
    return String(m).padStart(2, '0') + ':' + rem;
  }

  function findPlayer(snap, pid) {
    var arr = (snap && snap.players) || [];
    for (var i = 0; i < arr.length; i++) {
      if (arr[i].playerId === pid) return arr[i];
    }
    return null;
  }

  function timerPillHtml(endsAtMs) {
    if (!endsAtMs) return '';
    var sec = API.timeLeftSec(endsAtMs);
    var cls = sec <= 5 ? ' danger' : (sec <= 15 ? ' warn' : '');
    return '<span class="p-timer' + cls + '" data-countdown-ms="' + endsAtMs + '">⏱ ' + API.fmtTimer(sec) + '</span>';
  }

  var TIMELINE_SHORT_EMOTION = {
    'пафосное вступление': 'Пафос',
    'резкое удивление': 'Удивление',
    'подозрительный шёпот': 'Шёпот',
    'бурный спор': 'Спор',
    'неожиданное признание': 'Признание',
    'драматическая пауза': 'Пауза',
    'паника на максимуме': 'Паника',
    'эпический финал': 'Финал',
    'героический пафос': 'Пафос',
    'ледяной робот': 'Робот',
    'истеричная паника': 'Паника',
    'командный крик': 'Приказ',
    'вежливый сарказм': 'Сарказм',
    'визг ужаса': 'Ужас',
    'безумная отвага': 'Отвага',
    'сухой отчёт': 'Отчёт',
    'ироничный сарказм': 'Сарказм',
    'шок и паника': 'Шок',
  };

  function formatTimelineCueLabel(cue, cueIdx, widthPct) {
    var raw = String((cue && cue.emotion) || '').trim();
    var numTag = '#' + (cueIdx + 1);
    var maxChars = Math.floor((widthPct * 6.4 - 10) / 6.3);
    if (!raw || maxChars < 4) return numTag;
    if (raw.length <= maxChars) return raw;
    var mapped = TIMELINE_SHORT_EMOTION[raw.toLowerCase()];
    if (mapped && mapped.length <= maxChars) return mapped;
    var words = raw.split(/\s+/).filter(function (w) { return w.length >= 3; });
    for (var wi = words.length - 1; wi >= 0; wi--) {
      if (words[wi].length <= maxChars) return words[wi];
    }
    return numTag;
  }

  function timelineHtml(scene, myRoleIndex, sfxCues, playheadId) {
    var dur = Math.max(1, scene.durationSec || 25);
    var roles = scene.roles || [];
    var cues = scene.cues || [];
    var lanes = roles.map(function (r) {
      var mineTag = r.index === myRoleIndex ? ' (ТЫ)' : '';
      var trackLabel = dubRoleCode(r.index) + ' · ' + r.name + mineTag;
      var blocks = cues
        .filter(function (c) { return c.roleIndex === r.index; })
        .map(function (c, cIdx) {
          var leftPct = ((c.startSec / dur) * 100).toFixed(2);
          var widthNum = Math.max(2.5, ((c.endSec - c.startSec) / dur) * 100);
          var widthPct = widthNum.toFixed(2);
          var cueTip = r.name + ' (' + c.startSec.toFixed(1) + '–' + c.endSec.toFixed(1) + 'с) · ' + c.emotion + (c.text ? (' — ' + c.text) : '');
          var pillLabel = formatTimelineCueLabel(c, cIdx, widthNum);
          return '<div class="dub-tl-cue" data-tl-cue="' + API.esc(c.id) + '" title="' + API.esc(cueTip) + '" style="left:' + leftPct + '%;width:' + widthPct + '%;background:' + API.esc(r.color) + '">' +
            API.esc(pillLabel) +
          '</div>';
        }).join('');
      return '<div class="dub-tl-row">' +
        '<div class="dub-tl-track-lbl" style="color:' + API.esc(r.color) + '" title="' + API.esc(trackLabel) + '">' +
          '<span class="dub-role-dot" style="background:' + API.esc(r.color) + ';margin-right:6px"></span>' + API.esc(trackLabel) +
        '</div>' +
        '<div class="dub-tl-lane">' + blocks + '</div>' +
      '</div>';
    }).join('');

    var sfxDots = (sfxCues || []).map(function (st) {
      var info = SFX_MAP[st.sfx];
      var leftPct = Math.min(98, Math.max(2, (st.t / dur) * 100)).toFixed(2);
      return '<span class="dub-tl-sfx-dot" style="left:' + leftPct + '%" title="' + API.esc((info ? info.label : st.sfx) + ' @ ' + st.t + 'с') + '">' +
        (info ? dubIcon(info.icon, 'dub-ico-xs') : '●') +
      '</span>';
    }).join('');

    return '<div class="dub-timeline">' +
      lanes +
      '<div class="dub-tl-row">' +
        '<div class="dub-tl-track-lbl" style="font-size:10px;font-family:var(--mono);color:#fde68a">SFX-дорожка</div>' +
        '<div class="dub-tl-sfx-lane" id="' + API.esc(playheadId) + 'SfxLane">' + sfxDots + '</div>' +
      '</div>' +
      '<div class="dub-playhead-rail">' +
        '<div class="dub-playhead" id="' + API.esc(playheadId) + '"></div>' +
      '</div>' +
    '</div>';
  }

  function stageHtml(scene, prefix, modeBadge) {
    var inner = '';
    if (scene.sourceType === 'builtin_anim') {
      inner = '<canvas id="' + prefix + 'Canvas"></canvas>';
    } else if (scene.sourceType === 'youtube' && scene.youtubeId) {
      inner = '<div id="' + prefix + 'YtHost" class="dub-yt-host"></div>';
    } else {
      inner = '<video id="' + prefix + 'Video" src="' + API.esc(scene.videoUrl) + '" playsinline preload="auto"></video>';
    }
    return '<div class="dub-film-frame">' +
      '<div class="dub-stage-inner">' +
        inner +
        '<div class="dub-stage-hud">' +
          '<span class="dub-tc" id="' + prefix + 'Tc">00:00.0 / ' + fmtSec(scene.durationSec) + '</span>' +
          '<span class="dub-tc" style="border-color:rgba(239,68,68,0.55);color:#fecaca" id="' + prefix + 'Badge">' + API.esc(modeBadge) + '</span>' +
        '</div>' +
        '<div class="dub-sfx-pop" id="' + prefix + 'SfxPop"></div>' +
        '<div class="dub-sub-overlay hidden" id="' + prefix + 'SubOv"></div>' +
        '<div class="dub-countdown-ov hidden" id="' + prefix + 'Countdown"></div>' +
      '</div>' +
    '</div>';
  }

  // ── 7. Cleanup Routines ──
  function stopRecordingSession(keepBlob) {
    if (recState.rafId) { cancelAnimationFrame(recState.rafId); recState.rafId = 0; }
    if (recState.countdownTimer) { clearTimeout(recState.countdownTimer); recState.countdownTimer = 0; }
    if (!keepBlob && recState.ytTimeoutTimer) { clearTimeout(recState.ytTimeoutTimer); recState.ytTimeoutTimer = 0; }
    recState.isCountingDown = false;
    recState.isPreviewing = false;
    if (recState.mediaRecorder && recState.mediaRecorder.state !== 'inactive') {
      try { recState.mediaRecorder.stop(); } catch (e) {}
    }
    recState.isRecording = false;
    if (recState.mediaStream) {
      recState.mediaStream.getTracks().forEach(function (tr) { try { tr.stop(); } catch (e) {} });
      recState.mediaStream = null;
    }
    if (recState.micSource) {
      try { recState.micSource.disconnect(); } catch (e) {}
      recState.micSource = null;
    }
    recState.analyser = null;
    recState.previewSources.forEach(function (h) { try { h.stop(); } catch (e) {} });
    recState.previewSources = [];
    if (window.speechSynthesis) { try { window.speechSynthesis.cancel(); } catch (e) {} }

    var v = document.getElementById('dubRecVideo');
    if (v && v.pause) { try { v.pause(); } catch (e) {} }
    if (recState.ytPlayer && recState.ytPlayer.pauseVideo) {
      try { recState.ytPlayer.pauseVideo(); } catch (e) {}
    }

    if (!keepBlob) {
      if (recState.recordedUrl) {
        try { URL.revokeObjectURL(recState.recordedUrl); } catch (e) {}
      }
      recState.recordedBlob = null;
      recState.recordedUrl = '';
      recState.recordedDuration = 0;
      recState.sfxCues = [];
      recState.textLines = {};
      recState.submitted = false;
      recState.uploadingTake = false;
      if (recState.ytPlayer && recState.ytPlayer.destroy) {
        try { recState.ytPlayer.destroy(); } catch (e) {}
      }
      recState.ytPlayer = null;
      recState.ytReady = false;
    }
  }

  function stopPremiereSession(destroyYt) {
    if (premState.rafId) { cancelAnimationFrame(premState.rafId); premState.rafId = 0; }
    if (premState.leadTimer) { clearTimeout(premState.leadTimer); premState.leadTimer = 0; }
    premState.playing = false;
    premState.activeSources.forEach(function (h) { try { h.stop(); } catch (e) {} });
    premState.activeSources = [];
    if (window.speechSynthesis) { try { window.speechSynthesis.cancel(); } catch (e) {} }
    var v = document.getElementById('dubPremVideo');
    if (v && v.pause) { try { v.pause(); } catch (e) {} }
    if (premState.ytPlayer && premState.ytPlayer.pauseVideo) {
      try { premState.ytPlayer.pauseVideo(); } catch (e) {}
    }
    if (destroyYt) {
      if (premState.ytTimeoutTimer) { clearTimeout(premState.ytTimeoutTimer); premState.ytTimeoutTimer = 0; }
      if (premState.ytPlayer && premState.ytPlayer.destroy) {
        try { premState.ytPlayer.destroy(); } catch (e) {}
      }
      premState.ytPlayer = null;
      premState.ytReady = false;
      premState.seq = -1;
    }
  }

  // ── 8. LOBBY RENDERER (Clapperboard Hero + Director's Chairs + Collapsible Console) ──
  function oscarStatuetteSvg(size, variant) {
    var s = size || 38;
    var hi = '#fef08a';
    var mid = '#f59e0b';
    var dark = '#b45309';
    var base = '#2b1c14';
    var op = '1';
    if (variant === 'silver') {
      hi = '#f8fafc'; mid = '#cbd5e1'; dark = '#64748b';
    } else if (variant === 'bronze') {
      hi = '#fed7aa'; mid = '#ea580c'; dark = '#9a3412';
    } else if (variant === 'dim') {
      hi = '#d6b779'; mid = '#8b6d3c'; dark = '#523e20'; op = '0.72';
    }
    return '<svg class="dub-oscar-stat" width="' + s + '" height="' + Math.round(s * 1.45) + '" viewBox="0 0 40 58" fill="none" style="opacity:' + op + '" aria-hidden="true">' +
      '<ellipse cx="20" cy="54" rx="13" ry="3.2" fill="' + base + '" stroke="' + mid + '" stroke-width="1.2"/>' +
      '<rect x="11" y="45" width="18" height="8" rx="1.8" fill="' + base + '" stroke="' + mid + '" stroke-width="1.2"/>' +
      '<rect x="14" y="48" width="12" height="2.4" rx="1" fill="' + hi + '" opacity="0.75"/>' +
      '<polygon points="15,45 17,32 20,32 19,45" fill="' + dark + '"/>' +
      '<polygon points="20,32 23,32 25,45 21,45" fill="' + mid + '"/>' +
      '<path d="M13 18 C13 15 16 14 20 14 C24 14 27 15 27 18 L25 32 L15 32 Z" fill="' + mid + '"/>' +
      '<path d="M16 15 L20 14 L23 32 L17 32 Z" fill="' + hi + '" opacity="0.72"/>' +
      '<path d="M13 19 L17 24 L23 24 L27 19" stroke="' + dark + '" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/>' +
      '<circle cx="20" cy="8.5" r="4.5" fill="' + mid + '"/>' +
      '<path d="M18.2 6.4 A3 3 0 0 1 21.8 6.4" stroke="' + hi + '" stroke-width="1.4" stroke-linecap="round"/>' +
      '<line x1="20" y1="18" x2="20" y2="44" stroke="' + hi + '" stroke-width="1" opacity="0.55"/>' +
    '</svg>';
  }

  function clapperboardSvgHtml(roundNum) {
    return '<svg class="dub-clapper-svg' + (startingGame ? ' snapped' : '') + '" id="dubClapperSvg" viewBox="0 0 128 116" fill="none" aria-hidden="true">' +
      '<g class="dub-clap-arm">' +
        '<rect x="10" y="22" width="108" height="16" rx="3" fill="#faf5f0" stroke="#f59e0b" stroke-width="1.5"/>' +
        '<polygon points="18,22 30,22 22,38 10,38" fill="#161114"/>' +
        '<polygon points="42,22 54,22 46,38 34,38" fill="#161114"/>' +
        '<polygon points="66,22 78,22 70,38 58,38" fill="#161114"/>' +
        '<polygon points="90,22 102,22 94,38 82,38" fill="#161114"/>' +
      '</g>' +
      '<rect x="10" y="38" width="108" height="14" rx="2" fill="#faf5f0" stroke="#f59e0b" stroke-width="1.4"/>' +
      '<polygon points="10,38 22,38 30,52 18,52" fill="#161114"/>' +
      '<polygon points="34,38 46,38 54,52 42,52" fill="#161114"/>' +
      '<polygon points="58,38 70,38 78,52 66,52" fill="#161114"/>' +
      '<polygon points="82,38 94,38 102,52 90,52" fill="#161114"/>' +
      '<rect x="10" y="51" width="108" height="58" rx="6" fill="#140e11" stroke="#f59e0b" stroke-width="1.8"/>' +
      '<line x1="16" y1="68" x2="112" y2="68" stroke="rgba(245,158,11,0.34)" stroke-width="1.2"/>' +
      '<line x1="16" y1="86" x2="112" y2="86" stroke="rgba(245,158,11,0.34)" stroke-width="1.2"/>' +
      '<line x1="64" y1="68" x2="64" y2="104" stroke="rgba(245,158,11,0.3)" stroke-width="1.2"/>' +
      '<circle cx="17" cy="40" r="3.4" fill="#fbbf24" stroke="#161114" stroke-width="1.4"/>' +
      '<text x="20" y="63" fill="#fde68a" font-family="monospace" font-size="8.5" font-weight="800">STUDIO A · 35MM</text>' +
      '<text x="20" y="81" fill="#c7b5bd" font-family="monospace" font-size="7.5" font-weight="700">TAKE</text>' +
      '<text x="70" y="81" fill="#c7b5bd" font-family="monospace" font-size="7.5" font-weight="700">REC</text>' +
      '<text x="20" y="100" fill="#fef08a" font-family="monospace" font-size="13" font-weight="800">#' + String(roundNum || 1) + '</text>' +
      '<circle cx="75" cy="95" r="4" fill="#ef4444"/>' +
      '<text x="83" y="99" fill="#fecaca" font-family="monospace" font-size="9" font-weight="800">LIVE</text>' +
    '</svg>';
  }

  function renderConfigSummaryText(g) {
    var cfg = g.config || {};
    var modeTxt = cfg.mode === 'improv' ? 'Импровизация' : 'По сценарию';
    var volTxt = cfg.origVolume ? (cfg.origVolume + '%') : '0%';
    return 'Настройки пульта · ' + modeTxt + ' · ' + (cfg.recordSeconds || 90) + 'с в студии · Оригинал ' + volTxt;
  }

  function renderSelectedBannerHtml(g, snap, isHost) {
    var sc = g.scene || { title: 'Сцена', description: '', category: 'Кино', durationSec: 25, roles: [] };
    var modeHtml = g.config.mode === 'improv' ? (dubIcon('spark', 'dub-ico-sm') + ' Импровизация') : (dubIcon('book', 'dub-ico-sm') + ' По сценарию');
    var rolesCount = (sc.roles || []).length;
    var playersCount = snap && snap.players ? snap.players.length : 0;
    return '<div class="dub-clapper-hero">' +
      '<div class="dub-clapper-left">' +
        '<button type="button" class="dub-clapper-trigger" id="dubClapperBtn" title="Хлопнуть хлопушкой!">' +
          clapperboardSvgHtml(g.roundNumber) +
        '</button>' +
        '<div class="dub-slate-info">' +
          '<div class="dub-slate-grid">' +
            '<span class="dub-onair-pill"><span class="dub-onair-dot"></span> ДУБЛЬ #' + g.roundNumber + '</span>' +
            '<span class="dub-cat-pill">' + API.esc(sc.category || 'Кино') + '</span>' +
            (g.isBattleMode ? '<span class="p-badge" style="border-color:#f59e0b;color:#fde68a">' + dubIcon('bolt', 'dub-ico-sm') + ' Баттл-роли</span>' : '') +
          '</div>' +
          '<h1 class="dub-slate-title">' + API.esc(sc.title) + '</h1>' +
          (sc.description ? '<div class="dub-slate-desc">' + API.esc(sc.description) + '</div>' : '') +
          '<div class="dub-slate-chips">' +
            '<span class="dub-slate-chip">' + dubIcon('clock', 'dub-ico-sm') + ' ' + sc.durationSec + 'с</span>' +
            '<span class="dub-slate-chip">' + modeHtml + '</span>' +
            '<span class="dub-slate-chip">' + dubIcon('mic', 'dub-ico-sm') + ' Ролей: ' + rolesCount + '</span>' +
            '<span class="dub-slate-chip">' + dubIcon('users', 'dub-ico-sm') + ' В студии: <b id="dubLobbyPlayerCount">' + playersCount + '</b></span>' +
          '</div>' +
        '</div>' +
      '</div>' +
      '<div class="dub-clapper-cta" id="dubLobbyFooter">' +
        (isHost
          ? '<button type="button" class="dub-motor-btn" id="dubStartBtn"' + (startingGame ? ' disabled' : '') + '><span class="dub-btn-dot" aria-hidden="true"></span>МОТОР!</button>' +
            '<button type="button" class="p-btn p-btn-ghost p-btn-sm" id="dubAssignBtn">' + dubIcon('users') + ' Кастинг ролей</button>'
          : '<span class="p-badge" style="border-color:#f59e0b;color:#fde68a;padding:9px 14px">Ждём команду «МОТОР!» от хоста</span>') +
      '</div>' +
    '</div>';
  }

  function renderRolesGridHtml(snap, g, meId) {
    var roles = (g.scene && g.scene.roles) || [];
    var assign = g.roleAssignments || {};
    var players = snap.players || [];
    return roles.map(function (r) {
      var occupants = players.filter(function (p) { return assign[p.playerId] === r.index; });
      var isMine = assign[meId] === r.index;
      var cueCount = ((g.scene && g.scene.cues) || []).filter(function (c) { return c.roleIndex === r.index; }).length;
      return '<button type="button" class="dub-role-card' + (isMine ? ' mine' : '') + '" data-dub-role="' + r.index + '" style="border-color:' + (isMine ? API.esc(r.color) : 'rgba(245,158,11,0.24)') + '">' +
        '<div class="dub-chair-back" style="border-top:4px solid ' + API.esc(r.color) + '">' +
          '<div class="p-between" style="padding:0 4px">' +
            '<span class="dub-role-num" style="color:' + API.esc(r.color) + '">' + dubIcon('mic', 'dub-ico-sm') + ' РОЛЬ ' + dubRoleCode(r.index) + '</span>' +
            '<span class="p-badge" style="border-color:' + API.esc(r.color) + ';color:' + API.esc(r.color) + '">' + cueCount + ' репл.</span>' +
          '</div>' +
          '<div class="dub-chair-title">' + API.esc(r.name) + '</div>' +
        '</div>' +
        '<div class="dub-chair-plate">' +
          '<span class="dub-chair-plate-lbl">' + (isMine ? 'ТВОЁ КРЕСЛО' : 'КРЕСЛО АКТЁРА') + '</span>' +
          '<div style="display:flex;gap:5px;flex-wrap:wrap">' +
            (occupants.length
              ? occupants.map(function (p) {
                  return '<span class="dub-role-chip" style="border-color:' + API.esc(p.color) + '">' +
                    '<span class="dub-role-dot" style="background:' + API.esc(p.color) + '"></span>' +
                    API.esc(p.name) + (p.playerId === meId ? ' (ты)' : '') +
                  '</span>';
                }).join('')
              : '<span class="dub-chair-empty">Свободно · нажми чтобы сесть</span>') +
          '</div>' +
        '</div>' +
      '</button>';
    }).join('');
  }

  function renderSearchResultsHtml(isHost) {
    if (searchLoading) {
      return '<div class="p-badge" style="justify-content:center;padding:18px;width:100%"><span class="dub-spin"></span> Ищем бесплатные видеоклипы в Internet Archive и Wikimedia Commons...</div>';
    }
    if (searchError) {
      return '<div class="p-badge" style="justify-content:center;padding:14px;width:100%;border-color:#ef4444;color:#fecaca">' + API.esc(searchError) + '</div>';
    }
    if (!searchResults.length) {
      return '<div style="font-size:12px;color:#94a3b8;padding:10px 4px">Выбери тему выше (<b>мультики</b>, <b>космос</b>, <b>нуар</b>, <b>котики</b>, <b>экшен</b>) или введи свой запрос на русском / английском!</div>';
    }
    return '<div class="dub-search-grid">' +
      searchResults.map(function (item, idx) {
        var srcBadge = item.source === 'archive' ? 'Archive.org' : 'Wikimedia';
        var reelPh =
          '<div class="dub-reel-ph" aria-hidden="true">' +
            '<svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round">' + DUB_ICON_PATHS.reel + '</svg>' +
            '<span>35MM REEL</span>' +
          '</div>';
        var thumb =
          '<div class="dub-clip-thumb-wrap' + (item.thumbUrl ? ' loading' : '') + '">' +
            reelPh +
            (item.thumbUrl ? '<img class="dub-clip-thumb" src="' + API.esc(item.thumbUrl) + '" alt="" loading="lazy">' : '') +
          '</div>';
        return '<div class="dub-clip-card">' +
          thumb +
          '<div class="p-between">' +
            '<span class="dub-cat-pill">' + srcBadge + '</span>' +
            '<span style="font-family:var(--mono);font-size:11px;color:#94a3b8">' + item.durationSec + 'с</span>' +
          '</div>' +
          '<div style="font-size:12px;font-weight:800;color:#fff;line-height:1.3">' + API.esc(item.title) + '</div>' +
          (item.description ? '<div style="font-size:11px;color:#94a3b8;line-height:1.3">' + API.esc(item.description.slice(0, 72)) + '</div>' : '') +
          '<button type="button" class="p-btn p-btn-gold p-btn-sm" data-dub-pick-search="' + idx + '"' + (isHost ? '' : ' disabled') + '>' + dubIcon('film') + ' Выбрать клип</button>' +
        '</div>';
      }).join('') +
    '</div>';
  }

  // ── Script / .srt / .vtt Parser & Groq Whisper Helper ──
  function parseTimecodeToSec(hStr, mStr, sStr, msStr) {
    var h = hStr ? Number(hStr) : 0;
    var m = Number(mStr) || 0;
    var s = Number(sStr) || 0;
    var msNorm = String(msStr || '0').slice(0, 3);
    while (msNorm.length < 3) msNorm += '0';
    return h * 3600 + m * 60 + s + (Number(msNorm) || 0) / 1000;
  }

  function stripSubtitleTags(raw) {
    return String(raw || '')
      .replace(/\{\\[^}]*\}/g, '')
      .replace(/<[^>]+>/g, '')
      .replace(/\s+/g, ' ')
      .trim();
  }

  function inferCueEmotion(text, idx) {
    if (/\?!|!\?/.test(text)) return 'Шок и паника';
    if (/!/.test(text)) return 'Экспрессия';
    if (/\?/.test(text)) return 'Удивление';
    if (/\.\.\.|…/.test(text)) return 'Драматическая пауза';
    return SCRIPT_EMOTIONS[idx % SCRIPT_EMOTIONS.length];
  }

  function extractSpeakerAndText(rawLine, roles, speakerMap, nextSpeakerRef, fallbackIdx) {
    var roleCount = Math.max(1, roles.length);
    var line = String(rawLine || '').trim().replace(/^[-–—]\s*/, '').trim();

    var numMatch = line.match(/^(\d{1,2})\s*:\s*(.+)$/);
    if (numMatch) {
      var num = Number(numMatch[1]);
      var numText = numMatch[2].trim();
      if (num >= 1 && numText) {
        return { roleIndex: (num - 1) % roleCount, text: numText };
      }
    }

    var nameMatch = line.match(/^([A-Za-zА-Яа-яЁё][A-Za-zА-Яа-яЁё0-9 ._\-]{0,24})\s*:\s*(.+)$/);
    if (nameMatch) {
      var spRaw = nameMatch[1].trim();
      var spText = nameMatch[2].trim();
      if (spRaw && spText && !/^https?$/i.test(spRaw)) {
        var spKey = spRaw.toLowerCase();
        var matchedRole = -1;
        for (var ri = 0; ri < roles.length; ri++) {
          var rName = String((roles[ri] && roles[ri].name) || '').toLowerCase();
          if (rName && (rName === spKey || rName.indexOf(spKey) !== -1 || spKey.indexOf(rName) !== -1)) {
            matchedRole = ri;
            break;
          }
        }
        if (matchedRole >= 0) {
          return { roleIndex: matchedRole, text: spText };
        }
        if (speakerMap[spKey] === undefined) {
          speakerMap[spKey] = nextSpeakerRef.n % roleCount;
          nextSpeakerRef.n += 1;
        }
        return { roleIndex: speakerMap[spKey], text: spText };
      }
    }

    return { roleIndex: fallbackIdx % roleCount, text: line };
  }

  function parseDubScriptText(rawText, scene) {
    var durationSec = Math.max(10, Math.min(60, Math.round((scene && scene.durationSec) || 25)));
    var startSecOffset = Math.max(0, Number((scene && scene.startSec) || 0) || 0);
    var roles = (scene && Array.isArray(scene.roles) && scene.roles.length)
      ? scene.roles
      : [
          { index: 0, name: 'Главный герой' },
          { index: 1, name: 'Соперник' },
          { index: 2, name: 'Голос за кадром' },
        ];
    var speakerMap = {};
    var nextSpeakerRef = { n: 0 };

    var cleaned = String(rawText || '').replace(/^\uFEFF/, '');
    var allLines = cleaned.split(/\r?\n/);
    var tcRe = /^\s*(?:(\d{1,2}):)?(\d{1,2}):(\d{2})[.,](\d{1,3})\s*-->\s*(?:(\d{1,2}):)?(\d{1,2}):(\d{2})[.,](\d{1,3})(?:\s.*)?$/;
    var srtBlocks = [];
    var i = 0;
    while (i < allLines.length) {
      var m = allLines[i].match(tcRe);
      if (m) {
        var bStart = parseTimecodeToSec(m[1], m[2], m[3], m[4]);
        var bEnd = parseTimecodeToSec(m[5], m[6], m[7], m[8]);
        if (bEnd <= bStart) bEnd = bStart + 2.5;
        i++;
        var textParts = [];
        while (i < allLines.length) {
          var ln = allLines[i].trim();
          if (!ln) break;
          if (tcRe.test(ln)) break;
          if (/^\d+$/.test(ln) && i + 1 < allLines.length && tcRe.test(allLines[i + 1])) break;
          var stripped = stripSubtitleTags(ln);
          if (stripped) textParts.push(stripped);
          i++;
        }
        var joined = textParts.join(' ').trim();
        if (joined) {
          srtBlocks.push({ start: bStart, end: bEnd, rawText: joined });
        }
      } else {
        i++;
      }
    }

    if (srtBlocks.length > 0) {
      function mapWithOffset(off) {
        var out = [];
        for (var k = 0; k < srtBlocks.length; k++) {
          var b = srtBlocks[k];
          if (b.end <= off + 0.1 || b.start >= off + durationSec - 0.6) continue;
          var rs = Math.max(0, Math.min(durationSec - 1, b.start - off));
          var re = Math.max(rs + 0.8, Math.min(durationSec, b.end - off));
          out.push({ startSec: Number(rs.toFixed(1)), endSec: Number(re.toFixed(1)), rawText: b.rawText });
        }
        return out;
      }

      var mapped = mapWithOffset(startSecOffset);
      if (!mapped.length && startSecOffset > 0) {
        mapped = mapWithOffset(0);
      }
      if (!mapped.length) {
        var rebase = Math.max(0, srtBlocks[0].start - 0.8);
        mapped = mapWithOffset(rebase);
      }
      var srtCues = mapped.slice(0, 16).map(function (item, idx) {
        var parsed = extractSpeakerAndText(item.rawText, roles, speakerMap, nextSpeakerRef, idx);
        var txt = parsed.text.slice(0, 160);
        return {
          id: 'cc' + (idx + 1),
          roleIndex: parsed.roleIndex,
          startSec: item.startSec,
          endSec: item.endSec,
          text: txt,
          emotion: inferCueEmotion(txt, idx),
        };
      });
      srtCues.sort(function (a, b) { return a.startSec - b.startSec; });
      return { format: 'srt', cues: srtCues };
    }

    var plainLines = allLines
      .map(function (ln) { return stripSubtitleTags(ln); })
      .filter(function (ln) { return Boolean(ln) && !/^WEBVTT$/i.test(ln); })
      .slice(0, 16);

    if (!plainLines.length) return { format: 'empty', cues: [] };

    var count = plainLines.length;
    var startBase = count >= 10 ? 0.4 : 0.8;
    var usable = Math.max(2, durationSec - startBase - 0.3);
    var slot = usable / count;
    var lineCues = plainLines.map(function (ln, idx) {
      var parsed = extractSpeakerAndText(ln, roles, speakerMap, nextSpeakerRef, idx);
      var txt = parsed.text.slice(0, 160);
      var s = Number(Math.max(0, Math.min(durationSec - 1, startBase + idx * slot)).toFixed(1));
      var e = Number(Math.max(s + 0.8, Math.min(durationSec, s + Math.max(1.1, slot - 0.25))).toFixed(1));
      return {
        id: 'cc' + (idx + 1),
        roleIndex: parsed.roleIndex,
        startSec: s,
        endSec: e,
        text: txt,
        emotion: inferCueEmotion(txt, idx),
      };
    });
    return { format: 'lines', cues: lineCues };
  }

  function formatSrtTime(sec) {
    var totalMs = Math.max(0, Math.round((Number(sec) || 0) * 1000));
    var ms = totalMs % 1000;
    var totalS = Math.floor(totalMs / 1000);
    var s = totalS % 60;
    var totalM = Math.floor(totalS / 60);
    var m = totalM % 60;
    var h = Math.floor(totalM / 60);
    return String(h).padStart(2, '0') + ':' + String(m).padStart(2, '0') + ':' + String(s).padStart(2, '0') + ',' + String(ms).padStart(3, '0');
  }

  function exportSceneCuesToSrt(scene) {
    var cues = (scene && scene.cues) || [];
    var roles = (scene && scene.roles) || [];
    var offset = (scene && scene.startSec) || 0;
    return cues.map(function (c, idx) {
      var r = roles[c.roleIndex];
      var prefix = r && r.name ? (r.name + ': ') : ((c.roleIndex + 1) + ': ');
      return String(idx + 1) + '\n' +
        formatSrtTime(offset + (Number(c.startSec) || 0)) + ' --> ' + formatSrtTime(offset + (Number(c.endSec) || 3)) + '\n' +
        prefix + (c.text || '');
    }).join('\n\n');
  }

  function renderScriptSummaryText(g) {
    var cnt = (g && g.scene && g.scene.cues && g.scene.cues.length) || 0;
    return 'Сценарий / Субтитры (.srt или свои реплики) · ' + cnt + ' репл.';
  }

  function renderScriptTargetHintHtml(g) {
    var sc = g && g.scene;
    if (!sc) return '';
    var rolesStr = (sc.roles || []).map(function (r, idx) {
      return '<b>' + (idx + 1) + ':</b> ' + API.esc(r.name);
    }).join(' · ');
    if (sc.sourceType === 'builtin_anim') {
      return '<div>Сейчас выбрана встроенная сцена <b>«' + API.esc(sc.title) + '»</b> (' + sc.durationSec + 'с). Выбери любой клип в <b>«Поиске в сети»</b> или <b>«YouTube / MP4 / Свой файл»</b>, чтобы применить туда свой сценарий, <code>.srt</code> или Whisper AI.</div>' +
        (rolesStr ? '<div style="margin-top:4px;opacity:0.88">Роли: ' + rolesStr + '</div>' : '');
    }
    return '<div>Сценарий применится к ролику <b>«' + API.esc(sc.title) + '»</b> (' + sc.durationSec + 'с' + (sc.startSec ? (', старт ' + sc.startSec + 'с') : '') + '). Поддерживаются <code>.srt</code> / <code>.vtt</code> и построчный текст (<code>1: текст</code>, <code>Имя: текст</code>).</div>' +
      (rolesStr ? '<div style="margin-top:4px;opacity:0.88">Роли: ' + rolesStr + '</div>' : '');
  }

  function getScriptParseMetaText(rawText, scene) {
    var res = parseDubScriptText(rawText, scene);
    if (!res.cues.length) return 'Вставь .srt / .vtt или реплики построчно (до 16 реплик)';
    var fmtLabel = res.format === 'srt' ? 'Формат .srt/.vtt' : 'Построчный сценарий';
    return fmtLabel + ' · распознано реплик: ' + res.cues.length;
  }

  function buildCustomScenePayload(sc, cues) {
    var payload = {
      title: sc.title,
      description: sc.description,
      sourceType: sc.sourceType,
      videoUrl: sc.videoUrl,
      startSec: sc.startSec || 0,
      durationSec: sc.durationSec || 25,
      roles: sc.roles,
      cues: cues,
    };
    if (sc.youtubeId) payload.youtubeId = sc.youtubeId;
    return payload;
  }

  function applyScriptCuesToScene(cues, isHost, successToast) {
    if (!isHost) {
      API.toast('Применить сценарий может только хост комнаты!');
      return Promise.resolve(false);
    }
    var sc = currentLobbyScene;
    if (!cues || !cues.length) {
      API.sfx.buzz();
      API.toast('Вставь хотя бы одну реплику или блок .srt!');
      return Promise.resolve(false);
    }
    if (!sc || sc.sourceType === 'builtin_anim' || (!sc.videoUrl && !sc.youtubeId)) {
      API.sfx.click();
      API.toast('Сначала выбери клип в «Поиске в сети», YouTube / MP4 или загрузи файл — затем нажми «Применить к сцене»!');
      return Promise.resolve(false);
    }
    return API.act('select_scene', {
      customScene: buildCustomScenePayload(sc, cues),
    }).then(function () {
      API.sfx.pop();
      API.toast(successToast || ('Сценарий применён (' + cues.length + ' реплик)!'));
      return true;
    }).catch(function () {
      return false;
    });
  }

  var LOCAL_WHISPER_CDN = 'https://cdn.jsdelivr.net/npm/@huggingface/transformers@3.5.0/dist/transformers.min.js';
  var LOCAL_WHISPER_MODEL = 'Xenova/whisper-tiny';
  var LOCAL_WHISPER_RATE = 16000;
  var localWhisperPipePromise = null;
  var localWhisperProgressCb = null;

  function linearResampleSliceTo16kMono(audioBuffer, sliceStartSec, sliceDurSec) {
    var srcRate = audioBuffer.sampleRate;
    var numCh = Math.max(1, audioBuffer.numberOfChannels || 1);
    var srcStart = Math.max(0, Math.min(audioBuffer.length - 1, Math.floor(sliceStartSec * srcRate)));
    var srcEnd = Math.max(srcStart + 1, Math.min(audioBuffer.length, Math.ceil((sliceStartSec + sliceDurSec) * srcRate)));
    var srcLen = srcEnd - srcStart;
    var ratio = srcRate / LOCAL_WHISPER_RATE;
    var outLen = Math.max(1, Math.round(srcLen / ratio));
    var out = new Float32Array(outLen);
    var channels = [];
    for (var c = 0; c < numCh; c++) channels.push(audioBuffer.getChannelData(c));
    for (var i = 0; i < outLen; i++) {
      var pos = srcStart + i * ratio;
      var i0 = Math.floor(pos);
      var i1 = Math.min(srcEnd - 1, i0 + 1);
      var frac = pos - i0;
      var sum = 0;
      for (var ch = 0; ch < numCh; ch++) {
        var arr = channels[ch];
        sum += arr[i0] * (1 - frac) + arr[i1] * frac;
      }
      out[i] = sum / numCh;
    }
    return out;
  }

  async function resampleAudioSliceTo16kMono(audioBuffer, winStartSec, winDurSec) {
    var bufDur = (audioBuffer.duration && isFinite(audioBuffer.duration))
      ? audioBuffer.duration
      : (audioBuffer.length / audioBuffer.sampleRate);
    var sliceStart = (winStartSec > 0 && winStartSec < bufDur - 1) ? winStartSec : 0;
    var sliceEnd = Math.min(bufDur, sliceStart + winDurSec);
    var sliceDur = Math.max(0.25, sliceEnd - sliceStart);

    var OfflineAC = window.OfflineAudioContext || window.webkitOfflineAudioContext;
    if (typeof OfflineAC === 'function') {
      try {
        var targetLen = Math.max(1, Math.ceil(sliceDur * LOCAL_WHISPER_RATE));
        var offline = new OfflineAC(1, targetLen, LOCAL_WHISPER_RATE);
        var src = offline.createBufferSource();
        src.buffer = audioBuffer;
        src.connect(offline.destination);
        src.start(0, sliceStart, sliceDur);
        var rendered = await offline.startRendering();
        return { pcm: new Float32Array(rendered.getChannelData(0)), sliceDur: sliceDur };
      } catch (_e) {
        // Fallback to linear resampler
      }
    }
    return { pcm: linearResampleSliceTo16kMono(audioBuffer, sliceStart, sliceDur), sliceDur: sliceDur };
  }

  function isCrossOriginUrl(url) {
    try {
      var parsed = new URL(url, window.location.href);
      return parsed.origin !== window.location.origin;
    } catch (_e) {
      return false;
    }
  }

  function resolveBrowserWhisperLanguage(sc) {
    var explicit = String((sc && (sc.language || sc.lang)) || '').trim().toLowerCase();
    if (explicit) {
      if (explicit === 'en' || explicit === 'eng' || explicit === 'english') return 'english';
      if (explicit === 'ru' || explicit === 'rus' || explicit === 'russian') return 'russian';
      if (explicit !== 'auto') return explicit;
    }
    var url = String((sc && sc.videoUrl) || '').toLowerCase();
    var title = String((sc && sc.title) || '').trim();
    var isEnglishArchiveHost = url.indexOf('archive.org/') !== -1 || url.indexOf('wikimedia.org/') !== -1;
    if (isEnglishArchiveHost && title && !/[а-яё]/i.test(title) && /[a-z]{3,}/i.test(title)) {
      return 'english';
    }
    return 'russian';
  }

  function getLocalWhisperPipeline(onLoadPct) {
    localWhisperProgressCb = onLoadPct || null;
    if (localWhisperPipePromise) return localWhisperPipePromise;

    var filesProg = Object.create(null);
    localWhisperPipePromise = (async function () {
      var tf = await import(LOCAL_WHISPER_CDN);
      if (tf && tf.env) {
        tf.env.allowLocalModels = false;
        tf.env.remoteHost = window.location.origin + '/api/studio/hf-proxy/';
        tf.env.remotePathTemplate = '{model}/resolve/{revision}/';
        tf.env.useBrowserCache = true;
      }
      if (!tf || typeof tf.pipeline !== 'function') {
        throw new Error('Не удалось загрузить @huggingface/transformers');
      }
      return await tf.pipeline('automatic-speech-recognition', LOCAL_WHISPER_MODEL, {
        dtype: 'q8',
        progress_callback: function (info) {
          if (!localWhisperProgressCb || !info || typeof info !== 'object') return;
          if (info.status === 'ready') {
            localWhisperProgressCb(100);
            return;
          }
          var fk = String(info.file || info.name || 'model');
          if (typeof info.loaded === 'number' && typeof info.total === 'number' && info.total > 0) {
            filesProg[fk] = { loaded: info.loaded, total: info.total };
            var loaded = 0;
            var total = 0;
            var keys = Object.keys(filesProg);
            for (var i = 0; i < keys.length; i++) {
              loaded += filesProg[keys[i]].loaded;
              total += filesProg[keys[i]].total;
            }
            if (total > 0) localWhisperProgressCb(Math.max(1, Math.min(99, Math.round((loaded / total) * 100))));
          } else if (typeof info.progress === 'number' && isFinite(info.progress)) {
            localWhisperProgressCb(Math.max(1, Math.min(99, Math.round(info.progress))));
          }
        },
      });
    })().catch(function (err) {
      localWhisperPipePromise = null;
      throw err;
    });

    return localWhisperPipePromise;
  }

  function buildBrowserWhisperDubCues(output, winDur, roleCount) {
    var rawChunks = (output && Array.isArray(output.chunks)) ? output.chunks : [];
    var fullText = String((output && output.text) || '').replace(/\s+/g, ' ').trim();
    var segments = [];

    for (var i = 0; i < rawChunks.length; i++) {
      var ch = rawChunks[i];
      var txt = String((ch && ch.text) || '').replace(/\s+/g, ' ').trim();
      if (!txt) continue;
      var ts = Array.isArray(ch.timestamp) ? ch.timestamp : [null, null];
      var st = (typeof ts[0] === 'number' && isFinite(ts[0])) ? ts[0] : null;
      var en = (typeof ts[1] === 'number' && isFinite(ts[1])) ? ts[1] : null;
      segments.push({ start: st, end: en, text: txt });
    }

    if (!segments.length && fullText) {
      var rawSentences = fullText.match(/[^.!?…]+[.!?…]*(?:\s+|$)/g) || [fullText];
      var cleanSent = rawSentences.map(function (s) { return s.trim(); }).filter(Boolean).slice(0, 16);
      var slot = Math.max(1.2, (winDur - 0.6) / Math.max(1, cleanSent.length));
      for (var si = 0; si < cleanSent.length; si++) {
        segments.push({
          start: 0.2 + si * slot,
          end: Math.min(winDur - 0.1, 0.2 + (si + 1) * slot - 0.15),
          text: cleanSent[si],
        });
      }
    }

    var cues = [];
    var cursor = 0.2;
    for (var k = 0; k < segments.length && cues.length < 18; k++) {
      var seg = segments[k];
      var cueTxt = seg.text.slice(0, 180);
      if (!cueTxt) continue;
      var sRaw = seg.start !== null ? seg.start : cursor;
      if (sRaw >= winDur - 0.4) continue;
      var eRaw = seg.end !== null ? seg.end : (sRaw + Math.max(1.2, Math.min(4.5, cueTxt.length * 0.065)));
      if (eRaw <= 0.05) continue;
      var relStart = Math.max(0.1, Math.min(winDur - 0.6, Math.round(sRaw * 10) / 10));
      var relEnd = Math.min(winDur - 0.1, Math.max(relStart + 0.9, Math.round(eRaw * 10) / 10));
      cues.push({
        id: 'wh' + (cues.length + 1),
        roleIndex: cues.length % roleCount,
        startSec: relStart,
        endSec: relEnd,
        text: cueTxt,
        emotion: inferCueEmotion(cueTxt, cues.length),
      });
      cursor = Math.min(winDur - 0.6, relEnd + 0.1);
    }

    cues.sort(function (a, b) { return a.startSec - b.startSec; });
    return cues;
  }

  async function runLocalBrowserWhisper(sc, winStart, winDur, roleCount, onStatus) {
    var isExternal = isCrossOriginUrl(sc.videoUrl);
    var corsFallbackMsg = 'Внешний видеохостинг блокирует CORS-доступ из браузера. Загрузи ролик файлом (.mp4/.webm) во вкладке «Ссылка / Файл» или вставь субтитры .srt вручную.';

    onStatus('Скачиваем аудио клипа...');
    var resp;
    try {
      resp = await fetch(sc.videoUrl, isExternal ? { mode: 'cors', credentials: 'omit' } : undefined);
    } catch (_netErr) {
      throw new Error(
        isExternal
          ? corsFallbackMsg
          : 'Не удалось загрузить видео для браузерного AI. Попробуй загрузить .mp4/.webm заново.'
      );
    }
    if (!resp || resp.type === 'opaque') {
      throw new Error(corsFallbackMsg);
    }
    if (!resp.ok) {
      throw new Error(
        isExternal
          ? ('Внешний видеохостинг отклонил CORS-запрос (HTTP ' + resp.status + '). Загрузи ролик файлом (.mp4/.webm) или вставь субтитры .srt вручную.')
          : ('Не удалось скачать видеоклип (HTTP ' + resp.status + ').')
      );
    }
    var contentType = String((resp.headers && resp.headers.get('content-type')) || '').toLowerCase();
    if (contentType.indexOf('text/html') !== -1) {
      throw new Error(
        isExternal
          ? corsFallbackMsg
          : 'Сервер вернул HTML вместо видеофайла. Загрузи .mp4/.webm или вставь субтитры .srt вручную.'
      );
    }
    var arrBuf;
    try {
      arrBuf = await resp.arrayBuffer();
    } catch (_bufErr) {
      throw new Error(
        isExternal
          ? corsFallbackMsg
          : 'Не удалось прочитать аудиоданные видеоклипа. Попробуй загрузить .mp4/.webm файлом.'
      );
    }
    if (!arrBuf || arrBuf.byteLength < 256) {
      throw new Error(
        isExternal
          ? corsFallbackMsg
          : 'Видеофайл пуст или повреждён. Загрузи .mp4/.webm или используй субтитры .srt.'
      );
    }

    onStatus('Декодируем аудио (16 кГц)...');
    var AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) {
      throw new Error('Браузер не поддерживает Web Audio API (AudioContext).');
    }
    var tempCtx = new AC();
    var decoded;
    try {
      decoded = await tempCtx.decodeAudioData(arrBuf.slice(0));
    } catch (_decErr) {
      throw new Error('В этом видео нет аудиодорожки или кодек не поддерживается браузером.');
    } finally {
      try { tempCtx.close(); } catch (_e) {}
    }

    var resampled = await resampleAudioSliceTo16kMono(decoded, winStart, winDur);
    onStatus('Загрузка браузерного Whisper AI...');

    var transcriber;
    try {
      transcriber = await getLocalWhisperPipeline(function (pct) {
        onStatus('Загрузка Whisper AI (' + pct + '%)...');
      });
    } finally {
      localWhisperProgressCb = null;
    }

    onStatus('Браузерный AI распознаёт речь...');
    var whisperLang = resolveBrowserWhisperLanguage(sc);
    var rawOut = await transcriber(resampled.pcm, {
      return_timestamps: true,
      chunk_length_s: 30,
      stride_length_s: 5,
      language: whisperLang,
      task: 'transcribe',
    });
    var output = Array.isArray(rawOut) ? rawOut[0] : rawOut;
    return buildBrowserWhisperDubCues(output, Math.min(winDur, Math.max(2, resampled.sliceDur)), roleCount);
  }

  function triggerWhisperTranscribe(root, isHost) {
    if (!isHost || transcribingWhisper) return;
    var sc = currentLobbyScene;
    if (!sc || sc.sourceType === 'builtin_anim' || sc.sourceType === 'youtube' || !sc.videoUrl) {
      API.sfx.click();
      API.toast('Загрузи .mp4/.webm или выбери клип из Поиска в сети для Whisper-транскрибации!');
      return;
    }

    transcribingWhisper = true;
    function setBtnStatus(label, disabled, loading) {
      var b = document.getElementById('dubWhisperBtn');
      if (b) {
        b.disabled = disabled;
        b.innerHTML = (loading ? '<span class="dub-spin"></span> ' : (dubIcon('mic') + ' ')) + API.esc(label);
      }
    }
    setBtnStatus('Расшифровываем (Whisper)...', true, true);

    var reqBody = {
      videoUrl: sc.videoUrl,
      startSec: Math.max(0, Math.min(3600, Number(sc.startSec) || 0)),
      durationSec: Math.max(10, Math.min(90, Number(sc.durationSec) || 25)),
      roleCount: Math.max(1, Math.min(4, ((sc.roles || []).length) || 3)),
    };

    function resetBtn() {
      transcribingWhisper = false;
      setBtnStatus('Авто-расшифровать речь (AI Whisper)', false, false);
    }

    function applyRecognizedCues(cues, toastMsg) {
      if (!cues.length) {
        resetBtn();
        API.sfx.buzz();
        API.toast('Whisper не нашёл реплик в этом отрезке видео.');
        return Promise.resolve();
      }
      scriptDraft = exportSceneCuesToSrt({
        startSec: sc.startSec || 0,
        roles: sc.roles || [],
        cues: cues,
      });
      var scInp = document.getElementById('dubScriptInput');
      if (scInp) scInp.value = scriptDraft;
      var metaEl = document.getElementById('dubScriptParseMeta');
      if (metaEl) metaEl.textContent = getScriptParseMetaText(scriptDraft, sc);

      return API.act('select_scene', {
        customScene: buildCustomScenePayload(sc, cues),
      }).then(function () {
        resetBtn();
        API.sfx.pop();
        API.toast(toastMsg);
      }).catch(function () {
        resetBtn();
      });
    }

    function runFallbackBrowserWhisper() {
      setBtnStatus('Переключаемся на браузерный Whisper AI...', true, true);
      return runLocalBrowserWhisper(
        sc,
        reqBody.startSec,
        reqBody.durationSec,
        reqBody.roleCount,
        function (label) {
          setBtnStatus(String(label || '').replace(/^⏳\s*/, ''), true, true);
        }
      ).then(function (localCues) {
        return applyRecognizedCues(
          localCues,
          'Браузерный AI распознал ' + localCues.length + ' реплик (без ключей и VPN)!'
        );
      });
    }

    fetch('/api/games/dub/transcribe', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify(reqBody),
    })
      .then(function (r) {
        return r.json().catch(function () { return {}; }).then(function (d) {
          return { ok: r.ok, status: r.status, data: d || {} };
        });
      }, function () {
        return { ok: false, status: 0, data: { networkError: true } };
      })
      .then(function (res) {
        if (!res.ok || res.data.needsKey) {
          // Trigger local browser Whisper fallback on ANY Groq/server/network failure (403, 429, 500, 502, 503, needsKey, network)
          return runFallbackBrowserWhisper();
        }
        var cues = Array.isArray(res.data.cues) ? res.data.cues : [];
        return applyRecognizedCues(cues, 'Whisper распознал ' + cues.length + ' реплик!');
      })
      .catch(function (err) {
        resetBtn();
        API.sfx.buzz();
        API.toast((err && err.message) || 'Не удалось расшифровать речь.');
      });
  }

  function renderBuiltinShelfHtml(g, isHost) {
    var list = g.builtinScenes || [];
    return '<div class="dub-scene-grid">' +
      list.map(function (sc, idx) {
        var active = g.scene && g.scene.id === sc.id ? ' active' : '';
        return '<button type="button" class="dub-scene-card' + active + '" data-dub-builtin="' + API.esc(sc.id) + '"' + (isHost ? '' : ' disabled') + '>' +
          '<div class="p-between">' +
            '<span class="dub-scene-idx">' + dubIcon(sceneIconName(sc), 'dub-ico-sm') + ' СЦЕНА ' + dubRoleCode(idx) + '</span>' +
            '<span class="dub-cat-pill">' + API.esc(sc.category) + ' · ' + sc.durationSec + 'с</span>' +
          '</div>' +
          '<div style="font-family:var(--display);font-size:13px;font-weight:800;color:#fff">' + API.esc(sc.title) + '</div>' +
          '<div style="font-size:11px;color:#9eb2cf;line-height:1.35">' + API.esc(sc.description) + '</div>' +
          '<div style="display:flex;gap:5px;flex-wrap:wrap;margin-top:2px">' +
            (sc.roles || []).map(function (r) {
              return '<span class="dub-role-chip" style="border-color:' + API.esc(r.color) + '"><span class="dub-role-dot" style="background:' + API.esc(r.color) + '"></span>' + API.esc(r.name) + '</span>';
            }).join('') +
          '</div>' +
        '</button>';
      }).join('') +
    '</div>';
  }

  function renderConfigStripHtml(g, isHost) {
    var cfg = g.config || {};
    return '<div class="p-grid-3">' +
      '<div>' +
        '<span class="p-label">Режим дубляжа</span>' +
        '<div class="p-seg">' +
          '<button type="button" class="' + (cfg.mode === 'scripted' ? 'active' : '') + '" data-dub-mode="scripted"' + (isHost ? '' : ' disabled') + '>' + dubIcon('book') + ' По сценарию</button>' +
          '<button type="button" class="' + (cfg.mode === 'improv' ? 'active' : '') + '" data-dub-mode="improv"' + (isHost ? '' : ' disabled') + '>' + dubIcon('spark') + ' Импровизация</button>' +
        '</div>' +
      '</div>' +
      '<div>' +
        '<span class="p-label">Время в студии</span>' +
        '<div class="p-seg">' +
          [60, 90, 120].map(function (sec) {
            return '<button type="button" class="' + (cfg.recordSeconds === sec ? 'active' : '') + '" data-dub-rsec="' + sec + '"' + (isHost ? '' : ' disabled') + '>' + sec + 'с</button>';
          }).join('') +
        '</div>' +
      '</div>' +
      '<div>' +
        '<span class="p-label">Звук оригинала</span>' +
        '<div class="p-seg">' +
          [0, 15, 35].map(function (vol) {
            return '<button type="button" class="' + (cfg.origVolume === vol ? 'active' : '') + '" data-dub-vol="' + vol + '"' + (isHost ? '' : ' disabled') + '>' + (vol === 0 ? (dubIcon('mute') + ' 0%') : (vol + '%')) + '</button>';
          }).join('') +
        '</div>' +
      '</div>' +
    '</div>';
  }

  function triggerInternetSearch(root, isHost) {
    var inp = root.querySelector('#dubSearchInput');
    if (inp) searchQuery = inp.value.trim();
    var q = searchQuery || 'мультики';
    searchSeq += 1;
    var reqSeq = searchSeq;
    searchLoading = true;
    searchError = '';
    var box = root.querySelector('#dubSearchResultsBox');
    if (box) box.innerHTML = renderSearchResultsHtml(isHost);

    fetch('/api/games/dub/search?q=' + encodeURIComponent(q))
      .then(function (r) {
        return r.json().catch(function () { return {}; }).then(function (d) {
          if (!r.ok) throw new Error((d && d.error) || ('Ошибка поиска (' + r.status + ')'));
          return d;
        });
      })
      .then(function (d) {
        if (reqSeq !== searchSeq) return;
        searchLoading = false;
        searchResults = (d && Array.isArray(d.results)) ? d.results : [];
        if (!searchResults.length) {
          searchError = 'По запросу «' + q + '» ничего не нашлось. Попробуй другой тег выше (например, «мультики», «космос» или «котики»)!';
        }
        var b = document.getElementById('dubSearchResultsBox');
        if (b) {
          b.innerHTML = renderSearchResultsHtml(isHost);
          bindSearchPickButtons(b);
        }
      })
      .catch(function (err) {
        if (reqSeq !== searchSeq) return;
        searchLoading = false;
        searchError = (err && err.message) || 'Не удалось выполнить поиск клипов.';
        var b = document.getElementById('dubSearchResultsBox');
        if (b) b.innerHTML = renderSearchResultsHtml(isHost);
      });
  }

  function bindSearchPickButtons(container) {
    container.querySelectorAll('.dub-clip-thumb').forEach(function (img) {
      var wrap = img.parentNode;
      function markLoaded() {
        img.classList.add('loaded');
        if (wrap && wrap.classList) wrap.classList.remove('loading');
      }
      function markFailed() {
        img.style.display = 'none';
        if (wrap && wrap.classList) wrap.classList.remove('loading');
      }
      if (img.complete) {
        if (img.naturalWidth > 0) markLoaded();
        else markFailed();
      } else {
        img.addEventListener('load', markLoaded, { once: true });
        img.addEventListener('error', markFailed, { once: true });
      }
    });
    container.querySelectorAll('[data-dub-pick-search]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var idx = Number(btn.getAttribute('data-dub-pick-search'));
        var item = searchResults[idx];
        if (!item) return;
        API.sfx.pop();
        var dur = Math.max(15, Math.min(35, item.durationSec || 25));
        API.act('select_scene', {
          customScene: {
            title: item.title,
            description: item.description || ('Клип с ' + (item.source === 'archive' ? 'Internet Archive' : 'Wikimedia Commons')),
            sourceType: 'mp4',
            videoUrl: item.videoUrl,
            startSec: 0,
            durationSec: dur,
          },
        }).then(function () {
          API.toast('Клип «' + item.title + '» выбран!');
        }).catch(function () {});
      });
    });
  }

  function handleVideoFileUpload(file) {
    if (!file || uploadingVideo) return;
    var MAX = 20 * 1024 * 1024;
    if (file.size > MAX) {
      API.sfx.buzz();
      API.toast('Видео слишком большое! Лимит — 20 МБ.');
      return;
    }
    uploadingVideo = true;
    uploadVideoStatus = 'Загружаем «' + file.name + '»...';
    var stEl = document.getElementById('dubUploadVidStatus');
    if (stEl) stEl.textContent = uploadVideoStatus;

    var mime = file.type || (file.name.toLowerCase().endsWith('.webm') ? 'video/webm' : 'video/mp4');
    file.arrayBuffer()
      .then(function (ab) {
        return fetch('/api/games/dub/upload-video?mime=' + encodeURIComponent(mime) + '&filename=' + encodeURIComponent(file.name), {
          method: 'POST',
          headers: { 'content-type': 'application/octet-stream' },
          body: ab,
        });
      })
      .then(function (r) {
        return r.json().catch(function () { return {}; }).then(function (d) {
          if (!r.ok) throw new Error((d && d.error) || ('Ошибка загрузки (' + r.status + ')'));
          return d;
        });
      })
      .then(function (d) {
        uploadingVideo = false;
        uploadVideoStatus = 'Видео загружено!';
        var stEl2 = document.getElementById('dubUploadVidStatus');
        if (stEl2) stEl2.textContent = uploadVideoStatus;
        var dur = Math.max(15, Math.min(45, Number(customDurVal) || 25));
        var start = Math.max(0, Number(customStartVal) || 0);
        var cleanTitle = (file.name || 'Свой клип').replace(/\.[^.]+$/, '').slice(0, 64);
        return API.act('select_scene', {
          customScene: {
            title: cleanTitle,
            sourceType: 'uploaded',
            videoUrl: d.videoUrl || ('/api/games/dub/media/' + encodeURIComponent(d.mediaId)),
            startSec: start,
            durationSec: dur,
          },
        });
      })
      .then(function () {
        API.sfx.pop();
        API.toast('Видео готово к дубляжу!');
      })
      .catch(function (err) {
        uploadingVideo = false;
        uploadVideoStatus = '';
        var stEl3 = document.getElementById('dubUploadVidStatus');
        if (stEl3) stEl3.textContent = 'Перетащи .mp4 / .webm сюда или кликни (до 20 МБ)';
        API.sfx.buzz();
        API.toast((err && err.message) || 'Не удалось загрузить видео.');
      });
  }

  function triggerClapperAndStart(btn) {
    if (startingGame) return;
    startingGame = true;
    if (btn) btn.disabled = true;
    var svg = document.getElementById('dubClapperSvg');
    if (svg) svg.classList.add('snapped');
    if (API.sfx.clapper) API.sfx.clapper();
    else API.sfx.day();
    setTimeout(function () {
      API.act('start_game', {}).then(function () {
        startingGame = false;
      }, function () {
        startingGame = false;
        if (btn && btn.isConnected) btn.disabled = false;
        if (svg && svg.isConnected) svg.classList.remove('snapped');
      });
    }, 150);
  }

  function bindClapperHeroControls(root) {
    var clpBtn = root.querySelector('#dubClapperBtn');
    if (clpBtn) {
      clpBtn.addEventListener('click', function () {
        var svg = root.querySelector('#dubClapperSvg');
        if (API.sfx.clapper) API.sfx.clapper();
        else API.sfx.click();
        if (svg) {
          svg.classList.add('snapped');
          setTimeout(function () {
            if (svg && svg.isConnected && !startingGame) svg.classList.remove('snapped');
          }, 240);
        }
      });
    }
    var assignBtn = root.querySelector('#dubAssignBtn');
    if (assignBtn) assignBtn.addEventListener('click', function () { API.sfx.click(); API.act('open_assign', {}); });
    var startBtn = root.querySelector('#dubStartBtn');
    if (startBtn) {
      startBtn.addEventListener('click', function () {
        triggerClapperAndStart(startBtn);
      });
    }
  }

  function bindLobbyDynamicParts(root, isHost) {
    bindClapperHeroControls(root);
    root.querySelectorAll('[data-dub-builtin]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        if (!isHost) return;
        API.sfx.click();
        API.act('select_scene', { sceneId: btn.getAttribute('data-dub-builtin') });
      });
    });
    root.querySelectorAll('[data-dub-role]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        API.sfx.pop();
        var idx = Number(btn.getAttribute('data-dub-role'));
        API.act('claim_role', { roleIndex: idx });
      });
    });
    root.querySelectorAll('[data-dub-mode]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        if (!isHost) return;
        API.sfx.click();
        API.act('set_config', { mode: btn.getAttribute('data-dub-mode') });
      });
    });
    root.querySelectorAll('[data-dub-rsec]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        if (!isHost) return;
        API.sfx.click();
        API.act('set_config', { recordSeconds: Number(btn.getAttribute('data-dub-rsec')) });
      });
    });
    root.querySelectorAll('[data-dub-vol]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        if (!isHost) return;
        API.sfx.click();
        API.act('set_config', { origVolume: Number(btn.getAttribute('data-dub-vol')) });
      });
    });
  }

  function renderLobby(root, snap, g, isHost, meId) {
    currentLobbyScene = g.scene || null;
    root.innerHTML =
      API.inviteBarHtml() +
      '<div id="dubSelectedSummary">' + renderSelectedBannerHtml(g, snap, isHost) + '</div>' +

      '<div class="p-card p-card-glow" style="display:flex;flex-direction:column;gap:14px">' +
        '<div>' +
          '<div class="p-between" style="margin-bottom:8px">' +
            '<span class="p-label" style="margin:0">Режиссёрские кресла (займи свою роль кликом)</span>' +
            (isHost ? '<button type="button" class="p-btn p-btn-ghost p-btn-sm" id="dubRandRolesBtn">' + dubIcon('shuffle') + ' Перемешать роли</button>' : '') +
          '</div>' +
          '<div class="dub-role-grid" id="dubRoleGrid">' + renderRolesGridHtml(snap, g, meId) + '</div>' +
        '</div>' +

        '<div style="border-top:1px solid var(--line);padding-top:12px;display:flex;flex-direction:column;gap:12px">' +
          '<div class="dub-tabs">' +
            '<button type="button" class="dub-tab' + (lobbyTab === 'builtin' ? ' active' : '') + '" data-dub-tab="builtin">' + dubIcon('film') + ' Готовые сцены (10 хитов)</button>' +
            '<button type="button" class="dub-tab' + (lobbyTab === 'search' ? ' active' : '') + '" data-dub-tab="search">' + dubIcon('search') + ' Поиск в сети</button>' +
            '<button type="button" class="dub-tab' + (lobbyTab === 'custom' ? ' active' : '') + '" data-dub-tab="custom">' + dubIcon('link') + ' YouTube / MP4 / Свой файл</button>' +
          '</div>' +

          // Panel 1: Builtin 10 scenes
          '<div id="dubTabBuiltin" class="' + (lobbyTab === 'builtin' ? '' : 'hidden') + '">' +
            renderBuiltinShelfHtml(g, isHost) +
          '</div>' +

          // Panel 2: Internet clip search
          '<div id="dubTabSearch" class="' + (lobbyTab === 'search' ? '' : 'hidden') + '" style="display:flex;flex-direction:column;gap:10px">' +
            '<form id="dubSearchForm" class="dub-search-form">' +
              '<input class="p-input" id="dubSearchInput" placeholder="Поиск видео (мультики, космос, нуар, котики, экшен или на английском...)" value="' + API.esc(searchQuery) + '" maxlength="80">' +
              '<button type="submit" class="p-btn p-btn-gold dub-search-btn">' + dubIcon('search') + ' Найти</button>' +
            '</form>' +
            '<div class="dub-topic-chips">' +
              SEARCH_TOPIC_CHIPS.map(function (chip) {
                var act = searchQuery.trim().toLowerCase() === chip.q ? ' active' : '';
                return '<button type="button" class="dub-topic-chip' + act + '" data-dub-quick-q="' + API.esc(chip.q) + '">' + chip.label + '</button>';
              }).join('') +
            '</div>' +
            '<div id="dubSearchResultsBox">' + renderSearchResultsHtml(isHost) + '</div>' +
          '</div>' +

          // Panel 3: YouTube / MP4 URL + Drag & Drop
          '<div id="dubTabCustom" class="' + (lobbyTab === 'custom' ? '' : 'hidden') + '" style="display:flex;flex-direction:column;gap:12px">' +
            (isHost
              ? '<div style="display:flex;flex-direction:column;gap:9px;padding:13px;border-radius:12px;background:#140e11;border:1px solid rgba(245,158,11,0.24)">' +
                  '<span class="p-label" style="margin:0">Вставить ссылку на YouTube / Shorts / прямой MP4</span>' +
                  '<input class="p-input" id="dubUrlInput" placeholder="https://www.youtube.com/watch?v=... или https://.../clip.mp4" value="' + API.esc(customUrlVal) + '">' +
                  '<div class="p-grid-3">' +
                    '<div>' +
                      '<span class="p-label">Название сцены</span>' +
                      '<input class="p-input" id="dubUrlTitle" placeholder="Мой эпичный клип" value="' + API.esc(customTitleVal) + '" maxlength="60">' +
                    '</div>' +
                    '<div>' +
                      '<span class="p-label">Старт (сек)</span>' +
                      '<input class="p-input" id="dubUrlStart" type="number" min="0" max="3600" value="' + API.esc(customStartVal) + '">' +
                    '</div>' +
                    '<div>' +
                      '<span class="p-label">Длительность (15–45с)</span>' +
                      '<input class="p-input" id="dubUrlDur" type="number" min="15" max="45" value="' + API.esc(customDurVal) + '">' +
                    '</div>' +
                  '</div>' +
                  '<div><button type="button" class="p-btn p-btn-primary" id="dubApplyUrlBtn">' + dubIcon('film') + ' Зарядить ссылку в студию</button></div>' +
                '</div>' +
                '<div class="dub-dropzone" id="dubDropZone">' +
                  '<input type="file" id="dubFileInput" accept="video/mp4,video/webm,.mp4,.webm">' +
                  '<div style="color:#f59e0b">' + dubIcon('upload', 'dub-ico-lg') + '</div>' +
                  '<div id="dubUploadVidStatus" style="font-family:var(--display);font-size:13px;font-weight:700;color:#fde68a">' +
                    API.esc(uploadVideoStatus || 'Перетащи .mp4 / .webm сюда или кликни для загрузки (до 20 МБ)') +
                  '</div>' +
                  '<div style="font-size:11px;color:#c7b5bd">Тайминги реплик подстроятся автоматически под выбранную длительность!</div>' +
                '</div>'
              : '<div class="p-badge" style="justify-content:center;padding:12px">Только хост комнаты может вставить ссылку YouTube/MP4 или загрузить видеофайл</div>') +
          '</div>' +
        '</div>' +

        '<details class="p-rules-drawer" id="dubScriptDrawer"' + (scriptDrawerOpen ? ' open' : '') + '>' +
          '<summary id="dubScriptSummary">' + API.esc(renderScriptSummaryText(g)) + '</summary>' +
          '<div class="p-rules-drawer-body">' +
            '<div class="dub-script-hint" id="dubScriptTargetHint">' + renderScriptTargetHintHtml(g) + '</div>' +
            '<div class="p-row">' +
              '<button type="button" class="p-btn p-btn-gold p-btn-sm" id="dubScriptRandomBtn"' + (isHost ? '' : ' disabled') + '>' + dubIcon('shuffle') + ' Случайный комедийный сценарий</button>' +
              '<button type="button" class="p-btn p-btn-blue p-btn-sm" id="dubWhisperBtn"' + (isHost && !transcribingWhisper ? '' : ' disabled') + '>' +
                (transcribingWhisper ? '<span class="dub-spin"></span> Расшифровываем (Whisper)...' : (dubIcon('mic') + ' Авто-расшифровать речь (AI Whisper)')) +
              '</button>' +
              '<button type="button" class="p-btn p-btn-ghost p-btn-sm" id="dubScriptLoadBtn">' + dubIcon('clipboard') + ' Взять текущие (.srt)</button>' +
            '</div>' +
            '<textarea class="dub-script-area" id="dubScriptInput" rows="7" placeholder="' +
              API.esc('Вставь субтитры .srt / .vtt (00:00:02,000 --> 00:00:05,500) ИЛИ просто реплики с новой строки:\n1: Коллеги, вы меня слышите?\n2: Почему за тобой бежит гусь?!\nГолос за кадром: И тут начался хаос...') +
            '"' + (isHost ? '' : ' readonly') + '>' + API.esc(scriptDraft) + '</textarea>' +
            '<div class="p-between">' +
              '<span id="dubScriptParseMeta" style="font-family:var(--mono);font-size:11px;color:#c7b5bd">' + API.esc(getScriptParseMetaText(scriptDraft, g.scene)) + '</span>' +
              (isHost
                ? '<button type="button" class="p-btn p-btn-green p-btn-sm" id="dubScriptApplyBtn">' + dubIcon('check') + ' Применить к сцене</button>'
                : '<span class="p-badge">Применить сценарий может только хост</span>') +
            '</div>' +
          '</div>' +
        '</details>' +

        '<details class="p-rules-drawer" id="dubRulesDrawer"' + (rulesDrawerOpen ? ' open' : '') + '>' +
          '<summary id="dubConfigSummary">' + API.esc(renderConfigSummaryText(g)) + '</summary>' +
          '<div class="p-rules-drawer-body" id="dubConfigWrap">' +
            renderConfigStripHtml(g, isHost) +
          '</div>' +
        '</details>' +
      '</div>';

    var scriptDr = root.querySelector('#dubScriptDrawer');
    if (scriptDr) {
      scriptDr.addEventListener('toggle', function () {
        scriptDrawerOpen = scriptDr.open;
      });
    }
    var rulesDr = root.querySelector('#dubRulesDrawer');
    if (rulesDr) {
      rulesDr.addEventListener('toggle', function () {
        rulesDrawerOpen = rulesDr.open;
      });
    }

    function syncTopicChipsActive() {
      var curQ = searchQuery.trim().toLowerCase();
      root.querySelectorAll('[data-dub-quick-q]').forEach(function (qb) {
        qb.classList.toggle('active', qb.getAttribute('data-dub-quick-q') === curQ);
      });
    }

    // Tab switching + auto-load real clips on first click of Search tab
    var sInp = root.querySelector('#dubSearchInput');
    root.querySelectorAll('[data-dub-tab]').forEach(function (tabBtn) {
      tabBtn.addEventListener('click', function () {
        API.sfx.click();
        lobbyTab = tabBtn.getAttribute('data-dub-tab') || 'builtin';
        root.querySelectorAll('[data-dub-tab]').forEach(function (b) {
          b.classList.toggle('active', b === tabBtn);
        });
        var t1 = root.querySelector('#dubTabBuiltin');
        var t2 = root.querySelector('#dubTabSearch');
        var t3 = root.querySelector('#dubTabCustom');
        if (t1) t1.classList.toggle('hidden', lobbyTab !== 'builtin');
        if (t2) t2.classList.toggle('hidden', lobbyTab !== 'search');
        if (t3) t3.classList.toggle('hidden', lobbyTab !== 'custom');
        if (lobbyTab === 'search' && searchResults.length === 0 && !searchLoading) {
          searchAutoLoaded = true;
          if (!searchQuery) {
            searchQuery = 'мультики';
            if (sInp) sInp.value = searchQuery;
            syncTopicChipsActive();
          }
          triggerInternetSearch(root, isHost);
        }
      });
    });

    // Search form & RU topic chips
    var sForm = root.querySelector('#dubSearchForm');
    if (sInp) {
      sInp.addEventListener('input', function () {
        searchQuery = sInp.value;
        syncTopicChipsActive();
      });
    }
    if (sForm) {
      sForm.addEventListener('submit', function (e) {
        e.preventDefault();
        API.sfx.click();
        triggerInternetSearch(root, isHost);
      });
    }
    root.querySelectorAll('[data-dub-quick-q]').forEach(function (qb) {
      qb.addEventListener('click', function () {
        var kw = qb.getAttribute('data-dub-quick-q') || '';
        searchQuery = kw;
        if (sInp) sInp.value = kw;
        syncTopicChipsActive();
        API.sfx.click();
        triggerInternetSearch(root, isHost);
      });
    });
    var srBox = root.querySelector('#dubSearchResultsBox');
    if (srBox) bindSearchPickButtons(srBox);

    if (lobbyTab === 'search' && searchResults.length === 0 && !searchLoading && !searchAutoLoaded) {
      searchAutoLoaded = true;
      if (!searchQuery) {
        searchQuery = 'мультики';
        if (sInp) sInp.value = searchQuery;
        syncTopicChipsActive();
      }
      triggerInternetSearch(root, isHost);
    }

    // Script / .srt Editor & Whisper AI bindings
    var scInp = root.querySelector('#dubScriptInput');
    if (scInp) {
      scInp.addEventListener('input', function () {
        scriptDraft = scInp.value;
        var metaEl = root.querySelector('#dubScriptParseMeta');
        if (metaEl) metaEl.textContent = getScriptParseMetaText(scriptDraft, currentLobbyScene);
      });
    }
    var scRandBtn = root.querySelector('#dubScriptRandomBtn');
    if (scRandBtn) {
      scRandBtn.addEventListener('click', function () {
        var pack = COMEDY_SCRIPT_PACKS[comedyPresetIdx % COMEDY_SCRIPT_PACKS.length];
        comedyPresetIdx += 1;
        scriptDraft = pack.lines.join('\n');
        if (scInp) scInp.value = scriptDraft;
        var parsed = parseDubScriptText(scriptDraft, currentLobbyScene);
        var metaEl = root.querySelector('#dubScriptParseMeta');
        if (metaEl) metaEl.textContent = getScriptParseMetaText(scriptDraft, currentLobbyScene);

        var sc = currentLobbyScene;
        if (isHost && sc && sc.sourceType !== 'builtin_anim' && (sc.videoUrl || sc.youtubeId)) {
          applyScriptCuesToScene(
            parsed.cues,
            isHost,
            'Сценарий «' + pack.name + '» применён (' + parsed.cues.length + ' реплик)!',
          );
        } else {
          API.sfx.pop();
          API.toast('«' + pack.name + '» в редакторе! Выбери клип в «Поиске в сети» / YouTube / файле и нажми «Применить»!');
        }
      });
    }
    var scLoadBtn = root.querySelector('#dubScriptLoadBtn');
    if (scLoadBtn) {
      scLoadBtn.addEventListener('click', function () {
        if (!currentLobbyScene) return;
        API.sfx.click();
        scriptDraft = exportSceneCuesToSrt(currentLobbyScene);
        if (scInp) scInp.value = scriptDraft;
        var metaEl = root.querySelector('#dubScriptParseMeta');
        if (metaEl) metaEl.textContent = getScriptParseMetaText(scriptDraft, currentLobbyScene);
        API.toast('Текущие реплики загружены в редактор (.srt)!');
      });
    }
    var scWhisperBtn = root.querySelector('#dubWhisperBtn');
    if (scWhisperBtn) {
      scWhisperBtn.addEventListener('click', function () {
        triggerWhisperTranscribe(root, isHost);
      });
    }
    var scApplyBtn = root.querySelector('#dubScriptApplyBtn');
    if (scApplyBtn) {
      scApplyBtn.addEventListener('click', function () {
        var raw = scInp ? scInp.value : scriptDraft;
        scriptDraft = raw;
        var parsed = parseDubScriptText(raw, currentLobbyScene);
        applyScriptCuesToScene(parsed.cues, isHost);
      });
    }

    // Custom URL inputs
    var uInp = root.querySelector('#dubUrlInput');
    var uTitle = root.querySelector('#dubUrlTitle');
    var uStart = root.querySelector('#dubUrlStart');
    var uDur = root.querySelector('#dubUrlDur');
    if (uInp) uInp.addEventListener('input', function () { customUrlVal = uInp.value; });
    if (uTitle) uTitle.addEventListener('input', function () { customTitleVal = uTitle.value; });
    if (uStart) uStart.addEventListener('input', function () { customStartVal = uStart.value; });
    if (uDur) uDur.addEventListener('input', function () { customDurVal = uDur.value; });

    var applyUrlBtn = root.querySelector('#dubApplyUrlBtn');
    if (applyUrlBtn) {
      applyUrlBtn.addEventListener('click', function () {
        var rawUrl = (uInp ? uInp.value : customUrlVal).trim();
        if (!rawUrl) { API.toast('Вставь ссылку на YouTube или MP4!'); return; }
        var isYt = /youtu\.be|youtube\.com|youtube-nocookie\.com/i.test(rawUrl);
        var startSec = Math.max(0, Number(uStart ? uStart.value : customStartVal) || 0);
        var durationSec = Math.max(15, Math.min(45, Number(uDur ? uDur.value : customDurVal) || 25));
        var title = (uTitle ? uTitle.value : customTitleVal).trim() || (isYt ? 'YouTube-отрывок' : 'Видео из сети');
        API.sfx.pop();
        API.act('select_scene', {
          customScene: {
            title: title,
            sourceType: isYt ? 'youtube' : 'mp4',
            videoUrl: rawUrl,
            startSec: startSec,
            durationSec: durationSec,
          },
        }).then(function () {
          API.toast('Ссылка заряжена в студию!');
        }).catch(function () {});
      });
    }

    // File upload & drag-drop
    var dz = root.querySelector('#dubDropZone');
    var fi = root.querySelector('#dubFileInput');
    if (fi) {
      fi.addEventListener('change', function () {
        if (fi.files && fi.files[0]) handleVideoFileUpload(fi.files[0]);
      });
    }
    if (dz) {
      dz.addEventListener('dragover', function (e) { e.preventDefault(); dz.classList.add('drag-over'); });
      dz.addEventListener('dragleave', function () { dz.classList.remove('drag-over'); });
      dz.addEventListener('drop', function (e) {
        e.preventDefault();
        dz.classList.remove('drag-over');
        if (e.dataTransfer && e.dataTransfer.files && e.dataTransfer.files[0]) {
          handleVideoFileUpload(e.dataTransfer.files[0]);
        }
      });
    }

    bindLobbyDynamicParts(root, isHost);

    var randBtn = root.querySelector('#dubRandRolesBtn');
    if (randBtn) randBtn.addEventListener('click', function () { API.sfx.pop(); API.act('randomize_roles', {}); });
  }

  function patchLobbyInPlace(root, snap, g, isHost, meId) {
    currentLobbyScene = g.scene || null;
    var sum = root.querySelector('#dubSelectedSummary');
    if (sum) sum.innerHTML = renderSelectedBannerHtml(g, snap, isHost);
    var bShelf = root.querySelector('#dubTabBuiltin');
    if (bShelf) bShelf.innerHTML = renderBuiltinShelfHtml(g, isHost);
    var rGrid = root.querySelector('#dubRoleGrid');
    if (rGrid) rGrid.innerHTML = renderRolesGridHtml(snap, g, meId);
    var sSum = root.querySelector('#dubScriptSummary');
    if (sSum) sSum.textContent = renderScriptSummaryText(g);
    var sHint = root.querySelector('#dubScriptTargetHint');
    if (sHint) sHint.innerHTML = renderScriptTargetHintHtml(g);
    var sMeta = root.querySelector('#dubScriptParseMeta');
    if (sMeta) sMeta.textContent = getScriptParseMetaText(scriptDraft, g.scene);
    var cSum = root.querySelector('#dubConfigSummary');
    if (cSum) cSum.textContent = renderConfigSummaryText(g);
    var cWrap = root.querySelector('#dubConfigWrap');
    if (cWrap) cWrap.innerHTML = renderConfigStripHtml(g, isHost);
    var pCnt = root.querySelector('#dubLobbyPlayerCount');
    if (pCnt) pCnt.textContent = String((snap.players || []).length);
    bindLobbyDynamicParts(root, isHost);
  }

  // ── 9. ASSIGN (CASTING) PHASE ──
  function renderAssign(root, snap, g, isHost, meId) {
    root.innerHTML =
      '<div class="dub-studio-head">' +
        '<div>' +
          '<span class="dub-onair-pill"><span class="dub-onair-dot"></span> КАСТИНГ РОЛЕЙ</span>' +
          '<h1 class="p-h1" style="margin-top:8px">Выберите своих персонажей</h1>' +
          '<p class="p-sub">Сцена: <b>' + API.esc(g.scene.title) + '</b> (' + g.scene.durationSec + 'с)</p>' +
        '</div>' +
        (isHost ? '<button type="button" class="p-btn p-btn-ghost p-btn-sm" id="dubBackLobBtn">' + dubIcon('arrowLeft') + ' Назад в лобби</button>' : '') +
      '</div>' +
      '<div class="p-card p-card-glow" style="display:flex;flex-direction:column;gap:14px">' +
        '<div class="dub-role-grid">' + renderRolesGridHtml(snap, g, meId) + '</div>' +
        '<div class="p-between" style="border-top:1px solid var(--line);padding-top:12px">' +
          (isHost
            ? '<button type="button" class="p-btn p-btn-ghost" id="dubCastRandBtn">' + dubIcon('shuffle') + ' Перемешать случайно</button>' +
              '<button type="button" class="p-btn p-btn-red p-btn-lg" id="dubCastStartBtn"><span class="dub-btn-dot" aria-hidden="true"></span>МОТОР! В СТУДИЮ</button>'
            : '<span class="p-badge">Хост скоро начнёт запись дубля</span>') +
        '</div>' +
      '</div>';

    root.querySelectorAll('[data-dub-role]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        API.sfx.pop();
        API.act('claim_role', { roleIndex: Number(btn.getAttribute('data-dub-role')) });
      });
    });
    var backB = root.querySelector('#dubBackLobBtn');
    if (backB) backB.addEventListener('click', function () { API.sfx.click(); API.act('back_to_lobby', {}); });
    var rB = root.querySelector('#dubCastRandBtn');
    if (rB) rB.addEventListener('click', function () { API.sfx.pop(); API.act('randomize_roles', {}); });
    var sB = root.querySelector('#dubCastStartBtn');
    if (sB) sB.addEventListener('click', function () {
      if (API.sfx.clapper) API.sfx.clapper();
      else API.sfx.day();
      API.act('start_game', {});
    });
  }

  // ── 10. RECORDING BOOTH (Live Mic + VU + FX + SFX + Teleprompter + No-Mic TTS) ──
  function actorsReadyHtml(snap, g) {
    var takes = g.takes || [];
    var roles = (g.scene && g.scene.roles) || [];
    return (snap.players || []).map(function (p) {
      var tk = null;
      for (var i = 0; i < takes.length; i++) {
        if (takes[i].playerId === p.playerId) { tk = takes[i]; break; }
      }
      var rIdx = tk ? tk.roleIndex : (g.roleAssignments[p.playerId] || 0);
      var r = roles[rIdx] || roles[0] || { index: rIdx, name: 'Роль', color: '#ef4444' };
      var ready = Boolean(tk && tk.ready);
      return '<div class="dub-cast-pill' + (ready ? ' ready' : '') + '">' +
        '<span class="dub-role-dot" style="background:' + API.esc(p.color) + '"></span>' +
        '<span>' + API.esc(p.name) + '</span>' +
        '<span class="dub-role-chip" style="border-color:' + API.esc(r.color) + ';color:' + API.esc(r.color) + '"><span class="dub-role-dot" style="background:' + API.esc(r.color) + '"></span>' + API.esc(r.name) + '</span>' +
        '<span style="color:' + (ready ? '#34d399' : '#f59e0b') + '">' + (ready ? dubIcon('check', 'dub-ico-sm') : dubIcon('mic', 'dub-ico-sm')) + '</span>' +
      '</div>';
    }).join('');
  }

  function showStageSfxPop(prefix, sfxId) {
    var pop = document.getElementById(prefix + 'SfxPop');
    var info = SFX_MAP[sfxId];
    if (!pop || !info) return;
    pop.innerHTML = dubIcon(info.icon, 'dub-ico-sm') + ' ' + API.esc(info.label.toUpperCase()) + '!';
    pop.classList.add('on');
    clearTimeout(prefix === 'dubRec' ? recState.activeSfxPopTimer : premState.sfxPopTimer);
    var tId = setTimeout(function () {
      var p2 = document.getElementById(prefix + 'SfxPop');
      if (p2) p2.classList.remove('on');
    }, 950);
    if (prefix === 'dubRec') recState.activeSfxPopTimer = tId;
    else premState.sfxPopTimer = tId;
  }

  function updateRecTimelineSfx(scene) {
    var lane = document.getElementById('dubRecPlayheadSfxLane');
    if (!lane) return;
    var dur = Math.max(1, scene.durationSec || 25);
    lane.innerHTML = recState.sfxCues.map(function (st) {
      var info = SFX_MAP[st.sfx];
      var leftPct = Math.min(98, Math.max(2, (st.t / dur) * 100)).toFixed(2);
      return '<span class="dub-tl-sfx-dot" style="left:' + leftPct + '%">' + (info ? dubIcon(info.icon, 'dub-ico-xs') : dubIcon('volume', 'dub-ico-xs')) + '</span>';
    }).join('');
  }

  function updateRecPrompterAndStage(scene, config, myRoleIndex, tSec, energy) {
    var dur = Math.max(1, scene.durationSec || 25);
    var activeCue = findActiveCue(scene, tSec);
    var nextCue = findNextCue(scene, tSec);

    // Timecode & Playhead
    var tc = document.getElementById('dubRecTc');
    if (tc) tc.textContent = fmtSec(tSec) + ' / ' + fmtSec(dur);
    var ph = document.getElementById('dubRecPlayhead');
    if (ph) ph.style.left = Math.min(100, Math.max(0, (tSec / dur) * 100)).toFixed(2) + '%';

    // Highlight active cue block in timeline
    document.querySelectorAll('[data-tl-cue]').forEach(function (el) {
      el.classList.toggle('active', Boolean(activeCue && el.getAttribute('data-tl-cue') === activeCue.id));
    });

    // Built-in 60 FPS Canvas frame
    if (scene.sourceType === 'builtin_anim') {
      var cv = document.getElementById('dubRecCanvas');
      var badge = recState.isRecording ? '● REC' : (recState.isPreviewing ? '▶ PREVIEW' : 'STANDBY');
      drawBuiltinCinemaScene(cv, scene, tSec, activeCue, energy, badge);
    }

    // Teleprompter UI
    var pr = document.getElementById('dubPrompterBox');
    var prTag = document.getElementById('dubPrompterTag');
    var prMain = document.getElementById('dubPrompterMain');
    var prNext = document.getElementById('dubPrompterNext');
    var prBar = document.getElementById('dubPrompterBar');
    if (!pr || !prMain) return;

    var roles = scene.roles || [];
    if (activeCue) {
      var r = roles[activeCue.roleIndex] || roles[0];
      var isMine = activeCue.roleIndex === myRoleIndex;
      pr.classList.toggle('my-turn', isMine);
      if (prTag) {
        prTag.innerHTML =
          '<span class="p-badge" style="border-color:' + API.esc(r.color) + ';color:' + API.esc(r.color) + '">' +
            '<span class="dub-role-dot" style="background:' + API.esc(r.color) + '"></span>' +
            API.esc(r.name) + (isMine ? (' — ТВОЯ РЕПЛИКА ' + dubIcon('mic', 'dub-ico-xs')) : ' (другая роль)') +
          '</span>' +
          '<span class="dub-cat-pill">' + API.esc(activeCue.emotion) + '</span>';
      }
      var customTxt = recState.textLines[activeCue.id];
      var displayTxt = customTxt
        ? customTxt
        : (config.mode === 'improv'
            ? (isMine ? ('ИМПРОВИЗИРУЙ! Эмоция: «' + activeCue.emotion + '»') : ('(Говорит ' + r.name + ' · ' + activeCue.emotion + ')'))
            : activeCue.text);
      prMain.textContent = displayTxt;
      prMain.style.color = isMine ? '#ffffff' : '#94a3b8';
      var pct = Math.min(100, Math.max(0, ((tSec - activeCue.startSec) / Math.max(0.2, activeCue.endSec - activeCue.startSec)) * 100));
      if (prBar) prBar.style.width = pct.toFixed(1) + '%';
    } else {
      pr.classList.remove('my-turn');
      if (prTag) {
        prTag.innerHTML = '<span class="p-badge">' + dubIcon('film', 'dub-ico-xs') + ' Пауза между репликами</span>';
      }
      prMain.textContent = nextCue
        ? ('Готовься... через ' + Math.max(0.1, nextCue.startSec - tSec).toFixed(1) + 'с!')
        : 'Финальный кадр сцены!';
      prMain.style.color = '#cbd5e1';
      if (prBar) prBar.style.width = '0%';
    }

    if (prNext) {
      if (nextCue) {
        var nr = roles[nextCue.roleIndex] || roles[0];
        var nextMine = nextCue.roleIndex === myRoleIndex;
        var nextTxt = config.mode === 'improv' ? ('Эмоция: ' + nextCue.emotion) : nextCue.text;
        prNext.innerHTML =
          '<span style="color:' + (nextMine ? '#fde047' : '#94a3b8') + ';font-weight:800">' +
            (nextMine ? 'ДАЛЕЕ ТЫ (' : 'Далее: ') + API.esc(nr.name) + (nextMine ? ')' : '') +
            ' @ ' + nextCue.startSec.toFixed(1) + 'с:</span> ' +
          '<span>' + API.esc(nextTxt) + '</span>';
      } else {
        prNext.innerHTML = '<span>Последняя реплика в этой сцене!</span>';
      }
    }
  }

  function drawVuMeter() {
    var vu = document.getElementById('dubVuCanvas');
    if (!vu) return 0;
    var ctx = vu.getContext('2d');
    if (!ctx) return 0;
    var W = 260;
    var H = 24;
    if (vu.width !== W) vu.width = W;
    if (vu.height !== H) vu.height = H;
    ctx.clearRect(0, 0, W, H);

    var level = 0;
    if (recState.analyser) {
      var arr = new Uint8Array(recState.analyser.fftSize);
      recState.analyser.getByteTimeDomainData(arr);
      var sum = 0;
      for (var i = 0; i < arr.length; i++) {
        var norm = (arr[i] - 128) / 128;
        sum += norm * norm;
      }
      level = Math.min(1, Math.sqrt(sum / arr.length) * 4.5);
    }

    var segs = 24;
    var activeSegs = Math.round(level * segs);
    var segW = (W - (segs + 1) * 3) / segs;
    for (var s = 0; s < segs; s++) {
      var col = s < 14 ? '#34d399' : (s < 20 ? '#facc15' : '#ef4444');
      ctx.fillStyle = s < activeSegs ? col : 'rgba(255,255,255,0.08)';
      ctx.fillRect(3 + s * (segW + 3), 3, segW, H - 6);
    }
    return level;
  }

  function syncStageMediaPlay(prefix, scene, origVolume) {
    var vol = Math.max(0, Math.min(1, (origVolume || 0) / 100));
    if (scene.sourceType === 'mp4' || scene.sourceType === 'uploaded') {
      var v = document.getElementById(prefix + 'Video');
      if (v) {
        try {
          v.currentTime = scene.startSec || 0;
          v.volume = vol;
          v.muted = vol <= 0.001;
          var p = v.play();
          if (p && p.catch) p.catch(function () {});
        } catch (e) {}
      }
    } else if (scene.sourceType === 'youtube') {
      var yp = prefix === 'dubRec' ? recState.ytPlayer : premState.ytPlayer;
      var ready = prefix === 'dubRec' ? recState.ytReady : premState.ytReady;
      if (yp && ready) {
        try {
          if (vol <= 0.001) yp.mute();
          else { yp.unMute(); yp.setVolume(Math.round(vol * 100)); }
          yp.seekTo(scene.startSec || 0, true);
          yp.playVideo();
        } catch (e) {}
      }
    }
  }

  function updateRecControlsUI() {
    var recBtn = document.getElementById('dubRecToggleBtn');
    var prevBtn = document.getElementById('dubPreviewBtn');
    var subBtn = document.getElementById('dubSubmitTakeBtn');
    var stText = document.getElementById('dubTakeStatusText');
    var lb = document.getElementById('dubRecLightbox');
    var lbStat = document.getElementById('dubLightboxStatus');

    if (lb) {
      lb.classList.toggle('is-live', Boolean(recState.isRecording));
      lb.classList.toggle('is-countdown', Boolean(recState.isCountingDown && !recState.isRecording));
      lb.classList.toggle('is-preview', Boolean(recState.isPreviewing && !recState.isRecording));
    }
    if (lbStat) {
      if (recState.isRecording) lbStat.textContent = 'LIVE TAKE';
      else if (recState.isCountingDown) lbStat.textContent = '3 · 2 · 1';
      else if (recState.isPreviewing) lbStat.textContent = '▶ PREVIEW';
      else if (recState.recordedBlob) lbStat.textContent = 'TAKE READY';
      else lbStat.textContent = 'STANDBY';
    }

    if (recBtn) {
      if (recState.isRecording) {
        recBtn.innerHTML = dubIcon('stop') + ' Стоп запись';
        recBtn.className = 'p-btn p-btn-gold p-btn-lg';
      } else if (recState.isCountingDown) {
        recBtn.innerHTML = '<span class="dub-spin"></span> Отсчёт...';
        recBtn.className = 'p-btn p-btn-ghost p-btn-lg';
      } else if (recState.recordedBlob) {
        recBtn.innerHTML = dubIcon('refresh') + ' Перезаписать дубль';
        recBtn.className = 'p-btn p-btn-red p-btn-lg';
      } else {
        recBtn.innerHTML = '<span class="dub-btn-dot" aria-hidden="true"></span>НАЧАТЬ ЗАПИСЬ';
        recBtn.className = 'p-btn p-btn-red p-btn-lg';
      }
      recBtn.disabled = recState.isCountingDown || recState.uploadingTake;
    }
    if (prevBtn) {
      prevBtn.innerHTML = recState.isPreviewing
        ? (dubIcon('stop') + ' Стоп превью')
        : (dubIcon('headphones') + ' Прослушать дубль');
      prevBtn.disabled = recState.isRecording || recState.isCountingDown || (!recState.recordedBlob && recState.mode === 'mic' && recState.sfxCues.length === 0);
    }
    if (subBtn) {
      subBtn.disabled = recState.isRecording || recState.isCountingDown || recState.uploadingTake;
      subBtn.innerHTML = recState.uploadingTake
        ? '<span class="dub-spin"></span> Загрузка дубля...'
        : (dubIcon('check') + ' ' + (recState.submitted ? 'Обновить дубль в премьере' : 'Отправить в премьеру'));
    }
    if (stText) {
      if (recState.submitted) {
        stText.textContent = 'Твой дубль принят! Ждём остальных актёров (или можешь перезаписать).';
      } else if (recState.recordedBlob) {
        stText.textContent = 'Дубль записан (' + recState.recordedDuration.toFixed(1) + 'с, SFX: ' + recState.sfxCues.length + '). Прослушай с фильтром и отправляй!';
      } else if (recState.mode === 'text') {
        stText.textContent = 'Режим без микрофона: впиши свои реплики ниже — на премьере их озвучит голосовой синтезатор + SFX!';
      } else {
        stText.textContent = 'Нажми «НАЧАТЬ ЗАПИСЬ» — после 3-2-1 читай подсвеченные реплики и жми SFX-кнопки!';
      }
    }
  }

  function startMicRecordingFlow(g) {
    var scene = g.scene;
    var cfg = g.config;
    var myRole = g.myRoleIndex != null ? g.myRoleIndex : 0;

    if (recState.isRecording) {
      stopRecordingSession(true);
      updateRecControlsUI();
      return;
    }
    if (recState.isPreviewing) {
      stopRecordingSession(true);
    }

    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia || typeof MediaRecorder === 'undefined') {
      API.toast('Микрофон недоступен — включаем режим «Без микрофона (Текст/TTS)»!');
      recState.mode = 'text';
      toggleTextModeDrawer(true);
      updateRecControlsUI();
      return;
    }

    var ctx = getDubAudioCtx();
    navigator.mediaDevices.getUserMedia({
      audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true },
    }).then(function (stream) {
      recState.mediaStream = stream;
      if (ctx) {
        recState.micSource = ctx.createMediaStreamSource(stream);
        recState.analyser = ctx.createAnalyser();
        recState.analyser.fftSize = 256;
        recState.micSource.connect(recState.analyser);
      }

      // Reset previous take for fresh recording
      recState.sfxCues = [];
      recState.recChunks = [];
      updateRecTimelineSfx(scene);

      // 3.. 2.. 1.. Countdown!
      recState.isCountingDown = true;
      updateRecControlsUI();
      var cdEl = document.getElementById('dubRecCountdown');
      var steps = ['3', '2', '1', 'ГОВОРИ!'];
      var stepIdx = 0;

      function nextCountdown() {
        if (!recState.isCountingDown) return;
        if (cdEl) {
          cdEl.classList.remove('hidden');
          cdEl.innerHTML =
            '<div class="dub-countdown-num">' + steps[stepIdx] + '</div>' +
            '<div style="font-size:13px;color:#e2e8f0">Приготовься озвучивать свою роль!</div>';
        }
        if (stepIdx < 3) API.sfx.tick();
        else API.sfx.pop();

        stepIdx++;
        if (stepIdx < steps.length) {
          recState.countdownTimer = setTimeout(nextCountdown, 650);
        } else {
          recState.countdownTimer = setTimeout(function () {
            if (cdEl) cdEl.classList.add('hidden');
            recState.isCountingDown = false;
            beginActualMediaRecording(scene, cfg, myRole);
          }, 320);
        }
      }
      nextCountdown();
    }).catch(function () {
      API.sfx.buzz();
      API.toast('Нет доступа к микрофону! Переключили на режим «Без микрофона (Текст/TTS)».');
      recState.mode = 'text';
      toggleTextModeDrawer(true);
      updateRecControlsUI();
    });
  }

  function beginActualMediaRecording(scene, cfg, myRole) {
    if (!recState.mediaStream) return;
    var mimeTypes = ['audio/webm;codecs=opus', 'audio/webm', 'audio/mp4', 'audio/ogg;codecs=opus'];
    var chosenMime = '';
    for (var i = 0; i < mimeTypes.length; i++) {
      if (MediaRecorder.isTypeSupported && MediaRecorder.isTypeSupported(mimeTypes[i])) {
        chosenMime = mimeTypes[i];
        break;
      }
    }
    try {
      recState.mediaRecorder = chosenMime
        ? new MediaRecorder(recState.mediaStream, { mimeType: chosenMime })
        : new MediaRecorder(recState.mediaStream);
    } catch (e) {
      recState.mediaRecorder = new MediaRecorder(recState.mediaStream);
    }
    recState.recordedMime = chosenMime || recState.mediaRecorder.mimeType || 'audio/webm';
    recState.recChunks = [];

    recState.mediaRecorder.ondataavailable = function (ev) {
      if (ev.data && ev.data.size > 0) recState.recChunks.push(ev.data);
    };
    recState.mediaRecorder.onstop = function () {
      if (recState.recChunks.length > 0) {
        var blob = new Blob(recState.recChunks, { type: recState.recordedMime });
        if (recState.recordedUrl) {
          try { URL.revokeObjectURL(recState.recordedUrl); } catch (e) {}
        }
        recState.recordedBlob = blob;
        recState.recordedUrl = URL.createObjectURL(blob);
        recState.recordedDuration = Math.max(0.5, recState.currentT);
        // Drop cached decoded buffer for old blob url
        delete audioBufferCache[recState.recordedUrl];
      }
      recState.isRecording = false;
      if (recState.mediaStream) {
        recState.mediaStream.getTracks().forEach(function (tr) { try { tr.stop(); } catch (e) {} });
        recState.mediaStream = null;
      }
      recState.analyser = null;
      updateRecControlsUI();
    };

    recState.isRecording = true;
    recState.currentT = 0;
    recState.playStartPerfMs = performance.now();
    recState.mediaRecorder.start(200);
    syncStageMediaPlay('dubRec', scene, cfg.origVolume);
    updateRecControlsUI();

    function recLoop() {
      if (!recState.isRecording) return;
      var t = (performance.now() - recState.playStartPerfMs) / 1000;
      recState.currentT = Math.min(scene.durationSec, t);
      var lvl = drawVuMeter();
      updateRecPrompterAndStage(scene, cfg, myRole, recState.currentT, lvl);

      if (t >= scene.durationSec) {
        API.sfx.reveal();
        stopRecordingSession(true);
        API.toast('Дубль записан! Нажми «Прослушать» или «Отправить в премьеру»!');
        return;
      }
      recState.rafId = requestAnimationFrame(recLoop);
    }
    recState.rafId = requestAnimationFrame(recLoop);
  }

  function togglePreviewTake(g) {
    var scene = g.scene;
    var cfg = g.config;
    var myRole = g.myRoleIndex != null ? g.myRoleIndex : 0;

    if (recState.isPreviewing) {
      stopRecordingSession(true);
      updateRecControlsUI();
      return;
    }

    var ctx = getDubAudioCtx();
    recState.isPreviewing = true;
    recState.firedSfxIdx = {};
    recState.spokenCueIds = {};
    updateRecControlsUI();

    var startPlay = function (decodedBuf) {
      if (!recState.isPreviewing) return;
      recState.playStartPerfMs = performance.now();
      syncStageMediaPlay('dubRec', scene, cfg.origVolume);
      if (decodedBuf && ctx) {
        playBufferWithVoiceFx(ctx, decodedBuf, recState.voiceFx, 0, recState.previewSources);
      }
      function prevLoop() {
        if (!recState.isPreviewing) return;
        var t = (performance.now() - recState.playStartPerfMs) / 1000;
        recState.currentT = Math.min(scene.durationSec, t);
        updateRecPrompterAndStage(scene, cfg, myRole, recState.currentT, 0.55);

        // Fire recorded SFX stamps
        for (var i = 0; i < recState.sfxCues.length; i++) {
          if (!recState.firedSfxIdx[i] && recState.sfxCues[i].t <= t) {
            recState.firedSfxIdx[i] = true;
            playDubSfx(recState.sfxCues[i].sfx);
            showStageSfxPop('dubRec', recState.sfxCues[i].sfx);
          }
        }
        // TTS preview if no mic blob
        if (!decodedBuf) {
          var cues = scene.cues || [];
          for (var c = 0; c < cues.length; c++) {
            var cue = cues[c];
            if (cue.roleIndex === myRole && !recState.spokenCueIds[cue.id] && t >= cue.startSec) {
              recState.spokenCueIds[cue.id] = true;
              var txt = recState.textLines[cue.id] || (cfg.mode === 'scripted' ? cue.text : '');
              if (txt) speakTtsLine(txt, recState.voiceFx);
            }
          }
        }

        if (t >= scene.durationSec) {
          stopRecordingSession(true);
          updateRecControlsUI();
          return;
        }
        recState.rafId = requestAnimationFrame(prevLoop);
      }
      recState.rafId = requestAnimationFrame(prevLoop);
    };

    if (recState.recordedBlob && ctx) {
      recState.recordedBlob.arrayBuffer()
        .then(function (ab) { return ctx.decodeAudioData(ab.slice(0)); })
        .then(function (buf) { startPlay(buf); })
        .catch(function () { startPlay(null); });
    } else {
      startPlay(null);
    }
  }

  function submitCurrentTake(g) {
    if (recState.uploadingTake || recState.isRecording) return;
    if (recState.isPreviewing) stopRecordingSession(true);

    // Collect latest text lines from inputs if present
    var inputs = document.querySelectorAll('[data-dub-text-cue]');
    inputs.forEach(function (inp) {
      var cid = inp.getAttribute('data-dub-text-cue');
      if (cid) recState.textLines[cid] = inp.value.trim();
    });

    // If no audio and no custom text in scripted mode, populate default scripted lines for TTS fallback!
    if (!recState.recordedBlob && Object.keys(recState.textLines).length === 0 && g.config.mode === 'scripted') {
      var myR = g.myRoleIndex != null ? g.myRoleIndex : 0;
      (g.scene.cues || []).forEach(function (c) {
        if (c.roleIndex === myR) recState.textLines[c.id] = c.text;
      });
    }

    recState.uploadingTake = true;
    updateRecControlsUI();

    var uploadPromise;
    if (recState.recordedBlob && recState.mode === 'mic') {
      var roomId = API.boot.roomId;
      var mime = recState.recordedMime || 'audio/webm';
      uploadPromise = recState.recordedBlob.arrayBuffer().then(function (ab) {
        return fetch('/api/games/dub/rooms/' + encodeURIComponent(roomId) + '/upload-take?mime=' + encodeURIComponent(mime), {
          method: 'POST',
          headers: { 'content-type': 'application/octet-stream' },
          body: ab,
        });
      }).then(function (r) {
        return r.json().catch(function () { return {}; }).then(function (d) {
          if (!r.ok) throw new Error((d && d.error) || ('Ошибка загрузки дубля (' + r.status + ')'));
          return d.mediaId || null;
        });
      });
    } else {
      uploadPromise = Promise.resolve(null);
    }

    uploadPromise.then(function (mediaId) {
      var payload = {
        voiceFx: recState.voiceFx,
        sfxCues: recState.sfxCues,
        textLines: recState.textLines,
        ready: true,
      };
      if (mediaId) payload.mediaId = mediaId;
      return API.act('submit_take', payload);
    }).then(function () {
      recState.uploadingTake = false;
      recState.submitted = true;
      API.sfx.win();
      API.toast('Дубль отправлен в премьеру!');
      updateRecControlsUI();
    }).catch(function (err) {
      recState.uploadingTake = false;
      API.sfx.buzz();
      API.toast((err && err.message) || 'Не удалось отправить дубль.');
      updateRecControlsUI();
    });
  }

  function toggleTextModeDrawer(openText) {
    recState.mode = openText ? 'text' : 'mic';
    var drawer = document.getElementById('dubTextFallbackBox');
    var toggleBtn = document.getElementById('dubNoMicBtn');
    if (drawer) drawer.classList.toggle('hidden', !openText);
    if (toggleBtn) {
      toggleBtn.innerHTML = openText
        ? (dubIcon('mic') + ' Вернуться к микрофону')
        : (dubIcon('keyboard') + ' Без микрофона (Текст/TTS)');
      toggleBtn.classList.toggle('p-btn-gold', openText);
      toggleBtn.classList.toggle('p-btn-ghost', !openText);
    }
    updateRecControlsUI();
  }

  function mountRecordingBooth(root, snap, g, isHost) {
    stopRecordingSession(false);
    var scene = g.scene;
    var myRoleIdx = g.myRoleIndex != null ? g.myRoleIndex : 0;
    var myRole = (scene.roles && scene.roles[myRoleIdx]) || (scene.roles && scene.roles[0]) || { index: myRoleIdx, name: 'Актёр', color: '#ef4444' };
    var myCues = (scene.cues || []).filter(function (c) { return c.roleIndex === myRoleIdx; });

    // Pre-fill textLines if user already submitted earlier in this round
    var meId = API.me().playerId;
    var existingTake = (g.takes || []).find(function (t) { return t.playerId === meId; });
    if (existingTake) {
      recState.voiceFx = existingTake.voiceFx || 'none';
      recState.sfxCues = (existingTake.sfxCues || []).slice();
      recState.textLines = Object.assign({}, existingTake.textLines || {});
      recState.submitted = Boolean(existingTake.ready);
    }

    var textInputsHtml = myCues.map(function (c) {
      var val = recState.textLines[c.id] != null
        ? recState.textLines[c.id]
        : (g.config.mode === 'scripted' ? c.text : '');
      return '<div style="display:flex;flex-direction:column;gap:4px">' +
        '<div style="font-size:11px;color:#cbd5e1;display:flex;justify-content:space-between">' +
          '<span><b>' + c.startSec.toFixed(1) + 'с – ' + c.endSec.toFixed(1) + 'с</b> · ' + API.esc(c.emotion) + '</span>' +
        '</div>' +
        '<input class="p-input" data-dub-text-cue="' + API.esc(c.id) + '" maxlength="160" placeholder="Впиши свою смешную реплику..." value="' + API.esc(val) + '">' +
      '</div>';
    }).join('');

    root.innerHTML =
      '<div class="dub-booth-wrap">' +
      '<div class="dub-studio-head">' +
        '<div class="p-row">' +
          '<span class="dub-onair-pill"><span class="dub-onair-dot"></span> ON AIR · ЗАПИСЬ ДУБЛЯ</span>' +
          '<span class="p-badge" style="border-color:' + API.esc(myRole.color) + ';color:' + API.esc(myRole.color) + '"><span class="dub-role-dot" style="background:' + API.esc(myRole.color) + '"></span>Роль ' + dubRoleCode(myRoleIdx) + ': ' + API.esc(myRole.name) + '</span>' +
          '<span class="p-badge">' + (g.config.mode === 'improv' ? 'Импровизация' : 'По сценарию') + '</span>' +
        '</div>' +
        '<div class="p-row">' +
          timerPillHtml(g.phaseEndsAtMs) +
          (isHost ? '<button type="button" class="p-btn p-btn-gold p-btn-sm" id="dubForcePremBtn">На премьеру ' + dubIcon('arrowRight') + '</button>' : '') +
        '</div>' +
      '</div>' +

      '<div class="dub-rec-lightbox" id="dubRecLightbox">' +
        '<div class="dub-rec-lens">' +
          '<span class="dub-rec-bulb" aria-hidden="true"></span>' +
          '<span>REC / ON AIR</span>' +
        '</div>' +
        '<span class="dub-rec-state-tag" id="dubLightboxStatus">STANDBY</span>' +
      '</div>' +

      stageHtml(scene, 'dubRec', '● STUDIO BOOTH') +

      '<div class="dub-prompter" id="dubPrompterBox">' +
        '<div class="p-row" id="dubPrompterTag"><span class="p-badge">Суфлёр готов</span></div>' +
        '<div class="dub-prompter-main" id="dubPrompterMain">Нажми «НАЧАТЬ ЗАПИСЬ», чтобы запустить сцену и суфлёр!</div>' +
        '<div class="dub-cue-bar"><div class="dub-cue-bar-fill" id="dubPrompterBar"></div></div>' +
        '<div class="dub-prompter-next" id="dubPrompterNext">Твоих реплик в сцене: ' + myCues.length + '</div>' +
      '</div>' +

      timelineHtml(scene, myRoleIdx, recState.sfxCues, 'dubRecPlayhead') +

      '<div class="dub-console">' +
        '<div class="p-between">' +
          '<div class="p-row">' +
            '<button type="button" class="p-btn p-btn-red p-btn-lg" id="dubRecToggleBtn"><span class="dub-btn-dot" aria-hidden="true"></span>НАЧАТЬ ЗАПИСЬ</button>' +
            '<button type="button" class="p-btn p-btn-ghost" id="dubPreviewBtn" disabled>' + dubIcon('headphones') + ' Прослушать дубль</button>' +
            '<button type="button" class="p-btn p-btn-green p-btn-lg" id="dubSubmitTakeBtn">' + dubIcon('check') + ' Отправить в премьеру</button>' +
          '</div>' +
          '<button type="button" class="p-btn p-btn-ghost p-btn-sm" id="dubNoMicBtn">' + dubIcon('keyboard') + ' Без микрофона (Текст/TTS)</button>' +
        '</div>' +

        '<div id="dubTakeStatusText" style="font-size:12px;color:#e7d7d0"></div>' +

        '<div class="dub-vu-wrap">' +
          '<span style="font-family:var(--mono);font-size:11px;font-weight:800;color:#c7b5bd;display:inline-flex;align-items:center;gap:5px">' + dubIcon('mic') + ' MIC VU</span>' +
          '<canvas class="dub-vu-canvas" id="dubVuCanvas"></canvas>' +
        '</div>' +

        '<div id="dubTextFallbackBox" class="hidden" style="display:flex;flex-direction:column;gap:8px;padding:12px;border-radius:12px;background:#140e11;border:1.5px solid rgba(245,158,11,0.45)">' +
          '<span class="p-label" style="margin:0;color:#fde68a">Твои реплики (будут озвучены TTS прямо по таймингам на премьере!)</span>' +
          (textInputsHtml || '<div style="font-size:12px;color:#c7b5bd">У этой роли нет текстовых реплик — используй SFX-саундборд ниже!</div>') +
        '</div>' +

        '<div>' +
          '<span class="p-label">Фильтр голоса (WebAudio FX)</span>' +
          '<div class="dub-fx-grid">' +
            VOICE_FX_LIST.map(function (fx) {
              return '<button type="button" class="dub-fx-btn' + (recState.voiceFx === fx.id ? ' active' : '') + '" data-dub-fx="' + fx.id + '">' + dubIcon(fx.icon) + ' ' + fx.label + '</button>';
            }).join('') +
          '</div>' +
        '</div>' +

        '<div>' +
          '<div class="p-between" style="margin-bottom:6px">' +
            '<span class="p-label" style="margin:0">SFX-пэды (клавиши 1–6 — штампы попадут в премьеру!)</span>' +
            '<button type="button" class="p-btn p-btn-ghost p-btn-sm" id="dubClearSfxBtn">' + dubIcon('trash') + ' Очистить SFX</button>' +
          '</div>' +
          '<div class="dub-sfx-bank">' +
            '<div class="dub-sfx-grid">' +
              SFX_LIST.map(function (s, idx) {
                return '<button type="button" class="dub-sfx-pad" data-dub-sfx="' + s.id + '" data-dub-pad-idx="' + idx + '">' +
                  '<span class="dub-pad-key">' + (idx + 1) + '</span>' +
                  '<span class="dub-pad-em" style="color:#fbbf24">' + dubIcon(s.icon, 'dub-ico-lg') + '</span>' +
                  '<span class="dub-pad-lbl">' + s.label + '</span>' +
                '</button>';
              }).join('') +
            '</div>' +
          '</div>' +
        '</div>' +
      '</div>' +

      '<div class="p-card" style="padding:12px 14px">' +
        '<div class="p-between" style="margin-bottom:8px">' +
          '<span class="p-label" style="margin:0">Готовность актёров (<span id="dubReadyCountVal">' + g.readyCount + '</span>/' + (snap.players || []).length + ')</span>' +
          '<span style="font-size:11px;color:#94a3b8">Премьера начнётся автоматически, когда все сдадут дубли</span>' +
        '</div>' +
        '<div class="dub-cast-strip" id="dubActorsReadyStrip">' + actorsReadyHtml(snap, g) + '</div>' +
      '</div>' +
      '</div>';

    // Draw initial cinema canvas frame & VU meter
    updateRecPrompterAndStage(scene, g.config, myRoleIdx, 0, 0);
    drawVuMeter();
    updateRecControlsUI();

    // Attach graceful error notice on external video elements
    var recVid = root.querySelector('#dubRecVideo');
    if (recVid) {
      recVid.addEventListener('error', function () {
        API.toast('Видео не удалось загрузить — суфлёр и запись всё равно работают по таймеру!');
      });
    }

    // Initialize YouTube iframe if needed (with 6s timeout fallback notice)
    if (scene.sourceType === 'youtube' && scene.youtubeId) {
      recState.ytReady = false;
      if (recState.ytTimeoutTimer) clearTimeout(recState.ytTimeoutTimer);
      recState.ytTimeoutTimer = setTimeout(function () {
        if (!recState.ytReady) showYoutubeTimeoutNotice('dubRecYtHost', isHost);
      }, YT_API_TIMEOUT_MS);
      loadYoutubeApi(function () {
        var hostEl = document.getElementById('dubRecYtHost');
        if (!hostEl || !window.YT || !window.YT.Player) return;
        recState.ytPlayer = new window.YT.Player('dubRecYtHost', {
          videoId: scene.youtubeId,
          playerVars: {
            autoplay: 0,
            controls: 0,
            disablekb: 1,
            modestbranding: 1,
            rel: 0,
            playsinline: 1,
            start: Math.floor(scene.startSec || 0),
          },
          events: {
            onReady: function () {
              recState.ytReady = true;
              if (recState.ytTimeoutTimer) { clearTimeout(recState.ytTimeoutTimer); recState.ytTimeoutTimer = 0; }
              var fb = hostEl && hostEl.querySelector('.dub-yt-fallback');
              if (fb && fb.parentNode) fb.parentNode.removeChild(fb);
            },
            onError: function () {
              if (recState.ytTimeoutTimer) { clearTimeout(recState.ytTimeoutTimer); recState.ytTimeoutTimer = 0; }
              showYoutubeTimeoutNotice('dubRecYtHost', isHost);
            },
          },
        });
      }, function () {
        if (recState.ytTimeoutTimer) { clearTimeout(recState.ytTimeoutTimer); recState.ytTimeoutTimer = 0; }
        showYoutubeTimeoutNotice('dubRecYtHost', isHost);
      });
    }

    // Bind studio controls
    var recBtn = root.querySelector('#dubRecToggleBtn');
    if (recBtn) recBtn.addEventListener('click', function () { startMicRecordingFlow(g); });
    var prevBtn = root.querySelector('#dubPreviewBtn');
    if (prevBtn) prevBtn.addEventListener('click', function () { togglePreviewTake(g); });
    var subBtn = root.querySelector('#dubSubmitTakeBtn');
    if (subBtn) subBtn.addEventListener('click', function () { submitCurrentTake(g); });
    var noMicBtn = root.querySelector('#dubNoMicBtn');
    if (noMicBtn) noMicBtn.addEventListener('click', function () {
      API.sfx.click();
      toggleTextModeDrawer(recState.mode !== 'text');
    });
    var forceBtn = root.querySelector('#dubForcePremBtn');
    if (forceBtn) forceBtn.addEventListener('click', function () {
      API.sfx.pop();
      API.act('start_premiere', {});
    });

    root.querySelectorAll('[data-dub-fx]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        API.sfx.click();
        recState.voiceFx = btn.getAttribute('data-dub-fx') || 'none';
        root.querySelectorAll('[data-dub-fx]').forEach(function (b) {
          b.classList.toggle('active', b === btn);
        });
      });
    });

    root.querySelectorAll('[data-dub-sfx]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var sfxId = btn.getAttribute('data-dub-sfx') || 'boom';
        triggerDubSfxPad(sfxId, btn, scene);
      });
    });

    var clrSfx = root.querySelector('#dubClearSfxBtn');
    if (clrSfx) {
      clrSfx.addEventListener('click', function () {
        API.sfx.click();
        recState.sfxCues = [];
        updateRecTimelineSfx(scene);
      });
    }
  }

  function triggerDubSfxPad(sfxId, btn, scene) {
    playDubSfx(sfxId);
    showStageSfxPop('dubRec', sfxId);
    if (btn) {
      btn.classList.add('hit');
      setTimeout(function () { if (btn && btn.isConnected) btn.classList.remove('hit'); }, 160);
    }
    if (!scene) return;
    if (recState.isRecording) {
      if (recState.sfxCues.length < 40) {
        recState.sfxCues.push({ t: Number(recState.currentT.toFixed(2)), sfx: sfxId });
        updateRecTimelineSfx(scene);
      }
    } else if (recState.mode === 'text' && recState.sfxCues.length < 40) {
      var stampT = Number(Math.min(scene.durationSec - 0.5, 1.5 + recState.sfxCues.length * 2.8).toFixed(2));
      recState.sfxCues.push({ t: stampT, sfx: sfxId });
      updateRecTimelineSfx(scene);
      API.toast('SFX добавлен на ' + stampT + 'с!');
    }
  }

  // Global hotkeys 1–6 for Akai MPC SFX pads during recording booth phase
  document.addEventListener('keydown', function (e) {
    if (e.ctrlKey || e.altKey || e.metaKey) return;
    var snap = API.getSnap();
    if (!snap || snap.gameId !== 'dub' || !snap.game || snap.game.phase !== 'recording') return;
    var modal = document.getElementById('prProfileModal');
    if (modal && modal.classList.contains('open')) return;
    var ae = document.activeElement;
    var tag = ae && ae.tagName;
    if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || (ae && ae.isContentEditable)) return;

    var idx = -1;
    if (e.key >= '1' && e.key <= '6') idx = Number(e.key) - 1;
    else if (e.code && e.code.indexOf('Digit') === 0) {
      var d = Number(e.code.slice(5));
      if (d >= 1 && d <= 6) idx = d - 1;
    }
    if (idx < 0 || idx >= SFX_LIST.length) return;
    e.preventDefault();
    var sfxItem = SFX_LIST[idx];
    var padBtn = document.querySelector('[data-dub-sfx="' + sfxItem.id + '"]');
    triggerDubSfxPad(sfxItem.id, padBtn, snap.game.scene);
  });

  // ── 11. SYNCHRONIZED PREMIERE CINEMA ──
  function premiereCastStripHtml(snap, g, speakingPlayerIds) {
    var takes = g.takes || [];
    var roles = (g.scene && g.scene.roles) || [];
    return (snap.players || []).map(function (p) {
      var tk = null;
      for (var i = 0; i < takes.length; i++) {
        if (takes[i].playerId === p.playerId) { tk = takes[i]; break; }
      }
      var rIdx = tk ? tk.roleIndex : 0;
      var r = roles[rIdx] || roles[0] || { index: rIdx, name: 'Актёр', color: '#f59e0b' };
      var isSpk = Boolean(speakingPlayerIds && speakingPlayerIds[p.playerId]);
      var fxTxt = tk && tk.voiceFx && tk.voiceFx !== 'none' ? (' · ' + (FX_LABEL_MAP[tk.voiceFx] || tk.voiceFx)) : '';
      return '<div class="dub-cast-pill' + (isSpk ? ' speaking' : '') + '" data-prem-actor="' + API.esc(p.playerId) + '">' +
        '<span class="dub-role-dot" style="background:' + API.esc(p.color) + '"></span>' +
        '<span>' + API.esc(p.name) + '</span>' +
        '<span class="dub-role-chip" style="border-color:' + API.esc(r.color) + ';color:' + API.esc(r.color) + '"><span class="dub-role-dot" style="background:' + API.esc(r.color) + '"></span>' + API.esc(r.name + fxTxt) + '</span>' +
        (tk && tk.hasAudio ? '<span title="Голосовая дорожка" style="color:#fbbf24">' + dubIcon('mic', 'dub-ico-sm') + '</span>' : '<span title="Текст/TTS" style="color:#c7b5bd">' + dubIcon('keyboard', 'dub-ico-sm') + '</span>') +
      '</div>';
    }).join('');
  }

  function startSyncedPremierePlayback(snap, g, forceImmediate) {
    stopPremiereSession(false);
    var scene = g.scene;
    var takes = g.takes || [];
    var roles = scene.roles || [];
    var ctx = getDubAudioCtx();

    premState.playing = true;
    premState.firedSfxKeys = {};
    premState.spokenKeys = {};
    premState.autoplayBlocked = false;

    var cdEl = document.getElementById('dubPremCountdown');
    if (cdEl) {
      cdEl.classList.remove('hidden');
      cdEl.innerHTML =
        '<div style="color:#fbbf24">' + dubIcon('reel', 'dub-ico-xl') + '</div>' +
        '<div style="font-family:var(--display);font-size:17px;font-weight:800;color:#fde047">Загружаем голоса актёров...</div>';
    }

    // Preload all audio tracks in parallel (max 3s wait)
    var audioTakes = takes.filter(function (tk) { return Boolean(tk.audioUrl); });
    var decodeAll = Promise.all(audioTakes.map(function (tk) {
      return decodeUrlToBuffer(tk.audioUrl).then(function (buf) {
        return { take: tk, buf: buf };
      });
    }));
    var deadline = new Promise(function (resolve) {
      setTimeout(function () { resolve([]); }, 3000);
    });

    Promise.race([decodeAll, deadline]).then(function (loadedPairs) {
      if (!premState.playing) return;
      var decodedList = Array.isArray(loadedPairs) ? loadedPairs : [];

      function launchNow(initialOffsetSec) {
        if (!premState.playing) return;
        var off = Math.max(0, initialOffsetSec || 0);
        if (off >= scene.durationSec - 0.5) off = 0;

        // Check if browser blocked AudioContext autoplay
        if (ctx && ctx.state === 'suspended') {
          ctx.resume().catch(function () {});
        }
        if (ctx && ctx.state === 'suspended' && !forceImmediate) {
          premState.autoplayBlocked = true;
          if (cdEl) {
            cdEl.classList.remove('hidden');
            cdEl.innerHTML =
              '<div style="color:#fbbf24">' + dubIcon('volume', 'dub-ico-xl') + '</div>' +
              '<div style="font-family:var(--display);font-size:17px;font-weight:800;color:#fff">Нажми, чтобы включить звук премьеры!</div>' +
              '<button type="button" class="p-btn p-btn-gold p-btn-lg" id="dubUnlockPremBtn">' + dubIcon('play') + ' СМОТРЕТЬ СО ЗВУКОМ</button>';
            var uBtn = document.getElementById('dubUnlockPremBtn');
            if (uBtn) {
              uBtn.addEventListener('click', function () {
                var c = getDubAudioCtx();
                if (c) c.resume().catch(function () {});
                startSyncedPremierePlayback(API.getSnap() || snap, (API.getSnap() && API.getSnap().game) || g, true);
              });
            }
          }
          return;
        }

        if (cdEl) cdEl.classList.add('hidden');
        premState.playStartPerfMs = performance.now() - off * 1000;

        // Start Video / YouTube synced
        syncStageMediaPlay('dubPrem', scene, g.config.origVolume);
        if (off > 0.3 && (scene.sourceType === 'mp4' || scene.sourceType === 'uploaded')) {
          var v = document.getElementById('dubPremVideo');
          if (v) { try { v.currentTime = (scene.startSec || 0) + off; } catch (e) {} }
        }

        // Start all decoded actor audio tracks through their chosen Voice FX!
        if (ctx) {
          decodedList.forEach(function (pair) {
            if (pair && pair.buf) {
              playBufferWithVoiceFx(ctx, pair.buf, pair.take.voiceFx || 'none', off, premState.activeSources);
            }
          });
        }

        // Flatten all actors' SFX cues
        var allSfx = [];
        takes.forEach(function (tk) {
          (tk.sfxCues || []).forEach(function (st, idx) {
            allSfx.push({ key: tk.playerId + ':' + idx, t: st.t, sfx: st.sfx });
          });
        });

        // Build map of roleIndex -> actors
        var actorsByRole = {};
        takes.forEach(function (tk) {
          if (!actorsByRole[tk.roleIndex]) actorsByRole[tk.roleIndex] = [];
          actorsByRole[tk.roleIndex].push(tk);
        });

        function premLoop() {
          if (!premState.playing) return;
          var t = (performance.now() - premState.playStartPerfMs) / 1000;
          premState.currentT = Math.min(scene.durationSec, t);

          var tc = document.getElementById('dubPremTc');
          if (tc) tc.textContent = fmtSec(premState.currentT) + ' / ' + fmtSec(scene.durationSec);
          var ph = document.getElementById('dubPremPlayhead');
          if (ph) ph.style.left = Math.min(100, (premState.currentT / Math.max(1, scene.durationSec)) * 100).toFixed(2) + '%';

          var activeCue = findActiveCue(scene, premState.currentT);

          // Render 60 FPS Canvas if built-in scene
          if (scene.sourceType === 'builtin_anim') {
            var cv = document.getElementById('dubPremCanvas');
            drawBuiltinCinemaScene(cv, scene, premState.currentT, activeCue, 0.72, '★ PREMIERE');
          }

          // Fire all players' SFX stamps right on time
          for (var si = 0; si < allSfx.length; si++) {
            var sf = allSfx[si];
            if (!premState.firedSfxKeys[sf.key] && sf.t <= premState.currentT && sf.t >= off - 0.1) {
              premState.firedSfxKeys[sf.key] = true;
              playDubSfx(sf.sfx);
              showStageSfxPop('dubPrem', sf.sfx);
            }
          }

          // Synced Karaoke Subtitles + TTS fallback for text-only takes
          var subOv = document.getElementById('dubPremSubOv');
          var speakingMap = {};
          if (activeCue) {
            var role = roles[activeCue.roleIndex] || roles[0] || { index: 0, name: 'Роль', color: '#facc15' };
            var roleTakes = actorsByRole[activeCue.roleIndex] || [];
            roleTakes.forEach(function (rt) { speakingMap[rt.playerId] = true; });

            var speakerNames = roleTakes.map(function (rt) {
              var pl = findPlayer(snap, rt.playerId);
              return pl ? pl.name : '';
            }).filter(Boolean).join(', ');

            // Pick custom text line if any actor typed one
            var displayLine = g.config.mode === 'improv' ? activeCue.emotion : activeCue.text;
            for (var rti = 0; rti < roleTakes.length; rti++) {
              var tk = roleTakes[rti];
              var customLine = tk.textLines && tk.textLines[activeCue.id];
              if (customLine) {
                displayLine = customLine;
              }
              // Fire TTS for text-only actor
              var spKey = tk.playerId + ':' + activeCue.id;
              if (!tk.audioUrl && !premState.spokenKeys[spKey] && premState.currentT >= activeCue.startSec) {
                premState.spokenKeys[spKey] = true;
                var ttsTxt = customLine || (g.config.mode === 'scripted' ? activeCue.text : '');
                if (ttsTxt) speakTtsLine(ttsTxt, tk.voiceFx || 'none');
              }
            }
            // If nobody took this role in scripted mode, auto-voice AI line so solo/duo feels complete!
            if (roleTakes.length === 0 && g.config.mode === 'scripted') {
              var aiKey = 'ai:' + activeCue.id;
              if (!premState.spokenKeys[aiKey] && premState.currentT >= activeCue.startSec) {
                premState.spokenKeys[aiKey] = true;
                speakTtsLine(activeCue.text, 'none');
              }
            }

            if (subOv) {
              subOv.classList.remove('hidden');
              subOv.innerHTML =
                '<div class="dub-sub-pill" style="border-color:' + API.esc(role.color) + '">' +
                  '<span class="dub-role-dot" style="background:' + API.esc(role.color) + '"></span>' +
                  '<span style="color:' + API.esc(role.color) + '">' + API.esc(role.name) + '</span>' +
                  (speakerNames ? '<span style="color:#cbd5e1">· ' + API.esc(speakerNames) + '</span>' : '<span style="color:#94a3b8">· Авто-дубляж</span>') +
                '</div>' +
                '<div class="dub-sub-line">' + API.esc(displayLine) + '</div>';
            }
          } else if (subOv) {
            subOv.classList.add('hidden');
          }

          // Highlight speaking actors in cast strip
          document.querySelectorAll('[data-prem-actor]').forEach(function (el) {
            var pid = el.getAttribute('data-prem-actor');
            el.classList.toggle('speaking', Boolean(speakingMap[pid]));
          });

          if (t >= scene.durationSec) {
            stopPremiereSession(false);
            API.sfx.win();
            if (cdEl) {
              cdEl.classList.remove('hidden');
              cdEl.innerHTML =
                '<div>' + oscarStatuetteSvg(38, 'gold') + '</div>' +
                '<div style="font-family:var(--display);font-size:22px;font-weight:800;color:#fde047">FIN · Конец дубляжа!</div>' +
                '<div style="font-size:13px;color:#cbd5e1">Аплодисменты актёрам! Пересмотрите шедевр или переходите к Оскару!</div>';
            }
            return;
          }
          premState.rafId = requestAnimationFrame(premLoop);
        }
        premState.rafId = requestAnimationFrame(premLoop);
      }

      // Sync to server clock lead-in
      var serverNow = Date.now() + serverClockOffsetMs;
      var targetStart = g.premierePlayStartedAtMs || serverNow;
      var delayMs = targetStart - serverNow;
      if (forceImmediate || delayMs <= 60) {
        var lateOffset = delayMs < -400 && !forceImmediate ? Math.abs(delayMs) / 1000 : 0;
        launchNow(lateOffset);
      } else {
        if (cdEl) {
          cdEl.classList.remove('hidden');
          cdEl.innerHTML =
            '<div style="color:#fbbf24">' + dubIcon('film', 'dub-ico-xl') + '</div>' +
            '<div style="font-family:var(--display);font-size:16px;font-weight:800;color:#fef08a">Свет гаснет... синхронизация премьеры!</div>';
        }
        premState.leadTimer = setTimeout(function () { launchNow(0); }, Math.min(2000, delayMs));
      }
    });
  }

  // ── 11b. CLIENT-SIDE ZERO-SERVER-CPU WEBM VIDEO EXPORTER ──
  function renderExportBtnInner(label, busy) {
    return (busy ? '<span class="dub-spin"></span> ' : (dubIcon('download') + ' ')) + API.esc(label);
  }

  function updateExportBtnUi(label, disabled) {
    exportState.label = label || 'Скачать озвученный ролик (.webm)';
    var btn = document.getElementById('dubExportWebmBtn');
    if (btn) {
      btn.innerHTML = renderExportBtnInner(exportState.label, Boolean(disabled));
      btn.disabled = Boolean(disabled);
    }
  }

  function cancelPremiereExport() {
    if (exportState.cancel) {
      var fn = exportState.cancel;
      exportState.cancel = null;
      try { fn(); } catch (e) {}
    }
    exportState.active = false;
    updateExportBtnUi('Скачать озвученный ролик (.webm)', false);
  }

  function wrapCanvasLines(ctx, text, maxWidth, maxLines) {
    var words = String(text || '').trim().split(/\s+/).filter(Boolean);
    if (!words.length) return [];
    var lines = [];
    var current = words[0];
    for (var i = 1; i < words.length; i++) {
      var candidate = current + ' ' + words[i];
      if (ctx.measureText(candidate).width <= maxWidth) {
        current = candidate;
      } else {
        lines.push(current);
        current = words[i];
        if (lines.length >= maxLines) break;
      }
    }
    if (lines.length < maxLines && current) lines.push(current);
    if (lines.length === maxLines && words.length > 1) {
      var lastIdx = maxLines - 1;
      var ln = lines[lastIdx];
      while (ln.length > 4 && ctx.measureText(ln + '…').width > maxWidth) {
        ln = ln.slice(0, -1);
      }
      if (ln !== lines[lastIdx]) lines[lastIdx] = ln + '…';
    }
    return lines;
  }

  function drawExportCinemaBackdrop(ctx, W, H, scene, t, activeCue, roles, actorsByRole, snap) {
    var grad = ctx.createRadialGradient(W / 2, H * 0.42, 24, W / 2, H / 2, W * 0.72);
    grad.addColorStop(0, '#2a1620');
    grad.addColorStop(0.58, '#160f13');
    grad.addColorStop(1, '#090608');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, W, H);

    // 35mm sprocket bars
    ctx.fillStyle = '#0c080a';
    ctx.fillRect(0, 0, W, 16);
    ctx.fillRect(0, H - 16, W, 16);
    ctx.fillStyle = 'rgba(245,158,11,0.28)';
    for (var sx = 10; sx < W; sx += 30) {
      ctx.fillRect(sx, 4, 14, 8);
      ctx.fillRect(sx, H - 12, 14, 8);
    }

    // Scene title
    ctx.save();
    ctx.textAlign = 'center';
    ctx.fillStyle = '#fef3c7';
    ctx.font = 'bold 18px sans-serif';
    ctx.fillText(String(scene.title || 'Дубляж').toUpperCase().slice(0, 46), W / 2, 58);

    // Role cards with active speaker spotlight + audio waveform bars
    var rList = roles && roles.length ? roles : [{ index: 0, name: 'Актёр', color: '#ef4444' }];
    var count = Math.min(4, rList.length);
    var spacing = Math.min(148, (W - 90) / Math.max(1, count));
    var startX = W / 2 - ((count - 1) * spacing) / 2;

    for (var ri = 0; ri < count; ri++) {
      var r = rList[ri];
      var cx = startX + ri * spacing;
      var cy = H * 0.43;
      var isSpk = Boolean(activeCue && activeCue.roleIndex === r.index);
      var pulse = isSpk ? (1 + Math.sin(t * 14) * 0.08) : 1;

      if (isSpk) {
        ctx.beginPath();
        ctx.arc(cx, cy, 38 * pulse, 0, Math.PI * 2);
        ctx.fillStyle = 'rgba(245,158,11,0.22)';
        ctx.fill();
      }
      ctx.beginPath();
      ctx.arc(cx, cy, 28, 0, Math.PI * 2);
      ctx.fillStyle = isSpk ? (r.color || '#ef4444') : 'rgba(255,255,255,0.08)';
      ctx.fill();
      ctx.lineWidth = isSpk ? 3 : 1.5;
      ctx.strokeStyle = r.color || '#f59e0b';
      ctx.stroke();

      ctx.font = 'bold 16px monospace';
      ctx.fillStyle = '#ffffff';
      ctx.fillText(dubRoleCode(ri), cx, cy + 6);

      ctx.font = 'bold 11px sans-serif';
      ctx.fillStyle = isSpk ? '#fef08a' : '#cbd5e1';
      ctx.fillText(String(r.name || '').slice(0, 16), cx, cy + 46);

      var rtList = (actorsByRole && actorsByRole[r.index]) || [];
      if (rtList.length) {
        var pl = findPlayer(snap, rtList[0].playerId);
        if (pl) {
          ctx.font = '10px monospace';
          ctx.fillStyle = '#94a3b8';
          ctx.fillText(String(pl.name || '').slice(0, 14), cx, cy + 60);
        }
      }
    }

    // Subtle animated waveform equalizer bars
    var barCount = 24;
    var barW = 6;
    var gap = 5;
    var totalW = barCount * (barW + gap) - gap;
    var bx0 = (W - totalW) / 2;
    var baseY = H * 0.67;
    for (var bi = 0; bi < barCount; bi++) {
      var amp = activeCue
        ? (8 + Math.abs(Math.sin(t * 9 + bi * 0.55)) * 20)
        : (3 + Math.abs(Math.sin(t * 2.5 + bi * 0.4)) * 4);
      ctx.fillStyle = activeCue ? 'rgba(245,158,11,0.72)' : 'rgba(255,255,255,0.16)';
      ctx.fillRect(bx0 + bi * (barW + gap), baseY - amp / 2, barW, amp);
    }
    ctx.restore();
  }

  function drawExportOverlays(ctx, W, H, scene, t, dur, activeCue, roles, actorsByRole, snap, g, lastSfxPop) {
    ctx.save();

    // Top-left timecode badge
    var tcTxt = fmtSec(t) + ' / ' + fmtSec(dur);
    ctx.font = 'bold 11px monospace';
    var tcW = Math.max(96, ctx.measureText(tcTxt).width + 18);
    ctx.fillStyle = 'rgba(14,9,11,0.78)';
    traceRoundRect(ctx, 12, 12, tcW, 24, 7);
    ctx.fill();
    ctx.strokeStyle = 'rgba(245,158,11,0.38)';
    ctx.lineWidth = 1;
    ctx.stroke();
    ctx.fillStyle = '#fef3c7';
    ctx.textAlign = 'left';
    ctx.fillText(tcTxt, 21, 28);

    // Top-right studio badge
    var wmTxt = '35MM · СТУДИЯ ДУБЛЯЖА';
    var wmW = ctx.measureText(wmTxt).width + 18;
    ctx.fillStyle = 'rgba(14,9,11,0.76)';
    traceRoundRect(ctx, W - wmW - 12, 12, wmW, 24, 7);
    ctx.fill();
    ctx.strokeStyle = 'rgba(239,68,68,0.52)';
    ctx.stroke();
    ctx.fillStyle = '#fecaca';
    ctx.textAlign = 'right';
    ctx.fillText(wmTxt, W - 21, 28);

    // Active SFX pop pill
    if (lastSfxPop && lastSfxPop.until > t && SFX_MAP[lastSfxPop.id]) {
      var sfxInfo = SFX_MAP[lastSfxPop.id];
      var popTxt = 'SFX · ' + sfxInfo.label.toUpperCase() + '!';
      ctx.font = 'bold 13px sans-serif';
      var popW = ctx.measureText(popTxt).width + 24;
      var px = W - popW - 14;
      var py = 46;
      var popGrad = ctx.createLinearGradient(px, py, px + popW, py);
      popGrad.addColorStop(0, '#ef4444');
      popGrad.addColorStop(1, '#f59e0b');
      ctx.fillStyle = popGrad;
      traceRoundRect(ctx, px, py, popW, 28, 14);
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.textAlign = 'center';
      ctx.fillText(popTxt, px + popW / 2, py + 19);
    }

    // Active styled karaoke subtitle bar at bottom
    if (activeCue) {
      var role = (roles && roles[activeCue.roleIndex]) || (roles && roles[0]) || { index: 0, name: 'Роль', color: '#facc15' };
      var roleTakes = (actorsByRole && actorsByRole[activeCue.roleIndex]) || [];
      var speakerNames = roleTakes.map(function (rt) {
        var pl = findPlayer(snap, rt.playerId);
        return pl ? pl.name : '';
      }).filter(Boolean).join(', ');

      var displayLine = (g && g.config && g.config.mode === 'improv') ? activeCue.emotion : activeCue.text;
      for (var rti = 0; rti < roleTakes.length; rti++) {
        var cLine = roleTakes[rti].textLines && roleTakes[rti].textLines[activeCue.id];
        if (cLine) displayLine = cLine;
      }

      ctx.font = 'bold 15px sans-serif';
      var wrapped = wrapCanvasLines(ctx, displayLine, W - 64, 2);
      var lineH = 21;
      var boxH = Math.max(36, wrapped.length * lineH + 18);
      var boxW = Math.min(W - 32, Math.max(260, wrapped.reduce(function (mx, ln) {
        return Math.max(mx, ctx.measureText(ln).width + 38);
      }, 260)));
      var boxX = (W - boxW) / 2;
      var boxY = H - boxH - 14;

      // Speaker role pill above subtitle box
      var pillTxt = (role.name || 'Роль').toUpperCase() + (speakerNames ? (' · ' + speakerNames) : '');
      ctx.font = 'bold 11.5px sans-serif';
      var pillW = Math.min(W - 40, ctx.measureText(pillTxt).width + 24);
      var pillX = (W - pillW) / 2;
      var pillY = boxY - 26;
      ctx.fillStyle = 'rgba(16,11,14,0.9)';
      traceRoundRect(ctx, pillX, pillY, pillW, 22, 11);
      ctx.fill();
      ctx.strokeStyle = role.color || '#f59e0b';
      ctx.lineWidth = 1.5;
      ctx.stroke();
      ctx.fillStyle = '#fef3c7';
      ctx.textAlign = 'center';
      ctx.fillText(pillTxt, W / 2, pillY + 15);

      // Subtitle box
      ctx.fillStyle = 'rgba(14,9,11,0.88)';
      traceRoundRect(ctx, boxX, boxY, boxW, boxH, 11);
      ctx.fill();
      ctx.strokeStyle = 'rgba(245,158,11,0.42)';
      ctx.lineWidth = 1.4;
      ctx.stroke();

      // Subtitle text
      ctx.font = 'bold 15px sans-serif';
      ctx.fillStyle = '#ffffff';
      ctx.textAlign = 'center';
      for (var li = 0; li < wrapped.length; li++) {
        ctx.fillText(wrapped[li], W / 2, boxY + 22 + li * lineH);
      }

      // Karaoke progress bar at bottom edge of subtitle box
      var cueSpan = Math.max(0.2, (activeCue.endSec || 0) - (activeCue.startSec || 0));
      var kPct = Math.max(0, Math.min(1, (t - (activeCue.startSec || 0)) / cueSpan));
      var barPad = 10;
      var barFullW = Math.max(20, boxW - barPad * 2);
      ctx.fillStyle = 'rgba(255,255,255,0.12)';
      ctx.fillRect(boxX + barPad, boxY + boxH - 6, barFullW, 3);
      var kGrad = ctx.createLinearGradient(boxX + barPad, 0, boxX + barPad + barFullW, 0);
      kGrad.addColorStop(0, '#ef4444');
      kGrad.addColorStop(1, '#f59e0b');
      ctx.fillStyle = kGrad;
      ctx.fillRect(boxX + barPad, boxY + boxH - 6, barFullW * kPct, 3);
    }

    ctx.restore();
  }

  function exportPremiereWebm(snap, g) {
    if (exportState.active) return;
    var scene = g && g.scene;
    if (!scene) return;

    if (typeof window.MediaRecorder === 'undefined') {
      API.sfx.buzz();
      API.toast('Браузер не поддерживает запись WebM (попробуй Chrome, Edge или Firefox)!');
      return;
    }

    var ctx = getDubAudioCtx();
    if (!ctx || typeof ctx.createMediaStreamDestination !== 'function') {
      API.sfx.buzz();
      API.toast('Браузер не поддерживает сведение аудио через WebAudio.');
      return;
    }

    var expCanvas = document.createElement('canvas');
    expCanvas.width = 640;
    expCanvas.height = 360;
    if (typeof expCanvas.captureStream !== 'function') {
      API.sfx.buzz();
      API.toast('Браузер не поддерживает captureStream() для экспорта видео.');
      return;
    }

    stopPremiereSession(false);
    if (ctx.state === 'suspended') {
      ctx.resume().catch(function () {});
    }

    exportState.active = true;
    var cancelled = false;
    var tickTimer = 0;
    var recorder = null;
    var expVideo = null;
    var activeHandles = [];
    var keepOsc = null;
    var canvasStream = null;
    var streamDest = null;

    function cleanupResources() {
      if (tickTimer) { clearInterval(tickTimer); tickTimer = 0; }
      activeHandles.forEach(function (h) { try { h.stop(); } catch (e) {} });
      activeHandles = [];
      if (keepOsc) { try { keepOsc.stop(); } catch (e) {} keepOsc = null; }
      if (expVideo) {
        try { expVideo.pause(); } catch (e) {}
        try { expVideo.removeAttribute('src'); expVideo.load(); } catch (e) {}
        expVideo = null;
      }
      if (canvasStream) {
        canvasStream.getTracks().forEach(function (tr) { try { tr.stop(); } catch (e) {} });
        canvasStream = null;
      }
      if (streamDest && streamDest.stream) {
        streamDest.stream.getTracks().forEach(function (tr) { try { tr.stop(); } catch (e) {} });
      }
    }

    exportState.cancel = function () {
      cancelled = true;
      if (recorder && recorder.state !== 'inactive') {
        try { recorder.stop(); } catch (e) {}
      }
      cleanupResources();
    };

    updateExportBtnUi('Готовим дорожки...', true);

    var takes = g.takes || [];
    var roles = scene.roles || [];
    var dur = Math.max(5, Number(scene.durationSec) || 25);
    var origVolume = (g.config && g.config.origVolume) || 0;

    // 1. Preload all actor voice takes in parallel
    var audioTakes = takes.filter(function (tk) { return Boolean(tk.audioUrl); });
    var decodePromise = Promise.all(audioTakes.map(function (tk) {
      return decodeUrlToBuffer(tk.audioUrl).then(function (buf) {
        return { take: tk, buf: buf };
      });
    }));
    var audioDeadline = new Promise(function (resolve) {
      setTimeout(function () { resolve([]); }, 5000);
    });

    // 2. Preload CORS-safe offscreen <video> if mp4 / uploaded
    var expVideoReady = false;
    var videoCorsFailed = false;
    var videoPromise = Promise.resolve();
    if ((scene.sourceType === 'mp4' || scene.sourceType === 'uploaded') && scene.videoUrl) {
      videoPromise = new Promise(function (resolve) {
        var settled = false;
        function done(ok) {
          if (settled) return;
          settled = true;
          expVideoReady = ok;
          if (!ok) videoCorsFailed = true;
          resolve();
        }
        var v = document.createElement('video');
        expVideo = v;
        v.crossOrigin = 'anonymous';
        v.playsInline = true;
        v.preload = 'auto';
        v.muted = true;
        var vTimer = setTimeout(function () { done(v.readyState >= 2); }, 3500);
        v.addEventListener('loadedmetadata', function () {
          try {
            if (scene.startSec && scene.startSec > 0) v.currentTime = scene.startSec;
          } catch (e) {}
        });
        v.addEventListener('canplay', function () {
          clearTimeout(vTimer);
          done(true);
        }, { once: true });
        v.addEventListener('error', function () {
          clearTimeout(vTimer);
          done(false);
        }, { once: true });
        v.src = scene.videoUrl;
        try { v.load(); } catch (e) {}
      });
    }

    Promise.all([Promise.race([decodePromise, audioDeadline]), videoPromise]).then(function (arr) {
      if (cancelled) return;
      var decodedList = Array.isArray(arr[0]) ? arr[0] : [];

      streamDest = ctx.createMediaStreamDestination();
      var mixBus = ctx.createGain();
      mixBus.gain.value = 1.0;
      mixBus.connect(streamDest);

      // Keepalive ultra-quiet oscillator so MediaRecorder audio track stays continuously active
      try {
        keepOsc = ctx.createOscillator();
        var keepG = ctx.createGain();
        keepG.gain.value = 0.00001;
        keepOsc.connect(keepG);
        keepG.connect(mixBus);
        keepOsc.start();
      } catch (e) {}

      // Route original video audio into mixBus if origVolume > 0 & CORS-safe
      if (expVideo && expVideoReady && !videoCorsFailed && origVolume > 0) {
        try {
          var vSrc = ctx.createMediaElementSource(expVideo);
          var vGain = ctx.createGain();
          vGain.gain.value = Math.max(0, Math.min(1, origVolume / 100));
          vSrc.connect(vGain);
          vGain.connect(mixBus);
          expVideo.muted = false;
          expVideo.volume = 1;
        } catch (e) {
          expVideo.muted = true;
        }
      }

      var mimeType = '';
      if (window.MediaRecorder.isTypeSupported) {
        if (window.MediaRecorder.isTypeSupported('video/webm;codecs=vp8,opus')) mimeType = 'video/webm;codecs=vp8,opus';
        else if (window.MediaRecorder.isTypeSupported('video/webm;codecs=vp9,opus')) mimeType = 'video/webm;codecs=vp9,opus';
        else if (window.MediaRecorder.isTypeSupported('video/webm')) mimeType = 'video/webm';
      }

      try {
        canvasStream = expCanvas.captureStream(25);
        var combined = new MediaStream();
        canvasStream.getVideoTracks().forEach(function (tr) { combined.addTrack(tr); });
        streamDest.stream.getAudioTracks().forEach(function (tr) { combined.addTrack(tr); });
        recorder = mimeType
          ? new window.MediaRecorder(combined, { mimeType: mimeType, videoBitsPerSecond: 1800000 })
          : new window.MediaRecorder(combined);
      } catch (err) {
        cleanupResources();
        exportState.active = false;
        exportState.cancel = null;
        updateExportBtnUi('Скачать озвученный ролик (.webm)', false);
        API.sfx.buzz();
        API.toast('Не удалось запустить рендер ролика: ' + ((err && err.message) || 'ошибка кодека'));
        return;
      }

      var chunks = [];
      recorder.ondataavailable = function (ev) {
        if (ev.data && ev.data.size > 0) chunks.push(ev.data);
      };
      recorder.onstop = function () {
        cleanupResources();
        exportState.active = false;
        exportState.cancel = null;
        updateExportBtnUi('Скачать озвученный ролик (.webm)', false);
        if (cancelled) return;
        var blob = new Blob(chunks, { type: mimeType || 'video/webm' });
        if (!blob.size) {
          API.sfx.buzz();
          API.toast('Не удалось сформировать видеофайл.');
          return;
        }
        var dlUrl = URL.createObjectURL(blob);
        var a = document.createElement('a');
        var rId = (API.boot && API.boot.roomId) ? API.boot.roomId : 'clip';
        a.href = dlUrl;
        a.download = 'dub-premiere-' + rId + '.webm';
        document.body.appendChild(a);
        a.click();
        setTimeout(function () {
          if (a.parentNode) a.parentNode.removeChild(a);
          try { URL.revokeObjectURL(dlUrl); } catch (e) {}
        }, 2500);
        API.sfx.win();
        API.toast('Ролик сохранён (.webm)!');
      };

      // Build SFX list & actorsByRole map
      var allSfx = [];
      var actorsByRole = {};
      takes.forEach(function (tk) {
        if (!actorsByRole[tk.roleIndex]) actorsByRole[tk.roleIndex] = [];
        actorsByRole[tk.roleIndex].push(tk);
        (tk.sfxCues || []).forEach(function (st, idx) {
          allSfx.push({ key: tk.playerId + ':' + idx, t: st.t, sfx: st.sfx });
        });
      });

      var firedSfx = {};
      var lastSfxPop = null;
      var lastPct = -1;
      var expCtx = expCanvas.getContext('2d');
      var W = expCanvas.width;
      var H = expCanvas.height;

      // Start MediaRecorder, offscreen video, and all decoded voice takes (with Voice FX!)
      recorder.start(250);
      if (expVideo && expVideoReady && !videoCorsFailed) {
        try {
          expVideo.currentTime = scene.startSec || 0;
          var vp = expVideo.play();
          if (vp && vp.catch) vp.catch(function () {});
        } catch (e) {}
      }
      decodedList.forEach(function (pair) {
        if (pair && pair.buf) {
          playBufferWithVoiceFx(ctx, pair.buf, pair.take.voiceFx || 'none', 0, activeHandles, mixBus);
        }
      });

      var tStart = performance.now();
      updateExportBtnUi('Рендерим ролик... 0%', true);

      function renderExportFrame() {
        if (cancelled) return;
        var t = (performance.now() - tStart) / 1000;
        var clampedT = Math.min(dur, t);
        var activeCue = findActiveCue(scene, clampedT);

        // Fire SFX stamps straight into mixBus
        for (var si = 0; si < allSfx.length; si++) {
          var sf = allSfx[si];
          if (!firedSfx[sf.key] && sf.t <= clampedT) {
            firedSfx[sf.key] = true;
            playDubSfx(sf.sfx, ctx, mixBus);
            lastSfxPop = { id: sf.sfx, until: clampedT + 0.95 };
          }
        }

        // Draw frame to offscreen 640x360 canvas
        if (expCtx) {
          if (scene.sourceType === 'builtin_anim') {
            drawBuiltinCinemaScene(expCanvas, scene, clampedT, activeCue, 0.72, '★ PREMIERE');
          } else if (expVideo && expVideoReady && !videoCorsFailed && expVideo.readyState >= 2) {
            expCtx.fillStyle = '#0a0608';
            expCtx.fillRect(0, 0, W, H);
            try {
              var vw = expVideo.videoWidth || W;
              var vh = expVideo.videoHeight || H;
              var scale = Math.min(W / vw, H / vh);
              var dw = vw * scale;
              var dh = vh * scale;
              expCtx.drawImage(expVideo, (W - dw) / 2, (H - dh) / 2, dw, dh);
            } catch (e) {
              videoCorsFailed = true;
              drawExportCinemaBackdrop(expCtx, W, H, scene, clampedT, activeCue, roles, actorsByRole, snap);
            }
          } else {
            drawExportCinemaBackdrop(expCtx, W, H, scene, clampedT, activeCue, roles, actorsByRole, snap);
          }

          drawExportOverlays(expCtx, W, H, scene, clampedT, dur, activeCue, roles, actorsByRole, snap, g, lastSfxPop);
        }

        var pct = Math.min(100, Math.round((clampedT / dur) * 100));
        if (pct !== lastPct) {
          lastPct = pct;
          updateExportBtnUi('Рендерим ролик... ' + pct + '%', true);
        }

        if (t >= dur) {
          if (tickTimer) { clearInterval(tickTimer); tickTimer = 0; }
          if (recorder && recorder.state !== 'inactive') {
            try { recorder.stop(); } catch (e) {}
          }
        }
      }

      renderExportFrame();
      tickTimer = setInterval(renderExportFrame, 40);
    }).catch(function () {
      cleanupResources();
      exportState.active = false;
      exportState.cancel = null;
      updateExportBtnUi('Скачать озвученный ролик (.webm)', false);
      API.sfx.buzz();
      API.toast('Не удалось экспортировать ролик.');
    });
  }

  function mountPremiereCinema(root, snap, g, isHost) {
    stopRecordingSession(false);
    stopPremiereSession(true);

    var scene = g.scene;
    var allSfx = [];
    (g.takes || []).forEach(function (tk) {
      (tk.sfxCues || []).forEach(function (st) { allSfx.push(st); });
    });

    root.innerHTML =
      '<div class="dub-studio-head">' +
        '<div class="p-row">' +
          '<span class="dub-onair-pill premiere"><span class="dub-onair-dot"></span> МИРОВАЯ ПРЕМЬЕРА</span>' +
          '<span class="p-badge">' + dubIcon('film', 'dub-ico-sm') + ' ' + API.esc(scene.title) + '</span>' +
        '</div>' +
        '<div class="p-row">' +
          (isHost
            ? '<button type="button" class="p-btn p-btn-ghost p-btn-sm" id="dubPremReplayBtn">' + dubIcon('refresh') + ' Пересмотреть</button>' +
              '<button type="button" class="p-btn p-btn-gold" id="dubPremVoteBtn">' + dubIcon('trophy') + ' К голосованию за Оскар ' + dubIcon('arrowRight') + '</button>'
            : '<span class="p-badge">Смотрим общий дубляж!</span>') +
        '</div>' +
      '</div>' +

      stageHtml(scene, 'dubPrem', '★ PREMIERE') +

      timelineHtml(scene, -1, allSfx, 'dubPremPlayhead') +

      '<div class="p-card" style="display:flex;flex-direction:column;gap:12px;padding:14px">' +
        '<div class="p-between">' +
          '<span class="p-label" style="margin:0">В ролях (подсвечиваются во время своей реплики)</span>' +
          '<div class="p-row">' +
            '<button type="button" class="p-btn p-btn-gold p-btn-sm" id="dubExportWebmBtn"' + (exportState.active ? ' disabled' : '') + '>' +
              renderExportBtnInner(exportState.active ? exportState.label : 'Скачать озвученный ролик (.webm)', exportState.active) +
            '</button>' +
            '<button type="button" class="p-btn p-btn-ghost p-btn-sm" id="dubLocalPlayBtn">' + dubIcon('volume') + ' Запустить у себя</button>' +
          '</div>' +
        '</div>' +
        '<div class="dub-cast-strip">' + premiereCastStripHtml(snap, g, null) + '</div>' +
        '<div style="border-top:1px solid var(--line);padding-top:10px">' +
          '<span class="p-label" style="text-align:center">Кидай живые реакции в зал!</span>' +
          '<div class="dub-react-row">' +
            ['😂', '🔥', '💀', '👏', '🏆', '🤯', '❤️', '🤡'].map(function (em) {
              return '<button type="button" class="dub-react-pill" data-dub-live-react="' + em + '">' + em + '</button>';
            }).join('') +
          '</div>' +
        '</div>' +
      '</div>';

    var premVid = root.querySelector('#dubPremVideo');
    if (premVid) {
      premVid.addEventListener('error', function () {
        API.toast('Внешнее видео недоступно — голоса и субтитры премьеры продолжают играть!');
      });
    }

    if (scene.sourceType === 'youtube' && scene.youtubeId) {
      premState.ytReady = false;
      if (premState.ytTimeoutTimer) clearTimeout(premState.ytTimeoutTimer);
      premState.ytTimeoutTimer = setTimeout(function () {
        if (!premState.ytReady) showYoutubeTimeoutNotice('dubPremYtHost', isHost);
      }, YT_API_TIMEOUT_MS);
      loadYoutubeApi(function () {
        var hostEl = document.getElementById('dubPremYtHost');
        if (!hostEl || !window.YT || !window.YT.Player) return;
        premState.ytPlayer = new window.YT.Player('dubPremYtHost', {
          videoId: scene.youtubeId,
          playerVars: {
            autoplay: 0,
            controls: 0,
            disablekb: 1,
            modestbranding: 1,
            rel: 0,
            playsinline: 1,
            start: Math.floor(scene.startSec || 0),
          },
          events: {
            onReady: function () {
              premState.ytReady = true;
              if (premState.ytTimeoutTimer) { clearTimeout(premState.ytTimeoutTimer); premState.ytTimeoutTimer = 0; }
              var fb = hostEl && hostEl.querySelector('.dub-yt-fallback');
              if (fb && fb.parentNode) fb.parentNode.removeChild(fb);
            },
            onError: function () {
              if (premState.ytTimeoutTimer) { clearTimeout(premState.ytTimeoutTimer); premState.ytTimeoutTimer = 0; }
              showYoutubeTimeoutNotice('dubPremYtHost', isHost);
            },
          },
        });
      }, function () {
        if (premState.ytTimeoutTimer) { clearTimeout(premState.ytTimeoutTimer); premState.ytTimeoutTimer = 0; }
        showYoutubeTimeoutNotice('dubPremYtHost', isHost);
      });
    }

    var repBtn = root.querySelector('#dubPremReplayBtn');
    if (repBtn) {
      repBtn.addEventListener('click', function () {
        API.sfx.click();
        API.act('premiere_control', { command: 'restart' });
      });
    }
    var voteBtn = root.querySelector('#dubPremVoteBtn');
    if (voteBtn) {
      voteBtn.addEventListener('click', function () {
        API.sfx.pop();
        stopPremiereSession(false);
        API.act('premiere_control', { command: 'to_voting' });
      });
    }
    var expBtn = root.querySelector('#dubExportWebmBtn');
    if (expBtn) {
      expBtn.addEventListener('click', function () {
        API.sfx.click();
        var cur = API.getSnap() || snap;
        exportPremiereWebm(cur, (cur && cur.game) || g);
      });
    }
    var locBtn = root.querySelector('#dubLocalPlayBtn');
    if (locBtn) {
      locBtn.addEventListener('click', function () {
        var cur = API.getSnap() || snap;
        startSyncedPremierePlayback(cur, cur.game || g, true);
      });
    }
    root.querySelectorAll('[data-dub-live-react]').forEach(function (rb) {
      rb.addEventListener('click', function () {
        var em = rb.getAttribute('data-dub-live-react');
        if (!em) return;
        fetch('/api/games/dub/rooms/' + encodeURIComponent(API.boot.roomId) + '/react', {
          method: 'POST',
          headers: { 'content-type': 'application/json' },
          body: JSON.stringify({ playerId: API.me().playerId, emoji: em }),
        }).catch(function () {});
      });
    });

    premState.seq = g.premierePlaybackSeq;
    if (g.premierePlaying) {
      startSyncedPremierePlayback(snap, g, false);
    }
  }

  // ── 12. VOTING & OSCAR PODIUM ──
  function renderVoting(root, snap, g, isHost) {
    var candidates = g.voteCandidates || [];
    var votedCount = (g.votedPlayerIds || []).length;
    var totalPlayers = (snap.players || []).length;

    root.innerHTML =
      '<div class="dub-studio-head">' +
        '<div>' +
          '<span class="dub-onair-pill premiere"><span class="dub-onair-dot"></span> ПРЕМИЯ «ОСКАР» · ГОЛОСОВАНИЕ</span>' +
          '<h1 class="p-h1" style="margin-top:8px">Кто озвучил смешнее всех?</h1>' +
          '<p class="p-sub">Проголосовали: <b>' + votedCount + ' / ' + totalPlayers + '</b> · Выбери лучшего актёра этого раунда!</p>' +
        '</div>' +
        '<div class="p-row">' +
          timerPillHtml(g.phaseEndsAtMs) +
          (isHost ? '<button type="button" class="p-btn p-btn-ghost p-btn-sm" id="dubVoteReplayBtn">' + dubIcon('refresh') + ' Пересмотреть</button>' : '') +
        '</div>' +
      '</div>' +

      '<div class="dub-oscar-grid">' +
        candidates.map(function (c) {
          var picked = g.myVote === c.playerId;
          var fxBadge = c.voiceFx && c.voiceFx !== 'none' ? (dubIcon('sliders', 'dub-ico-sm') + ' ' + API.esc(FX_LABEL_MAP[c.voiceFx] || c.voiceFx)) : (dubIcon('mic', 'dub-ico-sm') + ' Чистый голос');
          return '<button type="button" class="dub-oscar-card' + (c.canPick ? ' clickable' : '') + (picked ? ' picked' : '') + '" data-dub-vote="' + API.esc(c.playerId) + '"' + (c.canPick ? '' : ' disabled') + '>' +
            '<div class="p-between" style="align-items:flex-start">' +
              '<div style="display:flex;flex-direction:column;gap:6px;align-items:flex-start">' +
                '<span class="dub-actor-monogram" style="background:' + API.esc(c.roleColor || '#f59e0b') + '">' + API.esc(dubInitial(c.name)) + '</span>' +
                '<span class="dub-role-chip" style="border-color:' + API.esc(c.roleColor) + ';color:' + API.esc(c.roleColor) + '"><span class="dub-role-dot" style="background:' + API.esc(c.roleColor) + '"></span>' + API.esc(c.roleName) + '</span>' +
              '</div>' +
              oscarStatuetteSvg(34, picked ? 'gold' : 'dim') +
            '</div>' +
            '<div style="font-family:var(--display);font-size:16px;font-weight:700;color:#fef3c7;text-align:left;letter-spacing:0.02em">' + API.esc(c.name) + '</div>' +
            '<div style="font-size:11px;color:#fde68a;text-align:left">' +
              (c.hasAudio ? fxBadge : (dubIcon('keyboard', 'dub-ico-sm') + ' Текст/TTS')) + (c.sfxCount ? (' · ' + dubIcon('bolt', 'dub-ico-sm') + ' ' + c.sfxCount + ' SFX') : '') +
            '</div>' +
            '<div style="margin-top:4px;font-size:12px;font-weight:800;color:' + (picked ? '#fde047' : '#e7d7d0') + ';text-align:left">' +
              (picked ? (dubIcon('star', 'dub-ico-sm') + ' Твой Оскар отдан!') : (c.canPick ? (dubIcon('spark', 'dub-ico-sm') + ' Вручить Оскар') : 'Своя роль')) +
            '</div>' +
          '</button>';
        }).join('') +
      '</div>' +

      (isHost
        ? '<div style="display:flex;justify-content:center;gap:10px">' +
            '<button type="button" class="p-btn p-btn-gold p-btn-lg" id="dubFinishVoteBtn">' + dubIcon('trophy') + ' Подвести итоги Оскара</button>' +
          '</div>'
        : '');

    root.querySelectorAll('[data-dub-vote]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        if (API.sfx.stampSlam) API.sfx.stampSlam();
        else API.sfx.pop();
        API.act('cast_vote', { targetPlayerId: btn.getAttribute('data-dub-vote') });
      });
    });
    var rB = root.querySelector('#dubVoteReplayBtn');
    if (rB) rB.addEventListener('click', function () { API.sfx.click(); API.act('replay_premiere', {}); });
    var fB = root.querySelector('#dubFinishVoteBtn');
    if (fB) fB.addEventListener('click', function () {
      if (API.sfx.fanfare) API.sfx.fanfare();
      else API.sfx.win();
      API.act('finish_voting', {});
    });
  }

  function renderResults(root, snap, g, isHost) {
    var results = g.roundResults || [];
    var board = g.leaderboard || [];
    var winners = results.filter(function (r) { return r.isOscarWinner; });
    var podVariants = ['gold', 'silver', 'bronze'];

    root.innerHTML =
      '<div class="p-card p-card-glow" style="display:flex;flex-direction:column;gap:16px">' +
        '<div style="text-align:center;display:flex;flex-direction:column;align-items:center;gap:6px">' +
          '<div style="filter:drop-shadow(0 0 18px rgba(250,204,21,0.58))">' + oscarStatuetteSvg(44, 'gold') + '</div>' +
          '<h1 class="p-h1">Премия «Оскар» · Раунд ' + g.roundNumber + '</h1>' +
          (winners.length
            ? '<p class="p-sub">Золотую статуэтку за «' + API.esc(g.scene.title) + '» забирает <b style="color:#fde047">' +
                API.esc(winners.map(function (w) { return w.name; }).join(', ')) +
              '</b>!</p>'
            : '<p class="p-sub">Сцена «' + API.esc(g.scene.title) + '» отгремела! Всем актёрам по аплодисментам!</p>') +
        '</div>' +

        '<div class="dub-oscar-grid">' +
          results.map(function (r) {
            return '<div class="dub-oscar-card' + (r.isOscarWinner ? ' winner' : '') + '">' +
              '<div class="p-between" style="align-items:flex-start">' +
                '<div style="display:flex;flex-direction:column;gap:5px;align-items:flex-start">' +
                  '<span class="dub-actor-monogram" style="background:' + API.esc(r.roleColor || '#f59e0b') + '">' + API.esc(dubInitial(r.name)) + '</span>' +
                  '<span class="dub-cat-pill">' + API.esc(r.badge) + '</span>' +
                '</div>' +
                oscarStatuetteSvg(36, r.isOscarWinner ? 'gold' : 'dim') +
              '</div>' +
              '<div style="font-family:var(--display);font-size:16px;font-weight:700;color:#fef3c7">' + API.esc(r.name) + '</div>' +
              '<div style="display:inline-flex;align-items:center;gap:6px;font-size:12px;color:' + API.esc(r.roleColor) + ';font-weight:700"><span class="dub-role-dot" style="background:' + API.esc(r.roleColor) + '"></span>' + API.esc(r.roleName) + '</div>' +
              '<div class="p-between" style="margin-top:4px;font-family:var(--mono);font-size:12px">' +
                '<span style="color:#fde047">' + dubIcon('check', 'dub-ico-sm') + ' ' + r.votes + ' голос.</span>' +
                '<span style="color:#34d399;font-weight:800">+' + r.pointsEarned + ' очк.</span>' +
              '</div>' +
            '</div>';
          }).join('') +
        '</div>' +

        '<div style="border-top:1px solid var(--line);padding-top:12px">' +
          '<span class="p-label">Общий рейтинг студии</span>' +
          '<div class="dub-podium">' +
            board.slice(0, 3).map(function (p) {
              var rIdx = Math.min(3, Math.max(1, p.rank || 1));
              return '<div class="dub-pod-card r' + rIdx + '">' +
                '<div style="display:flex;justify-content:center;margin-bottom:4px">' + oscarStatuetteSvg(30, podVariants[rIdx - 1] || 'bronze') + '</div>' +
                '<div style="font-family:var(--mono);font-size:11px;font-weight:800;color:#fde68a;margin:2px 0">#' + rIdx + ' МЕСТО</div>' +
                '<div style="font-weight:800;font-size:14px;color:#fef3c7">' + API.esc(p.name) + '</div>' +
                '<div style="font-family:var(--mono);font-variant-numeric:tabular-nums;font-size:18px;font-weight:800;color:#fde047;margin-top:4px">' + p.score + ' очк.</div>' +
                '<div style="font-size:11px;color:#fde68a">Оскаров: ' + p.oscars + '</div>' +
              '</div>';
            }).join('') +
          '</div>' +
        '</div>' +

        '<div class="p-row" style="justify-content:center;padding-top:6px">' +
          '<button type="button" class="p-btn p-btn-gold p-btn-lg" id="dubExportWebmBtn"' + (exportState.active ? ' disabled' : '') + '>' +
            renderExportBtnInner(exportState.active ? exportState.label : 'Скачать озвученный ролик (.webm)', exportState.active) +
          '</button>' +
          (isHost
            ? '<button type="button" class="p-btn p-btn-ghost p-btn-lg" id="dubResReplayBtn">' + dubIcon('refresh') + ' Пересмотреть дубль</button>' +
              '<button type="button" class="p-btn p-btn-red p-btn-lg" id="dubNextRoundBtn">' + dubIcon('film') + ' Следующая сцена ' + dubIcon('arrowRight') + '</button>' +
              '<button type="button" class="p-btn p-btn-ghost" id="dubResLobbyBtn">' + dubIcon('home') + ' В лобби</button>'
            : '<span class="p-badge">Ждём следующую сцену от хоста</span>') +
        '</div>' +
      '</div>';

    var expResB = root.querySelector('#dubExportWebmBtn');
    if (expResB) {
      expResB.addEventListener('click', function () {
        API.sfx.click();
        var cur = API.getSnap() || snap;
        exportPremiereWebm(cur, (cur && cur.game) || g);
      });
    }
    var repB = root.querySelector('#dubResReplayBtn');
    if (repB) repB.addEventListener('click', function () { API.sfx.click(); API.act('replay_premiere', {}); });
    var nxtB = root.querySelector('#dubNextRoundBtn');
    if (nxtB) nxtB.addEventListener('click', function () { API.sfx.day(); API.act('next_round', {}); });
    var lobB = root.querySelector('#dubResLobbyBtn');
    if (lobB) lobB.addEventListener('click', function () { API.sfx.click(); API.act('back_to_lobby', {}); });
  }

  // ── 13. MAIN RENDERER & LIFECYCLE DISPATCHER ──
  function renderDub(root, snap) {
    var g = snap && snap.game;
    if (!g) return;
    if (snap.serverNowMs) {
      serverClockOffsetMs = snap.serverNowMs - Date.now();
    }
    var me = API.me();
    var isHost = snap.hostId === me.playerId;

    // Phase transition audio cues & cleanup
    if (g.phase !== lastPhase) {
      startingGame = false;
      if (lastPhase === 'recording') stopRecordingSession(false);
      if (lastPhase === 'premiere') stopPremiereSession(true);
      if (g.phase === 'lobby' || g.phase === 'recording') cancelPremiereExport();
      if (g.phase === 'recording') {
        if (API.sfx.clapper) API.sfx.clapper();
        else API.sfx.day();
      } else if (g.phase === 'premiere') API.sfx.reveal();
      else if (g.phase === 'voting') API.sfx.pop();
      else if (g.phase === 'results') {
        if (API.sfx.fanfare) API.sfx.fanfare();
        else API.sfx.win();
      }
      lastPhase = g.phase;
      mountedPhaseKey = '';
      lastSig = '';
    }

    // Recording phase: NEVER wipe active mic/video/inputs on chat or peer submits!
    if (g.phase === 'recording') {
      var recKey = 'rec:' + g.roundNumber + ':' + (g.scene ? g.scene.id : '') + ':' + String(g.myRoleIndex) + ':' + (isHost ? 1 : 0);
      if (mountedPhaseKey === recKey && root.querySelector('#dubPrompterBox')) {
        var strip = root.querySelector('#dubActorsReadyStrip');
        if (strip) strip.innerHTML = actorsReadyHtml(snap, g);
        var rc = root.querySelector('#dubReadyCountVal');
        if (rc) rc.textContent = String(g.readyCount || 0);
        return;
      }
      mountedPhaseKey = recKey;
      mountRecordingBooth(root, snap, g, isHost);
      return;
    }

    // Premiere phase: NEVER wipe active cinema player on chat/joins!
    if (g.phase === 'premiere') {
      var premKey = 'prem:' + g.roundNumber + ':' + (g.scene ? g.scene.id : '') + ':' + (isHost ? 1 : 0);
      if (mountedPhaseKey === premKey && root.querySelector('#dubPremPlayhead')) {
        if (g.premierePlaybackSeq !== premState.seq) {
          premState.seq = g.premierePlaybackSeq;
          if (g.premierePlaying) {
            startSyncedPremierePlayback(snap, g, false);
          } else {
            stopPremiereSession(false);
          }
        } else if (!g.premierePlaying && premState.playing) {
          stopPremiereSession(false);
        }
        return;
      }
      mountedPhaseKey = premKey;
      mountPremiereCinema(root, snap, g, isHost);
      return;
    }

    // Lobby phase: preserve active search/URL inputs by patching dynamic sections in place!
    if (g.phase === 'lobby') {
      var lobSig = JSON.stringify({
        h: isHost,
        r: g.roundNumber,
        sc: g.scene
          ? (g.scene.id + ':' + g.scene.title + ':' + g.scene.durationSec + ':' + ((g.scene.cues && g.scene.cues.length) || 0) + ':' + (g.scene.cues && g.scene.cues[0] ? g.scene.cues[0].text : ''))
          : '',
        cfg: g.config,
        ra: g.roleAssignments,
        bm: g.isBattleMode,
        pl: (snap.players || []).map(function (p) { return p.playerId + ':' + p.name + ':' + p.avatar; }),
      });
      if (lobSig === lastSig) return;
      lastSig = lobSig;
      var lobKey = 'lobby:' + g.roundNumber + ':' + (isHost ? 1 : 0);
      if (mountedPhaseKey === lobKey && root.querySelector('#dubSelectedSummary')) {
        patchLobbyInPlace(root, snap, g, isHost, me.playerId);
        return;
      }
      mountedPhaseKey = lobKey;
      renderLobby(root, snap, g, isHost, me.playerId);
      return;
    }

    // Assign, Voting, Results: clean signature deduplication excluding snap.chat
    mountedPhaseKey = '';
    var sig = JSON.stringify({
      p: g.phase,
      h: isHost,
      me: me.playerId,
      r: g.roundNumber,
      sc: g.scene ? g.scene.id : '',
      ra: g.roleAssignments,
      mv: g.myVote,
      vp: g.votedPlayerIds,
      rr: g.roundResults,
      lb: g.leaderboard,
      pl: (snap.players || []).map(function (p) { return p.playerId + ':' + p.name + ':' + p.avatar; }),
    });
    if (sig === lastSig) return;
    lastSig = sig;

    if (g.phase === 'assign') renderAssign(root, snap, g, isHost, me.playerId);
    else if (g.phase === 'voting') renderVoting(root, snap, g, isHost);
    else if (g.phase === 'results') renderResults(root, snap, g, isHost);
  }

  API.registerRenderer('dub', {
    render: renderDub,
  });
})();
`;
