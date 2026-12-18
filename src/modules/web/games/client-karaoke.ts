/**
 * Клиентский скрипт для бесшовного караоке-клуба «🎤 Tokyo Neon KTV» (`karaoke`, `/games/karaoke`).
 *
 * Архитектура:
 * - Bespoke Tokyo Neon KTV VIP Club визуальный стиль (Shibuya neon magenta/cyan/gold, 60 FPS disco spotlight & spectrum canvas)
 * - Реальный 3-режимный WebAudio DSP Vocal Remover:
 *   Mid-Side Center-Channel Canceller (`L - R`) + Sub-Bass Rescue (`< 180 Hz` LP `L + R`) +
 *   Center Vocal Band (`220–4500 Hz` crossfade: Под плюс / С бэками / Минус) + Limiter + Spectrum Analyser
 * - Караоке-Эхо (синтетический концертный Hall Reverb ConvolverNode + опциональный монитор в наушники)
 *   + живой анализатор энергии и тональности голоса (RMS + Autocorrelation Pitch Detector)
 * - Живой WebRTC P2P голосовой канал (`/rtc-events` + `/rtc-signal`) с Авто-Гейтом / Открытым микрофоном
 *   и реактивными неоновыми кольцами уровня голоса вокруг аватаров всех певцов
 * - Лобби: поиск треков и синхронных субтитров (8 хит-чипов), загрузка своего `.mp3`/`.wav`,
 *   привязка YouTube с подстройкой синхрона `±0.5с`, 3 режима распределения строк + предпросмотр ролей
 * - Сцена: гигантский KTV-телесуфлёр с плавным пословным градиентным свайпом, бейджем «Готовься!»,
 *   челленджами хаоса, живым пультом и неоновым подиумом звёзд с аплодисментами
 *
 * Vanilla ES2020, без внешних зависимостей, `lastSig`-защита от сброса ввода/аудио/WebRTC при чате.
 */

export const KARAOKE_CLIENT_SCRIPT = String.raw`(function () {
  var API = window.PARTY_API;
  if (!API) return;

  // ── 1. Inject Bespoke Tokyo Neon KTV VIP Club CSS ──
  API.injectStyle('karKtvCss',
    /* Global KTV neon accents & layout overrides */
    'body[data-game="karaoke"]{--kar-pink:#ff2e97;--kar-cyan:#00f0ff;--kar-gold:#ffd166;--kar-violet:#a855f7;--kar-bg:#080512;--kar-card:rgba(16,9,32,0.88)}' +
    '.kar-wrap{display:flex;flex-direction:column;gap:14px;width:100%;padding-bottom:84px}' +

    /* Neon KTV Marquee Header */
    '.kar-marquee{position:relative;display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap;' +
    'padding:13px 18px;border-radius:16px;overflow:hidden;' +
    'background:radial-gradient(circle at 10% 0%,rgba(255,46,151,0.22),transparent 52%),radial-gradient(circle at 92% 100%,rgba(0,240,255,0.18),transparent 55%),linear-gradient(135deg,#150929 0%,#0b0618 65%,#190a2b 100%);' +
    'border:1.5px solid rgba(255,46,151,0.48);' +
    'box-shadow:0 14px 36px rgba(0,0,0,0.58),0 0 28px rgba(255,46,151,0.16),inset 0 1px 0 rgba(0,240,255,0.22)}' +
    '.kar-marquee::after{content:"";position:absolute;inset:0;pointer-events:none;' +
    'background:repeating-linear-gradient(180deg,rgba(255,255,255,0.025) 0 1px,transparent 1px 4px)}' +
    '.kar-sign-pill{display:inline-flex;align-items:center;gap:8px;padding:5px 12px;border-radius:999px;' +
    'background:rgba(255,46,151,0.16);border:1.5px solid #ff2e97;color:#ffd6ec;' +
    'font-family:var(--mono);font-size:11px;font-weight:800;letter-spacing:0.1em;text-transform:uppercase;' +
    'box-shadow:0 0 18px rgba(255,46,151,0.42)}' +
    '.kar-live-dot{width:8px;height:8px;border-radius:50%;background:#ff2e97;box-shadow:0 0 10px #ff2e97;' +
    'animation:karNeonBlink 1s ease-in-out infinite alternate}' +
    '.kar-sign-pill.cyan{background:rgba(0,240,255,0.14);border-color:#00f0ff;color:#cffafe;box-shadow:0 0 18px rgba(0,240,255,0.34)}' +
    '.kar-sign-pill.cyan .kar-live-dot{background:#00f0ff;box-shadow:0 0 10px #00f0ff}' +
    '.kar-sign-pill.gold{background:rgba(255,209,102,0.16);border-color:#ffd166;color:#fef3c7;box-shadow:0 0 18px rgba(255,209,102,0.35)}' +
    '.kar-sign-pill.gold .kar-live-dot{background:#ffd166;box-shadow:0 0 10px #ffd166}' +
    '@keyframes karNeonBlink{from{opacity:0.45;transform:scale(0.85)}to{opacity:1;transform:scale(1.2)}}' +

    /* Live Voice Bar Pill */
    '.kar-voice-bar{display:flex;align-items:center;gap:8px;flex-wrap:wrap}' +
    '.kar-mic-btn{display:inline-flex;align-items:center;gap:8px;padding:8px 14px;border-radius:999px;cursor:pointer;' +
    'border:1.5px solid rgba(0,240,255,0.48);background:rgba(0,240,255,0.12);color:#e0faff;' +
    'font-size:12px;font-weight:800;transition:transform 0.1s,box-shadow 0.15s,background 0.15s,border-color 0.15s}' +
    '.kar-mic-btn:hover{transform:translateY(-1px);border-color:#00f0ff;box-shadow:0 0 20px rgba(0,240,255,0.35)}' +
    '.kar-mic-btn.on{background:linear-gradient(135deg,#ff2e97,#a855f7);border-color:#ffd6ec;color:#fff;' +
    'box-shadow:0 0 24px rgba(255,46,151,0.55)}' +
    '.kar-mic-btn.muted{background:rgba(244,63,94,0.2);border-color:#f43f5e;color:#fecdd3}' +
    '.kar-mic-meter{width:46px;height:7px;border-radius:999px;background:rgba(255,255,255,0.14);overflow:hidden;display:inline-block;vertical-align:middle}' +
    '.kar-mic-meter-fill{height:100%;width:0%;border-radius:999px;background:linear-gradient(90deg,#34d399,#00f0ff,#ff2e97);transition:width 0.06s linear}' +

    /* Neon KTV Card */
    '.kar-card{position:relative;padding:16px 18px;border-radius:16px;' +
    'background:linear-gradient(155deg,rgba(24,13,46,0.92) 0%,rgba(11,6,24,0.95) 100%);' +
    'border:1.5px solid rgba(168,85,247,0.34);' +
    'box-shadow:0 16px 38px rgba(0,0,0,0.52),inset 0 1px 0 rgba(255,255,255,0.08)}' +
    '.kar-card.neon-pink{border-color:rgba(255,46,151,0.48);box-shadow:0 16px 40px rgba(0,0,0,0.54),0 0 26px rgba(255,46,151,0.14)}' +
    '.kar-card.neon-cyan{border-color:rgba(0,240,255,0.42);box-shadow:0 16px 40px rgba(0,0,0,0.54),0 0 24px rgba(0,240,255,0.12)}' +

    /* Lobby Hero Selected Track Card */
    '.kar-hero{display:flex;align-items:center;justify-content:space-between;gap:18px;flex-wrap:wrap}' +
    '.kar-hero-left{display:flex;align-items:center;gap:16px;flex:1;min-width:260px}' +
    '.kar-cover-wrap{position:relative;width:88px;height:88px;border-radius:14px;flex-shrink:0;overflow:hidden;' +
    'border:2px solid rgba(255,46,151,0.65);box-shadow:0 0 26px rgba(255,46,151,0.34),0 10px 22px rgba(0,0,0,0.6);' +
    'background:radial-gradient(circle at 30% 30%,#3b1259,#0c061a)}' +
    '.kar-cover-img{width:100%;height:100%;object-fit:cover;display:block}' +
    '.kar-cover-disc{width:100%;height:100%;display:grid;place-items:center;font-size:36px;' +
    'background:conic-gradient(from 0deg,#1c0a33,#ff2e97,#120724,#00f0ff,#1c0a33);animation:karSpin 9s linear infinite}' +
    '@keyframes karSpin{to{transform:rotate(360deg)}}' +
    '.kar-track-title{margin:0;font-family:var(--display);font-size:clamp(18px,2.4vw,25px);font-weight:800;color:#fff;' +
    'text-shadow:0 0 18px rgba(255,46,151,0.45);line-height:1.18}' +
    '.kar-track-artist{font-size:13.5px;font-weight:700;color:#7dd3fc;margin-top:3px}' +
    '.kar-meta-badges{display:flex;gap:6px;flex-wrap:wrap;margin-top:8px}' +
    '.kar-badge{display:inline-flex;align-items:center;gap:5px;padding:3px 9px;border-radius:999px;' +
    'font-family:var(--mono);font-size:10.5px;font-weight:800;border:1px solid rgba(255,255,255,0.18);' +
    'background:rgba(255,255,255,0.06);color:#e2e8f0}' +
    '.kar-badge.ok{background:rgba(52,211,153,0.15);border-color:rgba(52,211,153,0.58);color:#a7f3d0}' +
    '.kar-badge.cyan{background:rgba(0,240,255,0.14);border-color:rgba(0,240,255,0.55);color:#bae6fd}' +
    '.kar-badge.pink{background:rgba(255,46,151,0.16);border-color:rgba(255,46,151,0.58);color:#fbcfe8}' +
    '.kar-badge.gold{background:rgba(255,209,102,0.16);border-color:rgba(255,209,102,0.58);color:#fef08a}' +

    /* Giant Neon Go On Stage CTA */
    '.kar-go-btn{position:relative;display:inline-flex;align-items:center;justify-content:center;gap:10px;' +
    'padding:15px 28px;border-radius:14px;cursor:pointer;border:2px solid #ffb3da;' +
    'background:linear-gradient(135deg,#ff2e97 0%,#c026d3 52%,#6366f1 100%);color:#fff;' +
    'font-family:var(--display);font-size:clamp(15px,2vw,19px);font-weight:800;letter-spacing:0.04em;text-transform:uppercase;' +
    'text-shadow:0 2px 10px rgba(9,3,22,0.7);' +
    'box-shadow:0 6px 0 #700f46,0 14px 36px rgba(255,46,151,0.5),0 0 36px rgba(0,240,255,0.28);' +
    'transition:transform 0.08s,filter 0.14s,box-shadow 0.1s}' +
    '.kar-go-btn:hover:not(:disabled){filter:brightness(1.12);transform:translateY(-2px);' +
    'box-shadow:0 8px 0 #700f46,0 18px 42px rgba(255,46,151,0.62),0 0 44px rgba(0,240,255,0.38)}' +
    '.kar-go-btn:active:not(:disabled){transform:translateY(4px);box-shadow:0 2px 0 #700f46}' +
    '.kar-go-btn:disabled{opacity:0.5;cursor:not-allowed}' +

    /* Source Tabs (Search / Upload / YouTube) */
    '.kar-tabs{display:flex;gap:7px;flex-wrap:wrap}' +
    '.kar-tab{display:inline-flex;align-items:center;gap:6px;padding:9px 14px;border-radius:11px;cursor:pointer;' +
    'border:1.5px solid rgba(168,85,247,0.32);background:rgba(16,9,32,0.84);color:#d8ccf0;' +
    'font-size:12.5px;font-weight:800;transition:transform 0.1s,border-color 0.14s,background 0.14s,color 0.14s}' +
    '.kar-tab:hover{border-color:#00f0ff;color:#fff;transform:translateY(-1px)}' +
    '.kar-tab.active{background:linear-gradient(135deg,#ff2e97,#a855f7);border-color:#ffb3da;color:#fff;' +
    'box-shadow:0 6px 20px rgba(255,46,151,0.36)}' +

    /* Search Bar & 8 Instant Hit Chips */
    '.kar-search-form{display:flex;gap:8px;align-items:center}' +
    '.kar-search-input{flex:1;min-width:0;padding:11px 14px;border-radius:12px;' +
    'border:1.5px solid rgba(0,240,255,0.35);background:rgba(8,5,20,0.92);color:#fff;' +
    'font-size:14px;font-weight:600;outline:none;transition:border-color 0.15s,box-shadow 0.15s}' +
    '.kar-search-input:focus{border-color:#ff2e97;box-shadow:0 0 0 3px rgba(255,46,151,0.22)}' +
    '.kar-chips{display:flex;gap:6px;flex-wrap:wrap}' +
    '.kar-chip{padding:6px 11px;border-radius:999px;cursor:pointer;' +
    'border:1.5px solid rgba(0,240,255,0.28);background:rgba(18,11,38,0.88);color:#e2e8f0;' +
    'font-size:11.5px;font-weight:800;transition:transform 0.1s,border-color 0.14s,background 0.14s,box-shadow 0.14s}' +
    '.kar-chip:hover{border-color:#ff2e97;color:#fff;transform:translateY(-1px);box-shadow:0 0 14px rgba(255,46,151,0.3)}' +
    '.kar-chip.active{background:linear-gradient(135deg,#00f0ff,#3b82f6);color:#04111f;border-color:transparent}' +

    /* Track Results Grid */
    '.kar-results-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(275px,1fr));gap:10px;max-height:360px;overflow-y:auto;padding-right:4px}' +
    '.kar-track-card{display:flex;flex-direction:column;gap:8px;padding:11px;border-radius:14px;' +
    'background:linear-gradient(155deg,rgba(26,15,50,0.9),rgba(12,7,26,0.96));' +
    'border:1.5px solid rgba(255,255,255,0.12);transition:transform 0.12s,border-color 0.15s,box-shadow 0.15s}' +
    '.kar-track-card:hover{transform:translateY(-2px);border-color:#00f0ff;box-shadow:0 10px 26px rgba(0,240,255,0.16)}' +
    '.kar-track-card.selected{border-color:#ff2e97;background:linear-gradient(155deg,rgba(62,15,54,0.92),rgba(18,8,34,0.96));' +
    'box-shadow:0 0 0 2px rgba(255,46,151,0.35),0 12px 26px rgba(255,46,151,0.22)}' +
    '.kar-tc-top{display:flex;gap:10px;align-items:center}' +
    '.kar-tc-art{width:54px;height:54px;border-radius:10px;object-fit:cover;flex-shrink:0;background:#1a0d30;border:1px solid rgba(255,255,255,0.16)}' +
    '.kar-tc-art-ph{width:54px;height:54px;border-radius:10px;flex-shrink:0;display:grid;place-items:center;font-size:24px;' +
    'background:linear-gradient(135deg,#351153,#120926);border:1px solid rgba(255,46,151,0.35)}' +
    '.kar-tc-info{min-width:0;flex:1}' +
    '.kar-tc-name{font-weight:800;font-size:13px;line-height:1.25;color:#fff;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}' +
    '.kar-tc-artname{font-size:11.5px;color:#93c5fd;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;margin-top:2px}' +
    '.kar-tc-actions{display:flex;align-items:center;justify-content:space-between;gap:6px;margin-top:auto}' +

    /* Dropzone & LRC Editor */
    '.kar-dropzone{position:relative;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:6px;' +
    'padding:20px 16px;border-radius:14px;text-align:center;cursor:pointer;' +
    'border:2px dashed rgba(0,240,255,0.48);background:linear-gradient(135deg,rgba(255,46,151,0.09),rgba(0,240,255,0.07));' +
    'transition:border-color 0.15s,background 0.15s}' +
    '.kar-dropzone:hover,.kar-dropzone.drag-over{border-color:#ff2e97;background:linear-gradient(135deg,rgba(255,46,151,0.18),rgba(0,240,255,0.14))}' +
    '.kar-dropzone input[type=file]{position:absolute;inset:0;opacity:0;cursor:pointer;width:100%;height:100%}' +
    '.kar-lrc-area{width:100%;min-height:92px;resize:vertical;padding:10px 12px;border-radius:11px;' +
    'border:1.5px solid rgba(168,85,247,0.34);background:rgba(7,4,18,0.92);color:#e2e8f0;' +
    'font-family:var(--mono);font-size:11.5px;line-height:1.45;outline:none}' +
    '.kar-lrc-area:focus{border-color:#00f0ff}' +

    /* Mode Selector Pills & Lineup Preview */
    '.kar-mode-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(260px,1fr));gap:12px}' +
    '.kar-seg{display:flex;gap:6px;flex-wrap:wrap}' +
    '.kar-seg-btn{flex:1;min-width:110px;padding:9px 11px;border-radius:11px;cursor:pointer;' +
    'border:1.5px solid rgba(255,255,255,0.15);background:rgba(15,8,30,0.85);color:#cbd5e1;' +
    'font-size:12px;font-weight:800;text-align:center;transition:transform 0.1s,border-color 0.14s,background 0.14s,box-shadow 0.14s}' +
    '.kar-seg-btn:hover:not(:disabled){border-color:#00f0ff;color:#fff;transform:translateY(-1px)}' +
    '.kar-seg-btn.active{background:linear-gradient(135deg,#ff2e97,#a855f7);color:#fff;border-color:#ffb3da;' +
    'box-shadow:0 0 18px rgba(255,46,151,0.4)}' +
    '.kar-seg-btn.cyan.active{background:linear-gradient(135deg,#00f0ff,#2563eb);color:#031120;border-color:#bae6fd;' +
    'box-shadow:0 0 18px rgba(0,240,255,0.4)}' +
    '.kar-seg-btn:disabled{opacity:0.55;cursor:default}' +

    '.kar-script-preview{display:flex;flex-direction:column;gap:5px;max-height:220px;overflow-y:auto;padding-right:4px}' +
    '.kar-line-row{display:flex;align-items:center;gap:8px;padding:6px 10px;border-radius:10px;' +
    'background:rgba(255,255,255,0.04);border:1px solid rgba(255,255,255,0.08);font-size:12px}' +
    '.kar-line-row.chorus{background:linear-gradient(90deg,rgba(255,46,151,0.14),rgba(255,209,102,0.12));border-color:rgba(255,209,102,0.38)}' +
    '.kar-line-tc{font-family:var(--mono);font-size:10.5px;color:#94a3b8;min-width:36px}' +
    '.kar-singer-tag{display:inline-flex;align-items:center;gap:4px;padding:2px 8px;border-radius:999px;' +
    'font-size:11px;font-weight:800;white-space:nowrap;flex-shrink:0}' +
    '.kar-line-txt{flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;color:#f1f5f9}' +

    /* ── LIVE SINGING STAGE (TOKYO NEON KTV THEATER) ── */
    '.kar-stage-box{position:relative;border-radius:20px;overflow:hidden;min-height:390px;' +
    'background:#070312;border:2px solid rgba(255,46,151,0.58);' +
    'box-shadow:0 24px 64px rgba(0,0,0,0.75),0 0 42px rgba(255,46,151,0.22),inset 0 0 48px rgba(0,240,255,0.1)}' +
    '.kar-stage-canvas{position:absolute;inset:0;width:100%;height:100%;display:block;z-index:1;pointer-events:none}' +
    '.kar-yt-corner{position:absolute;right:14px;top:52px;width:min(220px,36vw);aspect-ratio:16/9;z-index:4;' +
    'border-radius:12px;overflow:hidden;border:1.5px solid rgba(0,240,255,0.5);box-shadow:0 10px 28px rgba(0,0,0,0.68);background:#000}' +
    '.kar-yt-corner > div,.kar-yt-corner iframe{width:100%;height:100%;display:block}' +
    '.kar-stage-content{position:relative;z-index:5;display:flex;flex-direction:column;justify-content:space-between;' +
    'min-height:390px;padding:16px 20px 18px;gap:14px;' +
    'background:radial-gradient(ellipse at 50% 48%,rgba(8,4,20,0.28) 0%,rgba(6,3,16,0.62) 100%)}' +
    '.kar-stage-top{display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap}' +
    '.kar-progress-track{position:relative;width:100%;height:8px;border-radius:999px;background:rgba(255,255,255,0.14);overflow:hidden;cursor:pointer}' +
    '.kar-progress-fill{height:100%;width:0%;border-radius:999px;background:linear-gradient(90deg,#ff2e97,#a855f7,#00f0ff);' +
    'box-shadow:0 0 14px rgba(0,240,255,0.75);transition:width 0.1s linear}' +

    /* Spotlight Singer Pill & Chaos Badge */
    '.kar-spot-area{display:flex;flex-direction:column;align-items:center;gap:8px;text-align:center}' +
    '.kar-spotlight-pill{display:inline-flex;align-items:center;gap:10px;padding:9px 22px;border-radius:999px;' +
    'background:rgba(15,8,34,0.86);border:2px solid #00f0ff;color:#fff;' +
    'font-family:var(--display);font-size:clamp(13px,1.9vw,18px);font-weight:800;letter-spacing:0.03em;' +
    'box-shadow:0 0 28px rgba(0,240,255,0.45),0 8px 24px rgba(0,0,0,0.55);transition:all 0.2s}' +
    '.kar-spotlight-pill.my-turn{border-color:#ff2e97;background:linear-gradient(135deg,rgba(255,46,151,0.34),rgba(168,85,247,0.34));' +
    'box-shadow:0 0 36px rgba(255,46,151,0.72),0 0 64px rgba(255,46,151,0.32);transform:scale(1.04)}' +
    '.kar-spotlight-pill.chorus{border-color:#ffd166;background:linear-gradient(135deg,rgba(255,46,151,0.34),rgba(255,209,102,0.32),rgba(0,240,255,0.28));' +
    'box-shadow:0 0 38px rgba(255,209,102,0.65),0 0 68px rgba(255,46,151,0.35);animation:karChorusPulse 0.9s ease-in-out infinite alternate}' +
    '@keyframes karChorusPulse{from{transform:scale(1)}to{transform:scale(1.05)}}' +
    '.kar-chaos-badge{display:inline-flex;align-items:center;gap:6px;padding:5px 14px;border-radius:999px;' +
    'background:linear-gradient(135deg,#f59e0b,#ef4444);color:#fff;border:1.5px solid #fef08a;' +
    'font-family:var(--display);font-size:12px;font-weight:800;letter-spacing:0.03em;' +
    'box-shadow:0 0 22px rgba(245,158,11,0.65);animation:karChaosPop 0.35s cubic-bezier(0.22,1,0.36,1)}' +
    '@keyframes karChaosPop{from{transform:scale(0.65) rotate(-4deg);opacity:0}to{transform:scale(1) rotate(0deg);opacity:1}}' +

    /* Giant KTV Teleprompter with Word-Fill Sweep */
    '.kar-prompter{display:flex;flex-direction:column;align-items:center;justify-content:center;gap:14px;' +
    'text-align:center;padding:12px 10px;min-height:176px}' +
    '.kar-lyric-prev{font-family:var(--display);font-size:clamp(14px,1.8vw,20px);font-weight:700;' +
    'color:rgba(203,213,225,0.36);min-height:24px;max-width:92%;line-height:1.3;transition:opacity 0.25s}' +
    '.kar-lyric-active{font-family:var(--display);font-size:clamp(24px,3.8vw,44px);font-weight:800;' +
    'line-height:1.25;max-width:96%;letter-spacing:-0.01em;' +
    'filter:drop-shadow(0 4px 16px rgba(0,0,0,0.88))}' +
    '.kar-word{display:inline-block;margin:0 0.14em;padding:2px 0;color:rgba(255,255,255,0.34);' +
    'transition:transform 0.08s ease}' +
    '.kar-word.done{color:#00f0ff;text-shadow:0 0 18px rgba(0,240,255,0.85),0 0 34px rgba(255,46,151,0.45)}' +
    '.kar-word.sweeping{background-image:linear-gradient(90deg,#ff2e97 0%,#ffd166 calc(var(--wfill,0%) * 0.55),#00f0ff var(--wfill,0%),rgba(255,255,255,0.34) var(--wfill,0%));' +
    '-webkit-background-clip:text;background-clip:text;color:transparent;-webkit-text-fill-color:transparent;' +
    'transform:scale(1.04)}' +
    '.kar-next-wrap{display:flex;flex-direction:column;align-items:center;gap:6px;max-width:92%;min-height:50px}' +
    '.kar-next-pill{display:inline-flex;align-items:center;gap:6px;padding:4px 12px;border-radius:999px;' +
    'background:rgba(255,209,102,0.16);border:1.5px solid rgba(255,209,102,0.58);color:#fef08a;' +
    'font-family:var(--mono);font-size:11px;font-weight:800;letter-spacing:0.03em;transition:all 0.2s}' +
    '.kar-next-pill.soon{background:linear-gradient(135deg,#ff2e97,#f59e0b);color:#fff;border-color:#fff;' +
    'box-shadow:0 0 22px rgba(255,46,151,0.72);animation:karChorusPulse 0.45s ease-in-out infinite alternate}' +
    '.kar-lyric-next{font-family:var(--display);font-size:clamp(15px,2vw,22px);font-weight:700;color:rgba(226,232,240,0.68);line-height:1.3}' +

    /* Autoplay Unlock Overlay */
    '.kar-unlock-ov{position:absolute;inset:0;z-index:18;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:12px;' +
    'background:rgba(8,4,20,0.82);backdrop-filter:blur(6px);text-align:center;padding:20px}' +

    /* Live Singers Avatar Strip with Real-Time Voice Level Rings */
    '.kar-singers-dock{display:flex;align-items:center;justify-content:center;gap:12px;flex-wrap:wrap;padding-top:4px}' +
    '.kar-singer-chip{position:relative;display:inline-flex;align-items:center;gap:8px;padding:6px 12px 6px 7px;border-radius:999px;' +
    'background:rgba(13,7,28,0.84);border:1.5px solid rgba(255,255,255,0.16);transition:border-color 0.16s,transform 0.16s,box-shadow 0.16s}' +
    '.kar-singer-chip.singing{border-color:#ff2e97;background:rgba(46,11,48,0.92);transform:translateY(-2px);' +
    'box-shadow:0 0 22px rgba(255,46,151,0.52)}' +
    '.kar-av-ring{position:relative;width:36px;height:36px;border-radius:50%;display:grid;place-items:center;font-size:18px;' +
    'border:2px solid rgba(255,255,255,0.65);box-shadow:0 0 calc(4px + var(--vlvl,0) * 26px) var(--ring-col,#00f0ff);' +
    'transform:scale(calc(1 + var(--vlvl,0) * 0.18));transition:transform 0.06s linear,box-shadow 0.06s linear}' +
    '.kar-singer-name{font-size:12px;font-weight:800;color:#f8fafc;max-width:110px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}' +
    '.kar-pitch-strip{display:flex;align-items:center;gap:10px;flex-wrap:wrap;padding:8px 13px;border-radius:12px;' +
    'background:rgba(10,6,22,0.85);border:1px solid rgba(0,240,255,0.26);font-family:var(--mono);font-size:11.5px}' +
    '.kar-energy-track{flex:1;min-width:110px;height:8px;border-radius:999px;background:rgba(255,255,255,0.12);overflow:hidden}' +
    '.kar-energy-fill{height:100%;width:0%;border-radius:999px;background:linear-gradient(90deg,#34d399,#00f0ff,#ffd166,#ff2e97);transition:width 0.08s linear}' +

    /* Live KTV Control Deck */
    '.kar-deck{display:flex;flex-direction:column;gap:12px}' +
    '.kar-deck .p-btn:disabled{opacity:0.65;color:#cbd5e1;border-color:rgba(255,255,255,0.22);background:rgba(255,255,255,0.05)}' +
    '.kar-deck-row{display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap}' +
    '.kar-nudge-group{display:inline-flex;align-items:center;gap:5px;padding:4px 6px;border-radius:11px;' +
    'background:rgba(8,5,20,0.86);border:1px solid rgba(255,255,255,0.14)}' +
    '.kar-nudge-val{font-family:var(--mono);font-size:11.5px;font-weight:800;color:#7dd3fc;min-width:54px;text-align:center;cursor:pointer}' +
    '.kar-slider-wrap{display:inline-flex;align-items:center;gap:7px;font-family:var(--mono);font-size:11.5px;font-weight:700;color:#e2e8f0}' +
    '.kar-slider-val{min-width:34px;text-align:right;color:#7dd3fc;font-weight:800}' +
    '.kar-slider{width:84px;accent-color:#ff2e97;cursor:pointer}' +
    '.kar-cheer-row{display:flex;gap:7px;flex-wrap:wrap;justify-content:center}' +
    '.kar-cheer-btn{padding:7px 13px;border-radius:999px;cursor:pointer;' +
    'border:1.5px solid rgba(255,46,151,0.3);background:rgba(22,11,42,0.88);font-size:17px;' +
    'transition:transform 0.1s,border-color 0.14s,box-shadow 0.14s}' +
    '.kar-cheer-btn:hover{transform:scale(1.16);border-color:#00f0ff;box-shadow:0 0 16px rgba(0,240,255,0.4)}' +

    /* Voting & Neon KTV Star Podium */
    '.kar-star-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(220px,1fr));gap:12px}' +
    '.kar-star-card{position:relative;display:flex;flex-direction:column;gap:9px;padding:16px;border-radius:16px;text-align:left;' +
    'background:linear-gradient(155deg,rgba(32,14,58,0.92),rgba(11,6,24,0.96));' +
    'border:2px solid rgba(168,85,247,0.38);transition:transform 0.14s,border-color 0.16s,box-shadow 0.16s}' +
    '.kar-star-card.clickable{cursor:pointer}' +
    '.kar-star-card.clickable:hover{transform:translateY(-3px);border-color:#00f0ff;box-shadow:0 12px 30px rgba(0,240,255,0.24)}' +
    '.kar-star-card.picked,.kar-star-card.winner{border-color:#ffd166;' +
    'background:linear-gradient(155deg,rgba(82,22,74,0.92),rgba(24,10,44,0.96));' +
    'box-shadow:0 0 34px rgba(255,209,102,0.36),0 0 22px rgba(255,46,151,0.28)}' +
    '.kar-podium{display:grid;grid-template-columns:repeat(auto-fit,minmax(180px,1fr));gap:12px;align-items:end}' +
    '.kar-pod{padding:18px 14px;border-radius:16px;text-align:center;position:relative;overflow:hidden;' +
    'background:linear-gradient(180deg,rgba(28,13,54,0.94),rgba(11,6,24,0.98));border:2px solid rgba(168,85,247,0.35)}' +
    '.kar-pod.r1{border-color:#ffd166;box-shadow:0 0 38px rgba(255,209,102,0.35),0 0 22px rgba(255,46,151,0.25);padding-top:24px}' +
    '.kar-pod.r2{border-color:#00f0ff;box-shadow:0 0 26px rgba(0,240,255,0.22)}' +
    '.kar-pod.r3{border-color:#ff2e97;box-shadow:0 0 24px rgba(255,46,151,0.22)}' +
    '@media(max-width:680px){.kar-go-btn{width:100%}.kar-stage-box,.kar-stage-content{min-height:330px}.kar-yt-corner{width:130px;top:46px;right:8px}}'
  );

  // ── 2. Constants & Presets ──
  var INSTANT_HIT_CHIPS = [
    { label: '🎸 Король и Шут', q: 'Король и Шут' },
    { label: '🕶️ Кино', q: 'Кино' },
    { label: '💔 МакSим', q: 'МакSим' },
    { label: '⚡ Звери', q: 'Звери' },
    { label: '🔥 Linkin Park', q: 'Linkin Park' },
    { label: '👑 Queen', q: 'Queen' },
    { label: '🎤 Баста', q: 'Баста' },
    { label: '🌸 YOASOBI', q: 'YOASOBI' },
  ];

  var DIST_MODES = [
    { id: 'roles', label: '🎭 По ролям + Припев хором' },
    { id: 'random', label: '🔀 Рандом-Эстафета' },
    { id: 'chaos', label: '⚡ Хаос-Фразы' },
  ];

  var VOCAL_MODES = [
    { id: 'plus', label: '🎤 Под плюс', shortLabel: '🎤 Плюс' },
    { id: 'backing', label: '🎶 С бэками', shortLabel: '🎶 Бэки' },
    { id: 'minus', label: '🎸 Минус (Vocal Remover)', shortLabel: '🎸 Минус' },
  ];

  var CHEER_EMOJIS = ['🔥', '👏', '🎤', '⭐', '💃', '🤘', '👑', '😭'];

  var NOTE_NAMES = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];

  var RTC_ICE_SERVERS = [
    { urls: 'stun:stun.l.google.com:19302' },
    { urls: 'stun:stun1.l.google.com:19302' },
  ];

  // ── 3. Persistent Client State (Survives SSE & Chat Updates!) ──
  var lastSig = '';
  var lastPhase = '';
  var mountedPhaseKey = '';
  var serverClockOffsetMs = 0;

  // Lobby local UI state
  var lobbyTab = 'search'; // 'search' | 'upload' | 'youtube'
  var searchQuery = '';
  var searchLoading = false;
  var searchAutoLoaded = false;
  var searchSeq = 0;
  var searchResults = [];
  var searchError = '';
  var previewingTrackId = '';

  // Upload & YouTube local drafts
  var uploadBusy = false;
  var uploadStatus = '';
  var uploadedAudioUrl = '';
  var uploadedMediaId = '';
  var uploadedTitle = '';
  var uploadedArtist = '';
  var uploadedDuration = 180;
  var customLyricsDraft = '';
  var customLyricsMatches = [];
  var customLyricsLoading = false;
  var ytUrlDraft = '';
  var ytTitleDraft = '';
  var ytArtistDraft = '';
  var ytOffsetDraft = 0;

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
    rafId: 0,
    playStartPerfMs: 0,
    startedAtMs: 0,
    audioStarted: false,
    lastCountdownNum: -1,
    lastEnergyPostMs: 0,
    ytPlayer: null,
    ytReady: false,
    ytVideoId: '',
    sparks: [],
    energyScore: 0,
    energySamples: 0,
    energySum: 0,
    lastNote: '—',
    beatEnergy: 0,
    localPaused: false,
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
      if (Ctx) dsp.ctx = new Ctx();
    }
    if (dsp.ctx && dsp.ctx.state === 'suspended') {
      dsp.ctx.resume().catch(function () {});
    }
    return dsp.ctx;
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

      // 1) Side Path (L - R): cancels center-panned lead vocals, keeps stereo instruments crystal clear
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

      // 2a) Sub-Bass Rescue (< 180 Hz LowPass of L + R) — preserves punchy kick & bassline!
      var subLp = ctx.createBiquadFilter();
      subLp.type = 'lowpass';
      subLp.frequency.value = 180;
      subLp.Q.value = 0.707;
      var subBassGain = ctx.createGain();
      subBassGain.gain.value = 1.0;
      midSum.connect(subLp);
      subLp.connect(subBassGain);

      // 2b) Center Vocal Band (220 Hz – 4500 Hz of L + R) — crossfades smoothly across 3 modes!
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

  function setTrackMasterVolume(vol) {
    var v = Math.max(0, Math.min(1, Number(vol) || 0));
    stageState.trackVolume = v;
    if (dsp.masterGain && dsp.ctx) {
      dsp.masterGain.gain.setTargetAtTime(v, dsp.ctx.currentTime, 0.03);
    } else if (dsp.audioEl) {
      dsp.audioEl.volume = v;
    }
    if (stageState.ytPlayer && stageState.ytReady) {
      try { stageState.ytPlayer.setVolume(Math.round(v * 100)); } catch (e) {}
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
  }

  // Synthetic WebAudio Crowd Applause + Neon KTV Fanfare (0 external MP3s!)
  function playApplauseSfx() {
    var ctx = getAudioCtx();
    if (!ctx) return;
    var t0 = ctx.currentTime;

    // 1) Stereo crowd applause burst (18 overlapping bandpassed noise claps)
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

    // 2) Tokyo KTV Major-9 Neon Victory Chime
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

  // ── 5. Live Microphone + Hall Reverb + Pitch/Energy Analyzer + WebRTC P2P Voice Mesh ──
  var rtc = {
    sse: null,
    sseRoomId: '',
    micEnabled: false,
    micMuted: false,
    reverbOn: false,
    monitorOn: false,
    autoGateOn: false,
    autoGateOpen: true,
    rawStream: null,
    outStream: null,
    micSource: null,
    micGateGain: null,
    micDryGain: null,
    micWetGain: null,
    micMonitorGain: null,
    micAnalyser: null,
    micTimeBuf: null,
    localLevel: 0,
    peers: {}, // peerId -> { pc, audioEl, analyser, timeBuf, level, micOn, makingOffer, ignoreOffer, pendingIce }
    voicePeers: {}, // peerId -> KaraokeVoicePeerPublic from SSE voice_peers
    remoteLevels: {}, // peerId -> 0..1
  };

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
        lpState = lpState * 0.65 + white * 0.35; // warm velvet hall rolloff
        data[i] = lpState * env * 0.85;
      }
    }
    return impulse;
  }

  function updateMicRoutingGains() {
    var ctx = dsp.ctx;
    if (!ctx || !rtc.micGateGain) return;
    var now = ctx.currentTime;
    var gateOpen = rtc.micEnabled && !rtc.micMuted && (!rtc.autoGateOn || rtc.autoGateOpen);
    rtc.micGateGain.gain.setTargetAtTime(gateOpen ? 1.0 : 0.0, now, 0.025);
    if (rtc.micWetGain) {
      rtc.micWetGain.gain.setTargetAtTime(rtc.reverbOn ? 0.38 : 0.0, now, 0.04);
    }
    if (rtc.micMonitorGain) {
      rtc.micMonitorGain.gain.setTargetAtTime(rtc.monitorOn && gateOpen ? 0.38 : 0.0, now, 0.04);
    }
    if (rtc.rawStream) {
      rtc.rawStream.getAudioTracks().forEach(function (t) {
        t.enabled = rtc.micEnabled && !rtc.micMuted;
      });
    }
  }

  function setupLocalMicDsp(stream) {
    var ctx = getAudioCtx();
    if (!ctx) {
      rtc.outStream = stream;
      return;
    }
    try {
      var micSrc = ctx.createMediaStreamSource(stream);
      var gateGain = ctx.createGain();
      gateGain.gain.value = 1.0;

      var analyser = ctx.createAnalyser();
      analyser.fftSize = 1024;
      analyser.smoothingTimeConstant = 0.6;

      var dryGain = ctx.createGain();
      dryGain.gain.value = 1.0;

      var convolver = ctx.createConvolver();
      convolver.buffer = createHallImpulse(ctx, 1.55, 2.4);

      var wetGain = ctx.createGain();
      wetGain.gain.value = rtc.reverbOn ? 0.38 : 0.0;

      var mixBus = ctx.createGain();
      mixBus.gain.value = 1.0;

      var monGain = ctx.createGain();
      monGain.gain.value = rtc.monitorOn ? 0.38 : 0.0;

      micSrc.connect(gateGain);
      gateGain.connect(analyser);
      gateGain.connect(dryGain);
      gateGain.connect(convolver);
      convolver.connect(wetGain);
      dryGain.connect(mixBus);
      wetGain.connect(mixBus);
      mixBus.connect(monGain);
      monGain.connect(ctx.destination);

      if (typeof ctx.createMediaStreamDestination === 'function') {
        var dest = ctx.createMediaStreamDestination();
        mixBus.connect(dest);
        rtc.outStream = dest.stream;
      } else {
        rtc.outStream = stream;
      }

      rtc.micSource = micSrc;
      rtc.micGateGain = gateGain;
      rtc.micDryGain = dryGain;
      rtc.micWetGain = wetGain;
      rtc.micMonitorGain = monGain;
      rtc.micAnalyser = analyser;
      rtc.micTimeBuf = new Float32Array(analyser.fftSize);
      updateMicRoutingGains();
    } catch (e) {
      rtc.outStream = stream;
    }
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

    var peerIds = Object.keys(rtc.peers);
    for (var i = 0; i < peerIds.length; i++) {
      var pid = peerIds[i];
      var p = rtc.peers[pid];
      if (!p || !p.analyser || !p.timeBuf) {
        rtc.remoteLevels[pid] = (rtc.remoteLevels[pid] || 0) * 0.8;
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
    try { if (p.pc) p.pc.close(); } catch (e) {}
    if (p.audioEl && p.audioEl.parentNode) {
      try { p.audioEl.pause(); p.audioEl.srcObject = null; p.audioEl.parentNode.removeChild(p.audioEl); } catch (e) {}
    }
    delete rtc.peers[peerId];
    delete rtc.remoteLevels[peerId];
  }

  function ensurePeerConnection(peerId) {
    var meId = API.me().playerId;
    if (!peerId || peerId === meId) return null;
    if (rtc.peers[peerId]) return rtc.peers[peerId];
    if (typeof window.RTCPeerConnection !== 'function') return null;

    var pc = new window.RTCPeerConnection({ iceServers: RTC_ICE_SERVERS });
    var entry = {
      pc: pc,
      audioEl: null,
      analyser: null,
      timeBuf: null,
      level: 0,
      micOn: false,
      makingOffer: false,
      ignoreOffer: false,
      pendingIce: [],
    };
    rtc.peers[peerId] = entry;

    var streamToSend = rtc.outStream || rtc.rawStream;
    if (rtc.micEnabled && streamToSend) {
      streamToSend.getAudioTracks().forEach(function (track) {
        try { pc.addTrack(track, streamToSend); } catch (e) {}
      });
    } else if (typeof pc.addTransceiver === 'function') {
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
      entry.makingOffer = true;
      pc.createOffer()
        .then(function (offer) { return pc.setLocalDescription(offer); })
        .then(function () {
          sendRtcSignal(peerId, 'offer', { sdp: pc.localDescription });
        })
        .catch(function () {})
        .finally(function () { entry.makingOffer = false; });
    };

    pc.ontrack = function (ev) {
      var remoteStream = (ev.streams && ev.streams[0]) || new window.MediaStream([ev.track]);
      if (!entry.audioEl) {
        var a = document.createElement('audio');
        a.autoplay = true;
        a.setAttribute('playsinline', '');
        a.style.display = 'none';
        a.volume = stageState.voicesVolume;
        document.body.appendChild(a);
        entry.audioEl = a;
      }
      entry.audioEl.srcObject = remoteStream;
      entry.audioEl.play().catch(function () {});

      var ctx = getAudioCtx();
      if (ctx && !entry.analyser) {
        try {
          var rSrc = ctx.createMediaStreamSource(remoteStream);
          var rAn = ctx.createAnalyser();
          rAn.fftSize = 512;
          rAn.smoothingTimeConstant = 0.65;
          rSrc.connect(rAn); // analyser only — audio element handles output without echo!
          entry.analyser = rAn;
          entry.timeBuf = new Float32Array(rAn.fftSize);
        } catch (e) {}
      }
    };

    pc.onconnectionstatechange = function () {
      if (pc.connectionState === 'failed' || pc.connectionState === 'closed') {
        closePeer(peerId);
      }
    };

    return entry;
  }

  function handleRtcMessage(rawMsg, eventType) {
    if (!rawMsg) return;
    var meId = API.me().playerId;

    // 1) Room voice peer roster from KaraokeVoiceSignalHub (voice_peers / peers)
    if (eventType === 'voice_peers' || eventType === 'peers' || Array.isArray(rawMsg.peers)) {
      var peerArr = Array.isArray(rawMsg.peers) ? rawMsg.peers : [];
      var activeMap = {};
      peerArr.forEach(function (item) {
        var pid = typeof item === 'string' ? item : (item && item.peerId);
        if (!pid) return;
        activeMap[pid] = typeof item === 'object' ? item : { peerId: pid };
      });
      rtc.voicePeers = activeMap;

      // Close stale peer connections no longer in voice room
      Object.keys(rtc.peers).forEach(function (existingId) {
        if (!activeMap[existingId]) closePeer(existingId);
      });

      // Deterministically initiate P2P connection to active voice peers (meId < remoteId avoids SDP glare!)
      Object.keys(activeMap).forEach(function (pid) {
        if (pid === meId) return;
        if (!rtc.peers[pid] && (meId < pid || rtc.micEnabled)) {
          ensurePeerConnection(pid);
          if (meId < pid) initiateCallToPeer(pid);
        }
      });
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
      return;
    }

    if (type === 'hello' || type === 'peer_joined' || type === 'mic_state') {
      var entryH = ensurePeerConnection(from);
      if (entryH && typeof payload.micOn === 'boolean') entryH.micOn = payload.micOn;
      if (rtc.micEnabled && meId < from) {
        initiateCallToPeer(from);
      }
      return;
    }

    var entry = ensurePeerConnection(from);
    if (!entry) return;
    var pc = entry.pc;

    if (type === 'offer') {
      var desc = payload.sdp || rawMsg.sdp;
      if (!desc) return;
      var polite = meId > from;
      var offerCollision = entry.makingOffer || pc.signalingState !== 'stable';
      entry.ignoreOffer = !polite && offerCollision;
      if (entry.ignoreOffer) return;

      pc.setRemoteDescription(new window.RTCSessionDescription(desc))
        .then(function () { return pc.createAnswer(); })
        .then(function (ans) { return pc.setLocalDescription(ans); })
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
      pc.setRemoteDescription(new window.RTCSessionDescription(ansDesc))
        .then(function () { flushPendingIce(entry); })
        .catch(function () {});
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

  function initiateCallToPeer(peerId) {
    var entry = ensurePeerConnection(peerId);
    if (!entry) return;
    var pc = entry.pc;
    if (entry.makingOffer || pc.signalingState !== 'stable') return;
    entry.makingOffer = true;
    pc.createOffer()
      .then(function (offer) { return pc.setLocalDescription(offer); })
      .then(function () {
        sendRtcSignal(peerId, 'offer', { sdp: pc.localDescription });
      })
      .catch(function () {})
      .finally(function () { entry.makingOffer = false; });
  }

  function ensureRtcSignalingConnected() {
    var roomId = API.boot && API.boot.roomId;
    var me = API.me();
    var meId = me.playerId;
    if (!roomId || !meId || typeof window.EventSource !== 'function') return;
    if (rtc.sse && rtc.sseRoomId === roomId) return;

    if (rtc.sse) {
      try { rtc.sse.close(); } catch (e) {}
    }
    rtc.sseRoomId = roomId;
    var url = '/api/games/karaoke/rooms/' + encodeURIComponent(roomId) + '/rtc-events?peerId=' + encodeURIComponent(meId) +
      '&name=' + encodeURIComponent(me.name || 'Певец') +
      '&avatar=' + encodeURIComponent(me.avatar || '🎤') +
      '&color=' + encodeURIComponent(me.color || '#ff2e97');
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
    ['voice_peers', 'voice_signal', 'signal', 'peers', 'peer_joined', 'peer_left', 'offer', 'answer', 'ice', 'mic_state'].forEach(function (evName) {
      es.addEventListener(evName, onRaw(evName));
    });
  }

  function attachLocalTrackToAllPeers(snap) {
    var meId = API.me().playerId;
    var streamToSend = rtc.outStream || rtc.rawStream;
    var audioTrack = streamToSend ? streamToSend.getAudioTracks()[0] : null;
    if (!audioTrack) return;

    var targetSet = {};
    Object.keys(rtc.voicePeers).forEach(function (pid) { if (pid !== meId) targetSet[pid] = true; });
    ((snap && snap.players) || []).forEach(function (pl) {
      if (pl && pl.playerId && pl.playerId !== meId) targetSet[pl.playerId] = true;
    });

    Object.keys(targetSet).forEach(function (pid) {
      var entry = ensurePeerConnection(pid);
      if (!entry) return;
      var senders = entry.pc.getSenders ? entry.pc.getSenders() : [];
      var existingSender = null;
      for (var i = 0; i < senders.length; i++) {
        if (senders[i].track && senders[i].track.kind === 'audio') {
          existingSender = senders[i];
          break;
        }
      }
      if (existingSender && existingSender.replaceTrack) {
        existingSender.replaceTrack(audioTrack).catch(function () {});
      } else {
        try { entry.pc.addTrack(audioTrack, streamToSend); } catch (e) {}
      }
      initiateCallToPeer(pid);
    });
  }

  function toggleLiveMicrophone() {
    if (rtc.micEnabled) {
      rtc.micEnabled = false;
      rtc.micMuted = false;
      if (rtc.rawStream) {
        rtc.rawStream.getTracks().forEach(function (t) { try { t.stop(); } catch (e) {} });
        rtc.rawStream = null;
      }
      rtc.outStream = null;
      rtc.micSource = null;
      rtc.micGateGain = null;
      rtc.micAnalyser = null;
      broadcastMicStateToPeers(false);
      API.sfx.click();
      API.toast('🎙️ Живой микрофон выключен');
      refreshVoiceUiBadges();
      return;
    }

    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      API.sfx.buzz();
      API.toast('Браузер не поддерживает микрофон (нужен HTTPS или localhost).');
      return;
    }

    ensureRtcSignalingConnected();
    navigator.mediaDevices.getUserMedia({
      audio: {
        echoCancellation: true,
        noiseSuppression: true,
        autoGainControl: true,
      },
    }).then(function (stream) {
      rtc.rawStream = stream;
      rtc.micEnabled = true;
      rtc.micMuted = false;
      setupLocalMicDsp(stream);
      attachLocalTrackToAllPeers(API.getSnap());
      broadcastMicStateToPeers(true);
      API.sfx.pop();
      API.toast('🎙️ Живой микрофон подключён! Друзья в комнате тебя слышат!');
      refreshVoiceUiBadges();
    }).catch(function () {
      API.sfx.buzz();
      API.toast('Не удалось получить доступ к микрофону. Разреши доступ в браузере!');
    });
  }

  function setRemoteVoicesVolume(v) {
    var vol = Math.max(0, Math.min(1, Number(v) || 0));
    stageState.voicesVolume = vol;
    Object.keys(rtc.peers).forEach(function (pid) {
      var p = rtc.peers[pid];
      if (p && p.audioEl) p.audioEl.volume = vol;
    });
  }

  function refreshVoiceUiBadges() {
    document.querySelectorAll('[data-kar-mic-toggle]').forEach(function (btn) {
      btn.classList.toggle('on', rtc.micEnabled && !rtc.micMuted);
      btn.classList.toggle('muted', rtc.micEnabled && rtc.micMuted);
      var lbl = btn.querySelector('[data-kar-mic-lbl]');
      if (lbl) {
        lbl.textContent = !rtc.micEnabled
          ? '🎙️ Живой микрофон (WebRTC)'
          : (rtc.micMuted ? '🔇 Микрофон на паузе' : '🎙️ В эфире (WebRTC)');
      }
    });
    document.querySelectorAll('[data-kar-mute-btn]').forEach(function (btn) {
      btn.disabled = !rtc.micEnabled;
      btn.textContent = rtc.micMuted ? '🔊 Вкл. голос' : '🔇 Мьют';
    });
    document.querySelectorAll('[data-kar-reverb-btn]').forEach(function (btn) {
      btn.classList.toggle('active', rtc.reverbOn);
    });
    document.querySelectorAll('[data-kar-monitor-btn]').forEach(function (btn) {
      btn.classList.toggle('active', rtc.monitorOn);
    });
    document.querySelectorAll('[data-kar-gate-btn]').forEach(function (btn) {
      btn.classList.toggle('active', rtc.autoGateOn);
      btn.textContent = rtc.autoGateOn ? '🎯 Авто-Гейт: ВКЛ' : '📢 Открытый микрофон';
    });
  }

  window.addEventListener('beforeunload', function () {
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
      return synced.slice(0, 120).map(function (item, idx) {
        var next = synced[idx + 1];
        var end = next ? Math.max(item.startSec + 1.2, next.startSec - 0.08) : item.startSec + 4.0;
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
    return plain.slice(0, 120).map(function (pTxt, idx) {
      var st = Number((2 + idx * step).toFixed(2));
      var en = Number((st + Math.max(1.8, step - 0.2)).toFixed(2));
      return {
        id: 'p-' + idx,
        startSec: st,
        endSec: en,
        text: pTxt,
        isChorus: false,
      };
    });
  }

  // ── 7. Snapshot Normalization Helpers (Clean, Resilient Contract) ──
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
        endSec: Math.max(st + 0.8, en),
        text: String(ln.text || ''),
        section: sec,
        assignedTo: assignee,
        singerId: assignee,
        isChorus: Boolean(ln.isChorus || ln.chorus || sec === 'chorus' || assignee === 'ALL'),
        challenge: ln.challengeTag || ln.challenge || ln.modifier || '',
      };
    });

    var previewUrl = String(raw.previewUrl || '');
    var audioUrl = String(raw.audioUrl || previewUrl || '');
    var ytId = String(raw.youtubeId || '');
    var audioSource = raw.audioSource || raw.sourceType || (ytId ? 'youtube' : (audioUrl.indexOf('/api/games/karaoke/audio/') === 0 || audioUrl.indexOf('/api/games/karaoke/media/') === 0 ? 'uploaded' : (previewUrl || audioUrl ? 'preview' : 'metronome')));
    var dur = Number(raw.durationSec || raw.duration || 0);
    if (!dur && lines.length) dur = Math.ceil(lines[lines.length - 1].endSec + 2);
    if (!dur) dur = 30;

    return {
      id: String(raw.id || 'track'),
      title: String(raw.title || raw.trackName || 'Выбери песню'),
      artist: String(raw.artist || raw.artistName || 'Tokyo Neon KTV'),
      album: String(raw.album || ''),
      artworkUrl: String(raw.artworkUrl || raw.coverUrl || ''),
      audioSource: audioSource,
      sourceType: audioSource,
      audioUrl: audioUrl,
      previewUrl: previewUrl,
      youtubeId: ytId,
      durationSec: dur,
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

    return {
      phase: (g && g.phase) || 'lobby',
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
      playStartedAtMs: (g && (g.startedAtMs || g.playStartedAtMs || g.phaseStartedAtMs)) || null,
      playbackSeq: Number((g && (g.performanceSeq != null ? g.performanceSeq : (g.playbackSeq != null ? g.playbackSeq : g.roundNumber))) || 1),
      phaseEndsAtMs: (g && g.phaseEndsAtMs) || null,
      liveEnergy: (g && g.liveEnergy) || {},
      myVote: (g && g.myVote) || null,
      votedPlayerIds: (g && g.votedPlayerIds) || [],
      voteCandidates: (g && g.voteCandidates) || [],
      roundResults: (g && (g.roundResults || g.results)) || [],
      roundAwards: (g && g.roundAwards) || null,
      leaderboard: (g && g.leaderboard) || [],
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
      youtubeId: tr.youtubeId || '',
      hasSynced: Boolean(tr.hasSynced || tr.hasSyncedLyrics || (tr.lines && tr.lines.length > 0)),
      syncedLyrics: tr.syncedLyrics || '',
      plainLyrics: tr.plainLyrics || '',
      lines: (tr.lines || []).map(function (ln) {
        return {
          id: ln.id,
          startSec: ln.startSec,
          endSec: ln.endSec,
          text: ln.text,
          section: ln.section || (ln.isChorus ? 'chorus' : 'verse'),
        };
      }),
    };
    if (typeof explicitOffset === 'number' && isFinite(explicitOffset)) {
      payload.lyricsOffsetSec = explicitOffset;
    }
    return payload;
  }

  // ── 8. Search & Upload API Helpers ──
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
          searchError = 'Ничего не нашлось — попробуй другого исполнителя или загрузи свой MP3!';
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
      API.toast('Введи название песни и артиста для поиска субтитров!');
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
        customLyricsMatches = mapped;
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
          API.toast('✅ Подтянуты синхронные субтитры: ' + top.lines.length + ' строк!');
        } else {
          API.toast('Синхронные субтитры не найдены — можно вставить текст песни вручную!');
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
    uploadStatus = 'Загрузка ' + file.name + ' (' + (file.size / 1024 / 1024).toFixed(1) + ' МБ)...';
    updateUploadStatusDom();

    // Estimate duration locally via temporary Audio element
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
        uploadStatus = '✅ Трек загружен: ' + file.name + ' — готов для Vocal Remover!';
        API.sfx.pop();
        API.toast('✅ Аудиофайл загружен на сервер!');
        updateUploadStatusDom();
      })
      .catch(function (err) {
        uploadBusy = false;
        uploadStatus = '❌ ' + ((err && err.message) || 'Не удалось загрузить аудиофайл.');
        API.sfx.buzz();
        API.toast(uploadStatus);
        updateUploadStatusDom();
      });
  }

  function toggleLobbyTrackPreview(track) {
    if (!track || !track.audioUrl) return;
    if (previewingTrackId === track.id) {
      stopTrackAudio();
      updateSearchResultsDom();
      return;
    }
    var src = resolveProxiedAudioUrl(track.audioUrl);
    var el = ensurePersistentAudioEl();
    ensureVocalRemoverGraph();
    applyVocalModeDsp(stageState.vocalMode, false);
    if (dsp.currentSrc !== src) {
      el.src = src;
      dsp.currentSrc = src;
    }
    el.currentTime = 0;
    previewingTrackId = track.id;
    el.play().catch(function () {
      previewingTrackId = '';
      API.toast('Не удалось проиграть превью.');
    });
    updateSearchResultsDom();
  }

  // ── 9. 60 FPS Tokyo Neon Disco Spotlight & Reactive Spectrum Canvas ──
  function spawnStageSparks(emoji, count) {
    for (var i = 0; i < (count || 14); i++) {
      stageState.sparks.push({
        x: 0.15 + Math.random() * 0.7,
        y: 0.92,
        vx: (Math.random() - 0.5) * 0.45,
        vy: -(0.55 + Math.random() * 0.75),
        life: 1.0,
        size: 16 + Math.random() * 14,
        emoji: emoji || '✨',
        color: i % 3 === 0 ? '#ff2e97' : (i % 3 === 1 ? '#00f0ff' : '#ffd166'),
      });
    }
  }

  function drawStageVisualizer(canvas, nowMs, singerColor, isChorus) {
    if (!canvas) return;
    var rect = canvas.getBoundingClientRect();
    var w = Math.max(320, Math.floor(rect.width || 640));
    var h = Math.max(240, Math.floor(rect.height || 380));
    if (canvas.width !== w || canvas.height !== h) {
      canvas.width = w;
      canvas.height = h;
    }
    var ctx = canvas.getContext('2d');
    if (!ctx) return;

    var t = nowMs * 0.001;
    var bass = 0.18;
    var bins = null;
    if (dsp.musicAnalyser && dsp.freqBins && stageState.playing && dsp.audioEl && !dsp.audioEl.paused) {
      dsp.musicAnalyser.getByteFrequencyData(dsp.freqBins);
      bins = dsp.freqBins;
      var bSum = 0;
      for (var bi = 0; bi < 8; bi++) bSum += bins[bi];
      bass = (bSum / (8 * 255));
    } else if (stageState.playing) {
      // Organic synthetic pulse for YouTube or lyrics-only mode
      bass = 0.22 + 0.16 * Math.abs(Math.sin(t * 4.2)) + 0.08 * Math.sin(t * 9.5);
    }
    stageState.beatEnergy = stageState.beatEnergy * 0.75 + bass * 0.25;

    // 1) Deep Tokyo Club Velvet Backdrop
    var bgGrad = ctx.createRadialGradient(w * 0.5, h * 0.35, 20, w * 0.5, h * 0.5, Math.max(w, h) * 0.85);
    bgGrad.addColorStop(0, isChorus ? 'rgba(92,16,84,0.95)' : 'rgba(34,12,68,0.95)');
    bgGrad.addColorStop(0.55, 'rgba(13,6,30,0.98)');
    bgGrad.addColorStop(1, '#05020d');
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, w, h);

    // 2) Rotating Volumetric Disco Spotlight Cones
    var spotColors = isChorus
      ? ['rgba(255,46,151,0.24)', 'rgba(0,240,255,0.24)', 'rgba(255,209,102,0.22)']
      : [singerColor ? hexToRgba(singerColor, 0.24) : 'rgba(255,46,151,0.22)', 'rgba(0,240,255,0.18)', 'rgba(168,85,247,0.18)'];

    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    for (var s = 0; s < 3; s++) {
      var originX = w * (0.18 + s * 0.32);
      var sweep = Math.sin(t * (0.85 + s * 0.31) + s * 2.1) * 0.52;
      var targetX = originX + Math.sin(sweep) * w * 0.65;
      var coneW = (90 + stageState.beatEnergy * 110);
      var coneGrad = ctx.createLinearGradient(originX, 0, targetX, h);
      coneGrad.addColorStop(0, spotColors[s]);
      coneGrad.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = coneGrad;
      ctx.beginPath();
      ctx.moveTo(originX - 10, -10);
      ctx.lineTo(originX + 10, -10);
      ctx.lineTo(targetX + coneW, h + 10);
      ctx.lineTo(targetX - coneW, h + 10);
      ctx.closePath();
      ctx.fill();
    }

    // 3) Cyber Perspective Laser Horizon Grid at bottom
    var horizonY = h * 0.72;
    ctx.strokeStyle = isChorus ? 'rgba(255,209,102,0.16)' : 'rgba(0,240,255,0.14)';
    ctx.lineWidth = 1;
    for (var gy = 0; gy < 6; gy++) {
      var yy = horizonY + Math.pow(gy / 5, 1.7) * (h - horizonY);
      ctx.beginPath();
      ctx.moveTo(0, yy);
      ctx.lineTo(w, yy);
      ctx.stroke();
    }
    for (var gx = -5; gx <= 5; gx++) {
      ctx.beginPath();
      ctx.moveTo(w * 0.5 + gx * 28, horizonY);
      ctx.lineTo(w * 0.5 + gx * 130, h);
      ctx.stroke();
    }

    // 4) Symmetrical 48-Bar Neon Spectrum Equalizer
    var barCount = 48;
    var barGap = 3;
    var barW = Math.max(3, (w - 40 - barCount * barGap) / barCount);
    var startX = (w - (barCount * (barW + barGap))) * 0.5;
    for (var b = 0; b < barCount; b++) {
      var mirrorIdx = Math.abs(b - barCount / 2);
      var normIdx = mirrorIdx / (barCount / 2);
      var val;
      if (bins) {
        var binPos = Math.min(bins.length - 1, Math.floor(normIdx * 42));
        val = bins[binPos] / 255;
      } else if (stageState.playing) {
        val = Math.max(0.06, (0.35 + 0.45 * Math.abs(Math.sin(t * 5.2 + b * 0.35))) * (1 - normIdx * 0.55));
      } else {
        val = 0.05 + 0.04 * Math.sin(t * 2 + b * 0.4);
      }
      var bh = Math.max(4, val * h * 0.42);
      var bx = startX + b * (barW + barGap);
      var by = h - bh;
      var bGrad = ctx.createLinearGradient(bx, h, bx, by);
      bGrad.addColorStop(0, 'rgba(255,46,151,0.55)');
      bGrad.addColorStop(0.55, 'rgba(168,85,247,0.48)');
      bGrad.addColorStop(1, isChorus ? 'rgba(255,209,102,0.85)' : 'rgba(0,240,255,0.82)');
      ctx.fillStyle = bGrad;
      ctx.fillRect(bx, by, barW, bh);
    }

    // 5) Floating Neon Disco Bokeh & Reaction Sparks
    for (var p = 0; p < 18; p++) {
      var px = ((p * 97.3 + t * (14 + (p % 5) * 6)) % (w + 40)) - 20;
      var py = ((p * 53.7 - t * (10 + (p % 4) * 5)) % (h + 40) + (h + 40)) % (h + 40) - 20;
      var rad = 2 + (p % 3) * 1.6 + stageState.beatEnergy * 2.5;
      ctx.fillStyle = p % 3 === 0 ? 'rgba(255,46,151,0.42)' : (p % 3 === 1 ? 'rgba(0,240,255,0.42)' : 'rgba(255,209,102,0.38)');
      ctx.beginPath();
      ctx.arc(px, py, rad, 0, Math.PI * 2);
      ctx.fill();
    }

    // Live Singer Mic Aura Ripple
    if (rtc.localLevel > 0.06) {
      var auraR = 45 + rtc.localLevel * 120;
      ctx.strokeStyle = 'rgba(0,240,255,' + (rtc.localLevel * 0.45).toFixed(2) + ')';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(w * 0.5, h * 0.48, auraR, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.restore();

    // 6) Animated Cheer Sparks
    if (stageState.sparks.length) {
      ctx.save();
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      var nextSparks = [];
      for (var si = 0; si < stageState.sparks.length; si++) {
        var sp = stageState.sparks[si];
        sp.x += sp.vx * 0.016;
        sp.y += sp.vy * 0.016;
        sp.vy += 0.32 * 0.016;
        sp.life -= 0.018;
        if (sp.life > 0) {
          ctx.globalAlpha = Math.max(0, sp.life);
          ctx.font = Math.round(sp.size) + 'px sans-serif';
          ctx.fillText(sp.emoji, sp.x * w, sp.y * h);
          nextSparks.push(sp);
        }
      }
      stageState.sparks = nextSparks;
      ctx.restore();
    }
  }

  function hexToRgba(hex, alpha) {
    var clean = String(hex || '').replace('#', '');
    if (clean.length === 3) clean = clean[0] + clean[0] + clean[1] + clean[1] + clean[2] + clean[2];
    if (clean.length !== 6) return 'rgba(255,46,151,' + alpha + ')';
    var r = parseInt(clean.slice(0, 2), 16) || 255;
    var g = parseInt(clean.slice(2, 4), 16) || 46;
    var b = parseInt(clean.slice(4, 6), 16) || 151;
    return 'rgba(' + r + ',' + g + ',' + b + ',' + alpha + ')';
  }

  // ── 10. LOBBY RENDERER (Tokyo Neon KTV Song Selector + Mode Deck) ──
  function voiceTopControlHtml() {
    return '<div class="kar-voice-bar">' +
      '<button type="button" class="kar-mic-btn' + (rtc.micEnabled && !rtc.micMuted ? ' on' : (rtc.micEnabled ? ' muted' : '')) + '" data-kar-mic-toggle="1">' +
        '<span data-kar-mic-lbl="1">' + (!rtc.micEnabled ? '🎙️ Живой микрофон (WebRTC)' : (rtc.micMuted ? '🔇 Микрофон на паузе' : '🎙️ В эфире (WebRTC)')) + '</span>' +
        '<span class="kar-mic-meter"><span class="kar-mic-meter-fill" data-kar-mic-fill="1"></span></span>' +
      '</button>' +
      '<button type="button" class="p-btn p-btn-ghost p-btn-sm' + (rtc.reverbOn ? ' active' : '') + '" data-kar-reverb-btn="1" title="Концертное караоке-эхо">✨ Эхо</button>' +
    '</div>';
  }

  function buildTrackCardHtml(tr, selectedId, isHost) {
    var isSel = selectedId === tr.id;
    var isPrev = previewingTrackId === tr.id;
    var hasAudio = Boolean(tr.audioUrl || tr.youtubeId);
    var syncBadge = tr.lyricsCount > 0
      ? '<span class="kar-badge ok">✅ Синхронные субтитры (' + tr.lyricsCount + ' строк)</span>'
      : '<span class="kar-badge">📝 Без субтитров</span>';
    var audioBadge = tr.audioUrl
      ? '<span class="kar-badge cyan">🎵 Превью готово</span>'
      : (tr.youtubeId ? '<span class="kar-badge pink">📺 YouTube</span>' : '<span class="kar-badge">🎹 Только текст</span>');

    return '<div class="kar-track-card' + (isSel ? ' selected' : '') + '">' +
      '<div class="kar-tc-top">' +
        (tr.artworkUrl
          ? '<img class="kar-tc-art" src="' + API.esc(tr.artworkUrl) + '" alt="" loading="lazy">'
          : '<div class="kar-tc-art-ph">🎤</div>') +
        '<div class="kar-tc-info">' +
          '<div class="kar-tc-name" title="' + API.esc(tr.title) + '">' + API.esc(tr.title) + '</div>' +
          '<div class="kar-tc-artname" title="' + API.esc(tr.artist) + '">' + API.esc(tr.artist) + ' · ' + fmtSec(tr.durationSec) + '</div>' +
        '</div>' +
      '</div>' +
      '<div class="kar-meta-badges" style="margin-top:0">' + syncBadge + audioBadge + '</div>' +
      '<div class="kar-tc-actions">' +
        (hasAudio && tr.audioUrl
          ? '<button type="button" class="p-btn p-btn-ghost p-btn-sm" data-kar-preview="' + API.esc(tr.id) + '">' + (isPrev ? '⏹ Стоп' : '▶ Слушать') + '</button>'
          : '<span></span>') +
        (isHost
          ? '<button type="button" class="p-btn ' + (isSel ? 'p-btn-gold' : 'p-btn-primary') + ' p-btn-sm" data-kar-pick="' + API.esc(tr.id) + '">' +
              (isSel ? '✓ Выбран' : '🎤 Выбрать трек') +
            '</button>'
          : (isSel ? '<span class="kar-badge gold">★ Выбран хостом</span>' : '<span style="font-size:11px;color:#94a3b8">Выбирает хост</span>')) +
      '</div>' +
    '</div>';
  }

  function buildAssignedLinesPreviewHtml(snap, ng) {
    var tr = ng.track;
    if (!tr || !tr.lines || !tr.lines.length) {
      return '<div style="text-align:center;padding:18px;color:#94a3b8;font-size:12.5px">Выбери песню выше, чтобы увидеть распределение фраз и припевов!</div>';
    }
    return tr.lines.map(function (ln) {
      var isChorus = ln.isChorus || ln.singerId === 'ALL';
      var pl = !isChorus ? findPlayer(snap, ln.singerId) : null;
      var tagHtml = isChorus
        ? '<span class="kar-singer-tag" style="background:rgba(255,209,102,0.22);border:1px solid #ffd166;color:#fef08a">🔥 ВСЕ ХОРОМ</span>'
        : (pl
            ? '<span class="kar-singer-tag" style="background:' + hexToRgba(pl.color, 0.24) + ';border:1px solid ' + API.esc(pl.color) + ';color:#fff">' + API.esc(pl.avatar + ' ' + pl.name) + '</span>'
            : '<span class="kar-singer-tag" style="background:rgba(0,240,255,0.16);border:1px solid #00f0ff;color:#cffafe">🎤 Соло</span>');
      var chBadge = ln.challenge
        ? '<span class="kar-badge gold" style="padding:1px 7px;font-size:10px">' + API.esc(ln.challenge) + '</span>'
        : '';
      return '<div class="kar-line-row' + (isChorus ? ' chorus' : '') + '">' +
        '<span class="kar-line-tc">' + fmtSec(ln.startSec) + '</span>' +
        tagHtml +
        '<span class="kar-line-txt">' + API.esc(ln.text) + '</span>' +
        chBadge +
      '</div>';
    }).join('');
  }

  function buildHeroSummaryHtml(snap, ng, isHost) {
    var tr = ng.track;
    var hasTrack = Boolean(tr && (tr.lines.length > 0 || tr.audioUrl || tr.youtubeId));
    var srcLabel = tr
      ? (tr.audioSource === 'uploaded'
          ? '📁 Свой трек (' + fmtSec(ng.effectiveDurationSec || tr.durationSec) + ')'
          : (tr.audioSource === 'youtube'
              ? '📺 YouTube + Субтитры'
              : (tr.audioSource === 'preview' ? '🎵 Превью (' + fmtSec(ng.effectiveDurationSec || 30) + ')' : '🎤 Акапелла (' + fmtSec(tr.durationSec) + ')')))
      : 'Трек не выбран';
    var syncLabel = tr && tr.lines.length
      ? '✅ ' + tr.lines.length + ' синхронных строк'
      : '📝 Без субтитров';

    return '<div class="kar-hero">' +
      '<div class="kar-hero-left">' +
        '<div class="kar-cover-wrap">' +
          (tr && tr.artworkUrl
            ? '<img class="kar-cover-img" src="' + API.esc(tr.artworkUrl) + '" alt="">'
            : '<div class="kar-cover-disc">🎤</div>') +
        '</div>' +
        '<div style="min-width:0;flex:1">' +
          '<span class="kar-sign-pill" style="margin-bottom:6px"><span class="kar-live-dot"></span> ВЫБРАННЫЙ ТРЕК · РАУНД ' + ng.roundNumber + '</span>' +
          '<h1 class="kar-track-title">' + API.esc(tr ? tr.title : 'Выбери хит для караоке!') + '</h1>' +
          '<div class="kar-track-artist">' + API.esc(tr ? tr.artist : 'Найди трек, загрузи MP3 или вставь YouTube') + '</div>' +
          '<div class="kar-meta-badges">' +
            '<span class="kar-badge cyan">' + API.esc(srcLabel) + '</span>' +
            '<span class="kar-badge ' + (tr && tr.lines.length ? 'ok' : '') + '">' + API.esc(syncLabel) + '</span>' +
            '<span class="kar-badge pink">👥 Певцов: ' + ((snap.players && snap.players.length) || 0) + '</span>' +
          '</div>' +
        '</div>' +
      '</div>' +
      '<div style="display:flex;flex-direction:column;align-items:flex-end;gap:8px">' +
        (isHost
          ? '<button type="button" class="kar-go-btn" id="karStartStageBtn"' + (hasTrack ? '' : ' disabled') + '>🎤 ВЫЙТИ НА СЦЕНУ</button>' +
            '<span style="font-size:11px;color:#94a3b8">Запускает сцену синхронно у всех в комнате</span>'
          : '<span class="kar-sign-pill cyan"><span class="kar-live-dot"></span> ЖДЁМ ХОСТА НА СЦЕНУ</span>' +
            '<span style="font-size:11px;color:#94a3b8">Пока включи микрофон и проверь свои строчки!</span>') +
      '</div>' +
    '</div>';
  }

  function updateSearchResultsDom() {
    var box = document.getElementById('karSearchResultsBox');
    if (!box) return;
    var snap = API.getSnap();
    var ng = snap && snap.game ? normGame(snap.game) : normGame({});
    var isHost = Boolean(snap && snap.hostId === API.me().playerId);
    var selId = ng.track ? ng.track.id : '';

    if (searchLoading) {
      box.innerHTML = '<div style="text-align:center;padding:26px;color:#7dd3fc;font-weight:700">🔍 Ищем треки и синхронные караоке-субтитры...</div>';
      return;
    }
    var list = searchResults.length ? searchResults : [];
    if (!list.length) {
      box.innerHTML = '<div style="text-align:center;padding:22px;color:#cbd5e1;font-size:13px">' +
        API.esc(searchError || 'Нажми на любой хит-чип выше или введи название любимой песни!') +
      '</div>';
      return;
    }
    box.innerHTML = '<div class="kar-results-grid">' +
      list.map(function (tr) { return buildTrackCardHtml(tr, selId, isHost); }).join('') +
    '</div>';

    box.querySelectorAll('[data-kar-pick]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var tid = btn.getAttribute('data-kar-pick');
        var chosen = null;
        for (var i = 0; i < list.length; i++) {
          if (list[i].id === tid) { chosen = list[i]; break; }
        }
        if (!chosen) return;
        stopTrackAudio();
        API.sfx.pop();
        API.act('select_track', buildSelectTrackPayload(chosen));
      });
    });

    box.querySelectorAll('[data-kar-preview]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var tid = btn.getAttribute('data-kar-preview');
        var chosen = null;
        for (var i = 0; i < list.length; i++) {
          if (list[i].id === tid) { chosen = list[i]; break; }
        }
        if (chosen) toggleLobbyTrackPreview(chosen);
      });
    });
  }

  function updateUploadStatusDom() {
    var stEl = document.getElementById('karUploadStatus');
    if (stEl) stEl.textContent = uploadStatus || 'Перетащи .mp3 / .wav (до 15 МБ) — полный 3–4 мин трек с реальным Vocal Remover!';
    var tInp = document.getElementById('karUpTitle');
    if (tInp && !tInp.value && uploadedTitle) tInp.value = uploadedTitle;
    var aInp = document.getElementById('karUpArtist');
    if (aInp && !aInp.value && uploadedArtist) aInp.value = uploadedArtist;
    var useBtn = document.getElementById('karUseUploadBtn');
    if (useBtn) useBtn.disabled = uploadBusy || !uploadedAudioUrl;
  }

  function updateCustomLyricsStatusDom() {
    var area = document.getElementById('karCustomLrcInput');
    if (area && document.activeElement !== area) area.value = customLyricsDraft;
    var btn = document.getElementById('karFetchLrcBtn');
    if (btn) {
      btn.disabled = customLyricsLoading;
      btn.textContent = customLyricsLoading ? '⏳ Ищем LRCLIB...' : '🔍 Подтянуть субтитры LRCLIB';
    }
    var ytBtn = document.getElementById('karYtFetchLrcBtn');
    if (ytBtn) {
      ytBtn.disabled = customLyricsLoading;
      ytBtn.textContent = customLyricsLoading ? '⏳ Ищем...' : '🔍 Подтянуть субтитры LRCLIB';
    }
  }

  function bindCommonVoiceButtons(root) {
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
        API.sfx.click();
        API.toast(rtc.reverbOn ? '✨ Караоке-Эхо (Hall Reverb) включено!' : '✨ Караоке-Эхо выключено');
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
        API.toast(rtc.monitorOn ? '🎧 Самопрослушивание включено (лучше в наушниках!)' : '🎧 Самопрослушивание выключено');
        refreshVoiceUiBadges();
      });
    });
    root.querySelectorAll('[data-kar-gate-btn]').forEach(function (btn) {
      if (btn.getAttribute('data-vbound')) return;
      btn.setAttribute('data-vbound', '1');
      btn.addEventListener('click', function () {
        rtc.autoGateOn = !rtc.autoGateOn;
        updateMicRoutingGains();
        API.sfx.click();
        API.toast(rtc.autoGateOn ? '🎯 Авто-Гейт: микрофон открывается только на твоих строчках и припевах!' : '📢 Открытый микрофон: все слышат друг друга постоянно!');
        refreshVoiceUiBadges();
      });
    });
  }

  function renderLobby(root, snap, ng, isHost) {
    root.innerHTML =
      '<div class="kar-wrap">' +
        /* Top Marquee */
        '<div class="kar-marquee">' +
          '<div class="p-row" style="gap:10px">' +
            '<span class="kar-sign-pill"><span class="kar-live-dot"></span> TOKYO NEON KTV · VIP ROOM</span>' +
            '<span class="kar-badge cyan">🎸 Real-Time Vocal Remover</span>' +
          '</div>' +
          voiceTopControlHtml() +
        '</div>' +

        API.inviteBarHtml() +

        /* Selected Track Hero + Go On Stage CTA */
        '<div class="kar-card neon-pink" id="karLobbyHero">' +
          buildHeroSummaryHtml(snap, ng, isHost) +
        '</div>' +

        /* Track Source Selector Deck (Search / Upload MP3 / YouTube) */
        '<div class="kar-card neon-cyan" style="display:flex;flex-direction:column;gap:12px">' +
          '<div class="p-between">' +
            '<span class="p-label" style="margin:0;color:#7dd3fc">🎵 Выбор трека и синхронных субтитров</span>' +
            '<div class="kar-tabs">' +
              '<button type="button" class="kar-tab' + (lobbyTab === 'search' ? ' active' : '') + '" data-kar-tab="search">🔍 Поиск песен</button>' +
              '<button type="button" class="kar-tab' + (lobbyTab === 'upload' ? ' active' : '') + '" data-kar-tab="upload">📁 Свой .mp3 / .wav</button>' +
              '<button type="button" class="kar-tab' + (lobbyTab === 'youtube' ? ' active' : '') + '" data-kar-tab="youtube">🔗 YouTube + LRCLIB</button>' +
            '</div>' +
          '</div>' +

          /* TAB 1: Search + 8 Instant Hit Chips */
          '<div id="karPaneSearch" class="' + (lobbyTab === 'search' ? '' : 'hidden') + '" style="display:flex;flex-direction:column;gap:10px">' +
            '<form class="kar-search-form" id="karSearchForm">' +
              '<input class="kar-search-input" id="karSearchInput" placeholder="Поиск песен и синхронных караоке-субтитров (артист или трек)..." value="' + API.esc(searchQuery) + '" maxlength="90" autocomplete="off">' +
              '<button type="submit" class="p-btn p-btn-primary">🔍 Найти</button>' +
            '</form>' +
            '<div class="kar-chips">' +
              INSTANT_HIT_CHIPS.map(function (c) {
                return '<button type="button" class="kar-chip' + (searchQuery.toLowerCase() === c.q.toLowerCase() ? ' active' : '') + '" data-kar-chip="' + API.esc(c.q) + '">' + API.esc(c.label) + '</button>';
              }).join('') +
            '</div>' +
            '<div id="karSearchResultsBox"></div>' +
          '</div>' +

          /* TAB 2: Full-Track MP3/WAV Upload */
          '<div id="karPaneUpload" class="' + (lobbyTab === 'upload' ? '' : 'hidden') + '" style="display:flex;flex-direction:column;gap:10px">' +
            '<div class="kar-dropzone" id="karDropzone">' +
              '<input type="file" id="karFileInput" accept="audio/*,.mp3,.wav,.m4a,.ogg,.webm">' +
              '<div style="font-size:30px">🎧📁</div>' +
              '<div style="font-weight:800;font-size:14px;color:#fff">Загрузи свой полный .mp3 / .wav (3–4 мин)</div>' +
              '<div id="karUploadStatus" style="font-size:12px;color:#7dd3fc">' + API.esc(uploadStatus || 'Перетащи файл сюда или нажми — работает живой Mid-Side Vocal Remover!') + '</div>' +
            '</div>' +
            '<div class="p-grid-2">' +
              '<input class="p-input" id="karUpArtist" placeholder="Исполнитель (для поиска субтитров)" value="' + API.esc(uploadedArtist) + '" maxlength="70">' +
              '<input class="p-input" id="karUpTitle" placeholder="Название песни" value="' + API.esc(uploadedTitle) + '" maxlength="80">' +
            '</div>' +
            '<div class="p-between">' +
              '<span class="p-label" style="margin:0">Субтитры (.lrc с таймингами [00:12.50] или обычный текст)</span>' +
              '<button type="button" class="p-btn p-btn-ghost p-btn-sm" id="karFetchLrcBtn">🔍 Подтянуть субтитры LRCLIB</button>' +
            '</div>' +
            '<textarea class="kar-lrc-area" id="karCustomLrcInput" placeholder="[00:12.00] Первая строчка песни...&#10;[00:16.50] Вторая строчка песни...">' + API.esc(customLyricsDraft) + '</textarea>' +
            '<div class="p-between">' +
              '<span style="font-size:11.5px;color:#94a3b8">Совет: после загрузки можно переключать Плюс / Бэки / Минус прямо во время пения!</span>' +
              '<button type="button" class="p-btn p-btn-primary" id="karUseUploadBtn"' + (isHost && uploadedAudioUrl && !uploadBusy ? '' : ' disabled') + '>✅ Поставить загруженный трек</button>' +
            '</div>' +
          '</div>' +

          /* TAB 3: YouTube URL + LRCLIB Synced Lyrics */
          '<div id="karPaneYoutube" class="' + (lobbyTab === 'youtube' ? '' : 'hidden') + '" style="display:flex;flex-direction:column;gap:10px">' +
            '<div class="p-grid-2">' +
              '<input class="p-input" id="karYtUrlInput" placeholder="Ссылка YouTube (https://youtu.be/... или watch?v=...)" value="' + API.esc(ytUrlDraft) + '" maxlength="200">' +
              '<div class="p-row" style="flex-wrap:nowrap">' +
                '<input class="p-input" id="karYtQueryInput" placeholder="Песня для субтитров LRCLIB (напр. Кино — Группа крови)" value="' + API.esc((ytArtistDraft && ytTitleDraft) ? (ytArtistDraft + ' — ' + ytTitleDraft) : ytTitleDraft) + '" maxlength="100">' +
                '<button type="button" class="p-btn p-btn-ghost p-btn-sm" id="karYtFetchLrcBtn" style="white-space:nowrap">🔍 Субтитры</button>' +
              '</div>' +
            '</div>' +
            '<textarea class="kar-lrc-area" id="karYtLrcInput" placeholder="Сюда подтянутся синхронные .lrc субтитры из LRCLIB (или вставь текст вручную)...">' + API.esc(customLyricsDraft) + '</textarea>' +
            '<div class="p-between">' +
              '<div class="kar-nudge-group">' +
                '<span style="font-size:11px;color:#cbd5e1;padding:0 4px">Синхрон:</span>' +
                '<button type="button" class="p-btn p-btn-ghost p-btn-sm" id="karYtOffMinus">-0.5с</button>' +
                '<span class="kar-nudge-val" id="karYtOffVal">' + (ytOffsetDraft >= 0 ? '+' : '') + ytOffsetDraft.toFixed(1) + 'с</span>' +
                '<button type="button" class="p-btn p-btn-ghost p-btn-sm" id="karYtOffPlus">+0.5с</button>' +
              '</div>' +
              '<button type="button" class="p-btn p-btn-primary" id="karUseYtBtn"' + (isHost ? '' : ' disabled') + '>📺 Привязать YouTube + субтитры</button>' +
            '</div>' +
          '</div>' +
        '</div>' +

        /* Modes & Assigned Lines Preview */
        '<div class="kar-card" style="display:flex;flex-direction:column;gap:14px">' +
          '<div class="kar-mode-grid">' +
            '<div>' +
              '<span class="p-label">🎭 Распределение фраз</span>' +
              '<div class="kar-seg" id="karDistSeg">' +
                DIST_MODES.map(function (m) {
                  return '<button type="button" class="kar-seg-btn' + (ng.distributionMode === m.id ? ' active' : '') + '" data-kar-dist="' + m.id + '"' + (isHost ? '' : ' disabled') + '>' + m.label + '</button>';
                }).join('') +
              '</div>' +
            '</div>' +
            '<div>' +
              '<span class="p-label">🎛️ Звук трека (Real-Time WebAudio DSP)</span>' +
              '<div class="kar-seg" id="karVocalSeg">' +
                VOCAL_MODES.map(function (m) {
                  return '<button type="button" class="kar-seg-btn cyan' + (ng.vocalMode === m.id ? ' active' : '') + '" data-kar-vocal="' + m.id + '"' + (isHost ? '' : ' disabled') + '>' + m.label + '</button>';
                }).join('') +
              '</div>' +
            '</div>' +
          '</div>' +

          '<div style="border-top:1px solid rgba(255,255,255,0.1);padding-top:12px">' +
            '<div class="p-between" style="margin-bottom:8px">' +
              '<span class="p-label" style="margin:0">📜 Предпросмотр партий и ролей</span>' +
              (isHost
                ? '<button type="button" class="p-btn p-btn-ghost p-btn-sm" id="karShuffleRolesBtn">🎲 Перетасовать роли</button>'
                : '<span class="kar-badge">👑 Роли настраивает хост</span>') +
            '</div>' +
            '<div class="kar-script-preview" id="karLobbyLinesPreview">' +
              buildAssignedLinesPreviewHtml(snap, ng) +
            '</div>' +
          '</div>' +
        '</div>' +
      '</div>';

    bindLobbyEvents(root, isHost);
    updateSearchResultsDom();
    if (!searchAutoLoaded && !searchResults.length) {
      searchAutoLoaded = true;
      runTrackSearch('Король и Шут');
    }
  }

  function patchLobbyInPlace(root, snap, ng, isHost) {
    var hero = root.querySelector('#karLobbyHero');
    if (hero) {
      hero.innerHTML = buildHeroSummaryHtml(snap, ng, isHost);
      var startBtn = hero.querySelector('#karStartStageBtn');
      if (startBtn) {
        startBtn.addEventListener('click', function () {
          stopTrackAudio();
          API.sfx.reveal();
          API.act('start_singing', {});
        });
      }
    }
    var linesEl = root.querySelector('#karLobbyLinesPreview');
    if (linesEl) linesEl.innerHTML = buildAssignedLinesPreviewHtml(snap, ng);

    root.querySelectorAll('[data-kar-dist]').forEach(function (b) {
      b.classList.toggle('active', b.getAttribute('data-kar-dist') === ng.distributionMode);
      b.disabled = !isHost;
    });
    root.querySelectorAll('[data-kar-vocal]').forEach(function (b) {
      b.classList.toggle('active', b.getAttribute('data-kar-vocal') === ng.vocalMode);
      b.disabled = !isHost;
    });
    updateSearchResultsDom();
  }

  function bindLobbyEvents(root, isHost) {
    bindCommonVoiceButtons(root);

    var startBtn = root.querySelector('#karStartStageBtn');
    if (startBtn) {
      startBtn.addEventListener('click', function () {
        stopTrackAudio();
        API.sfx.reveal();
        API.act('start_singing', {});
      });
    }

    // Source tabs
    root.querySelectorAll('[data-kar-tab]').forEach(function (tabBtn) {
      tabBtn.addEventListener('click', function () {
        API.sfx.click();
        lobbyTab = tabBtn.getAttribute('data-kar-tab') || 'search';
        root.querySelectorAll('[data-kar-tab]').forEach(function (b) {
          b.classList.toggle('active', b.getAttribute('data-kar-tab') === lobbyTab);
        });
        var pS = root.querySelector('#karPaneSearch');
        var pU = root.querySelector('#karPaneUpload');
        var pY = root.querySelector('#karPaneYoutube');
        if (pS) pS.classList.toggle('hidden', lobbyTab !== 'search');
        if (pU) pU.classList.toggle('hidden', lobbyTab !== 'upload');
        if (pY) pY.classList.toggle('hidden', lobbyTab !== 'youtube');
      });
    });

    // Search form & instant hit chips
    var sForm = root.querySelector('#karSearchForm');
    var sInp = root.querySelector('#karSearchInput');
    if (sInp) {
      sInp.addEventListener('input', function () { searchQuery = sInp.value; });
    }
    if (sForm && sInp) {
      sForm.addEventListener('submit', function (e) {
        e.preventDefault();
        API.sfx.click();
        runTrackSearch(sInp.value);
      });
    }
    root.querySelectorAll('[data-kar-chip]').forEach(function (chip) {
      chip.addEventListener('click', function () {
        var q = chip.getAttribute('data-kar-chip') || '';
        API.sfx.click();
        if (sInp) sInp.value = q;
        root.querySelectorAll('[data-kar-chip]').forEach(function (c) { c.classList.toggle('active', c === chip); });
        runTrackSearch(q);
      });
    });

    // File Upload Drag & Drop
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

    var upArtist = root.querySelector('#karUpArtist');
    var upTitle = root.querySelector('#karUpTitle');
    var lrcArea = root.querySelector('#karCustomLrcInput');
    if (upArtist) upArtist.addEventListener('input', function () { uploadedArtist = upArtist.value; });
    if (upTitle) upTitle.addEventListener('input', function () { uploadedTitle = upTitle.value; });
    if (lrcArea) lrcArea.addEventListener('input', function () { customLyricsDraft = lrcArea.value; });

    var fetchLrcBtn = root.querySelector('#karFetchLrcBtn');
    if (fetchLrcBtn) {
      fetchLrcBtn.addEventListener('click', function () {
        API.sfx.click();
        var q = ((upArtist && upArtist.value) ? (upArtist.value + ' ') : '') + ((upTitle && upTitle.value) || '');
        fetchLyricsMatchForCustom(q);
      });
    }

    var useUpBtn = root.querySelector('#karUseUploadBtn');
    if (useUpBtn) {
      useUpBtn.addEventListener('click', function () {
        if (!isHost || !uploadedAudioUrl) return;
        var curSnap = API.getSnap();
        var curTrack = curSnap && curSnap.game && curSnap.game.track;
        var lines = parseLrcOrPlainText(customLyricsDraft, uploadedDuration);
        API.sfx.pop();
        if (curTrack && !lines.length && !uploadedTitle) {
          API.act('set_audio_source', { audioSource: 'uploaded', audioUrl: uploadedAudioUrl, lyricsOffsetSec: 0 });
          return;
        }
        var tr = {
          id: 'upload-' + (uploadedMediaId || Date.now()),
          title: (uploadedTitle || (curTrack ? curTrack.title : 'Загруженный трек')).trim(),
          artist: (uploadedArtist || (curTrack ? curTrack.artist : 'Свой файл')).trim(),
          artworkUrl: curTrack ? (curTrack.artworkUrl || '') : '',
          audioUrl: uploadedAudioUrl,
          previewUrl: '',
          audioSource: 'uploaded',
          durationSec: uploadedDuration,
          hasSynced: lines.length > 0,
          lines: lines.length ? lines : (curTrack ? (curTrack.lines || []) : []),
        };
        API.act('select_track', buildSelectTrackPayload(tr, 0));
      });
    }

    // YouTube tab controls
    var ytUrlInp = root.querySelector('#karYtUrlInput');
    var ytQInp = root.querySelector('#karYtQueryInput');
    var ytLrcInp = root.querySelector('#karYtLrcInput');
    if (ytUrlInp) ytUrlInp.addEventListener('input', function () { ytUrlDraft = ytUrlInp.value; });
    if (ytQInp) ytQInp.addEventListener('input', function () { ytTitleDraft = ytQInp.value; });
    if (ytLrcInp) ytLrcInp.addEventListener('input', function () { customLyricsDraft = ytLrcInp.value; });

    var ytFetchBtn = root.querySelector('#karYtFetchLrcBtn');
    if (ytFetchBtn) {
      ytFetchBtn.addEventListener('click', function () {
        API.sfx.click();
        fetchLyricsMatchForCustom(ytQInp ? ytQInp.value : ytTitleDraft);
      });
    }
    var offValEl = root.querySelector('#karYtOffVal');
    var offM = root.querySelector('#karYtOffMinus');
    var offP = root.querySelector('#karYtOffPlus');
    if (offM) offM.addEventListener('click', function () {
      ytOffsetDraft = Number((ytOffsetDraft - 0.5).toFixed(1));
      if (offValEl) offValEl.textContent = (ytOffsetDraft >= 0 ? '+' : '') + ytOffsetDraft.toFixed(1) + 'с';
    });
    if (offP) offP.addEventListener('click', function () {
      ytOffsetDraft = Number((ytOffsetDraft + 0.5).toFixed(1));
      if (offValEl) offValEl.textContent = (ytOffsetDraft >= 0 ? '+' : '') + ytOffsetDraft.toFixed(1) + 'с';
    });

    var useYtBtn = root.querySelector('#karUseYtBtn');
    if (useYtBtn) {
      useYtBtn.addEventListener('click', function () {
        if (!isHost) return;
        var yid = extractYoutubeId(ytUrlInp ? ytUrlInp.value : ytUrlDraft);
        if (!yid) {
          API.sfx.buzz();
          API.toast('Вставь корректную ссылку на YouTube (youtube.com/watch?v=... или youtu.be/...)!');
          return;
        }
        var curSnap = API.getSnap();
        var curTrack = curSnap && curSnap.game && curSnap.game.track;
        var rawQ = (ytQInp ? ytQInp.value : ytTitleDraft).trim();
        var lines = parseLrcOrPlainText(ytLrcInp ? ytLrcInp.value : customLyricsDraft, 210);
        API.sfx.pop();
        if (curTrack && !lines.length && !rawQ) {
          API.act('set_audio_source', { audioSource: 'youtube', youtubeId: yid, lyricsOffsetSec: ytOffsetDraft });
          return;
        }
        var finalLines = lines.length ? lines : (curTrack ? (curTrack.lines || []) : []);
        var dur = finalLines.length ? Math.max(60, Math.ceil(finalLines[finalLines.length - 1].endSec + 6)) : 210;
        var tr = {
          id: 'yt-' + yid,
          title: rawQ || (curTrack ? curTrack.title : 'YouTube Karaoke'),
          artist: curTrack && !rawQ ? curTrack.artist : 'YouTube + LRCLIB',
          artworkUrl: 'https://i.ytimg.com/vi/' + yid + '/hqdefault.jpg',
          audioUrl: '',
          previewUrl: '',
          youtubeId: yid,
          audioSource: 'youtube',
          durationSec: dur,
          hasSynced: finalLines.length > 0,
          lines: finalLines,
        };
        API.act('select_track', buildSelectTrackPayload(tr, ytOffsetDraft));
      });
    }

    // Mode selectors & shuffle
    root.querySelectorAll('[data-kar-dist]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        if (!isHost) return;
        API.sfx.click();
        API.act('set_config', { distributionMode: btn.getAttribute('data-kar-dist') });
      });
    });
    root.querySelectorAll('[data-kar-vocal]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var vm = btn.getAttribute('data-kar-vocal') || 'plus';
        applyVocalModeDsp(vm, false);
        API.sfx.click();
        if (isHost) API.act('set_config', { vocalMode: vm });
      });
    });

    var shufBtn = root.querySelector('#karShuffleRolesBtn');
    if (shufBtn) {
      shufBtn.addEventListener('click', function () {
        if (!isHost) return;
        if (API.sfx.diceRattle) API.sfx.diceRattle();
        else API.sfx.pop();
        API.act('reroll_assignments', {});
      });
    }
  }

  // ── 11. LIVE SINGING STAGE (60 FPS Teleprompter + Disco Canvas + Live DSP/WebRTC Deck) ──
  function stopSingingLoop(stopMedia) {
    if (stageState.rafId) {
      cancelAnimationFrame(stageState.rafId);
      stageState.rafId = 0;
    }
    stageState.playing = false;
    stageState.localPaused = false;
    if (stopMedia) {
      stopTrackAudio();
      if (stageState.ytPlayer) {
        try { stageState.ytPlayer.stopVideo(); stageState.ytPlayer.destroy(); } catch (e) {}
        stageState.ytPlayer = null;
        stageState.ytReady = false;
        stageState.ytVideoId = '';
      }
    }
  }

  function buildWordSpansHtml(text) {
    var words = String(text || '').trim().split(/\s+/).filter(Boolean);
    if (!words.length) return '';
    return words.map(function (w, idx) {
      return '<span class="kar-word" data-widx="' + idx + '">' + API.esc(w) + '</span>';
    }).join(' ');
  }

  function computeWordRanges(text) {
    var words = String(text || '').trim().split(/\s+/).filter(Boolean);
    var totalChars = 0;
    words.forEach(function (w) { totalChars += Math.max(1, w.length) + 0.5; });
    var acc = 0;
    return words.map(function (w) {
      var weight = Math.max(1, w.length) + 0.5;
      var s = acc / Math.max(1, totalChars);
      acc += weight;
      var e = acc / Math.max(1, totalChars);
      return { s: s, e: e };
    });
  }

  function buildSingersDockHtml(snap) {
    var players = (snap && snap.players) || [];
    return players.map(function (p) {
      return '<div class="kar-singer-chip" data-kar-singer="' + API.esc(p.playerId) + '">' +
        '<span class="kar-av-ring" data-kar-ring="' + API.esc(p.playerId) + '" style="background:' + API.esc(p.color) + ';--ring-col:' + API.esc(p.color) + '">' +
          API.esc(p.avatar) +
        '</span>' +
        '<span class="kar-singer-name">' + (p.isHost ? '👑 ' : '') + API.esc(p.name) + '</span>' +
      '</div>';
    }).join('');
  }

  function launchActualMediaPlayback(ng, elapsedSec, forceUnlock) {
    var tr = ng.track;
    if (!tr || stageState.audioStarted) return;
    stageState.audioStarted = true;
    var seekPos = Math.max(0, elapsedSec || 0);
    if (seekPos > stageState.durationSec - 1) seekPos = 0;
    stageState.playStartPerfMs = performance.now() - seekPos * 1000;

    if (tr.audioSource === 'youtube' && tr.youtubeId) {
      stopTrackAudio();
      loadYoutubeApi(function () {
        var host = document.getElementById('karYtStageHost');
        if (!host || !window.YT || !window.YT.Player) return;
        if (stageState.ytPlayer && stageState.ytVideoId === tr.youtubeId && stageState.ytReady) {
          try {
            stageState.ytPlayer.seekTo(seekPos, true);
            stageState.ytPlayer.setVolume(Math.round(stageState.trackVolume * 100));
            stageState.ytPlayer.playVideo();
          } catch (e) {}
          return;
        }
        if (stageState.ytPlayer) {
          try { stageState.ytPlayer.destroy(); } catch (e) {}
        }
        stageState.ytVideoId = tr.youtubeId;
        stageState.ytReady = false;
        stageState.ytPlayer = new window.YT.Player('karYtStageHost', {
          videoId: tr.youtubeId,
          playerVars: {
            autoplay: 1,
            controls: 1,
            modestbranding: 1,
            rel: 0,
            playsinline: 1,
            start: Math.floor(seekPos),
          },
          events: {
            onReady: function (ev) {
              stageState.ytReady = true;
              try {
                ev.target.setVolume(Math.round(stageState.trackVolume * 100));
                if (seekPos > 0.5) ev.target.seekTo(seekPos, true);
                ev.target.playVideo();
              } catch (e) {}
            },
          },
        });
      });
    } else if (tr.audioUrl) {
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
        try {
          if (seekPos > 0.4 && isFinite(el.duration) && seekPos < el.duration - 0.5) {
            el.currentTime = seekPos;
          } else if (seekPos <= 0.4) {
            el.currentTime = 0;
          }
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
    stageState.energySamples = 0;
    stageState.energySum = 0;
    stageState.energyScore = 0;
    stageState.startedAtMs = ng.playStartedAtMs || (Date.now() + serverClockOffsetMs);
    stageState.playing = true;

    var unlockOv = document.getElementById('karUnlockOv');
    if (unlockOv) unlockOv.classList.add('hidden');

    // Preload audio source during 3-2-1 lead-in so playback fires instantaneously at t=0!
    if (tr.audioUrl && tr.audioSource !== 'youtube') {
      var preSrc = resolveProxiedAudioUrl(tr.audioUrl);
      var preEl = ensurePersistentAudioEl();
      ensureVocalRemoverGraph();
      if (dsp.currentSrc !== preSrc) {
        preEl.removeAttribute('data-fb-tried');
        preEl.src = preSrc;
        dsp.currentSrc = preSrc;
      }
    }

    var serverNow = Date.now() + serverClockOffsetMs;
    var leadRemainingMs = stageState.startedAtMs - serverNow;
    if (leadRemainingMs <= 60 || forceUnlock) {
      var elapsed = Math.max(0, (serverNow - stageState.startedAtMs) / 1000);
      launchActualMediaPlayback(ng, elapsed, forceUnlock);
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
      body: JSON.stringify({
        playerId: API.me().playerId,
        action: 'report_energy',
        payload: { energy: energyInt },
      }),
    }).catch(function () {});
  }

  var cachedWordRanges = [];

  function singingStageFrame(nowMs) {
    stageState.rafId = 0;
    var snap = API.getSnap();
    if (!snap || !snap.game || snap.game.phase !== 'singing') return;
    var ng = normGame(snap.game);
    var tr = ng.track;
    var meId = API.me().playerId;

    // 1) Synchronized 3-2-1 Lead-In Countdown before startedAtMs, then live playback clock!
    var serverNow = Date.now() + serverClockOffsetMs;
    var leadMs = stageState.startedAtMs ? (stageState.startedAtMs - serverNow) : 0;
    if (leadMs > 60 && !stageState.audioStarted) {
      var cdNum = Math.ceil(leadMs / 1000);
      if (cdNum !== stageState.lastCountdownNum) {
        stageState.lastCountdownNum = cdNum;
        API.sfx.tick();
      }
      var spotCd = document.getElementById('karSpotlightPill');
      if (spotCd) {
        spotCd.className = 'kar-spotlight-pill chorus';
        spotCd.innerHTML = '🎤 ПРИГОТОВЬТЕСЬ К ВЫХОДУ НА СЦЕНУ!';
      }
      var actCd = document.getElementById('karActiveLine');
      if (actCd) {
        actCd.innerHTML = '<span style="font-size:clamp(42px,7vw,76px);color:#ffd166;text-shadow:0 0 36px rgba(255,46,151,0.85)">' + cdNum + '</span>';
      }
      sampleVoiceLevels();
      drawStageVisualizer(document.getElementById('karStageCanvas'), nowMs, '#ff2e97', true);
      stageState.rafId = requestAnimationFrame(singingStageFrame);
      return;
    }

    if (!stageState.audioStarted) {
      var startElapsed = Math.max(0, (serverNow - (stageState.startedAtMs || serverNow)) / 1000);
      launchActualMediaPlayback(ng, startElapsed, false);
    }

    var rawT = 0;
    if (tr && tr.audioSource === 'youtube' && stageState.ytPlayer && stageState.ytReady && typeof stageState.ytPlayer.getCurrentTime === 'function') {
      try {
        var ytT = stageState.ytPlayer.getCurrentTime();
        if (isFinite(ytT) && ytT >= 0) rawT = ytT;
        var ytDur = stageState.ytPlayer.getDuration ? stageState.ytPlayer.getDuration() : 0;
        if (isFinite(ytDur) && ytDur > 3) stageState.durationSec = ytDur;
      } catch (e) {
        rawT = (performance.now() - stageState.playStartPerfMs) / 1000;
      }
    } else if (tr && tr.audioUrl && dsp.audioEl && dsp.currentSrc && !stageState.autoplayBlocked) {
      rawT = dsp.audioEl.currentTime || 0;
      if (isFinite(dsp.audioEl.duration) && dsp.audioEl.duration > 2 && tr.audioSource !== 'preview') {
        stageState.durationSec = dsp.audioEl.duration;
      }
    } else {
      rawT = Math.max(0, (performance.now() - stageState.playStartPerfMs) / 1000);
    }
    stageState.currentT = rawT;
    var lyricT = rawT + stageState.syncOffsetSec;

    // 2) Update Timecode & Progress Bar
    var tcEl = document.getElementById('karStageTc');
    if (tcEl) tcEl.textContent = fmtSec(rawT) + ' / ' + fmtSec(stageState.durationSec);
    var barFill = document.getElementById('karStageBarFill');
    if (barFill) {
      var pct = Math.max(0, Math.min(100, (rawT / Math.max(1, stageState.durationSec)) * 100));
      barFill.style.width = pct.toFixed(2) + '%';
    }

    // 3) Find Active, Previous & Next Lyric Line
    var lines = (tr && tr.lines) || [];
    var activeIdx = -1;
    var nextIdx = -1;
    for (var i = 0; i < lines.length; i++) {
      if (lyricT >= lines[i].startSec && lyricT <= lines[i].endSec + 0.15) {
        activeIdx = i;
        break;
      }
      if (lyricT < lines[i].startSec) {
        nextIdx = i;
        break;
      }
    }
    if (activeIdx >= 0) nextIdx = activeIdx + 1 < lines.length ? activeIdx + 1 : -1;
    var prevLine = activeIdx > 0 ? lines[activeIdx - 1] : (nextIdx > 0 ? lines[nextIdx - 1] : null);
    var activeLine = activeIdx >= 0 ? lines[activeIdx] : null;
    var nextLine = nextIdx >= 0 ? lines[nextIdx] : null;

    // 4) Spotlight Singer + Auto-Gate + Chaos Challenge Badge
    var isChorus = Boolean(activeLine && (activeLine.isChorus || activeLine.singerId === 'ALL'));
    var activeSinger = activeLine && !isChorus ? findPlayer(snap, activeLine.singerId) : null;
    var isMyTurn = Boolean(activeLine && (isChorus || activeLine.singerId === meId));
    var myNextSoon = Boolean(nextLine && (nextLine.isChorus || nextLine.singerId === 'ALL' || nextLine.singerId === meId) && (nextLine.startSec - lyricT) <= 1.6);

    var wantGateOpen = isMyTurn || myNextSoon || !activeLine;
    if (rtc.autoGateOpen !== wantGateOpen) {
      rtc.autoGateOpen = wantGateOpen;
      updateMicRoutingGains();
    }

    var renderKey = activeIdx + ':' + nextIdx + ':' + (activeLine ? activeLine.singerId : '') + ':' + (nextLine ? nextLine.singerId : '');
    if (stageState.activeLineRenderKey !== renderKey) {
      stageState.activeLineRenderKey = renderKey;
      stageState.activeLineIdx = activeIdx;

      var spotEl = document.getElementById('karSpotlightPill');
      if (spotEl) {
        spotEl.classList.toggle('my-turn', Boolean(activeLine && !isChorus && activeLine.singerId === meId));
        spotEl.classList.toggle('chorus', isChorus);
        if (!activeLine && nextLine) {
          var firstWait = Math.max(0, Math.ceil(nextLine.startSec - lyricT));
          var nextPl = (!nextLine.isChorus && nextLine.singerId !== 'ALL') ? findPlayer(snap, nextLine.singerId) : null;
          spotEl.style.borderColor = '#00f0ff';
          spotEl.innerHTML = '✨ ВСТУПЛЕНИЕ · ' + (firstWait > 0 ? ('СТАРТ ЧЕРЕЗ ' + firstWait + '…') : 'ПРИГОТОВЬТЕСЬ!') +
            (nextPl ? (' · Первый: ' + API.esc(nextPl.avatar + ' ' + nextPl.name)) : '');
        } else if (isChorus) {
          spotEl.style.borderColor = '#ffd166';
          spotEl.innerHTML = '🔥 ПОЁМ ВСЕ ХОРОМ! 🔥';
        } else if (activeSinger) {
          spotEl.style.borderColor = activeSinger.color || '#ff2e97';
          spotEl.innerHTML = '🎤 СЕЙЧАС ПОЁТ: ' + API.esc(activeSinger.avatar + ' ' + activeSinger.name) +
            (activeSinger.playerId === meId ? ' <span class="kar-badge pink" style="margin-left:4px">⚡ ТВОЙ ВЫХОД!</span>' : '');
        } else {
          spotEl.style.borderColor = '#00f0ff';
          spotEl.innerHTML = '🎶 ИНСТРУМЕНТАЛЬНАЯ ПАУЗА · ДЕРЖИМ РИТМ!';
        }
      }

      var chEl = document.getElementById('karChaosBadge');
      if (chEl) {
        if (activeLine && activeLine.challenge) {
          chEl.textContent = '🎭 ' + activeLine.challenge;
          chEl.classList.remove('hidden');
        } else {
          chEl.classList.add('hidden');
        }
      }

      var prevEl = document.getElementById('karPrevLine');
      if (prevEl) prevEl.textContent = prevLine ? prevLine.text : '';

      var actEl = document.getElementById('karActiveLine');
      if (actEl) {
        if (activeLine) {
          actEl.innerHTML = buildWordSpansHtml(activeLine.text);
          cachedWordRanges = computeWordRanges(activeLine.text);
        } else if (nextLine) {
          var secToFirst = Math.max(1, Math.ceil(nextLine.startSec - lyricT));
          actEl.innerHTML = '<span style="color:#ffd166;text-shadow:0 0 24px rgba(255,209,102,0.75)">🎵 Вступление… ' + secToFirst + '</span>';
          cachedWordRanges = [];
        } else {
          actEl.innerHTML = '<span style="color:#7dd3fc">✨ Финал трека! Аплодисменты! ✨</span>';
          cachedWordRanges = [];
        }
      }

      var nextPillEl = document.getElementById('karNextPill');
      var nextLineEl = document.getElementById('karNextLine');
      if (nextPillEl && nextLineEl) {
        if (nextLine) {
          var nChorus = nextLine.isChorus || nextLine.singerId === 'ALL';
          var nPl = !nChorus ? findPlayer(snap, nextLine.singerId) : null;
          nextPillEl.classList.remove('hidden');
          nextPillEl.innerHTML = nChorus
            ? '🔥 Готовься: ВСЕ ХОРОМ!'
            : (nPl ? ('⚡ Готовься: ' + API.esc(nPl.avatar + ' ' + nPl.name) + (nPl.playerId === meId ? ' (ЭТО ТЫ!)' : '!')) : '⚡ Следующая строка');
          nextLineEl.textContent = nextLine.text;
        } else {
          nextPillEl.classList.add('hidden');
          nextLineEl.textContent = '';
        }
      }

      // Highlight active singer(s) in dock
      document.querySelectorAll('[data-kar-singer]').forEach(function (chip) {
        var pid = chip.getAttribute('data-kar-singer');
        var lit = Boolean(activeLine && (isChorus || activeLine.singerId === pid));
        chip.classList.toggle('singing', lit);
      });
    }

    // 5) 60 FPS Smooth Word-Fill Sweep across Active Lyric Line!
    if (activeLine && cachedWordRanges.length) {
      var lineDur = Math.max(0.5, activeLine.endSec - activeLine.startSec);
      var lineProg = Math.max(0, Math.min(1, (lyricT - activeLine.startSec) / lineDur));
      var actBox = document.getElementById('karActiveLine');
      if (actBox) {
        var spans = actBox.querySelectorAll('.kar-word');
        for (var wi = 0; wi < spans.length; wi++) {
          var rng = cachedWordRanges[wi];
          var spEl = spans[wi];
          if (!rng) continue;
          if (lineProg >= rng.e) {
            spEl.className = 'kar-word done';
          } else if (lineProg > rng.s) {
            var wPct = ((lineProg - rng.s) / Math.max(0.01, rng.e - rng.s)) * 100;
            spEl.className = 'kar-word sweeping';
            spEl.style.setProperty('--wfill', wPct.toFixed(1) + '%');
          } else {
            spEl.className = 'kar-word';
          }
        }
      }
    } else if (!activeLine && nextLine) {
      var secLeft = Math.max(1, Math.ceil(nextLine.startSec - lyricT));
      var actIdle = document.getElementById('karActiveLine');
      if (actIdle && secLeft <= 5) {
        actIdle.innerHTML = '<span style="color:#ffd166;text-shadow:0 0 28px rgba(255,209,102,0.85)">🎤 ' + secLeft + '…</span>';
      }
    }

    // Pulse "Готовься!" warning badge during last 2.4s before handover
    var nextPillLive = document.getElementById('karNextPill');
    if (nextPillLive && nextLine) {
      var dtNext = nextLine.startSec - lyricT;
      nextPillLive.classList.toggle('soon', dtNext > 0 && dtNext <= 2.4);
    }

    // 6) Sample Voice Levels (WebRTC + Local Mic + Server liveEnergy fallback) & Update Rings + Pitch/Energy Meter
    sampleVoiceLevels();
    var liveEnMap = ng.liveEnergy || {};
    document.querySelectorAll('[data-kar-ring]').forEach(function (ring) {
      var pid = ring.getAttribute('data-kar-ring');
      var rtcLv = rtc.remoteLevels[pid] || 0;
      var srvLv = liveEnMap[pid] ? (Number(liveEnMap[pid].level || 0) / 100) : 0;
      var lv = Math.max(rtcLv, srvLv);
      ring.style.setProperty('--vlvl', lv.toFixed(3));
    });
    document.querySelectorAll('[data-kar-mic-fill]').forEach(function (f) {
      f.style.width = Math.round(rtc.localLevel * 100) + '%';
    });

    if (rtc.micEnabled && !rtc.micMuted) {
      var instantEnergy = Math.min(100, Math.round(rtc.localLevel * 115));
      if (instantEnergy >= 8) {
        postVocalEnergyThrottled(instantEnergy);
      }
      if (isMyTurn) {
        stageState.energySamples += 1;
        stageState.energySum += Math.min(1, rtc.localLevel * 1.45);
        stageState.energyScore = Math.min(100, Math.round((stageState.energySum / Math.max(1, stageState.energySamples)) * 100));
      }
    }

    var enFill = document.getElementById('karMyEnergyFill');
    if (enFill) enFill.style.width = Math.round(rtc.localLevel * 100) + '%';
    var noteEl = document.getElementById('karMyNoteVal');
    if (noteEl) noteEl.textContent = rtc.micEnabled ? stageState.lastNote : '—';
    var scoreEl = document.getElementById('karMyEnergyScore');
    if (scoreEl) scoreEl.textContent = stageState.energyScore + '%';

    // 7) Render 60 FPS Disco Spotlight & Reactive Visualizer Canvas
    var cv = document.getElementById('karStageCanvas');
    drawStageVisualizer(cv, nowMs, activeSinger ? activeSinger.color : '#ff2e97', isChorus);

    stageState.rafId = requestAnimationFrame(singingStageFrame);
  }

  function mountSingingStage(root, snap, ng, isHost) {
    var tr = ng.track || normTrack({});
    var isYt = Boolean(tr.sourceType === 'youtube' && tr.youtubeId);
    stageState.activeLineRenderKey = '';
    stageState.syncOffsetSec = ng.offsetSec || 0;
    stageState.vocalMode = ng.vocalMode || 'plus';

    root.innerHTML =
      '<div class="kar-wrap">' +
        /* Stage Header */
        '<div class="kar-marquee">' +
          '<div class="p-row" style="gap:10px;min-width:0">' +
            '<span class="kar-sign-pill"><span class="kar-live-dot"></span> ON STAGE · LIVE</span>' +
            '<div style="min-width:0">' +
              '<div style="font-family:var(--display);font-size:14px;font-weight:800;color:#fff;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">' +
                API.esc(tr.artist + ' — ' + tr.title) +
              '</div>' +
            '</div>' +
          '</div>' +
          '<div class="p-row">' +
            '<span class="kar-badge cyan" id="karStageTc">0:00 / ' + fmtSec(ng.effectiveDurationSec || tr.durationSec) + '</span>' +
            (isHost
              ? '<button type="button" class="p-btn p-btn-ghost p-btn-sm" id="karRestartSongBtn">🔁 Сначала</button>' +
                '<button type="button" class="p-btn p-btn-gold p-btn-sm" id="karFinishSingingBtn">🏆 Завершить → Голосование</button>'
              : '') +
          '</div>' +
        '</div>' +

        /* Main Neon KTV Theater Stage (60 FPS Canvas + Teleprompter) */
        '<div class="kar-stage-box" id="karStageTheater">' +
          '<canvas class="kar-stage-canvas" id="karStageCanvas"></canvas>' +
          (isYt ? '<div class="kar-yt-corner"><div id="karYtStageHost"></div></div>' : '') +
          '<div class="kar-unlock-ov hidden" id="karUnlockOv">' +
            '<div style="font-size:44px">🔊🎤</div>' +
            '<div style="font-family:var(--display);font-size:18px;font-weight:800;color:#fff">Нажми, чтобы включить звук сцены!</div>' +
            '<button type="button" class="kar-go-btn" id="karUnlockAudioBtn">▶️ ВКЛЮЧИТЬ ЗВУК</button>' +
          '</div>' +
          '<div class="kar-stage-content">' +
            '<div class="kar-stage-top">' +
              '<div class="kar-progress-track" id="karProgressBar"><div class="kar-progress-fill" id="karStageBarFill"></div></div>' +
            '</div>' +

            '<div class="kar-spot-area">' +
              '<div class="kar-spotlight-pill" id="karSpotlightPill">🎤 НАСТРАИВАЕМ СЦЕНУ…</div>' +
              '<div class="kar-chaos-badge hidden" id="karChaosBadge"></div>' +
            '</div>' +

            '<div class="kar-prompter" id="karPrompter">' +
              '<div class="kar-lyric-prev" id="karPrevLine"></div>' +
              '<div class="kar-lyric-active" id="karActiveLine">🎵 Приготовь микрофон…</div>' +
              '<div class="kar-next-wrap">' +
                '<div class="kar-next-pill hidden" id="karNextPill"></div>' +
                '<div class="kar-lyric-next" id="karNextLine"></div>' +
              '</div>' +
            '</div>' +

            '<div class="kar-singers-dock" id="karSingersDock">' +
              buildSingersDockHtml(snap) +
            '</div>' +
          '</div>' +
        '</div>' +

        /* Live KTV Control Deck (Vocal Remover + Offset + Volume + WebRTC Mic & Reverb) */
        '<div class="kar-card neon-cyan kar-deck" id="karControlDeck">' +
          '<div class="kar-deck-row">' +
            /* Real-Time 3-Mode Vocal Remover Switch */
            '<div class="kar-seg" style="flex:1;min-width:240px">' +
              VOCAL_MODES.map(function (m) {
                return '<button type="button" class="kar-seg-btn cyan' + (stageState.vocalMode === m.id ? ' active' : '') + '" data-kar-live-vocal="' + m.id + '">' + m.shortLabel + '</button>';
              }).join('') +
            '</div>' +

            /* Lyrics Sync Offset Nudge */
            '<div class="kar-nudge-group">' +
              '<span style="font-size:11px;color:#cbd5e1;padding:0 4px">Синхрон:</span>' +
              '<button type="button" class="p-btn p-btn-ghost p-btn-sm" id="karLiveOffMinus">-0.5с</button>' +
              '<span class="kar-nudge-val" id="karLiveOffVal" title="Нажми для сброса в 0.0с">' + (stageState.syncOffsetSec >= 0 ? '+' : '') + stageState.syncOffsetSec.toFixed(1) + 'с</span>' +
              '<button type="button" class="p-btn p-btn-ghost p-btn-sm" id="karLiveOffPlus">+0.5с</button>' +
            '</div>' +

            /* Track & Voices Volume Sliders */
            '<div class="p-row" style="gap:12px">' +
              '<label class="kar-slider-wrap" title="Громкость трека">🎵 <input type="range" class="kar-slider" id="karTrackVol" min="0" max="100" value="' + Math.round(stageState.trackVolume * 100) + '"><span class="kar-slider-val" id="karTrackVolVal">' + Math.round(stageState.trackVolume * 100) + '%</span></label>' +
              '<label class="kar-slider-wrap" title="Громкость голосов друзей">🎤 <input type="range" class="kar-slider" id="karVoicesVol" min="0" max="100" value="' + Math.round(stageState.voicesVolume * 100) + '"><span class="kar-slider-val" id="karVoicesVolVal">' + Math.round(stageState.voicesVolume * 100) + '%</span></label>' +
            '</div>' +
          '</div>' +

          /* Live Voice & Reverb Controls + Pitch/Energy Meter */
          '<div class="kar-deck-row">' +
            '<div class="kar-voice-bar">' +
              '<button type="button" class="kar-mic-btn' + (rtc.micEnabled && !rtc.micMuted ? ' on' : (rtc.micEnabled ? ' muted' : '')) + '" data-kar-mic-toggle="1">' +
                '<span data-kar-mic-lbl="1">' + (!rtc.micEnabled ? '🎙️ Живой микрофон (WebRTC)' : (rtc.micMuted ? '🔇 Микрофон на паузе' : '🎙️ В эфире (WebRTC)')) + '</span>' +
                '<span class="kar-mic-meter"><span class="kar-mic-meter-fill" data-kar-mic-fill="1"></span></span>' +
              '</button>' +
              '<button type="button" class="p-btn p-btn-ghost p-btn-sm" data-kar-mute-btn="1"' + (rtc.micEnabled ? '' : ' disabled') + '>' + (rtc.micMuted ? '🔊 Вкл. голос' : '🔇 Мьют') + '</button>' +
              '<button type="button" class="p-btn p-btn-ghost p-btn-sm' + (rtc.reverbOn ? ' active' : '') + '" data-kar-reverb-btn="1">✨ Караоке-Эхо</button>' +
              '<button type="button" class="p-btn p-btn-ghost p-btn-sm' + (rtc.monitorOn ? ' active' : '') + '" data-kar-monitor-btn="1" title="Слышать себя с эхом (в наушниках)">🎧 Монитор</button>' +
              '<button type="button" class="p-btn p-btn-ghost p-btn-sm' + (rtc.autoGateOn ? ' active' : '') + '" data-kar-gate-btn="1">' + (rtc.autoGateOn ? '🎯 Авто-Гейт: ВКЛ' : '📢 Открытый микрофон') + '</button>' +
            '</div>' +

            '<div class="kar-pitch-strip" id="karPitchMeter">' +
              '<span>🎵 Нота: <b style="color:#00f0ff" id="karMyNoteVal">—</b></span>' +
              '<div class="kar-energy-track"><div class="kar-energy-fill" id="karMyEnergyFill"></div></div>' +
              '<span>⚡ Драйв: <b style="color:#ffd166" id="karMyEnergyScore">0%</b></span>' +
            '</div>' +
          '</div>' +

          /* Audience Hype Cheer Row */
          '<div class="kar-cheer-row">' +
            CHEER_EMOJIS.map(function (em) {
              return '<button type="button" class="kar-cheer-btn" data-kar-cheer="' + em + '">' + em + '</button>';
            }).join('') +
          '</div>' +
        '</div>' +
      '</div>';

    bindCommonVoiceButtons(root);

    // Live 3-mode Vocal Remover buttons
    root.querySelectorAll('[data-kar-live-vocal]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var vm = btn.getAttribute('data-kar-live-vocal') || 'plus';
        applyVocalModeDsp(vm, false);
        API.sfx.click();
        root.querySelectorAll('[data-kar-live-vocal]').forEach(function (b) {
          b.classList.toggle('active', b.getAttribute('data-kar-live-vocal') === vm);
        });
        var modeNames = { plus: '🎤 Под плюс', backing: '🎶 С бэками', minus: '🎸 Минус (Vocal Remover)' };
        API.toast('Звук: ' + (modeNames[vm] || vm));
        if (isHost) API.act('set_config', { vocalMode: vm });
      });
    });

    // Live Offset Nudge
    var syncValEl = root.querySelector('#karLiveOffVal');
    var applyOffset = function (nextOff) {
      stageState.syncOffsetSec = Number(Math.max(-10, Math.min(60, nextOff)).toFixed(1));
      if (syncValEl) syncValEl.textContent = (stageState.syncOffsetSec >= 0 ? '+' : '') + stageState.syncOffsetSec.toFixed(1) + 'с';
      if (isHost) API.act('set_config', { lyricsOffsetSec: stageState.syncOffsetSec });
    };
    var lOffM = root.querySelector('#karLiveOffMinus');
    var lOffP = root.querySelector('#karLiveOffPlus');
    if (lOffM) lOffM.addEventListener('click', function () { API.sfx.click(); applyOffset(stageState.syncOffsetSec - 0.5); });
    if (lOffP) lOffP.addEventListener('click', function () { API.sfx.click(); applyOffset(stageState.syncOffsetSec + 0.5); });
    if (syncValEl) syncValEl.addEventListener('click', function () { API.sfx.click(); applyOffset(0); });

    // Volume sliders
    var tVol = root.querySelector('#karTrackVol');
    var tVolVal = root.querySelector('#karTrackVolVal');
    if (tVol) tVol.addEventListener('input', function () {
      var v = Number(tVol.value);
      setTrackMasterVolume(v / 100);
      if (tVolVal) tVolVal.textContent = Math.round(v) + '%';
    });
    var vVol = root.querySelector('#karVoicesVol');
    var vVolVal = root.querySelector('#karVoicesVolVal');
    if (vVol) vVol.addEventListener('input', function () {
      var v = Number(vVol.value);
      setRemoteVoicesVolume(v / 100);
      if (vVolVal) vVolVal.textContent = Math.round(v) + '%';
    });

    // Unlock audio overlay button
    var unlockBtn = root.querySelector('#karUnlockAudioBtn');
    if (unlockBtn) {
      unlockBtn.addEventListener('click', function () {
        var ctx = getAudioCtx();
        if (ctx) ctx.resume().catch(function () {});
        var cur = API.getSnap();
        startSingingMedia(cur && cur.game ? normGame(cur.game) : ng, true);
      });
    }

    // Host controls
    var rSong = root.querySelector('#karRestartSongBtn');
    if (rSong) {
      rSong.addEventListener('click', function () {
        API.sfx.click();
        API.act('sing_again', {});
      });
    }
    var finBtn = root.querySelector('#karFinishSingingBtn');
    if (finBtn) {
      finBtn.addEventListener('click', function () {
        API.sfx.pop();
        stopSingingLoop(true);
        API.act('stop_to_vote', {});
      });
    }

    // Audience hype cheers -> room reaction + canvas sparks!
    root.querySelectorAll('[data-kar-cheer]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var em = btn.getAttribute('data-kar-cheer') || '🔥';
        API.sfx.pop();
        spawnStageSparks(em, 12);
        fetch('/api/games/karaoke/rooms/' + encodeURIComponent(API.boot.roomId) + '/react', {
          method: 'POST',
          headers: { 'content-type': 'application/json' },
          body: JSON.stringify({ playerId: API.me().playerId, emoji: em }),
        }).catch(function () {});
      });
    });

    stageState.seq = ng.playbackSeq;
    stageState.trackId = tr.id;
    startSingingMedia(ng, false);
  }

  // ── 12. VOTING & NEON KTV STAR PODIUM ──
  function timerPillHtml(endsAtMs) {
    if (!endsAtMs) return '';
    return '<span class="p-timer" data-countdown-ms="' + endsAtMs + '">⏱ ' + API.fmtTimer(API.timeLeftSec(endsAtMs)) + '</span>';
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
      var energy = (ng.energyScores && ng.energyScores[p.playerId]) ||
        (p.playerId === meId ? stageState.energyScore : (68 + ((p.name.length * 11) % 28)));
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

  function renderVoting(root, snap, ng, isHost) {
    var meId = API.me().playerId;
    var candidates = buildCandidateList(snap, ng, meId);
    var votedCount = (ng.votedPlayerIds || []).length;
    var totalPlayers = (snap.players || []).length;

    root.innerHTML =
      '<div class="kar-wrap">' +
        '<div class="kar-marquee">' +
          '<div>' +
            '<span class="kar-sign-pill gold"><span class="kar-live-dot"></span> ГОЛОСОВАНИЕ КЛУБА · ЗВЕЗДА KTV</span>' +
            '<h1 class="kar-track-title" style="margin-top:8px">⭐ Кто спел круче всех?</h1>' +
            '<div style="font-size:12.5px;color:#cbd5e1;margin-top:3px">Проголосовали: <b>' + votedCount + ' / ' + totalPlayers + '</b> · Выбери звезду этого выступления!</div>' +
          '</div>' +
          '<div class="p-row">' +
            timerPillHtml(ng.phaseEndsAtMs) +
            voiceTopControlHtml() +
          '</div>' +
        '</div>' +

        '<div class="kar-star-grid">' +
          candidates.map(function (c) {
            var picked = ng.myVote === c.playerId;
            var canPick = c.canPick !== undefined ? c.canPick : (totalPlayers <= 1 || c.playerId !== meId);
            var rawEn = c.peakEnergy || c.avgEnergy || c.energy || c.energyScore || 0;
            var energyPct = Math.max(10, Math.min(100, Math.round(Number(rawEn) || 45)));
            var linesNum = Number(c.assignedLines != null ? c.assignedLines : (c.linesCount || c.linesSung || 0));
            return '<button type="button" class="kar-star-card' + (canPick ? ' clickable' : '') + (picked ? ' picked' : '') + '" data-kar-vote="' + API.esc(c.playerId) + '"' + (canPick ? '' : ' disabled') + '>' +
              '<div class="p-between">' +
                '<span class="kar-av-ring" style="background:' + API.esc(c.color || '#ff2e97') + ';width:46px;height:46px;font-size:24px">' + API.esc(c.avatar || '🎤') + '</span>' +
                '<span style="font-size:28px">' + (picked ? '🌟' : '⭐') + '</span>' +
              '</div>' +
              '<div style="font-family:var(--display);font-size:16px;font-weight:800;color:#fff">' + API.esc(c.name) + '</div>' +
              '<div class="kar-meta-badges" style="margin-top:0">' +
                '<span class="kar-badge cyan">🎤 Строк: ' + linesNum + '</span>' +
                '<span class="kar-badge gold">⚡ Пик: ' + energyPct + '%</span>' +
                (c.vocalPoints ? '<span class="kar-badge pink">🎵 +' + Number(c.vocalPoints) + '</span>' : '') +
              '</div>' +
              '<div class="kar-energy-track" style="width:100%"><div class="kar-energy-fill" style="width:' + energyPct + '%"></div></div>' +
              '<div style="font-size:12px;font-weight:800;color:' + (picked ? '#ffd166' : '#cbd5e1') + '">' +
                (picked ? '★ Твой голос отдан!' : (canPick ? '✨ Отдать Золотой микрофон' : '🚫 Твоё выступление')) +
              '</div>' +
            '</button>';
          }).join('') +
        '</div>' +

        (isHost
          ? '<div style="display:flex;justify-content:center;gap:10px">' +
              '<button type="button" class="kar-go-btn" id="karFinishVoteBtn">🏆 Подвести итоги шоу</button>' +
            '</div>'
          : '<div style="text-align:center"><span class="kar-badge">⏳ Итоги появятся, когда все проголосуют</span></div>') +
      '</div>';

    bindCommonVoiceButtons(root);

    root.querySelectorAll('[data-kar-vote]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        playApplauseSfx();
        API.act('cast_vote', { targetPlayerId: btn.getAttribute('data-kar-vote') });
      });
    });

    var fBtn = root.querySelector('#karFinishVoteBtn');
    if (fBtn) {
      fBtn.addEventListener('click', function () {
        playApplauseSfx();
        API.act('finish_voting', {});
      });
    }
  }

  function renderResults(root, snap, ng, isHost) {
    var results = ng.roundResults || [];
    var board = ng.leaderboard || [];
    var tr = ng.track;
    var winners = results.filter(function (r) { return r.isStarWinner || r.isWinner || r.isStar || r.rank === 1; });
    if (!winners.length && results.length) winners = [results[0]];
    var medals = ['👑', '🥈', '🥉'];

    var podiumList = (board.length ? board : results).slice(0, 3);
    var podiumOrdered = podiumList.length >= 2 ? [podiumList[1], podiumList[0], podiumList[2]].filter(Boolean) : podiumList;

    root.innerHTML =
      '<div class="kar-wrap">' +
        '<div class="kar-card neon-pink" style="display:flex;flex-direction:column;gap:18px">' +
          '<div style="text-align:center;display:flex;flex-direction:column;align-items:center;gap:8px">' +
            '<span class="kar-sign-pill gold"><span class="kar-live-dot"></span> TOKYO NEON KTV · ПОДИУМ ЗВЁЗД</span>' +
            '<div style="font-size:48px;filter:drop-shadow(0 0 22px rgba(255,209,102,0.75))">🎤🌟🏆</div>' +
            '<h1 class="kar-track-title">Итоги выступления · Раунд ' + ng.roundNumber + '</h1>' +
            (winners.length
              ? '<div style="font-size:14px;color:#e2e8f0">Золотой микрофон за <b style="color:#7dd3fc">«' + API.esc(tr ? tr.title : 'хит') + '»</b> забирает <b style="color:#ffd166">' +
                  API.esc(winners.map(function (w) { return (w.avatar || '🎤') + ' ' + w.name; }).join(', ')) +
                '</b>!</div>'
              : '<div style="font-size:14px;color:#cbd5e1">Зал в восторге! Всем певцам по громким аплодисментам!</div>') +
          '</div>' +

          /* Animated KTV Star Podium */
          (podiumOrdered.length
            ? '<div class="kar-podium">' +
                podiumOrdered.map(function (p, idx) {
                  var rank = Number(p.rank || (podiumList.indexOf(p) + 1) || (idx + 1));
                  var rCls = 'r' + Math.min(3, Math.max(1, rank));
                  var matchedRes = null;
                  for (var ri = 0; ri < results.length; ri++) {
                    if (results[ri].playerId === p.playerId) { matchedRes = results[ri]; break; }
                  }
                  var en = Math.max(15, Math.min(100, Number((matchedRes && (matchedRes.peakEnergy || matchedRes.avgEnergy)) || p.peakEnergy || p.energy || (92 - rank * 6))));
                  return '<div class="kar-pod ' + rCls + '">' +
                    '<div style="font-size:28px">' + (medals[rank - 1] || '⭐') + '</div>' +
                    '<div style="font-size:36px;margin:4px 0">' + API.esc(p.avatar || '🎤') + '</div>' +
                    '<div style="font-family:var(--display);font-size:15px;font-weight:800;color:#fff">' + API.esc(p.name) + '</div>' +
                    '<div style="font-family:var(--mono);font-size:20px;font-weight:800;color:#ffd166;margin-top:4px">' + Number(p.score != null ? p.score : (p.pointsEarned || 0)) + ' очк.</div>' +
                    '<div style="font-size:11px;color:#7dd3fc;margin-top:4px">🌟 Звёзд: ' + Number(p.stars || 0) + ' · ⚡ ' + en + '%</div>' +
                    '<div class="kar-energy-track" style="margin-top:6px"><div class="kar-energy-fill" style="width:' + en + '%"></div></div>' +
                  '</div>';
                }).join('') +
              '</div>'
            : '') +

          /* Detailed Singer Star Cards */
          (results.length
            ? '<div class="kar-star-grid">' +
                results.map(function (r) {
                  var isWin = Boolean(r.isStarWinner || r.isWinner || r.isStar || r.rank === 1);
                  var en = Math.max(12, Math.min(100, Number(r.peakEnergy || r.avgEnergy || r.energy || 72)));
                  return '<div class="kar-star-card' + (isWin ? ' winner' : '') + '">' +
                    '<div class="p-between">' +
                      '<span style="font-size:30px">' + API.esc(r.avatar || '🎤') + '</span>' +
                      '<span class="kar-badge ' + (isWin ? 'gold' : 'pink') + '">' + API.esc(r.award || r.badge || (isWin ? '🌟 Звезда KTV' : '🎤 Вокалист')) + '</span>' +
                    '</div>' +
                    '<div style="font-family:var(--display);font-size:15px;font-weight:800;color:#fff">' + API.esc(r.name) + '</div>' +
                    '<div class="kar-energy-track" style="width:100%"><div class="kar-energy-fill" style="width:' + en + '%"></div></div>' +
                    '<div class="p-between" style="font-family:var(--mono);font-size:12px">' +
                      '<span style="color:#ffd166">⭐ ' + Number(r.votes || 0) + ' голос. · ⚡ ' + en + '%</span>' +
                      '<span style="color:#34d399;font-weight:800">+' + Number(r.pointsEarned || 0) + ' очк.</span>' +
                    '</div>' +
                  '</div>';
                }).join('') +
              '</div>'
            : '') +

          /* Actions */
          '<div class="p-row" style="justify-content:center;padding-top:6px">' +
            (isHost
              ? '<button type="button" class="kar-go-btn" id="karSingAgainBtn">🎤 Спеть ещё</button>' +
                '<button type="button" class="p-btn p-btn-ghost p-btn-lg" id="karEncoreBtn">🔁 На бис (тот же трек)</button>'
              : '<span class="kar-sign-pill cyan"><span class="kar-live-dot"></span> ЖДЁМ СЛЕДУЮЩИЙ ХИТ ОТ ХОСТА</span>') +
            '<button type="button" class="p-btn p-btn-gold" id="karApplauseBtn">👏 Аплодисменты!</button>' +
          '</div>' +
        '</div>' +
      '</div>';

    var againBtn = root.querySelector('#karSingAgainBtn');
    if (againBtn) {
      againBtn.addEventListener('click', function () {
        API.sfx.day();
        API.act('back_to_lobby', {});
      });
    }
    var encoreBtn = root.querySelector('#karEncoreBtn');
    if (encoreBtn) {
      encoreBtn.addEventListener('click', function () {
        API.sfx.reveal();
        API.act('sing_again', {});
      });
    }
    var appBtn = root.querySelector('#karApplauseBtn');
    if (appBtn) {
      appBtn.addEventListener('click', function () {
        playApplauseSfx();
        fetch('/api/games/karaoke/rooms/' + encodeURIComponent(API.boot.roomId) + '/react', {
          method: 'POST',
          headers: { 'content-type': 'application/json' },
          body: JSON.stringify({ playerId: API.me().playerId, emoji: '👏' }),
        }).catch(function () {});
      });
    }
  }

  // ── 13. Keyboard Shortcuts (M = Mute/Unmute Mic during Singing) ──
  document.addEventListener('keydown', function (e) {
    if (e.ctrlKey || e.altKey || e.metaKey) return;
    var snap = API.getSnap();
    if (!snap || snap.gameId !== 'karaoke' || !snap.game || snap.game.phase !== 'singing') return;
    var ae = document.activeElement;
    var tag = ae && ae.tagName;
    if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || (ae && ae.isContentEditable)) return;
    if ((e.key === 'm' || e.key === 'M' || e.key === 'ь' || e.key === 'Ь') && rtc.micEnabled) {
      e.preventDefault();
      rtc.micMuted = !rtc.micMuted;
      updateMicRoutingGains();
      API.sfx.click();
      refreshVoiceUiBadges();
    }
  });

  // ── 14. Main Renderer & Lifecycle Dispatcher (lastSig Deduplication Excluding snap.chat!) ──
  function renderKaraoke(root, snap) {
    if (!snap || !snap.game) return;
    if (snap.serverNowMs) {
      serverClockOffsetMs = snap.serverNowMs - Date.now();
    }
    ensureRtcSignalingConnected();

    var ng = normGame(snap.game);
    var me = API.me();
    var isHost = snap.hostId === me.playerId;

    // Phase transitions & audio cues
    if (ng.phase !== lastPhase) {
      if (lastPhase === 'singing') {
        stopSingingLoop(true);
      }
      if (ng.phase === 'singing') {
        stopTrackAudio();
        API.sfx.reveal();
      } else if (ng.phase === 'voting') {
        API.sfx.pop();
      } else if (ng.phase === 'results') {
        playApplauseSfx();
      }
      lastPhase = ng.phase;
      mountedPhaseKey = '';
      lastSig = '';
    }

    // SINGING PHASE: NEVER wipe active audio / YouTube / WebRTC / canvas on chat or peer joins!
    if (ng.phase === 'singing') {
      var sKey = 'sing:' + ng.roundNumber + ':' + (ng.track ? ng.track.id : '') + ':' + (isHost ? 1 : 0);
      if (mountedPhaseKey === sKey && root.querySelector('#karStageTheater')) {
        // Sync live vocalMode / offsetSec / playbackSeq in place without re-mounting!
        if (ng.vocalMode !== stageState.vocalMode) {
          applyVocalModeDsp(ng.vocalMode, false);
          root.querySelectorAll('[data-kar-live-vocal]').forEach(function (b) {
            b.classList.toggle('active', b.getAttribute('data-kar-live-vocal') === ng.vocalMode);
          });
        }
        if (Math.abs((ng.offsetSec || 0) - stageState.syncOffsetSec) > 0.05) {
          stageState.syncOffsetSec = ng.offsetSec || 0;
          var oEl = root.querySelector('#karLiveOffVal');
          if (oEl) oEl.textContent = (stageState.syncOffsetSec >= 0 ? '+' : '') + stageState.syncOffsetSec.toFixed(1) + 'с';
        }
        if (ng.playbackSeq !== stageState.seq) {
          stageState.seq = ng.playbackSeq;
          startSingingMedia(ng, false);
        }
        var dockEl = root.querySelector('#karSingersDock');
        if (dockEl && dockEl.querySelectorAll('[data-kar-singer]').length !== (snap.players || []).length) {
          dockEl.innerHTML = buildSingersDockHtml(snap);
        }
        return;
      }
      mountedPhaseKey = sKey;
      mountSingingStage(root, snap, ng, isHost);
      return;
    }

    // LOBBY PHASE: patch dynamic sections in place so #karSearchInput & drafts are NEVER wiped!
    if (ng.phase === 'lobby') {
      var lobSig = JSON.stringify({
        h: isHost,
        r: ng.roundNumber,
        as: ng.assignmentSeed,
        dm: ng.distributionMode,
        vm: ng.vocalMode,
        off: ng.offsetSec,
        tr: ng.track
          ? (ng.track.id + ':' + ng.track.title + ':' + ng.track.audioSource + ':' + ng.track.lines.length + ':' + ng.track.lines.map(function (l) { return l.singerId + (l.challenge ? '!' : ''); }).join(','))
          : '',
        pl: (snap.players || []).map(function (p) { return p.playerId + ':' + p.name + ':' + p.avatar; }),
      });
      if (lobSig === lastSig) return;
      lastSig = lobSig;
      var lobKey = 'lobby:' + ng.roundNumber + ':' + (isHost ? 1 : 0);
      if (mountedPhaseKey === lobKey && root.querySelector('#karLobbyHero')) {
        patchLobbyInPlace(root, snap, ng, isHost);
        return;
      }
      mountedPhaseKey = lobKey;
      renderLobby(root, snap, ng, isHost);
      return;
    }

    // VOTING & RESULTS: clean signature deduplication excluding snap.chat
    mountedPhaseKey = '';
    var sig = JSON.stringify({
      p: ng.phase,
      h: isHost,
      me: me.playerId,
      r: ng.roundNumber,
      mv: ng.myVote,
      vp: ng.votedPlayerIds,
      rr: ng.roundResults,
      lb: ng.leaderboard,
      pl: (snap.players || []).map(function (p) { return p.playerId + ':' + p.name + ':' + p.avatar; }),
    });
    if (sig === lastSig) return;
    lastSig = sig;

    if (ng.phase === 'voting') renderVoting(root, snap, ng, isHost);
    else if (ng.phase === 'results') renderResults(root, snap, ng, isHost);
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
      // Keep mic level meter alive even in lobby & voting phases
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
