/**
 * Клиентский скрипт для бесшовного караоке-клуба «Shibuya Velvet VIP KTV» (`karaoke`, `/games/karaoke`).
 *
 * Архитектура:
 * - Визуальный язык «Shibuya Velvet & Smoked Brass VIP KTV Lounge»: обсидиановый бархат `#0d0a11` / `#14101a`,
 *   шлифованный металл `#1b1622`, акцент Velvet Ruby `#e11d48` / `#f43f5e`, шампанская латунь `#f0c674`,
 *   тёплый пергамент `#faf6ef`, волосяные рамки и чистая геометрия SVG без неонового шума.
 * - Асимметричное лобби 2 колонки: слева липкая виниловая дека (конверт + выезжающий и крутящийся винил,
 *   авто-резолв полного трека Rutube + студийный минус, переключатель источника в 1 клик, кнопка «Выйти на сцену»,
 *   студийные регуляторы), справа каталог-тачбук Apple Music / DAM KTV со строками треков и выдвижной схемой ролей.
 * - Автоматическое воспроизведение полных треков через официальный Rutube IFrame (`postMessage` API с 60 FPS
 *   интерполяцией часов, обработкой рекламы и живым бесшовным переключением Оригинал ↔ Студийный минус) + YouTube IFrame API.
 * - Реальный 3-режимный WebAudio DSP Vocal Remover для загруженных `.mp3`/`.wav` и превью:
 *   Mid-Side Center-Channel Canceller (`L - R`) + Sub-Bass Rescue (`< 180 Hz`) + Center Vocal Band (`220–4500 Hz`) + Limiter.
 * - Караоке-Эхо (концертный Hall Reverb ConvolverNode + монитор в наушники) + автокорреляционный Pitch/Energy детектор.
 * - Живой WebRTC P2P голосовой канал (`/rtc-events` + `/rtc-signal`) с Авто-Гейтом и живыми кольцами уровня голоса.
 * - Точный пословный свайп телесуфлёра (строгий непересекающийся выбор строки, плавный старт строго с 0.0% 1-го слова,
 *   подсветка Apple Music Sing в тёплом шампанском золоте, тонкая подстройка синхрона `±0.2с` / `±0.5с`).
 *
 * Vanilla ES2020, без внешних зависимостей, `lastSig`-защита от сброса ввода/аудио/Rutube/YouTube/WebRTC при чате.
 */

export const KARAOKE_CLIENT_SCRIPT = String.raw`(function () {
  var API = window.PARTY_API;
  if (!API) return;

  // ── 1. Inject Bespoke "Shibuya Velvet & Smoked Brass VIP KTV Lounge" CSS ──
  API.injectStyle('karKtvCss',
    /* Palette tokens & layout base */
    'body[data-game="karaoke"]{' +
      '--kar-bg:#0d0a11;--kar-surface:#14101a;--kar-metal:#1b1622;--kar-metal-hi:#241e2e;' +
      '--kar-ruby:#e11d48;--kar-ruby-hi:#f43f5e;--kar-ruby-deep:#9f1239;' +
      '--kar-brass:#f0c674;--kar-brass-soft:rgba(240,198,116,0.14);' +
      '--kar-ink:#faf6ef;--kar-muted:#a89eb0;--kar-dim:#746a7d;' +
      '--kar-hair:rgba(255,244,228,0.10);--kar-hair-hi:rgba(255,244,228,0.18);--kar-sage:#6ee7b7' +
    '}' +
    '.kar-wrap{display:flex;flex-direction:column;gap:16px;width:100%;padding-bottom:48px;color:var(--kar-ink,#faf6ef)}' +
    '.kar-svg{display:inline-block;vertical-align:middle;flex-shrink:0}' +
    '.hidden{display:none!important}' +

    /* ── LOBBY: 2-COLUMN ASYMMETRIC VINYL TURNTABLE + KTV TOUCHBOOK ── */
    '.kar-lobby-grid{display:grid;grid-template-columns:360px minmax(0,1fr);gap:20px;align-items:start}' +

    /* Left Sticky VIP Vinyl Deck Console */
    '.kar-deck-panel{position:sticky;top:64px;display:flex;flex-direction:column;' +
      'background:linear-gradient(180deg,#16111e 0%,#0f0b15 100%);' +
      'border:1px solid var(--kar-hair,rgba(255,244,228,0.10));border-radius:14px;overflow:hidden;' +
      'box-shadow:0 24px 54px rgba(0,0,0,0.56),inset 0 1px 0 rgba(255,244,228,0.06)}' +
    '.kar-deck-top{padding:20px 20px 18px;display:flex;flex-direction:column;gap:14px;' +
      'background:radial-gradient(ellipse at 50% 0%,rgba(240,198,116,0.07),transparent 65%)}' +

    /* Physical Vinyl Sleeve + Peeking Spinning Record */
    '.kar-vinyl-stage{position:relative;height:148px;display:flex;align-items:center;justify-content:center;padding-right:34px;user-select:none}' +
    '.kar-vinyl-wrap{position:relative;width:136px;height:136px;cursor:pointer}' +
    '.kar-vinyl-disc{position:absolute;top:4px;left:4px;width:128px;height:128px;border-radius:50%;' +
      'background:radial-gradient(circle at center,#0d0a11 0 11%,#f0c674 11% 29%,#221b2b 29% 31%,transparent 31%),' +
      'repeating-radial-gradient(circle at center,#120e17 0 2px,#1e1826 2px 3.6px,#0b0810 3.6px 5.2px);' +
      'box-shadow:0 10px 26px rgba(0,0,0,0.72),inset 0 0 0 1px rgba(255,244,228,0.12);' +
      'transform:translateX(0);transition:transform 0.55s cubic-bezier(0.22,1,0.36,1)}' +
    '.kar-vinyl-disc::after{content:"";position:absolute;inset:0;border-radius:50%;' +
      'background:conic-gradient(from 25deg,rgba(255,244,228,0.11) 0 18deg,transparent 42deg 185deg,rgba(240,198,116,0.09) 205deg 225deg,transparent 255deg 360deg);' +
      'pointer-events:none}' +
    '.kar-vinyl-wrap.loaded .kar-vinyl-disc{transform:translateX(46px)}' +
    '.kar-vinyl-disc-rotor{position:absolute;inset:0;border-radius:50%;display:grid;place-items:center}' +
    '.kar-vinyl-wrap.spinning .kar-vinyl-disc-rotor{animation:karVinylSpin 3.4s linear infinite}' +
    '.kar-vinyl-spindle{width:7px;height:7px;border-radius:50%;background:#0d0a11;border:1px solid rgba(255,244,228,0.28);z-index:2}' +
    '@keyframes karVinylSpin{to{transform:rotate(360deg)}}' +
    '.kar-sleeve{position:relative;z-index:3;width:136px;height:136px;border-radius:5px;overflow:hidden;' +
      'background:linear-gradient(145deg,#211a2b,#110d17);' +
      'border:1px solid rgba(255,244,228,0.16);' +
      'box-shadow:0 14px 32px rgba(0,0,0,0.68),inset 3px 0 6px rgba(255,244,228,0.06)}' +
    '.kar-sleeve img{width:100%;height:100%;object-fit:cover;display:block}' +
    '.kar-sleeve-ph{width:100%;height:100%;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:6px;' +
      'color:var(--kar-brass,#f0c674);background:radial-gradient(circle at 30% 25%,rgba(225,29,72,0.16),transparent 62%),#15101d}' +
    '.kar-sleeve-ph span{font-family:var(--mono);font-size:9px;letter-spacing:0.18em;color:var(--kar-dim,#746a7d);text-transform:uppercase}' +
    '.kar-sleeve-play{position:absolute;right:7px;bottom:7px;width:28px;height:28px;border-radius:50%;' +
      'display:grid;place-items:center;background:rgba(13,10,17,0.84);color:var(--kar-ink,#faf6ef);' +
      'border:1px solid rgba(240,198,116,0.42);backdrop-filter:blur(6px);transition:transform 0.14s,background 0.14s}' +
    '.kar-vinyl-wrap:hover .kar-sleeve-play{background:var(--kar-ruby,#e11d48);border-color:rgba(255,244,228,0.4);transform:scale(1.06)}' +

    /* Deck Track Identity & Resolve Status */
    '.kar-deck-id{display:flex;flex-direction:column;gap:4px;min-width:0}' +
    '.kar-kicker{font-family:var(--mono);font-size:10px;font-weight:700;letter-spacing:0.14em;text-transform:uppercase;color:var(--kar-brass,#f0c674)}' +
    '.kar-deck-title{margin:0;font-family:var(--display);font-size:18px;font-weight:700;line-height:1.22;color:var(--kar-ink,#faf6ef);' +
      'display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}' +
    '.kar-deck-artist{font-size:13px;font-weight:500;line-height:1.4;color:var(--kar-muted,#a89eb0);white-space:normal;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}' +
    '.kar-deck-meta{font-family:var(--mono);font-size:11px;color:var(--kar-dim,#746a7d);margin-top:3px;line-height:1.45}' +
    '.kar-resolve-line{display:flex;align-items:center;gap:7px;font-family:var(--mono);font-size:11px;font-weight:600;color:var(--kar-brass,#f0c674);min-height:18px;margin-top:2px}' +
    '.kar-resolve-line.dim{color:var(--kar-dim,#746a7d)}' +
    '.kar-pulse-dot{width:6px;height:6px;border-radius:50%;background:var(--kar-brass,#f0c674);flex-shrink:0;animation:karPulse 1.1s ease-in-out infinite}' +
    '.kar-pulse-dot.ready{background:var(--kar-sage,#6ee7b7);animation:none}' +
    '.kar-pulse-dot.ruby{background:var(--kar-ruby-hi,#f43f5e)}' +
    '@keyframes karPulse{0%,100%{opacity:0.35;transform:scale(0.85)}50%{opacity:1;transform:scale(1.15)}}' +

    /* 1-Click Audio Source Segmented Strip */
    '.kar-src-strip{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:2px;padding:3px;border-radius:9px;' +
      'background:#0b0810;border:1px solid var(--kar-hair,rgba(255,244,228,0.10))}' +
    '.kar-src-btn{padding:6px 5px;border-radius:6px;border:1px solid transparent;background:transparent;' +
      'color:var(--kar-dim,#746a7d);font-family:var(--mono);font-size:10.5px;font-weight:700;cursor:pointer;' +
      'white-space:nowrap;overflow:hidden;text-overflow:ellipsis;transition:color 0.14s,background 0.14s,border-color 0.14s}' +
    '.kar-src-btn:hover:not(:disabled){color:var(--kar-ink,#faf6ef);background:rgba(255,244,228,0.04)}' +
    '.kar-src-btn.active{background:var(--kar-metal-hi,#241e2e);color:var(--kar-brass,#f0c674);border-color:rgba(240,198,116,0.34)}' +
    '.kar-src-btn:disabled{opacity:0.34;cursor:not-allowed}' +

    /* Sculpted Velvet Ruby Primary CTA Push-Button */
    '.kar-stage-cta{position:relative;width:100%;display:inline-flex;align-items:center;justify-content:center;gap:9px;' +
      'padding:14px 20px;border-radius:10px;cursor:pointer;' +
      'background:linear-gradient(180deg,#f43f5e 0%,#e11d48 52%,#be123c 100%);' +
      'border:1px solid rgba(255,232,236,0.28);color:#faf6ef;' +
      'font-family:var(--display);font-size:14.5px;font-weight:700;letter-spacing:0.06em;text-transform:uppercase;' +
      'text-shadow:0 1px 2px rgba(52,5,18,0.55);' +
      'box-shadow:inset 0 1px 0 rgba(255,240,244,0.36),0 4px 0 #7f0d2a,0 12px 28px rgba(225,29,72,0.32);' +
      'transition:transform 0.08s,box-shadow 0.16s,filter 0.16s}' +
    '.kar-stage-cta:hover:not(:disabled){filter:brightness(1.06);transform:translateY(-1px);' +
      'box-shadow:inset 0 1px 0 rgba(255,240,244,0.46),0 5px 0 #7f0d2a,0 14px 34px rgba(225,29,72,0.42),0 0 22px rgba(240,198,116,0.22)}' +
    '.kar-stage-cta:active:not(:disabled){transform:translateY(3px);box-shadow:inset 0 1px 0 rgba(255,240,244,0.24),0 1px 0 #7f0d2a}' +
    '.kar-stage-cta:disabled{opacity:0.72;cursor:not-allowed;background:linear-gradient(180deg,#8c223e 0%,#6f172f 52%,#541124 100%);border:1px solid rgba(240,198,116,0.46);color:#faf6ef;filter:none;box-shadow:inset 0 1px 0 rgba(255,240,244,0.22),0 3px 0 #3a0b18}' +
    '.kar-wait-note{display:flex;align-items:center;justify-content:center;gap:8px;padding:11px 12px;border-radius:9px;' +
      'background:rgba(240,198,116,0.06);border:1px solid rgba(240,198,116,0.24);' +
      'font-family:var(--mono);font-size:11px;font-weight:600;color:var(--kar-brass,#f0c674);text-align:center}' +

    /* Studio Console Hairline Control Sections inside Left Deck */
    '.kar-con-sec{padding:13px 18px;border-top:1px solid var(--kar-hair,rgba(255,244,228,0.08));display:flex;flex-direction:column;gap:8px}' +
    '.kar-con-head{display:flex;align-items:center;justify-content:space-between;gap:8px}' +
    '.kar-con-lbl{font-family:var(--mono);font-size:10px;font-weight:700;letter-spacing:0.12em;text-transform:uppercase;color:var(--kar-dim,#746a7d)}' +
    '.kar-studio-tag{font-family:var(--mono);font-size:9.5px;font-weight:700;letter-spacing:0.06em;text-transform:uppercase;' +
      'padding:2px 6px;border-radius:4px;color:var(--kar-brass,#f0c674);background:rgba(240,198,116,0.12);border:1px solid rgba(240,198,116,0.28)}' +
    '.kar-hw-seg{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:2px;padding:3px;border-radius:8px;' +
      'background:#0b0810;border:1px solid var(--kar-hair,rgba(255,244,228,0.09))}' +
    '.kar-hw-btn{padding:7px 4px;border-radius:6px;border:1px solid transparent;background:transparent;' +
      'color:var(--kar-muted,#a89eb0);font-size:11.5px;font-weight:600;cursor:pointer;text-align:center;' +
      'transition:color 0.14s,background 0.14s,border-color 0.14s;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}' +
    '.kar-hw-btn:hover:not(:disabled){color:var(--kar-ink,#faf6ef);background:rgba(255,244,228,0.04)}' +
    '.kar-hw-btn.active{background:var(--kar-metal-hi,#241e2e);color:var(--kar-ink,#faf6ef);' +
      'border-color:rgba(240,198,116,0.36);box-shadow:inset 0 1px 0 rgba(255,244,228,0.08)}' +
    '.kar-hw-btn:disabled{opacity:0.48;cursor:default}' +

    /* Inline WebRTC Mic Console Strip */
    '.kar-mic-strip{display:flex;align-items:center;gap:8px}' +
    '.kar-mic-toggle{flex:1;min-width:0;display:inline-flex;align-items:center;justify-content:space-between;gap:8px;' +
      'padding:8px 11px;border-radius:8px;cursor:pointer;' +
      'background:var(--kar-metal,#1b1622);border:1px solid var(--kar-hair,rgba(255,244,228,0.12));' +
      'color:var(--kar-ink,#faf6ef);font-size:12px;font-weight:600;transition:border-color 0.14s,background 0.14s}' +
    '.kar-mic-toggle:hover{border-color:rgba(240,198,116,0.38)}' +
    '.kar-mic-toggle.on{background:rgba(225,29,72,0.16);border-color:rgba(244,63,94,0.58);color:#faf6ef}' +
    '.kar-mic-toggle.muted{background:rgba(255,244,228,0.04);border-color:rgba(255,244,228,0.16);color:var(--kar-muted,#a89eb0)}' +
    '.kar-mic-left{display:inline-flex;align-items:center;gap:7px;min-width:0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}' +
    '.kar-mic-meter{width:42px;height:4px;border-radius:999px;background:rgba(255,244,228,0.12);overflow:hidden;flex-shrink:0}' +
    '.kar-mic-meter-fill{display:block;height:100%;width:0%;border-radius:999px;background:linear-gradient(90deg,#f0c674,#f43f5e);transition:width 0.06s linear}' +
    '.kar-con-chip{display:inline-flex;align-items:center;gap:5px;padding:7px 10px;border-radius:8px;cursor:pointer;' +
      'background:transparent;border:1px solid var(--kar-hair,rgba(255,244,228,0.12));' +
      'color:var(--kar-muted,#a89eb0);font-size:11.5px;font-weight:600;white-space:nowrap;transition:all 0.14s}' +
    '.kar-con-chip:hover:not(:disabled){color:var(--kar-ink,#faf6ef);border-color:rgba(255,244,228,0.24)}' +
    '.kar-con-chip.active{background:rgba(240,198,116,0.13);border-color:rgba(240,198,116,0.44);color:var(--kar-brass,#f0c674)}' +
    '.kar-con-chip:disabled{opacity:0.42;cursor:not-allowed}' +

    /* ── RIGHT COLUMN: EDITORIAL KTV TOUCHBOOK CATALOG ── */
    '.kar-book-panel{display:flex;flex-direction:column;' +
      'background:var(--kar-surface,#14101a);border:1px solid var(--kar-hair,rgba(255,244,228,0.10));' +
      'border-radius:14px;overflow:hidden;box-shadow:0 20px 48px rgba(0,0,0,0.46)}' +
    '.kar-book-head{display:flex;align-items:center;justify-content:space-between;gap:12px;' +
      'padding:0 18px;border-bottom:1px solid var(--kar-hair,rgba(255,244,228,0.09));background:#110d17}' +
    '.kar-tabs{display:flex;align-items:stretch;gap:22px}' +
    '.kar-tab{position:relative;padding:14px 2px;border:none;background:transparent;cursor:pointer;' +
      'color:var(--kar-muted,#a89eb0);font-size:13px;font-weight:600;letter-spacing:0.01em;' +
      'transition:color 0.15s;white-space:nowrap}' +
    '.kar-tab:hover{color:var(--kar-ink,#faf6ef)}' +
    '.kar-tab.active{color:var(--kar-ink,#faf6ef)}' +
    '.kar-tab.active::after{content:"";position:absolute;left:0;right:0;bottom:0;height:2px;background:var(--kar-brass,#f0c674)}' +
    '.kar-book-count{font-family:var(--mono);font-size:10.5px;color:var(--kar-dim,#746a7d);letter-spacing:0.06em}' +

    /* Spotlight Search Bar & Clean Monochrome Artist Chips */
    '.kar-search-bar{display:flex;align-items:center;gap:10px;padding:12px 18px;' +
      'border-bottom:1px solid var(--kar-hair,rgba(255,244,228,0.07));background:#0f0b15}' +
    '.kar-search-icon{color:var(--kar-dim,#746a7d);display:flex;align-items:center}' +
    '.kar-search-input{flex:1;min-width:0;border:none;background:transparent;color:var(--kar-ink,#faf6ef);' +
      'font-size:14px;font-weight:500;outline:none;padding:4px 0}' +
    '.kar-search-input::placeholder{color:var(--kar-dim,#746a7d)}' +
    '.kar-search-submit{padding:6px 13px;border-radius:7px;cursor:pointer;' +
      'background:var(--kar-metal,#1b1622);border:1px solid var(--kar-hair-hi,rgba(255,244,228,0.16));' +
      'color:var(--kar-brass,#f0c674);font-size:12px;font-weight:600;transition:all 0.14s}' +
    '.kar-search-submit:hover{background:var(--kar-metal-hi,#241e2e);border-color:rgba(240,198,116,0.42)}' +
    '.kar-chips{display:flex;gap:6px;flex-wrap:wrap;padding:11px 18px;border-bottom:1px solid var(--kar-hair,rgba(255,244,228,0.07))}' +
    '.kar-chip{padding:5px 10px;border-radius:6px;cursor:pointer;background:transparent;' +
      'border:1px solid var(--kar-hair,rgba(255,244,228,0.09));color:var(--kar-muted,#a89eb0);' +
      'font-size:11.5px;font-weight:500;transition:all 0.14s}' +
    '.kar-chip:hover{color:var(--kar-ink,#faf6ef);border-color:rgba(255,244,228,0.22);background:rgba(255,244,228,0.03)}' +
    '.kar-chip.active{color:var(--kar-brass,#f0c674);border-color:rgba(240,198,116,0.44);background:rgba(240,198,116,0.09)}' +

    /* Clean Scannable Track List Rows (Apple Music / DAM KTV Touchbook) */
    '.kar-track-list{display:flex;flex-direction:column;max-height:460px;overflow-y:auto}' +
    '.kar-track-row{position:relative;display:flex;align-items:center;gap:12px;padding:9px 18px;cursor:pointer;' +
      'border-bottom:1px solid rgba(255,244,228,0.05);transition:background 0.13s}' +
    '.kar-track-row:last-child{border-bottom:none}' +
    '.kar-track-row:hover{background:rgba(255,244,228,0.035)}' +
    '.kar-track-row.selected{background:linear-gradient(90deg,rgba(225,29,72,0.12) 0%,rgba(240,198,116,0.04) 48%,transparent 100%)}' +
    '.kar-track-row.selected::before{content:"";position:absolute;left:0;top:6px;bottom:6px;width:3px;border-radius:0 2px 2px 0;' +
      'background:linear-gradient(180deg,#f0c674,#e11d48)}' +
    '.kar-row-art-btn{position:relative;width:44px;height:44px;border-radius:5px;flex-shrink:0;padding:0;border:1px solid rgba(255,244,228,0.12);' +
      'overflow:hidden;background:#1b1622;cursor:pointer;display:grid;place-items:center}' +
    '.kar-row-art-btn img{width:100%;height:100%;object-fit:cover;display:block}' +
    '.kar-row-art-ph{color:var(--kar-dim,#746a7d);display:grid;place-items:center;width:100%;height:100%}' +
    '.kar-row-play-ov{position:absolute;inset:0;display:grid;place-items:center;background:rgba(13,10,17,0.68);color:#faf6ef;' +
      'opacity:0;transition:opacity 0.14s}' +
    '.kar-track-row:hover .kar-row-play-ov,.kar-row-art-btn.playing .kar-row-play-ov{opacity:1}' +
    '.kar-row-art-btn.playing .kar-row-play-ov{background:rgba(225,29,72,0.78)}' +
    '.kar-row-info{min-width:0;flex:1;display:flex;flex-direction:column;gap:2px}' +
    '.kar-row-title{font-size:13.5px;font-weight:600;color:var(--kar-ink,#faf6ef);line-height:1.25;' +
      'white-space:nowrap;overflow:hidden;text-overflow:ellipsis}' +
    '.kar-track-row.selected .kar-row-title{color:#fff}' +
    '.kar-row-artist{font-size:12px;color:var(--kar-muted,#a89eb0);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}' +
    '.kar-row-meta{display:flex;align-items:center;gap:10px;flex-shrink:0;font-family:var(--mono);font-size:11px}' +
    '.kar-tag-lrc{color:var(--kar-brass,#f0c674);font-weight:700;letter-spacing:0.03em}' +
    '.kar-tag-hd{color:var(--kar-sage,#6ee7b7);font-size:10px;font-weight:700;letter-spacing:0.05em;padding:2px 5px;border-radius:4px;' +
      'background:rgba(110,231,183,0.10);border:1px solid rgba(110,231,183,0.26)}' +
    '.kar-tag-dur{color:var(--kar-dim,#746a7d);min-width:34px;text-align:right}' +
    '.kar-row-check{color:var(--kar-brass,#f0c674);display:inline-flex;align-items:center}' +
    '.kar-empty-state{padding:36px 20px;text-align:center;color:var(--kar-muted,#a89eb0);font-size:13px;line-height:1.5}' +

    /* Upload & YouTube Studio Panes inside Right Touchbook */
    '.kar-pane-pad{padding:18px;display:flex;flex-direction:column;gap:12px}' +
    '.kar-dropzone{position:relative;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:7px;' +
      'padding:24px 16px;border-radius:10px;text-align:center;cursor:pointer;' +
      'border:1px dashed rgba(240,198,116,0.36);background:rgba(255,244,228,0.02);transition:border-color 0.15s,background 0.15s}' +
    '.kar-dropzone:hover,.kar-dropzone.drag-over{border-color:var(--kar-brass,#f0c674);background:rgba(240,198,116,0.06)}' +
    '.kar-dropzone input[type=file]{position:absolute;inset:0;opacity:0;cursor:pointer;width:100%;height:100%}' +
    '.kar-field{width:100%;padding:9px 12px;border-radius:8px;border:1px solid var(--kar-hair-hi,rgba(255,244,228,0.14));' +
      'background:#0d0a11;color:var(--kar-ink,#faf6ef);font-size:13px;outline:none;transition:border-color 0.14s}' +
    '.kar-field:focus{border-color:rgba(240,198,116,0.52)}' +
    '.kar-field::placeholder{color:var(--kar-dim,#746a7d)}' +
    '.kar-lrc-area{width:100%;min-height:104px;resize:vertical;padding:10px 12px;border-radius:8px;' +
      'border:1px solid var(--kar-hair-hi,rgba(255,244,228,0.14));background:#0d0a11;color:var(--kar-ink,#faf6ef);' +
      'font-family:var(--mono);font-size:11.5px;line-height:1.5;outline:none}' +
    '.kar-lrc-area:focus{border-color:rgba(240,198,116,0.52)}' +
    '.kar-btn-brass{display:inline-flex;align-items:center;justify-content:center;gap:7px;padding:9px 15px;border-radius:8px;cursor:pointer;' +
      'background:rgba(240,198,116,0.14);border:1px solid rgba(240,198,116,0.42);color:var(--kar-brass,#f0c674);' +
      'font-size:12.5px;font-weight:700;transition:all 0.14s}' +
    '.kar-btn-brass:hover:not(:disabled){background:rgba(240,198,116,0.22);border-color:var(--kar-brass,#f0c674);color:#fff}' +
    '.kar-btn-brass:disabled{opacity:0.42;cursor:not-allowed}' +

    /* Expandable Hairline Roles Drawer below Track List */
    '.kar-roles-drawer{border-top:1px solid var(--kar-hair,rgba(255,244,228,0.09));background:#110d17}' +
    '.kar-roles-sum{list-style:none;cursor:pointer;display:flex;align-items:center;justify-content:space-between;gap:10px;' +
      'padding:12px 18px;user-select:none;transition:background 0.14s}' +
    '.kar-roles-sum::-webkit-details-marker{display:none}' +
    '.kar-roles-sum:hover{background:rgba(255,244,228,0.025)}' +
    '.kar-roles-sum-l{display:inline-flex;align-items:center;gap:8px;font-size:12.5px;font-weight:600;color:var(--kar-ink,#faf6ef)}' +
    '.kar-roles-chev{color:var(--kar-dim,#746a7d);transition:transform 0.18s}' +
    '.kar-roles-drawer[open] .kar-roles-chev{transform:rotate(180deg)}' +
    '.kar-roles-body{padding:0 18px 14px;display:flex;flex-direction:column;gap:3px;max-height:240px;overflow-y:auto}' +
    '.kar-roles-body .kar-line-row{display:flex;align-items:center;gap:10px;padding:6px 10px;border-radius:6px;font-size:12px;' +
      'border-bottom:1px solid rgba(255,244,228,0.04)}' +
    '.kar-roles-body .kar-line-row.chorus{background:rgba(240,198,116,0.07);border-bottom-color:rgba(240,198,116,0.14)}' +
    '.kar-line-tc{font-family:var(--mono);font-size:10.5px;color:var(--kar-dim,#746a7d);min-width:34px}' +
    '.kar-singer-dot-lbl{display:inline-flex;align-items:center;gap:6px;font-size:11.5px;font-weight:600;color:var(--kar-ink,#faf6ef);' +
      'min-width:96px;max-width:130px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;flex-shrink:0}' +
    '.kar-singer-dot{width:7px;height:7px;border-radius:50%;flex-shrink:0}' +
    '.kar-line-txt{flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;color:var(--kar-muted,#a89eb0)}' +
    '.kar-roles-body .kar-line-row.chorus .kar-line-txt{color:var(--kar-ink,#faf6ef)}' +
    '.kar-chal-tag{font-family:var(--mono);font-size:10px;color:var(--kar-brass,#f0c674);flex-shrink:0}' +

    /* ── CINEMA LIVE SINGING STAGE (SHIBUYA VELVET THEATER) ── */
    '.kar-stage-theater{position:relative;border-radius:16px;overflow:hidden;min-height:438px;' +
      'background:#0a070f;border:1px solid var(--kar-hair,rgba(255,244,228,0.11));' +
      'box-shadow:0 28px 68px rgba(0,0,0,0.74),inset 0 1px 0 rgba(255,244,228,0.06)}' +
    '.kar-stage-canvas{position:absolute;inset:0;width:100%;height:100%;display:block;z-index:1;pointer-events:none}' +
    '.kar-stage-content{position:relative;z-index:4;display:flex;flex-direction:column;justify-content:space-between;' +
      'min-height:438px;background:radial-gradient(ellipse at 50% 45%,rgba(10,7,15,0.16) 0%,rgba(8,6,13,0.68) 100%)}' +

    /* Minimal Integrated Stage Header + Hairline Gold Progress */
    '.kar-stage-bar{display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap;' +
      'padding:12px 18px;border-bottom:1px solid rgba(255,244,228,0.08);background:rgba(13,10,17,0.52);backdrop-filter:blur(8px)}' +
    '.kar-stage-id{display:flex;align-items:center;gap:10px;min-width:0;flex:1}' +
    '.kar-onair{display:inline-flex;align-items:center;gap:6px;font-family:var(--mono);font-size:10px;font-weight:700;' +
      'letter-spacing:0.12em;text-transform:uppercase;color:#fda4af;padding:3px 8px;border-radius:4px;' +
      'background:rgba(225,29,72,0.18);border:1px solid rgba(244,63,94,0.42);flex-shrink:0}' +
    '.kar-stage-song{font-family:var(--display);font-size:13.5px;font-weight:700;color:var(--kar-ink,#faf6ef);' +
      'white-space:nowrap;overflow:hidden;text-overflow:ellipsis}' +
    '.kar-stage-src-pill{font-family:var(--mono);font-size:10px;color:var(--kar-brass,#f0c674);opacity:0.86;flex-shrink:0}' +
    '.kar-stage-acts{display:flex;align-items:center;gap:8px;flex-shrink:0}' +
    '.kar-stage-tc{font-family:var(--mono);font-size:12px;font-weight:700;color:var(--kar-brass,#f0c674);letter-spacing:0.04em;margin-right:4px}' +
    '.kar-progress-track{position:relative;width:100%;height:5px;background:rgba(255,244,228,0.09);overflow:hidden;cursor:pointer;transition:height 0.14s ease}' +
    '.kar-progress-track:hover{height:8px}' +
    '.kar-progress-fill{height:100%;width:0%;background:linear-gradient(90deg,#e11d48 0%,#f0c674 100%);' +
      'box-shadow:0 0 12px rgba(240,198,116,0.55);transition:width 0.1s linear;pointer-events:none}' +
    '.kar-pause-banner{display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap;' +
      'width:100%;max-width:min(720px,96%);margin:0 auto;padding:8px 14px;border-radius:9px;' +
      'background:rgba(20,16,26,0.90);border:1px solid rgba(240,198,116,0.44);' +
      'box-shadow:0 10px 26px rgba(0,0,0,0.48),inset 0 1px 0 rgba(240,198,116,0.16);backdrop-filter:blur(8px)}' +
    '.kar-pause-info{display:inline-flex;align-items:center;gap:8px;font-family:var(--mono);' +
      'font-size:11.5px;font-weight:700;letter-spacing:0.04em;color:var(--kar-brass,#f0c674)}' +

    /* Frameless Corner Video PiP (Rutube / YouTube) */
    '.kar-pip-frame{position:absolute;right:16px;top:64px;width:min(204px,30vw);z-index:7;display:flex;flex-direction:column;gap:5px;isolation:isolate;transform:translateZ(0)}' +
    '.kar-pip-box{width:100%;aspect-ratio:16/9;border-radius:8px;overflow:hidden;background:#07050a;isolation:isolate;transform:translateZ(0);' +
      'border:1px solid rgba(255,244,228,0.15);box-shadow:0 14px 32px rgba(0,0,0,0.72)}' +
    '.kar-pip-box > div,.kar-pip-box iframe{width:100%;height:100%;border:0;display:block}' +
    '.kar-pip-hint{padding:5px 9px;border-radius:6px;background:rgba(13,10,17,0.88);border:1px solid rgba(240,198,116,0.34);' +
      'font-family:var(--mono);font-size:10px;line-height:1.35;color:var(--kar-brass,#f0c674);text-align:center;backdrop-filter:blur(6px)}' +

    /* Stage Core Body: Singer Cue + Apple-Music-Sing 3-Line Teleprompter + Avatar Strip */
    '.kar-stage-main{flex:1;display:flex;flex-direction:column;justify-content:space-between;padding:18px 24px 18px;gap:14px}' +
    '.kar-spot-area{display:flex;flex-direction:column;align-items:center;gap:7px;text-align:center;max-width:calc(100% - 236px);margin:0 auto}' +
    '.kar-singer-cue{display:inline-flex;align-items:center;gap:8px;padding:6px 16px;border-radius:999px;' +
      'background:rgba(13,10,17,0.72);border:1px solid rgba(255,244,228,0.16);backdrop-filter:blur(8px);' +
      'font-size:12.5px;font-weight:600;color:var(--kar-ink,#faf6ef);transition:border-color 0.2s,background 0.2s}' +
    '.kar-singer-cue.my-turn{border-color:rgba(244,63,94,0.68);background:rgba(225,29,72,0.16)}' +
    '.kar-singer-cue.chorus{border-color:rgba(240,198,116,0.64);background:rgba(240,198,116,0.12);color:var(--kar-brass,#f0c674)}' +
    '.kar-cue-tag{font-family:var(--mono);font-size:10px;font-weight:700;letter-spacing:0.06em;text-transform:uppercase;' +
      'padding:2px 7px;border-radius:4px;background:rgba(225,29,72,0.32);color:#ffe4e6}' +
    '.kar-chaos-badge{display:inline-flex;align-items:center;gap:6px;padding:4px 12px;border-radius:6px;' +
      'background:rgba(240,198,116,0.14);border:1px solid rgba(240,198,116,0.42);color:var(--kar-brass,#f0c674);' +
      'font-family:var(--mono);font-size:11.5px;font-weight:700;letter-spacing:0.03em}' +

    /* Smooth Multi-Line Apple Music Sing Teleprompter (5-6 lines visible simultaneously) */
    '.kar-prompter{position:relative;width:100%;height:clamp(240px,37vh,340px);overflow:hidden;padding:0 10px;' +
      '-webkit-mask-image:linear-gradient(to bottom,transparent 0%,#000 14%,#000 84%,transparent 100%);' +
      'mask-image:linear-gradient(to bottom,transparent 0%,#000 14%,#000 84%,transparent 100%)}' +
    '.kar-intro-bar{position:absolute;top:0;left:50%;transform:translateX(-50%);width:min(240px,56%);height:2.5px;' +
      'border-radius:999px;background:rgba(255,244,228,0.12);overflow:hidden;z-index:5;pointer-events:none}' +
    '.kar-intro-bar-fill{height:100%;width:0%;border-radius:999px;background:linear-gradient(90deg,#e11d48 0%,#f0c674 100%);' +
      'transition:width 0.08s linear}' +
    '.kar-prompter-rail{position:relative;display:flex;flex-direction:column;align-items:center;gap:10px;' +
      'width:100%;padding:32px 0 220px;transform:translate3d(0,0,0);' +
      'transition:transform 0.38s cubic-bezier(0.22,1,0.36,1);will-change:transform}' +
    '.kar-prompter-rail.no-anim{transition:none}' +
    '.kar-prompter-rail .kar-line-row{display:flex;flex-direction:column;align-items:center;gap:4px;' +
      'width:100%;max-width:min(860px,94%);text-align:center;padding:3px 10px;' +
      'opacity:0.14;transform:scale(0.95);transform-origin:center center;color:rgba(250,246,239,0.82);' +
      'transition:opacity 0.32s ease,transform 0.32s ease,color 0.25s ease}' +
    '.kar-prompter-rail .kar-line-text{font-family:var(--display);font-weight:600;line-height:1.28;letter-spacing:-0.012em}' +
    '.kar-prompter-rail .kar-line-row.is-past{opacity:0.22;transform:scale(0.96);color:rgba(250,246,239,0.72)}' +
    '.kar-prompter-rail .kar-line-row.is-past .kar-line-text{font-size:clamp(16px,2vw,22px);font-weight:600}' +
    '.kar-prompter-rail .kar-line-row.is-active{opacity:1;transform:scale(1);color:var(--kar-ink,#faf6ef);padding:6px 10px}' +
    '.kar-prompter-rail .kar-line-row.is-active .kar-line-text{font-size:clamp(23px,3.1vw,36px);font-weight:800;' +
      'line-height:1.22;letter-spacing:-0.015em;filter:drop-shadow(0 6px 22px rgba(0,0,0,0.82))}' +
    '.kar-prompter-rail .kar-line-row.is-next-1{opacity:0.78;transform:scale(0.985);color:rgba(250,246,239,0.88)}' +
    '.kar-prompter-rail .kar-line-row.is-next-1 .kar-line-text{font-size:clamp(18px,2.3vw,25px);font-weight:700}' +
    '.kar-prompter-rail .kar-line-row.is-next-1.is-soon{opacity:0.95;color:#f0c674;transform:scale(0.995)}' +
    '.kar-prompter-rail .kar-line-row.is-next-1.is-soon .kar-line-text{text-shadow:0 0 18px rgba(240,198,116,0.28)}' +
    '.kar-prompter-rail .kar-line-row.is-next-2{opacity:0.48;transform:scale(0.97);color:rgba(250,246,239,0.82)}' +
    '.kar-prompter-rail .kar-line-row.is-next-2 .kar-line-text{font-size:clamp(17px,2.1vw,22px);font-weight:600}' +
    '.kar-prompter-rail .kar-line-row.is-next-3{opacity:0.28;transform:scale(0.96);color:rgba(250,246,239,0.78)}' +
    '.kar-prompter-rail .kar-line-row.is-next-3 .kar-line-text{font-size:clamp(16px,1.9vw,20px);font-weight:600}' +
    '.kar-prompter-rail .kar-line-row.is-far{opacity:0.14;transform:scale(0.95);color:rgba(250,246,239,0.72)}' +
    '.kar-prompter-rail .kar-line-row.is-far .kar-line-text{font-size:clamp(15px,1.8vw,19px);font-weight:600}' +
    '.kar-line-tag{display:inline-flex;align-items:center;gap:6px;padding:2px 9px;border-radius:999px;' +
      'font-family:var(--mono);font-size:10px;font-weight:700;letter-spacing:0.05em;text-transform:uppercase;' +
      'background:rgba(13,10,17,0.62);border:1px solid rgba(255,244,228,0.14);color:rgba(250,246,239,0.78);' +
      'transition:border-color 0.2s,background 0.2s,color 0.2s}' +
    '.kar-line-tag.chorus{background:rgba(240,198,116,0.12);border-color:rgba(240,198,116,0.36);color:var(--kar-brass,#f0c674)}' +
    '.kar-line-tag.mine{background:rgba(225,29,72,0.18);border-color:rgba(244,63,94,0.52);color:#ffe4e6}' +
    '.kar-prompter-rail .kar-line-row.is-next-1.is-soon .kar-line-tag{border-color:rgba(240,198,116,0.56);color:#f0c674}' +
    '.kar-prompter-rail .kar-line-row.is-next-1.is-soon .kar-line-tag.mine{background:rgba(225,29,72,0.30);border-color:rgba(244,63,94,0.78);color:#ffe4e6}' +
    '.kar-line-chal{color:var(--kar-brass,#f0c674);opacity:0.92}' +
    '.kar-word{display:inline-block;margin:0 0.13em;padding:2px 0;color:inherit;' +
      'transition:transform 0.12s cubic-bezier(0.22,1,0.36,1),color 0.12s ease}' +
    '.kar-prompter-rail .kar-line-row.is-active .kar-word{color:rgba(250,246,239,0.36)}' +
    '.kar-prompter-rail .kar-line-row.is-active .kar-word.sweeping{' +
      'background-image:linear-gradient(90deg,#faf6ef 0%,#f0c674 max(0%,calc(var(--wfill,0%) - 6%)),#faf6ef var(--wfill,0%),rgba(250,246,239,0.36) calc(var(--wfill,0%) + 1.5%));' +
      '-webkit-background-clip:text;background-clip:text;color:transparent;-webkit-text-fill-color:transparent;' +
      'filter:drop-shadow(0 0 18px rgba(240,198,116,0.42));transform:translateY(-1.5px)}' +
    '.kar-prompter-rail .kar-line-row.is-active .kar-word.done{color:#faf6ef;text-shadow:0 0 22px rgba(240,198,116,0.55),0 2px 10px rgba(0,0,0,0.72)}' +
    '.kar-prompter-rail .kar-line-row.is-past .kar-word.done{color:rgba(250,246,239,0.88);text-shadow:none}' +
    '.kar-prompter-empty{height:100%;display:flex;align-items:center;justify-content:center;text-align:center;padding:24px;' +
      'font-family:var(--display);font-size:clamp(18px,2.4vw,26px);font-weight:700;color:rgba(240,198,116,0.84)}' +
    '.kar-prompter-finale{margin-top:10px;font-family:var(--display);font-size:clamp(19px,2.5vw,28px);font-weight:700;' +
      'letter-spacing:0.02em;color:var(--kar-brass,#f0c674);opacity:0.16;transition:opacity 0.35s ease,transform 0.35s ease;' +
      'transform:scale(0.95)}' +
    '.kar-prompter-finale.is-active{opacity:1;transform:scale(1);text-shadow:0 0 24px rgba(240,198,116,0.42)}' +

    /* Autoplay Unlock Overlay (only for HTML5 <audio>, never blocks Rutube/YouTube iframe) */
    '.kar-unlock-ov{position:absolute;inset:0;z-index:16;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:14px;' +
      'background:rgba(10,7,15,0.84);backdrop-filter:blur(8px);text-align:center;padding:24px}' +

    /* Centered Singer Avatar Strip */
    '.kar-singers-dock{display:flex;align-items:center;justify-content:center;gap:10px;flex-wrap:wrap;padding-top:4px}' +
    '.kar-singer-chip{display:inline-flex;align-items:center;gap:8px;padding:5px 11px 5px 6px;border-radius:999px;' +
      'background:rgba(13,10,17,0.78);border:1px solid rgba(255,244,228,0.12);transition:border-color 0.16s,background 0.16s,transform 0.16s}' +
    '.kar-singer-chip.singing{border-color:rgba(240,198,116,0.62);background:rgba(36,24,38,0.92);transform:translateY(-1px)}' +
    '.kar-av-ring{width:32px;height:32px;border-radius:50%;display:grid;place-items:center;font-size:16px;' +
      'border:1.5px solid rgba(255,244,228,0.55);' +
      'box-shadow:0 0 calc(2px + var(--vlvl,0) * 22px) var(--ring-col,#f0c674);' +
      'transform:scale(calc(1 + var(--vlvl,0) * 0.14));transition:transform 0.06s linear,box-shadow 0.06s linear}' +
    '.kar-singer-name{font-size:12px;font-weight:600;color:var(--kar-ink,#faf6ef);max-width:110px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}' +

    /* ── ONE SLIM BRUSHED-METAL STUDIO MIXER CONSOLE ── */
    '.kar-mixer{display:flex;flex-direction:column;' +
      'background:linear-gradient(180deg,#1b1622 0%,#120e18 100%);' +
      'border:1px solid var(--kar-hair,rgba(255,244,228,0.10));border-radius:12px;overflow:hidden;' +
      'box-shadow:0 16px 40px rgba(0,0,0,0.48),inset 0 1px 0 rgba(255,244,228,0.06)}' +
    '.kar-mixer-row{display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap;padding:11px 16px}' +
    '.kar-mixer-row + .kar-mixer-row{border-top:1px solid rgba(255,244,228,0.07)}' +
    '.kar-mixer-seg{display:inline-flex;gap:2px;padding:3px;border-radius:8px;background:#0b0810;border:1px solid var(--kar-hair,rgba(255,244,228,0.09))}' +
    '.kar-mixer-seg button{padding:6px 11px;border-radius:6px;border:1px solid transparent;background:transparent;' +
      'color:var(--kar-muted,#a89eb0);font-size:11.5px;font-weight:600;cursor:pointer;display:inline-flex;align-items:center;gap:5px;transition:all 0.14s}' +
    '.kar-mixer-seg button:hover{color:var(--kar-ink,#faf6ef)}' +
    '.kar-mixer-seg button.active{background:var(--kar-metal-hi,#241e2e);color:var(--kar-brass,#f0c674);border-color:rgba(240,198,116,0.36)}' +

    /* Fine Sync Nudge (-0.5 / -0.2 / 0.0 / +0.2 / +0.5) */
    '.kar-nudge-group{display:inline-flex;align-items:center;gap:3px;padding:3px 5px;border-radius:8px;' +
      'background:#0b0810;border:1px solid var(--kar-hair,rgba(255,244,228,0.09))}' +
    '.kar-nudge-lbl{font-family:var(--mono);font-size:10px;text-transform:uppercase;letter-spacing:0.08em;color:var(--kar-dim,#746a7d);padding:0 5px}' +
    '.kar-nudge-btn{padding:4px 7px;border-radius:5px;border:none;background:transparent;color:var(--kar-muted,#a89eb0);' +
      'font-family:var(--mono);font-size:11px;font-weight:700;cursor:pointer;transition:all 0.12s}' +
    '.kar-nudge-btn:hover{background:rgba(255,244,228,0.08);color:var(--kar-ink,#faf6ef)}' +
    '.kar-nudge-val{font-family:var(--mono);font-size:11.5px;font-weight:700;color:var(--kar-brass,#f0c674);min-width:46px;text-align:center;cursor:pointer;padding:3px 4px;border-radius:4px}' +
    '.kar-nudge-val:hover{background:rgba(240,198,116,0.12)}' +

    /* Brass Sliders & Analog Pitch/Drive Meter */
    '.kar-sliders{display:inline-flex;align-items:center;gap:14px;flex-wrap:wrap}' +
    '.kar-slider-wrap{display:inline-flex;align-items:center;gap:7px;font-family:var(--mono);font-size:11px;color:var(--kar-muted,#a89eb0)}' +
    '.kar-slider{width:78px;accent-color:#f0c674;cursor:pointer}' +
    '.kar-slider-val{min-width:32px;text-align:right;color:var(--kar-ink,#faf6ef);font-weight:700}' +
    '.kar-analog-meter{display:inline-flex;align-items:center;gap:9px;padding:5px 10px;border-radius:7px;' +
      'background:#0b0810;border:1px solid var(--kar-hair,rgba(255,244,228,0.08));font-family:var(--mono);font-size:11px;color:var(--kar-muted,#a89eb0)}' +
    '.kar-energy-track{width:74px;height:4px;border-radius:999px;background:rgba(255,244,228,0.10);overflow:hidden}' +
    '.kar-energy-fill{height:100%;width:0%;border-radius:999px;background:linear-gradient(90deg,#f0c674,#f43f5e);transition:width 0.08s linear}' +
    '.kar-hype-strip{display:inline-flex;align-items:center;gap:4px}' +
    '.kar-cheer-btn{width:30px;height:30px;border-radius:7px;cursor:pointer;display:grid;place-items:center;font-size:14px;' +
      'background:transparent;border:1px solid var(--kar-hair,rgba(255,244,228,0.10));transition:transform 0.1s,border-color 0.14s,background 0.14s}' +
    '.kar-cheer-btn:hover{transform:translateY(-1px);border-color:rgba(240,198,116,0.48);background:rgba(240,198,116,0.10)}' +

    /* ── VOTING & PODIUM (VELVET & CHAMPAGNE GOLD EDITORIAL) ── */
    '.kar-panel{background:linear-gradient(180deg,#16111e 0%,#100c16 100%);' +
      'border:1px solid var(--kar-hair,rgba(255,244,228,0.10));border-radius:14px;padding:22px 24px;' +
      'box-shadow:0 22px 52px rgba(0,0,0,0.52)}' +
    '.kar-vote-head{display:flex;align-items:flex-end;justify-content:space-between;gap:14px;flex-wrap:wrap;' +
      'padding-bottom:16px;border-bottom:1px solid var(--kar-hair,rgba(255,244,228,0.08))}' +
    '.kar-h1{margin:4px 0 0;font-family:var(--display);font-size:clamp(20px,2.6vw,28px);font-weight:800;color:var(--kar-ink,#faf6ef);line-height:1.18}' +
    '.kar-sub{font-size:13px;color:var(--kar-muted,#a89eb0);margin-top:4px}' +
    '.kar-star-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(230px,1fr));gap:12px;margin-top:16px}' +
    '.kar-star-card{display:flex;flex-direction:column;gap:10px;padding:15px 16px;border-radius:10px;text-align:left;' +
      'background:#120e18;border:1px solid var(--kar-hair,rgba(255,244,228,0.10));transition:border-color 0.15s,background 0.15s,transform 0.14s}' +
    '.kar-star-card.clickable{cursor:pointer}' +
    '.kar-star-card.clickable:hover{transform:translateY(-2px);border-color:rgba(240,198,116,0.46);background:#181320}' +
    '.kar-star-card.picked,.kar-star-card.winner{border-color:var(--kar-brass,#f0c674);' +
      'background:linear-gradient(180deg,rgba(240,198,116,0.11),rgba(20,16,26,0.96));' +
      'box-shadow:0 10px 28px rgba(0,0,0,0.42),inset 0 1px 0 rgba(240,198,116,0.22)}' +
    '.kar-podium{display:grid;grid-template-columns:repeat(auto-fit,minmax(180px,1fr));gap:14px;align-items:end;margin-top:18px}' +
    '.kar-pod{padding:18px 14px;border-radius:10px;text-align:center;background:#120e18;' +
      'border:1px solid var(--kar-hair,rgba(255,244,228,0.10))}' +
    '.kar-pod.r1{padding-top:26px;border-color:rgba(240,198,116,0.58);' +
      'background:linear-gradient(180deg,rgba(240,198,116,0.12) 0%,#120e18 100%);' +
      'box-shadow:0 16px 36px rgba(0,0,0,0.48)}' +
    '.kar-pod.r2{border-color:rgba(214,207,199,0.34)}' +
    '.kar-pod.r3{border-color:rgba(201,123,99,0.36)}' +
    '.kar-rank-num{font-family:var(--mono);font-size:10.5px;font-weight:700;letter-spacing:0.14em;text-transform:uppercase;color:var(--kar-dim,#746a7d)}' +
    '.kar-pod.r1 .kar-rank-num{color:var(--kar-brass,#f0c674)}' +
    '.kar-mono-stat{font-family:var(--mono);font-size:11px;color:var(--kar-muted,#a89eb0)}' +

    /* Responsive adjustments */
    '@media(max-width:940px){.kar-lobby-grid{grid-template-columns:1fr}.kar-deck-panel{position:static}}' +
    '@media(max-width:680px){' +
      '.kar-stage-theater,.kar-stage-content{min-height:380px}' +
      '.kar-prompter{height:clamp(220px,34vh,280px);padding:0 6px}' +
      '.kar-prompter-rail{gap:8px}' +
      '.kar-pip-frame{width:142px;top:56px;right:10px}' +
      '.kar-stage-main{padding:14px 14px 16px}' +
      '.kar-book-head{padding:0 12px}.kar-tabs{gap:14px}' +
      '.kar-track-row{padding:9px 12px}.kar-search-bar,.kar-chips{padding:10px 12px}' +
    '}'
  );

  // ── 2. Crisp Geometric Inline SVG Icons & Constants ──
  var ICONS = {
    mic: '<svg class="kar-svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 2a3 3 0 0 0-3 3v7a3 3 0 0 0 6 0V5a3 3 0 0 0-3-3Z"/><path d="M19 10v2a7 7 0 0 1-14 0v-2"/><line x1="12" y1="19" x2="12" y2="22"/></svg>',
    micOff: '<svg class="kar-svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><line x1="2" y1="2" x2="22" y2="22"/><path d="M18.89 13.23A7.12 7.12 0 0 0 19 12v-2"/><path d="M5 10v2a7 7 0 0 0 12 5"/><path d="M15 9.34V5a3 3 0 0 0-5.68-1.33"/><path d="M9 9v3a3 3 0 0 0 5.12 2.12"/><line x1="12" y1="19" x2="12" y2="22"/></svg>',
    play: '<svg class="kar-svg" width="14" height="14" viewBox="0 0 24 24" fill="currentColor"><polygon points="6 4 20 12 6 20 6 4"/></svg>',
    pause: '<svg class="kar-svg" width="14" height="14" viewBox="0 0 24 24" fill="currentColor"><rect x="6" y="4" width="4" height="16" rx="1"/><rect x="14" y="4" width="4" height="16" rx="1"/></svg>',
    stop: '<svg class="kar-svg" width="12" height="12" viewBox="0 0 24 24" fill="currentColor"><rect x="5" y="5" width="14" height="14" rx="2"/></svg>',
    vinyl: '<svg class="kar-svg" width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><circle cx="12" cy="12" r="10"/><circle cx="12" cy="12" r="6" opacity="0.45"/><circle cx="12" cy="12" r="2.2"/></svg>',
    search: '<svg class="kar-svg" width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg>',
    upload: '<svg class="kar-svg" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="17 8 12 3 7 8"/><line x1="12" y1="3" x2="12" y2="15"/></svg>',
    headphones: '<svg class="kar-svg" width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 18v-6a9 9 0 0 1 18 0v6"/><path d="M21 19a2 2 0 0 1-2 2h-1a2 2 0 0 1-2-2v-3a2 2 0 0 1 2-2h3zM3 19a2 2 0 0 0 2 2h1a2 2 0 0 0 2-2v-3a2 2 0 0 0-2-2H3z"/></svg>',
    sliders: '<svg class="kar-svg" width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><line x1="4" y1="21" x2="4" y2="14"/><line x1="4" y1="10" x2="4" y2="3"/><line x1="12" y1="21" x2="12" y2="12"/><line x1="12" y1="8" x2="12" y2="3"/><line x1="20" y1="21" x2="20" y2="16"/><line x1="20" y1="12" x2="20" y2="3"/><line x1="1" y1="14" x2="7" y2="14"/><line x1="9" y1="8" x2="15" y2="8"/><line x1="17" y1="16" x2="23" y2="16"/></svg>',
    shuffle: '<svg class="kar-svg" width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="16 3 21 3 21 8"/><line x1="4" y1="20" x2="21" y2="3"/><polyline points="21 16 21 21 16 21"/><line x1="15" y1="15" x2="21" y2="21"/><line x1="4" y1="4" x2="9" y2="9"/></svg>',
    repeat: '<svg class="kar-svg" width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="17 1 21 5 17 9"/><path d="M3 11V9a4 4 0 0 1 4-4h14"/><polyline points="7 23 3 19 7 15"/><path d="M21 13v2a4 4 0 0 1-4 4H3"/></svg>',
    trophy: '<svg class="kar-svg" width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M6 9H4.5a2.5 2.5 0 0 1 0-5H6"/><path d="M18 9h1.5a2.5 2.5 0 0 0 0-5H18"/><path d="M4 22h16"/><path d="M10 14.66V17c0 .55-.47.98-.97 1.21C7.85 18.75 7 20.24 7 22"/><path d="M14 14.66V17c0 .55.47.98.97 1.21C16.15 18.75 17 20.24 17 22"/><path d="M18 2H6v7a6 6 0 0 0 12 0V2Z"/></svg>',
    chevron: '<svg class="kar-svg kar-roles-chev" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="6 9 12 15 18 9"/></svg>',
    check: '<svg class="kar-svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"/></svg>',
    music: '<svg class="kar-svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M9 18V5l12-2v13"/><circle cx="6" cy="18" r="3"/><circle cx="18" cy="16" r="3"/></svg>',
    wave: '<svg class="kar-svg" width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><line x1="4" y1="10" x2="4" y2="14"/><line x1="9" y1="6" x2="9" y2="18"/><line x1="14" y1="3" x2="14" y2="21"/><line x1="19" y1="8" x2="19" y2="16"/></svg>',
    volume: '<svg class="kar-svg" width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/><path d="M15.54 8.46a5 5 0 0 1 0 7.07"/></svg>',
    link: '<svg class="kar-svg" width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71"/><path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71"/></svg>',
    star: '<svg class="kar-svg" width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/></svg>',
    starFill: '<svg class="kar-svg" width="15" height="15" viewBox="0 0 24 24" fill="currentColor"><polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/></svg>',
  };

  var ARTIST_FILTERS = [
    'Король и Шут',
    'Кино',
    'МакSим',
    'Звери',
    'Linkin Park',
    'Queen',
    'Баста',
    'YOASOBI',
  ];

  var DIST_MODES = [
    { id: 'roles', label: 'По ролям' },
    { id: 'random', label: 'Рандом' },
    { id: 'chaos', label: 'Хаос' },
  ];

  var VOCAL_MODES = [
    { id: 'plus', label: 'Оригинал', shortLabel: 'Оригинал' },
    { id: 'backing', label: 'С бэками', shortLabel: 'Бэки' },
    { id: 'minus', label: 'Минус', shortLabel: 'Минус' },
  ];

  var CHEER_EMOJIS = ['🔥', '👏', '🎤', '⭐', '👑'];
  var NOTE_NAMES = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];
  var DEFAULT_RTC_ICE_SERVERS = [
    { urls: 'stun:stun.cloudflare.com:3478' },
    { urls: 'stun:stun.sipnet.ru:3478' },
    { urls: 'stun:stun.sipnet.net:3478' },
  ];
  var RTC_ICE_SERVERS = DEFAULT_RTC_ICE_SERVERS.slice();
  var rtcIcePromise = null;

  function normalizeKaraokeIceServers(raw) {
    var list = Array.isArray(raw) ? raw : (raw && Array.isArray(raw.iceServers) ? raw.iceServers : null);
    if (!list || !list.length) return null;
    var valid = list.filter(function (s) {
      return s && (typeof s.urls === 'string' ? s.urls.length > 0 : (Array.isArray(s.urls) && s.urls.length > 0));
    });
    return valid.length ? valid : null;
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

  // Lobby local UI state
  var lobbyTab = 'search'; // 'search' | 'upload' | 'youtube'
  var searchQuery = '';
  var searchLoading = false;
  var searchAutoLoaded = false;
  var searchSeq = 0;
  var searchResults = [];
  var searchError = '';
  var previewingTrackId = '';

  // Full-track auto-resolver cache (trackId -> { status, rutubeId, rutubeDurationSec, rutubeMinusId, rutubeMinusDurationSec, youtubeId, youtubeDurationSec })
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
    prompterFocalRatio: 0.30,
    lastIntroSec: -1,
    rafId: 0,
    playStartPerfMs: 0,
    startedAtMs: 0,
    audioStarted: false,
    lastCountdownNum: -1,
    lastEnergyPostMs: 0,
    // YouTube player state
    ytPlayer: null,
    ytReady: false,
    ytVideoId: '',
    // Rutube IFrame postMessage player state
    rtReady: false,
    rtVideoId: '',
    rtPlaying: false,
    rtLastTime: 0,
    rtLastPerf: 0,
    rtAdPlaying: false,
    rtPendingSeekSec: 0,
    // Visuals & vocal telemetry
    sparks: [],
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
          dsp.ctx = new Ctx({ latencyHint: 0 });
        } catch (e0) {
          try {
            dsp.ctx = new Ctx({ latencyHint: 'interactive' });
          } catch (e1) {
            dsp.ctx = new Ctx();
          }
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
    if (stageState.rtAdPlaying) {
      hintEl.textContent = 'Реклама Rutube — старт сразу после';
      hintEl.classList.remove('hidden');
    } else if (stageState.audioStarted && !stageState.rtPlaying && stageState.rtLastTime <= 0.05) {
      hintEl.textContent = 'Нажми ▶ в плеере, если звук не стартовал сам';
      hintEl.classList.remove('hidden');
    } else {
      hintEl.classList.add('hidden');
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
      applyRutubeVolume();
      if (stageState.globalPaused) {
        stageState.suppressSyncUntilMs = Math.max(stageState.suppressSyncUntilMs, Date.now() + 900);
        var pSec = Math.max(0, stageState.pausedAtSec || 0);
        stageState.rtPendingSeekSec = 0;
        if (pSec > 0.2) sendRutubeCmd('player:setCurrentTime', { time: pSec });
        sendRutubeCmd('player:pause', {});
      } else {
        if (stageState.rtPendingSeekSec > 0.5) {
          var seekSec = stageState.rtPendingSeekSec;
          stageState.rtPendingSeekSec = 0;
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
      var tVal = Number(data.time);
      if (isFinite(tVal) && tVal >= 0) {
        stageState.rtLastTime = tVal;
        stageState.rtLastPerf = performance.now();
        if (!stageState.globalPaused) {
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
        if (rtNg && rtNg.phase === 'singing' && rtNg.track && rtNg.track.audioSource === 'rutube') {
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
      stageState.rtAdPlaying = true;
      stageState.rtPlaying = false;
      updatePipHintDom();
      var adSnap = API.getSnap();
      var adNg = adSnap && adSnap.game ? normGame(adSnap.game) : null;
      if (adNg && adNg.phase === 'singing' && !adNg.isPaused) {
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

  // ── 5. Live Microphone + Hall Reverb + Pitch/Energy Analyzer + WebRTC P2P Voice Mesh + Auto HTTPS/SSE Voice Relay ──
  var rtc = {
    sse: null,
    sseRoomId: '',
    sseConnectingRoomId: '',
    sseReady: false,
    micEnabled: false,
    micMuted: false,
    reverbOn: false,
    monitorOn: false,
    autoGateOn: false,
    autoGateOpen: true,
    autoplayBlocked: false,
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
    peers: {},
    voicePeers: {},
    remoteLevels: {},
    relaySending: false,
    relayProc: null,
    relayWorkletNode: null,
    relayWorkletUrl: '',
    relayWorkletLoadedCtx: null,
    relayStartSeq: 0,
    relaySilentGain: null,
    relayBuf: [],
    relaySeq: 0,
    relayInFlight: 0,
    relaySilentRun: 0,
    relayEvalTimer: null,
    relayMasterGain: null,
    relayPlayHeads: {},
    relayLastRxAt: {},
    micEnabledAtMs: 0,
    serverRttMs: null,
    statsTimer: null,
  };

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

  function getActiveOutgoingStream() {
    var needDsp = rtc.reverbOn || rtc.autoGateOn;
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
    if (rtc.reverbOn || rtc.autoGateOn) {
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

  function updateMicRoutingGains() {
    var ctx = dsp.ctx;
    var gateOpen = rtc.micEnabled && !rtc.micMuted && (!rtc.autoGateOn || rtc.autoGateOpen);
    if (ctx && rtc.micGateGain) {
      var now = ctx.currentTime;
      rtc.micGateGain.gain.setTargetAtTime(gateOpen ? 1.0 : 0.0, now, 0.025);
      if (rtc.micWetGain) {
        rtc.micWetGain.gain.setTargetAtTime(rtc.reverbOn ? 0.38 : 0.0, now, 0.04);
      }
      if (rtc.micMonitorGain) {
        rtc.micMonitorGain.gain.setTargetAtTime(rtc.monitorOn && gateOpen ? 0.38 : 0.0, now, 0.04);
      }
    }
    if (rtc.rawStream) {
      rtc.rawStream.getAudioTracks().forEach(function (t) {
        t.enabled = rtc.micEnabled && !rtc.micMuted;
      });
    }
  }

  function teardownLocalMicDsp() {
    stopVoiceRelaySender();
    try { if (rtc.micSource) rtc.micSource.disconnect(); } catch (e) {}
    try { if (rtc.micGateGain) rtc.micGateGain.disconnect(); } catch (e) {}
    try { if (rtc.micDryGain) rtc.micDryGain.disconnect(); } catch (e) {}
    try { if (rtc.micWetGain) rtc.micWetGain.disconnect(); } catch (e) {}
    try { if (rtc.micMonitorGain) rtc.micMonitorGain.disconnect(); } catch (e) {}
    rtc.outStream = null;
    rtc.micSource = null;
    rtc.micGateGain = null;
    rtc.micDryGain = null;
    rtc.micWetGain = null;
    rtc.micMonitorGain = null;
    rtc.micAnalyser = null;
    rtc.micTimeBuf = null;
  }

  function setupLocalMicDsp(stream) {
    teardownLocalMicDsp();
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

  // ── Clean 60ms Binary Voice Relay (AudioWorklet + ScriptProcessor(1024) Fallback, zero-drop HTTP/2 pipeline) ──
  var KAR_ULAW_WORKLET_CODE =
    'class KarUlawRelayProcessor extends AudioWorkletProcessor{' +
      'constructor(){super();this.ratio=sampleRate/16000;this.phase=0;this.buf=new Float32Array(960);this.pos=0;this.silentRun=0;}' +
      'process(inputs){' +
        'var ch=inputs&&inputs[0]&&inputs[0][0];' +
        'if(!ch||!ch.length)return true;' +
        'var len=ch.length;' +
        'while(this.phase<len){' +
          'var i0=Math.floor(this.phase);' +
          'var f=this.phase-i0;' +
          'var s0=ch[i0]||0;' +
          'var s1=ch[i0+1<len?i0+1:len-1]||s0;' +
          'this.buf[this.pos++]=s0+(s1-s0)*f;' +
          'this.phase+=this.ratio;' +
          'if(this.pos>=960){' +
            'var sumSq=0;var out=new Uint8Array(960);' +
            'for(var i=0;i<960;i++){' +
              'var v=this.buf[i];sumSq+=v*v;' +
              'var s=v<-1?-1:(v>1?1:v);' +
              'var pcm=Math.round(s*32767);var sign=0;' +
              'if(pcm<0){sign=128;pcm=-pcm;}' +
              'if(pcm>32635)pcm=32635;' +
              'pcm+=132;var exp=7;' +
              'for(var mask=16384;(pcm&mask)===0&&exp>0;mask>>=1){exp--;}' +
              'var mant=(pcm>>(exp+3))&15;' +
              'out[i]=(~(sign|(exp<<4)|mant))&255;' +
            '}' +
            'this.pos=0;' +
            'var rms=Math.sqrt(sumSq/960);' +
            'if(rms<0.0035){this.silentRun+=1;if(this.silentRun<=3){this.port.postMessage(out.buffer,[out.buffer]);}}' +
            'else{this.silentRun=0;this.port.postMessage(out.buffer,[out.buffer]);}' +
          '}' +
        '}' +
        'this.phase-=len;' +
        'return true;' +
      '}' +
    '}' +
    'registerProcessor("kar-ulaw-relay",KarUlawRelayProcessor);';

  function sendBinaryVoiceChunk(bytes, targetSr) {
    if (!rtc.relaySending || !rtc.micEnabled || rtc.micMuted || !rtc.sseReady) return;
    if (rtc.autoGateOn && !rtc.autoGateOpen) return;
    if (!bytes || !bytes.length) return;
    // Allow up to 8 multiplexed HTTP/2 chunks in flight (~480ms RTT headroom) so voice is never chopped into robot-voice!
    if (rtc.relayInFlight >= 8) return;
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
        encodeURIComponent(meId) + '&seq=' + rtc.relaySeq + '&sr=' + targetSr,
      {
        method: 'POST',
        headers: { 'content-type': 'application/octet-stream' },
        body: bytes,
      }
    ).then(releaseSlot, releaseSlot);
  }

  function stopVoiceRelaySender() {
    rtc.relayStartSeq += 1;
    rtc.relaySending = false;
    rtc.relayBuf = [];
    rtc.relayInFlight = 0;
    rtc.relaySilentRun = 0;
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
    if (!rtc.relaySending || startSeq !== rtc.relayStartSeq || !rtc.micEnabled || !rtc.micGateGain) return;
    if (!ctx || typeof ctx.createScriptProcessor !== 'function') {
      stopVoiceRelaySender();
      return;
    }
    var TARGET_SR = 16000;
    var CHUNK_SAMPLES = 960; // 60 ms @ 16 kHz = 960 B raw binary (smooth, zero robot-voice)
    var srcRate = ctx.sampleRate || 48000;
    var ratio = srcRate / TARGET_SR;
    var phase = 0;

    try {
      var proc = ctx.createScriptProcessor(1024, 1, 1);
      var silent = ctx.createGain();
      silent.gain.value = 0.0;
      rtc.micGateGain.connect(proc);
      proc.connect(silent);
      silent.connect(ctx.destination);
      rtc.relayProc = proc;
      rtc.relaySilentGain = silent;
      rtc.relayBuf = [];
      rtc.relaySilentRun = 0;

      proc.onaudioprocess = function (ev) {
        if (!rtc.relaySending || !rtc.micEnabled || rtc.micMuted || !rtc.sseReady) return;
        if (rtc.autoGateOn && !rtc.autoGateOpen) return;
        var input = ev.inputBuffer.getChannelData(0);
        var inLen = input.length;
        while (phase < inLen) {
          var idx0 = Math.floor(phase);
          var frac = phase - idx0;
          var s0 = input[idx0] || 0;
          var s1 = input[Math.min(idx0 + 1, inLen - 1)] || s0;
          rtc.relayBuf.push(s0 + (s1 - s0) * frac);
          phase += ratio;
        }
        phase -= inLen;

        if (rtc.relayBuf.length > CHUNK_SAMPLES * 2) {
          rtc.relayBuf.splice(0, rtc.relayBuf.length - CHUNK_SAMPLES);
        }

        while (rtc.relayBuf.length >= CHUNK_SAMPLES) {
          var frame = rtc.relayBuf.splice(0, CHUNK_SAMPLES);
          if (rtc.relayInFlight >= 8) break;
          var sumSq = 0;
          var encoded = new Uint8Array(CHUNK_SAMPLES);
          for (var i = 0; i < CHUNK_SAMPLES; i++) {
            var v = frame[i] || 0;
            sumSq += v * v;
            encoded[i] = encodeUlawSample(v);
          }
          var rms = Math.sqrt(sumSq / CHUNK_SAMPLES);
          if (rms < 0.0035) {
            rtc.relaySilentRun += 1;
            if (rtc.relaySilentRun > 3) continue;
          } else {
            rtc.relaySilentRun = 0;
          }
          sendBinaryVoiceChunk(encoded, TARGET_SR);
        }
      };
      refreshVoiceUiBadges();
    } catch (e) {
      stopVoiceRelaySender();
    }
  }

  function startVoiceRelaySender() {
    if (rtc.relaySending || !rtc.micEnabled || !rtc.micGateGain) return;
    var ctx = getAudioCtx();
    if (!ctx) return;
    if (ctx.state === 'suspended') ctx.resume().catch(function () {});

    rtc.relayStartSeq += 1;
    var mySeq = rtc.relayStartSeq;
    rtc.relaySending = true;
    rtc.relayBuf = [];
    rtc.relayInFlight = 0;
    rtc.relaySilentRun = 0;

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
      if (!rtc.relaySending || mySeq !== rtc.relayStartSeq || !rtc.micEnabled || !rtc.micGateGain) return;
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
          var ab = ev && ev.data;
          if (ab) sendBinaryVoiceChunk(new Uint8Array(ab), 16000);
        };
        rtc.micGateGain.connect(node);
        node.connect(silent);
        silent.connect(ctx.destination);
        rtc.relayWorkletNode = node;
        rtc.relaySilentGain = silent;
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

  function handleIncomingVoiceChunk(msg) {
    if (!msg || !msg.fromPeerId || !msg.data) return;
    var meId = API.me().playerId;
    var fromId = String(msg.fromPeerId);
    if (!fromId || fromId === meId) return;

    // If direct WebRTC P2P is already connected, actively playing, and unmuted for this peer, skip relay to prevent echo
    var peerEntry = rtc.peers[fromId];
    if (
      peerEntry &&
      peerEntry.p2pConnected &&
      peerEntry.hasRemoteTrack &&
      peerEntry.audioEl &&
      !peerEntry.audioEl.paused &&
      !rtc.autoplayBlocked
    ) {
      return;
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

    try {
      // Discard out-of-order stale chunks so network jitter never scrambles speech
      var seqNum = typeof msg.seq === 'number' && isFinite(msg.seq) ? msg.seq : 0;
      if (!rtc.relayLastSeq) rtc.relayLastSeq = {};
      var prevSeq = rtc.relayLastSeq[fromId] || 0;
      if (seqNum > 0 && prevSeq > 0 && seqNum <= prevSeq && prevSeq - seqNum < 40) {
        return;
      }
      if (seqNum > 0) rtc.relayLastSeq[fromId] = seqNum;

      var bytes = base64ToUint8(String(msg.data));
      if (!bytes.length) return;
      var sr = Math.max(8000, Math.min(48000, Number(msg.sampleRate) || 16000));
      var buf = ctx.createBuffer(1, bytes.length, sr);
      var ch = buf.getChannelData(0);
      var sumSq = 0;
      var fade = Math.min(32, Math.floor(bytes.length / 8));
      for (var i = 0; i < bytes.length; i++) {
        var s = ULAW_DECODE_TABLE[bytes[i]] || 0;
        if (i < fade) s *= (i / fade);
        else if (i >= bytes.length - fade) s *= ((bytes.length - 1 - i) / fade);
        ch[i] = s;
        sumSq += s * s;
      }

      var rms = Math.sqrt(sumSq / bytes.length);
      rtc.remoteLevels[fromId] = (rtc.remoteLevels[fromId] || 0) * 0.5 + Math.min(1, rms * 6.5) * 0.5;
      rtc.relayLastRxAt[fromId] = Date.now();

      if (!rtc.relayMasterGain) {
        rtc.relayMasterGain = ctx.createGain();
        rtc.relayMasterGain.gain.value = stageState.voicesVolume;
        rtc.relayMasterGain.connect(ctx.destination);
      }

      var src = ctx.createBufferSource();
      src.buffer = buf;
      src.connect(rtc.relayMasterGain);

      var now = ctx.currentTime;
      var head = rtc.relayPlayHeads[fromId] || 0;
      // 55ms smooth jitter cushion eliminates choppy robot-voice under 100-250ms network jitter
      if (head < now + 0.008 || head > now + 0.30) {
        head = now + 0.055;
      }
      src.start(head);
      rtc.relayPlayHeads[fromId] = head + buf.duration;
    } catch (e) {}
  }

  function evaluateVoiceRelayNeed() {
    if (rtc.relayEvalTimer) {
      clearTimeout(rtc.relayEvalTimer);
      rtc.relayEvalTimer = null;
    }
    var meId = API.me().playerId;
    var otherIds = Object.keys(rtc.voicePeers).filter(function (pid) { return pid && pid !== meId; });
    if (!rtc.micEnabled || rtc.micMuted || !rtc.sseReady || otherIds.length === 0) {
      if (rtc.relaySending) {
        stopVoiceRelaySender();
        refreshVoiceUiBadges();
      }
      return;
    }

    var allP2pReady = true;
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
    if (anyFailed || elapsed >= 1800) {
      startVoiceRelaySender();
      refreshVoiceUiBadges();
    } else {
      rtc.relayEvalTimer = setTimeout(evaluateVoiceRelayNeed, Math.max(300, 1900 - elapsed));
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

    var targetParams = 'minptime=10;ptime=20;maxptime=20;stereo=0;sprop-stereo=0;maxaveragebitrate=64000;useinbandfec=1;usedtx=0';
    var overrideKeys = {
      minptime: 1,
      ptime: 1,
      maxptime: 1,
      stereo: 1,
      'sprop-stereo': 1,
      maxaveragebitrate: 1,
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
      lines[ptimeIdx] = 'a=ptime:20';
    } else {
      var insertAt = fmtpIdx !== -1 ? fmtpIdx + 1 : rtpmapIdx + 1;
      lines.splice(insertAt, 0, 'a=ptime:20');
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

  function applyLowLatencyReceiverHints(pc, rttMs) {
    if (!pc || typeof pc.getReceivers !== 'function') return;
    // Adaptive anti-robot jitter cushion: 25ms on LAN/fast P2P, 45ms on normal internet, 65ms on high-RTT/Wi-Fi
    var targetMs = (typeof rttMs === 'number' && isFinite(rttMs))
      ? (rttMs <= 45 ? 25 : (rttMs <= 120 ? 45 : 65))
      : 45;
    var recs = pc.getReceivers();
    for (var i = 0; i < recs.length; i++) {
      var rec = recs[i];
      if (!rec) continue;
      if (rec.track && rec.track.kind && rec.track.kind !== 'audio') continue;
      if ('playoutDelayHint' in rec) {
        try { rec.playoutDelayHint = targetMs / 1000; } catch (e) {}
      }
      if ('jitterBufferTarget' in rec) {
        try { rec.jitterBufferTarget = targetMs; } catch (e) {}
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
          params.encodings[j].maxBitrate = 64000;
        }
        sender.setParameters(params).catch(function () {});
      } catch (e) {}
    }
  }

  function pollRtcLowLatencyStats() {
    var pids = Object.keys(rtc.peers);
    if (!pids.length) return;
    pids.forEach(function (pid) {
      var entry = rtc.peers[pid];
      if (!entry || !entry.pc) return;
      applyLowLatencyReceiverHints(entry.pc, entry.rttMs);
      if (entry.p2pConnected && typeof entry.pc.getStats === 'function') {
        entry.pc.getStats().then(function (stats) {
          if (!stats || rtc.peers[pid] !== entry) return;
          var foundRtt = null;
          stats.forEach(function (report) {
            if (
              report &&
              report.type === 'candidate-pair' &&
              report.state === 'succeeded' &&
              typeof report.currentRoundTripTime === 'number' &&
              isFinite(report.currentRoundTripTime)
            ) {
              var ms = Math.max(1, Math.round(report.currentRoundTripTime * 1000));
              if (report.nominated || foundRtt === null || ms < foundRtt) {
                foundRtt = ms;
              }
            }
          });
          if (foundRtt !== null && entry.rttMs !== foundRtt) {
            entry.rttMs = foundRtt;
            refreshVoiceUiBadges();
          }
        }).catch(function () {});
      }
    });
  }

  function ensureRtcStatsMaintenance() {
    if (rtc.statsTimer) return;
    rtc.statsTimer = setInterval(pollRtcLowLatencyStats, 2500);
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
    if (entry.pc) applyLowLatencyReceiverHints(entry.pc);
    entry.remoteStream = remoteStream;
    var primaryTrack = track || (remoteStream.getAudioTracks && remoteStream.getAudioTracks()[0]) || null;
    entry.hasRemoteTrack = Boolean(primaryTrack && primaryTrack.readyState === 'live' && !primaryTrack.muted);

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
        tryPlayRemote();
        evaluateVoiceRelayNeed();
      };
      primaryTrack.onmute = function () {
        entry.hasRemoteTrack = false;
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
    applyLowLatencyReceiverHints(entry.pc);
    var recs = entry.pc.getReceivers();
    for (var i = 0; i < recs.length; i++) {
      var tr = recs[i] && recs[i].track;
      if (tr && tr.kind === 'audio' && tr.readyState === 'live') {
        var existingTracks = entry.remoteStream ? entry.remoteStream.getAudioTracks() : [];
        if (existingTracks.indexOf(tr) === -1) {
          bindRemoteAudioStream(entry, new window.MediaStream([tr]), tr);
        } else if (entry.audioEl && entry.audioEl.paused) {
          entry.audioEl.play().catch(function () {
            rtc.autoplayBlocked = true;
            refreshVoiceUiBadges();
          });
        }
      }
    }
  }

  function ensurePeerConnection(peerId, isIncomingOffer) {
    var meId = API.me().playerId;
    if (!peerId || peerId === meId) return null;
    if (rtc.peers[peerId]) return rtc.peers[peerId];
    if (typeof window.RTCPeerConnection !== 'function') return null;

    var pc;
    try {
      pc = new window.RTCPeerConnection({
        iceServers: RTC_ICE_SERVERS,
        iceCandidatePoolSize: 4,
        bundlePolicy: 'max-bundle',
      });
    } catch (e) {
      pc = new window.RTCPeerConnection({ iceServers: RTC_ICE_SERVERS });
    }
    var entry = {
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
        applyLowLatencyReceiverHints(pc);
        applyLowLatencySenderParams(pc);
        setTimeout(pollRtcLowLatencyStats, 400);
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
    if (!roomId || !meId || typeof window.EventSource !== 'function') return;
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
        '&avatar=' + encodeURIComponent(curMe.avatar || me.avatar || '🎤') +
        '&color=' + encodeURIComponent(curMe.color || me.color || '#e11d48');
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
    var audioConstraints = {
      echoCancellation: true,
      noiseSuppression: true,
      autoGainControl: true,
      latency: 0,
    };
    var fallbackConstraints = {
      echoCancellation: true,
      noiseSuppression: true,
      autoGainControl: true,
    };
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

  function computeVoiceStatusText() {
    var meId = API.me().playerId;
    var otherIds = Object.keys(rtc.voicePeers).filter(function (pid) { return pid && pid !== meId; });
    if (!otherIds.length) return 'Один в комнате';
    var p2pCount = 0;
    var maxP2pRtt = null;
    for (var i = 0; i < otherIds.length; i++) {
      var p = rtc.peers[otherIds[i]];
      if (p && p.p2pConnected) {
        p2pCount += 1;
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
    if (p2pCount === otherIds.length) {
      return maxP2pRtt !== null ? ('P2P · ' + maxP2pRtt + ' мс') : ('P2P · ' + otherIds.length + ' в голосе');
    }
    if (rtc.relaySending || relayRxActive) {
      return rtc.serverRttMs !== null ? ('Релей · ' + rtc.serverRttMs + ' мс') : ('Релей · ' + otherIds.length + ' в голосе');
    }
    if (p2pCount > 0) {
      return maxP2pRtt !== null ? ('P2P ' + p2pCount + '/' + otherIds.length + ' · ' + maxP2pRtt + ' мс') : ('P2P ' + p2pCount + '/' + otherIds.length);
    }
    return 'Подключение · ' + otherIds.length;
  }

  function refreshVoiceUiBadges() {
    document.querySelectorAll('[data-kar-mic-toggle]').forEach(function (btn) {
      btn.classList.toggle('on', rtc.micEnabled && !rtc.micMuted);
      btn.classList.toggle('muted', rtc.micEnabled && rtc.micMuted);
      var lbl = btn.querySelector('[data-kar-mic-lbl]');
      if (lbl) {
        lbl.textContent = !rtc.micEnabled
          ? 'Включить микрофон'
          : (rtc.micMuted ? 'Микрофон на паузе' : (rtc.relaySending ? 'В эфире (Релей)' : 'В эфире (WebRTC)'));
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
      btn.classList.toggle('active', rtc.reverbOn);
    });
    document.querySelectorAll('[data-kar-monitor-btn]').forEach(function (btn) {
      btn.classList.toggle('active', rtc.monitorOn);
    });
    document.querySelectorAll('[data-kar-gate-btn]').forEach(function (btn) {
      btn.classList.toggle('active', rtc.autoGateOn);
      btn.textContent = rtc.autoGateOn ? 'Авто-гейт: ВКЛ' : 'Авто-гейт';
    });
    var statusText = computeVoiceStatusText();
    document.querySelectorAll('[data-kar-voice-status]').forEach(function (el) {
      el.textContent = statusText;
    });
    document.querySelectorAll('[data-kar-unlock-voice]').forEach(function (btn) {
      btn.style.display = rtc.autoplayBlocked ? 'inline-flex' : 'none';
    });
  }

  window.addEventListener('beforeunload', function () {
    stopVoiceRelaySender();
    if (clockCalibTimer) { clearInterval(clockCalibTimer); clockCalibTimer = null; }
    if (rtc.statsTimer) { clearInterval(rtc.statsTimer); rtc.statsTimer = null; }
    if (rtc.relayWorkletUrl) {
      try { URL.revokeObjectURL(rtc.relayWorkletUrl); } catch (e) {}
      rtc.relayWorkletUrl = '';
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

  function syncVinylSpinDom() {
    var wrap = document.getElementById('karVinylWrap');
    if (!wrap) return;
    var deckTid = wrap.getAttribute('data-deck-tid') || '';
    var isSpinning = Boolean(deckTid && previewingTrackId === deckTid);
    wrap.classList.toggle('spinning', isSpinning);
    var playIco = wrap.querySelector('[data-deck-play-ico]');
    if (playIco) playIco.innerHTML = isSpinning ? ICONS.stop : ICONS.play;
  }

  function toggleLobbyTrackPreview(track) {
    var srcRaw = track && (track.previewUrl || track.audioUrl);
    if (!track || !srcRaw) return;
    if (previewingTrackId === track.id) {
      stopTrackAudio();
      updateSearchResultsDom();
      syncVinylSpinDom();
      return;
    }
    var src = resolveProxiedAudioUrl(srcRaw);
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
      updateSearchResultsDom();
      syncVinylSpinDom();
    });
    updateSearchResultsDom();
    syncVinylSpinDom();
  }

  // ── 9. 60 FPS Shibuya Velvet Lounge Visualizer Canvas (Warm Brass & Ruby Analog VU) ──
  function spawnStageSparks(emoji, count) {
    for (var i = 0; i < (count || 10); i++) {
      stageState.sparks.push({
        x: 0.16 + Math.random() * 0.68,
        y: 0.90,
        vx: (Math.random() - 0.5) * 0.36,
        vy: -(0.50 + Math.random() * 0.65),
        life: 1.0,
        size: 16 + Math.random() * 12,
        emoji: emoji || '🔥',
      });
    }
  }

  function hexToRgba(hex, alpha) {
    var clean = String(hex || '').replace('#', '');
    if (clean.length === 3) clean = clean[0] + clean[0] + clean[1] + clean[1] + clean[2] + clean[2];
    if (clean.length !== 6) return 'rgba(240,198,116,' + alpha + ')';
    var r = parseInt(clean.slice(0, 2), 16) || 240;
    var g = parseInt(clean.slice(2, 4), 16) || 198;
    var b = parseInt(clean.slice(4, 6), 16) || 116;
    return 'rgba(' + r + ',' + g + ',' + b + ',' + alpha + ')';
  }

  function drawStageVisualizer(canvas, nowMs, singerColor, isChorus) {
    if (!canvas) return;
    var rect = canvas.getBoundingClientRect();
    var w = Math.max(320, Math.floor(rect.width || 640));
    var h = Math.max(240, Math.floor(rect.height || 420));
    if (canvas.width !== w || canvas.height !== h) {
      canvas.width = w;
      canvas.height = h;
    }
    var ctx = canvas.getContext('2d');
    if (!ctx) return;

    var t = nowMs * 0.001;
    var bass = 0.14;
    var bins = null;
    if (dsp.musicAnalyser && dsp.freqBins && stageState.playing && dsp.audioEl && !dsp.audioEl.paused) {
      dsp.musicAnalyser.getByteFrequencyData(dsp.freqBins);
      bins = dsp.freqBins;
      var bSum = 0;
      for (var bi = 0; bi < 8; bi++) bSum += bins[bi];
      bass = (bSum / (8 * 255));
    } else if (stageState.playing && (stageState.rtPlaying || stageState.ytReady || !stageState.rtVideoId)) {
      bass = 0.18 + 0.12 * Math.abs(Math.sin(t * 3.6)) + 0.06 * Math.sin(t * 7.8);
    }
    stageState.beatEnergy = stageState.beatEnergy * 0.78 + bass * 0.22;

    // 1) Deep Obsidian Velvet Backdrop with Subtle Stage Wash
    var bgGrad = ctx.createRadialGradient(w * 0.5, h * 0.36, 20, w * 0.5, h * 0.5, Math.max(w, h) * 0.85);
    bgGrad.addColorStop(0, isChorus ? 'rgba(66,22,38,0.92)' : 'rgba(30,20,38,0.94)');
    bgGrad.addColorStop(0.55, 'rgba(14,10,20,0.98)');
    bgGrad.addColorStop(1, '#08060d');
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, w, h);

    // 2) Soft Incandescent Velvet-Ruby & Champagne-Brass Lounge Spotlights
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    var spots = isChorus
      ? ['rgba(240,198,116,0.13)', 'rgba(225,29,72,0.13)']
      : [singerColor ? hexToRgba(singerColor, 0.10) : 'rgba(225,29,72,0.10)', 'rgba(240,198,116,0.09)'];

    for (var s = 0; s < 2; s++) {
      var originX = w * (s === 0 ? 0.24 : 0.76);
      var sweep = Math.sin(t * (0.45 + s * 0.18) + s * 2.3) * 0.38;
      var targetX = originX + Math.sin(sweep) * w * 0.42;
      var coneW = 110 + stageState.beatEnergy * 80;
      var coneGrad = ctx.createLinearGradient(originX, 0, targetX, h);
      coneGrad.addColorStop(0, spots[s]);
      coneGrad.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = coneGrad;
      ctx.beginPath();
      ctx.moveTo(originX - 14, -10);
      ctx.lineTo(originX + 14, -10);
      ctx.lineTo(targetX + coneW, h + 10);
      ctx.lineTo(targetX - coneW, h + 10);
      ctx.closePath();
      ctx.fill();
    }

    // 3) Subtle Warm Champagne-Gold Analog VU Spectrum along Floor
    var barCount = 56;
    var barGap = 4;
    var barW = Math.max(2, (w - 48 - barCount * barGap) / barCount);
    var startX = (w - (barCount * (barW + barGap))) * 0.5;
    for (var b = 0; b < barCount; b++) {
      var mirrorIdx = Math.abs(b - barCount / 2);
      var normIdx = mirrorIdx / (barCount / 2);
      var val;
      if (bins) {
        var binPos = Math.min(bins.length - 1, Math.floor(normIdx * 40));
        val = bins[binPos] / 255;
      } else if (stageState.playing && (!stageState.rtVideoId || stageState.rtPlaying)) {
        val = Math.max(0.05, (0.28 + 0.36 * Math.abs(Math.sin(t * 4.4 + b * 0.32))) * (1 - normIdx * 0.55));
      } else {
        val = 0.04 + 0.03 * Math.sin(t * 1.8 + b * 0.35);
      }
      var bh = Math.max(3, val * h * 0.24);
      var bx = startX + b * (barW + barGap);
      var by = h - bh;
      var bGrad = ctx.createLinearGradient(bx, h, bx, by);
      bGrad.addColorStop(0, 'rgba(225,29,72,0.34)');
      bGrad.addColorStop(0.58, 'rgba(240,198,116,0.32)');
      bGrad.addColorStop(1, isChorus ? 'rgba(250,246,239,0.58)' : 'rgba(240,198,116,0.55)');
      ctx.fillStyle = bGrad;
      ctx.fillRect(bx, by, barW, bh);
    }

    // 4) Soft Champagne Dust Bokeh
    for (var p = 0; p < 12; p++) {
      var px = ((p * 113.7 + t * (9 + (p % 4) * 4)) % (w + 40)) - 20;
      var py = ((p * 67.3 - t * (7 + (p % 3) * 4)) % (h + 40) + (h + 40)) % (h + 40) - 20;
      var rad = 1.6 + (p % 3) * 1.2 + stageState.beatEnergy * 1.6;
      ctx.fillStyle = p % 3 === 0 ? 'rgba(225,29,72,0.24)' : 'rgba(240,198,116,0.24)';
      ctx.beginPath();
      ctx.arc(px, py, rad, 0, Math.PI * 2);
      ctx.fill();
    }

    // 5) Subtle Live Voice Halo Ripple
    if (rtc.localLevel > 0.06) {
      var auraR = 54 + rtc.localLevel * 110;
      ctx.strokeStyle = 'rgba(240,198,116,' + (rtc.localLevel * 0.32).toFixed(2) + ')';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(w * 0.5, h * 0.48, auraR, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.restore();

    // 6) Animated Audience Cheer Sparks
    if (stageState.sparks.length) {
      ctx.save();
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      var nextSparks = [];
      for (var si = 0; si < stageState.sparks.length; si++) {
        var sp = stageState.sparks[si];
        sp.x += sp.vx * 0.016;
        sp.y += sp.vy * 0.016;
        sp.vy += 0.30 * 0.016;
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

  // ── 10. LOBBY RENDERER (Asymmetric Sticky Vinyl Deck + Editorial KTV Touchbook) ──
  function sourceDisplayLabel(tr, ng) {
    if (!tr) return '';
    if (tr.audioSource === 'rutube') return 'Полный трек (Rutube)';
    if (tr.audioSource === 'youtube') return 'Полный трек (YouTube)';
    if (tr.audioSource === 'uploaded') return 'Свой аудиофайл';
    if (tr.audioSource === 'preview') return '30с превью';
    return 'Акапелла';
  }

  function buildDeckHtml(snap, ng, isHost) {
    var tr = ng.track;
    var hasTrack = Boolean(tr && (tr.lines.length > 0 || tr.audioUrl || tr.youtubeId || tr.youtubeMinusId || tr.rutubeId || tr.rutubeMinusId));
    var meta = getTrackMediaMeta(tr);
    var isSpinning = Boolean(tr && previewingTrackId === tr.id);
    var canDeckPreview = Boolean(tr && (tr.previewUrl || (tr.audioUrl && tr.audioSource !== 'rutube' && tr.audioSource !== 'youtube')));

    var displayDur = tr
      ? (tr.audioSource === 'rutube'
          ? (meta.rutubeDurationSec || ng.effectiveDurationSec || tr.durationSec)
          : (tr.audioSource === 'youtube'
              ? (meta.youtubeDurationSec || ng.effectiveDurationSec || tr.durationSec)
              : (tr.audioSource === 'preview' ? (ng.effectiveDurationSec || 30) : (ng.effectiveDurationSec || tr.durationSec))))
      : 0;

    var metaParts = [];
    if (tr) {
      metaParts.push(fmtSec(displayDur));
      if (tr.lines.length) metaParts.push(tr.lines.length + ' строк');
      metaParts.push(sourceDisplayLabel(tr, ng));
    }

    var resolveHtml = '';
    if (tr) {
      if (meta.resolveStatus === 'loading') {
        resolveHtml = '<div class="kar-resolve-line"><span class="kar-pulse-dot"></span><span>Ищем полный трек…</span></div>';
      } else if (tr.audioSource === 'rutube' && meta.rutubeMinusId) {
        resolveHtml = '<div class="kar-resolve-line"><span class="kar-pulse-dot ready"></span><span>Полный трек ' + fmtSec(displayDur) + ' · Минус готов</span></div>';
      } else if (tr.audioSource === 'rutube') {
        resolveHtml = '<div class="kar-resolve-line"><span class="kar-pulse-dot ready"></span><span>Полный трек ' + fmtSec(displayDur) + ' · Rutube</span></div>';
      } else if (tr.audioSource === 'youtube') {
        resolveHtml = '<div class="kar-resolve-line"><span class="kar-pulse-dot ready"></span><span>Полный трек ' + fmtSec(displayDur) + ' · YouTube</span></div>';
      } else if (tr.audioSource === 'uploaded') {
        resolveHtml = '<div class="kar-resolve-line"><span class="kar-pulse-dot ready"></span><span>Студийный Vocal Remover готов</span></div>';
      } else if (meta.rutubeId || meta.youtubeId) {
        resolveHtml = '<div class="kar-resolve-line dim"><span class="kar-pulse-dot ready"></span><span>Доступен полный трек (' + (meta.rutubeId ? 'Rutube' : 'YouTube') + ')</span></div>';
      } else if (meta.resolveStatus === 'none') {
        resolveHtml = '<div class="kar-resolve-line dim"><span>30с превью · доступен свой MP3/YouTube</span></div>';
      }
    }

    var sourceStripHtml = '';
    if (tr && tr.audioSource !== 'uploaded') {
      var rtAvail = Boolean(meta.rutubeId || meta.rutubeMinusId);
      var ytAvail = Boolean(meta.youtubeId || meta.youtubeMinusId);
      var pvAvail = Boolean(tr.previewUrl);
      sourceStripHtml =
        '<div class="kar-src-strip" id="karSourceStrip">' +
          '<button type="button" class="kar-src-btn' + (tr.audioSource === 'rutube' ? ' active' : '') + '" data-kar-src="rutube"' + ((isHost && rtAvail) ? '' : ' disabled') + ' title="' + (rtAvail ? 'Полный трек через Rutube' : 'Полный трек Rutube не найден') + '">Rutube · Полный</button>' +
          '<button type="button" class="kar-src-btn' + (tr.audioSource === 'youtube' ? ' active' : '') + '" data-kar-src="youtube"' + ((isHost && ytAvail) ? '' : ' disabled') + ' title="' + (ytAvail ? 'Полный трек через YouTube' : 'YouTube-версия не найдена') + '">YouTube</button>' +
          '<button type="button" class="kar-src-btn' + (tr.audioSource === 'preview' ? ' active' : '') + '" data-kar-src="preview"' + ((isHost && pvAvail) ? '' : ' disabled') + ' title="' + (pvAvail ? '30-секундное превью с Vocal Remover' : 'Превью недоступно') + '">30с Превью</button>' +
        '</div>';
    } else if (tr && tr.audioSource === 'uploaded') {
      sourceStripHtml =
        '<div class="kar-src-strip" style="grid-template-columns:1fr">' +
          '<button type="button" class="kar-src-btn active" disabled>Свой аудиофайл · Real-Time Vocal Remover</button>' +
        '</div>';
    }

    var hasStudioMinus = Boolean(
      tr && (
        (tr.audioSource === 'rutube' && meta.rutubeMinusId) ||
        (tr.audioSource === 'youtube' && meta.youtubeMinusId)
      )
    );

    return '<div class="kar-deck-top">' +
      /* Vinyl Turntable Display */
      '<div class="kar-vinyl-stage">' +
        '<div class="kar-vinyl-wrap' + (hasTrack ? ' loaded' : '') + (isSpinning ? ' spinning' : '') + '" id="karVinylWrap" data-deck-tid="' + API.esc(tr ? tr.id : '') + '" title="' + (canDeckPreview ? 'Нажми, чтобы послушать превью' : 'Виниловая дека') + '">' +
          '<div class="kar-vinyl-disc"><div class="kar-vinyl-disc-rotor"><span class="kar-vinyl-spindle"></span></div></div>' +
          '<div class="kar-sleeve">' +
            (tr && tr.artworkUrl
              ? '<img src="' + API.esc(tr.artworkUrl) + '" alt="">'
              : '<div class="kar-sleeve-ph">' + ICONS.vinyl + '<span>VIP DECK</span></div>') +
            (canDeckPreview
              ? '<span class="kar-sleeve-play" data-deck-play-ico="1">' + (isSpinning ? ICONS.stop : ICONS.play) + '</span>'
              : '') +
          '</div>' +
        '</div>' +
      '</div>' +

      /* Track Identity & Metadata */
      '<div class="kar-deck-id">' +
        '<div class="kar-kicker">' + (hasTrack ? ('Раунд ' + ng.roundNumber + ' · На пульте') : ('Раунд ' + ng.roundNumber + ' · Каталог KTV')) + '</div>' +
        '<h1 class="kar-deck-title">' + API.esc(tr ? tr.title : 'Выберите трек справа') + '</h1>' +
        '<div class="kar-deck-artist">' + API.esc(tr ? tr.artist : 'Полный трек и субтитры подключатся автоматически') + '</div>' +
        (metaParts.length ? '<div class="kar-deck-meta">' + API.esc(metaParts.join(' · ')) + '</div>' : '') +
        resolveHtml +
      '</div>' +

      /* 1-Click Source Switcher */
      sourceStripHtml +

      /* Primary Sculpted Velvet-Ruby CTA */
      (isHost
        ? '<button type="button" class="kar-stage-cta" id="karStartStageBtn"' + (hasTrack ? '' : ' disabled') + '>' + ICONS.mic + '<span>Выйти на сцену</span></button>'
        : '<div class="kar-wait-note"><span class="kar-pulse-dot"></span><span>Ожидаем запуск сцены от хоста</span></div>') +
    '</div>' +

    /* Studio Console Controls (Hairline Separated, Zero Nested Cards) */
    '<div class="kar-con-sec">' +
      '<div class="kar-con-head">' +
        '<span class="kar-con-lbl">Режим</span>' +
        '<span class="kar-mono-stat" style="font-size:10px">' + ((snap.players && snap.players.length) || 0) + ' в комнате</span>' +
      '</div>' +
      '<div class="kar-hw-seg" id="karDistSeg">' +
        DIST_MODES.map(function (m) {
          return '<button type="button" class="kar-hw-btn' + (ng.distributionMode === m.id ? ' active' : '') + '" data-kar-dist="' + m.id + '"' + (isHost ? '' : ' disabled') + '>' + m.label + '</button>';
        }).join('') +
      '</div>' +
    '</div>' +

    '<div class="kar-con-sec">' +
      '<div class="kar-con-head">' +
        '<span class="kar-con-lbl">Дорожка</span>' +
        (hasStudioMinus
          ? '<span class="kar-studio-tag">Студийный</span>'
          : (tr && (tr.audioSource === 'uploaded' || tr.audioSource === 'preview') ? '<span class="kar-mono-stat" style="font-size:10px">DSP Vocal Remover</span>' : '')) +
      '</div>' +
      '<div class="kar-hw-seg" id="karVocalSeg">' +
        VOCAL_MODES.map(function (m) {
          return '<button type="button" class="kar-hw-btn' + (ng.vocalMode === m.id ? ' active' : '') + '" data-kar-vocal="' + m.id + '"' + (isHost ? '' : ' disabled') + '>' + m.label + '</button>';
        }).join('') +
      '</div>' +
    '</div>' +

    '<div class="kar-con-sec">' +
      '<div class="kar-con-head">' +
        '<span class="kar-con-lbl">Микрофон (WebRTC)</span>' +
        '<span class="kar-mono-stat" data-kar-voice-status="1" style="font-size:10px">' + API.esc(computeVoiceStatusText()) + '</span>' +
      '</div>' +
      '<div class="kar-mic-strip">' +
        '<button type="button" class="kar-mic-toggle' + (rtc.micEnabled && !rtc.micMuted ? ' on' : (rtc.micEnabled ? ' muted' : '')) + '" data-kar-mic-toggle="1">' +
          '<span class="kar-mic-left">' +
            '<span data-kar-mic-ico="1">' + ((rtc.micEnabled && rtc.micMuted) ? ICONS.micOff : ICONS.mic) + '</span>' +
            '<span data-kar-mic-lbl="1">' + (!rtc.micEnabled ? 'Включить микрофон' : (rtc.micMuted ? 'Микрофон на паузе' : (rtc.relaySending ? 'В эфире (Релей)' : 'В эфире (WebRTC)'))) + '</span>' +
          '</span>' +
          '<span class="kar-mic-meter"><span class="kar-mic-meter-fill" data-kar-mic-fill="1"></span></span>' +
        '</button>' +
        '<button type="button" class="kar-con-chip' + (rtc.reverbOn ? ' active' : '') + '" data-kar-reverb-btn="1" title="Концертный Hall Reverb">' + ICONS.wave + '<span>Эхо</span></button>' +
      '</div>' +
      '<button type="button" class="kar-con-chip active" data-kar-unlock-voice="1" style="display:' + (rtc.autoplayBlocked ? 'inline-flex' : 'none') + ';margin-top:6px;width:100%;justify-content:center">' + ICONS.volume + '<span>Включить звук друзей</span></button>' +
    '</div>';
  }

  function buildTrackRowHtml(tr, selectedId) {
    var isSel = selectedId === tr.id;
    var isPrev = previewingTrackId === tr.id;
    var cached = resolvedFullByTrackId[tr.id] || null;
    var hasPrevAudio = Boolean(tr.previewUrl || tr.audioUrl);
    var hasFull = Boolean(tr.rutubeId || tr.youtubeId || (cached && (cached.rutubeId || cached.youtubeId)));
    var hasMinus = Boolean(tr.rutubeMinusId || (cached && cached.rutubeMinusId));
    var lrcTag = tr.lyricsCount > 0
      ? '<span class="kar-tag-lrc">LRC ' + tr.lyricsCount + '</span>'
      : '<span class="kar-tag-dur" style="min-width:auto">без LRC</span>';

    return '<div class="kar-track-row' + (isSel ? ' selected' : '') + '" data-kar-row="' + API.esc(tr.id) + '">' +
      '<button type="button" class="kar-row-art-btn' + (isPrev ? ' playing' : '') + '" data-kar-preview="' + API.esc(tr.id) + '"' + (hasPrevAudio ? '' : ' disabled') + ' title="' + (hasPrevAudio ? (isPrev ? 'Остановить превью' : 'Слушать превью') : 'Превью недоступно') + '">' +
        (tr.artworkUrl
          ? '<img src="' + API.esc(tr.artworkUrl) + '" alt="" loading="lazy">'
          : '<span class="kar-row-art-ph">' + ICONS.music + '</span>') +
        (hasPrevAudio ? '<span class="kar-row-play-ov">' + (isPrev ? ICONS.stop : ICONS.play) + '</span>' : '') +
      '</button>' +
      '<div class="kar-row-info">' +
        '<div class="kar-row-title" title="' + API.esc(tr.title) + '">' + API.esc(tr.title) + '</div>' +
        '<div class="kar-row-artist" title="' + API.esc(tr.artist) + '">' + API.esc(tr.artist) + '</div>' +
      '</div>' +
      '<div class="kar-row-meta">' +
        (hasMinus ? '<span class="kar-tag-hd">МИНУС</span>' : (hasFull ? '<span class="kar-tag-hd">FULL</span>' : '')) +
        lrcTag +
        '<span class="kar-tag-dur">' + fmtSec(tr.durationSec) + '</span>' +
        (isSel ? '<span class="kar-row-check">' + ICONS.check + '</span>' : '') +
      '</div>' +
    '</div>';
  }

  function buildAssignedLinesPreviewHtml(snap, ng) {
    var tr = ng.track;
    if (!tr || !tr.lines || !tr.lines.length) {
      return '<div class="kar-empty-state" style="padding:16px">Выберите песню выше, чтобы увидеть распределение строк и припевов.</div>';
    }
    return tr.lines.map(function (ln) {
      var isChorus = ln.isChorus || ln.singerId === 'ALL';
      var pl = !isChorus ? findPlayer(snap, ln.singerId) : null;
      var dotCol = isChorus ? '#f0c674' : (pl ? pl.color : '#a89eb0');
      var whoName = isChorus ? 'Все хором' : (pl ? pl.name : 'Соло');
      var chTag = ln.challenge ? '<span class="kar-chal-tag">' + API.esc(ln.challenge) + '</span>' : '';

      return '<div class="kar-line-row' + (isChorus ? ' chorus' : '') + '">' +
        '<span class="kar-line-tc">' + fmtSec(ln.startSec) + '</span>' +
        '<span class="kar-singer-dot-lbl">' +
          '<span class="kar-singer-dot" style="background:' + API.esc(dotCol) + '"></span>' +
          '<span>' + API.esc(whoName) + '</span>' +
        '</span>' +
        '<span class="kar-line-txt">' + API.esc(ln.text) + '</span>' +
        chTag +
      '</div>';
    }).join('');
  }

  function bindDeckEvents(deckEl, snap, ng, isHost) {
    if (!deckEl) return;
    bindCommonVoiceButtons(deckEl);

    var startBtn = deckEl.querySelector('#karStartStageBtn');
    if (startBtn) {
      startBtn.addEventListener('click', function () {
        stopTrackAudio();
        API.sfx.reveal();
        API.act('start_singing', {});
      });
    }

    var vinylWrap = deckEl.querySelector('#karVinylWrap');
    if (vinylWrap && ng.track) {
      vinylWrap.addEventListener('click', function () {
        if (ng.track.previewUrl || (ng.track.audioUrl && ng.track.audioSource !== 'rutube' && ng.track.audioSource !== 'youtube')) {
          toggleLobbyTrackPreview(ng.track);
        }
      });
    }

    // 1-Click Audio Source Switcher
    deckEl.querySelectorAll('[data-kar-src]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        if (!isHost || !ng.track) return;
        var targetSrc = btn.getAttribute('data-kar-src');
        var meta = getTrackMediaMeta(ng.track);
        if (targetSrc === ng.track.audioSource) return;
        API.sfx.click();
        if (targetSrc === 'rutube' && (meta.rutubeId || meta.rutubeMinusId)) {
          var rtDur = meta.rutubeDurationSec || meta.rutubeMinusDurationSec || ng.track.durationSec || 180;
          API.act('set_audio_source', {
            audioSource: 'rutube',
            rutubeId: meta.rutubeId || undefined,
            rutubeMinusId: meta.rutubeMinusId || undefined,
            youtubeId: meta.youtubeId || undefined,
            youtubeMinusId: meta.youtubeMinusId || undefined,
            durationSec: rtDur,
            lyricsOffsetSec: 0,
          });
        } else if (targetSrc === 'youtube' && (meta.youtubeId || meta.youtubeMinusId)) {
          var ytDur = meta.youtubeDurationSec || ng.track.durationSec || 180;
          API.act('set_audio_source', {
            audioSource: 'youtube',
            youtubeId: meta.youtubeId || undefined,
            youtubeMinusId: meta.youtubeMinusId || undefined,
            rutubeId: meta.rutubeId || undefined,
            rutubeMinusId: meta.rutubeMinusId || undefined,
            durationSec: ytDur,
            lyricsOffsetSec: 0,
          });
        } else if (targetSrc === 'preview' && ng.track.previewUrl) {
          API.act('set_audio_source', {
            audioSource: 'preview',
            rutubeId: meta.rutubeId || undefined,
            rutubeMinusId: meta.rutubeMinusId || undefined,
            youtubeId: meta.youtubeId || undefined,
            youtubeMinusId: meta.youtubeMinusId || undefined,
          });
        }
      });
    });

    // Mode selectors
    deckEl.querySelectorAll('[data-kar-dist]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        if (!isHost) return;
        API.sfx.click();
        API.act('set_config', { distributionMode: btn.getAttribute('data-kar-dist') });
      });
    });
    deckEl.querySelectorAll('[data-kar-vocal]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var vm = btn.getAttribute('data-kar-vocal') || 'plus';
        applyVocalModeDsp(vm, false);
        API.sfx.click();
        if (isHost) API.act('set_config', { vocalMode: vm });
      });
    });
  }

  function refreshLobbyDeckFromSnap() {
    var deckEl = document.getElementById('karDeckPanel');
    if (!deckEl) return;
    var snap = API.getSnap();
    if (!snap || !snap.game || snap.game.phase !== 'lobby') return;
    var ng = normGame(snap.game);
    var isHost = snap.hostId === API.me().playerId;
    deckEl.innerHTML = buildDeckHtml(snap, ng, isHost);
    bindDeckEvents(deckEl, snap, ng, isHost);
  }

  function updateSearchResultsDom() {
    var box = document.getElementById('karSearchResultsBox');
    if (!box) return;
    var snap = API.getSnap();
    var ng = snap && snap.game ? normGame(snap.game) : normGame({});
    var isHost = Boolean(snap && snap.hostId === API.me().playerId);
    var selId = ng.track ? ng.track.id : '';

    var countEl = document.getElementById('karBookCount');
    if (countEl) {
      countEl.textContent = searchLoading ? 'ПОИСК…' : (searchResults.length ? (searchResults.length + ' ТРЕКОВ') : '');
    }

    if (searchLoading) {
      box.innerHTML = '<div class="kar-empty-state">Ищем композиции и синхронные LRC-субтитры…</div>';
      return;
    }
    var list = searchResults.length ? searchResults : [];
    if (!list.length) {
      box.innerHTML = '<div class="kar-empty-state">' +
        API.esc(searchError || 'Выберите исполнителя выше или введите название песни.') +
      '</div>';
      return;
    }

    box.innerHTML = '<div class="kar-track-list">' +
      list.map(function (tr) { return buildTrackRowHtml(tr, selId); }).join('') +
    '</div>';

    box.querySelectorAll('[data-kar-preview]').forEach(function (btn) {
      btn.addEventListener('click', function (e) {
        e.stopPropagation();
        var tid = btn.getAttribute('data-kar-preview');
        var chosen = null;
        for (var i = 0; i < list.length; i++) {
          if (list[i].id === tid) { chosen = list[i]; break; }
        }
        if (chosen) toggleLobbyTrackPreview(chosen);
      });
    });

    box.querySelectorAll('[data-kar-row]').forEach(function (row) {
      row.addEventListener('click', function () {
        var tid = row.getAttribute('data-kar-row');
        var chosen = null;
        for (var i = 0; i < list.length; i++) {
          if (list[i].id === tid) { chosen = list[i]; break; }
        }
        if (!chosen) return;
        if (!isHost) {
          if (chosen.previewUrl || chosen.audioUrl) {
            toggleLobbyTrackPreview(chosen);
          } else {
            API.toast('Трек для сцены выбирает хост комнаты.');
          }
          return;
        }
        stopTrackAudio();
        API.sfx.pop();
        var selPromise = API.act('select_track', buildSelectTrackPayload(chosen, 0)).catch(function () {});
        resolveFullTrackForHost(chosen, selPromise);
      });
    });
  }

  function updateUploadStatusDom() {
    var stEl = document.getElementById('karUploadStatus');
    if (stEl) stEl.textContent = uploadStatus || 'Перетащите .mp3 / .wav (до 15 МБ) — полный трек с живым Mid-Side Vocal Remover';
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
      ytBtn.textContent = customLyricsLoading ? 'Ищем…' : 'Субтитры LRCLIB';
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
        API.toast(rtc.reverbOn ? 'Концертное эхо (Hall Reverb) включено' : 'Концертное эхо выключено');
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
        API.toast(rtc.monitorOn ? 'Мониторинг голоса включён (лучше в наушниках)' : 'Мониторинг выключен');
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
        API.toast(rtc.autoGateOn ? 'Авто-гейт: микрофон открыт на ваших строках и припевах' : 'Открытый микрофон: эфир активен постоянно');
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
  }

  function renderLobby(root, snap, ng, isHost) {
    var lineCount = (ng.track && ng.track.lines && ng.track.lines.length) || 0;

    root.innerHTML =
      '<div class="kar-wrap">' +
        '<div class="kar-lobby-grid">' +
          /* LEFT COLUMN: Sticky VIP Vinyl Deck Console */
          '<aside class="kar-deck-panel" id="karDeckPanel">' +
            buildDeckHtml(snap, ng, isHost) +
          '</aside>' +

          /* RIGHT COLUMN: Editorial KTV Touchbook Catalog */
          '<section class="kar-book-panel">' +
            '<div class="kar-book-head">' +
              '<div class="kar-tabs">' +
                '<button type="button" class="kar-tab' + (lobbyTab === 'search' ? ' active' : '') + '" data-kar-tab="search">Поиск треков</button>' +
                '<button type="button" class="kar-tab' + (lobbyTab === 'upload' ? ' active' : '') + '" data-kar-tab="upload">Свой MP3/WAV</button>' +
                '<button type="button" class="kar-tab' + (lobbyTab === 'youtube' ? ' active' : '') + '" data-kar-tab="youtube">YouTube</button>' +
              '</div>' +
              '<span class="kar-book-count" id="karBookCount"></span>' +
            '</div>' +

            /* TAB 1: Search & Scannable Track List */
            '<div id="karPaneSearch" class="' + (lobbyTab === 'search' ? '' : 'hidden') + '">' +
              '<form class="kar-search-bar" id="karSearchForm">' +
                '<span class="kar-search-icon">' + ICONS.search + '</span>' +
                '<input class="kar-search-input" id="karSearchInput" placeholder="Поиск исполнителя или названия песни…" value="' + API.esc(searchQuery) + '" maxlength="90" autocomplete="off">' +
                '<button type="submit" class="kar-search-submit">Найти</button>' +
              '</form>' +
              '<div class="kar-chips">' +
                ARTIST_FILTERS.map(function (artist) {
                  var active = searchQuery.toLowerCase() === artist.toLowerCase();
                  return '<button type="button" class="kar-chip' + (active ? ' active' : '') + '" data-kar-chip="' + API.esc(artist) + '">' + API.esc(artist) + '</button>';
                }).join('') +
              '</div>' +
              '<div id="karSearchResultsBox"></div>' +
            '</div>' +

            /* TAB 2: Upload MP3/WAV */
            '<div id="karPaneUpload" class="kar-pane-pad ' + (lobbyTab === 'upload' ? '' : 'hidden') + '">' +
              '<div class="kar-dropzone" id="karDropzone">' +
                '<input type="file" id="karFileInput" accept="audio/*,.mp3,.wav,.m4a,.ogg,.webm">' +
                '<span style="color:var(--kar-brass,#f0c674)">' + ICONS.upload + '</span>' +
                '<div style="font-weight:600;font-size:13.5px;color:var(--kar-ink,#faf6ef)">Загрузите .mp3 или .wav файл</div>' +
                '<div id="karUploadStatus" style="font-size:12px;color:var(--kar-muted,#a89eb0)">' + API.esc(uploadStatus || 'Перетащите файл сюда или нажмите — работает живой Mid-Side Vocal Remover') + '</div>' +
              '</div>' +
              '<div class="p-grid-2">' +
                '<input class="kar-field" id="karUpArtist" placeholder="Исполнитель" value="' + API.esc(uploadedArtist) + '" maxlength="70">' +
                '<input class="kar-field" id="karUpTitle" placeholder="Название песни" value="' + API.esc(uploadedTitle) + '" maxlength="80">' +
              '</div>' +
              '<div class="p-between">' +
                '<span class="kar-con-lbl">Субтитры (.lrc или обычный текст)</span>' +
                '<button type="button" class="kar-con-chip" id="karFetchLrcBtn">Подтянуть субтитры LRCLIB</button>' +
              '</div>' +
              '<textarea class="kar-lrc-area" id="karCustomLrcInput" placeholder="[00:12.00] Первая строка песни…&#10;[00:16.50] Вторая строка песни…">' + API.esc(customLyricsDraft) + '</textarea>' +
              '<div class="p-between">' +
                '<span class="kar-mono-stat">Оригинал / Бэки / Минус переключаются в реальном времени</span>' +
                '<button type="button" class="kar-btn-brass" id="karUseUploadBtn"' + (isHost && uploadedAudioUrl && !uploadBusy ? '' : ' disabled') + '>Поставить на пульт</button>' +
              '</div>' +
            '</div>' +

            /* TAB 3: Custom YouTube + LRCLIB */
            '<div id="karPaneYoutube" class="kar-pane-pad ' + (lobbyTab === 'youtube' ? '' : 'hidden') + '">' +
              '<div class="p-grid-2">' +
                '<input class="kar-field" id="karYtUrlInput" placeholder="Ссылка YouTube (youtu.be/... или watch?v=...)" value="' + API.esc(ytUrlDraft) + '" maxlength="200">' +
                '<div style="display:flex;gap:8px">' +
                  '<input class="kar-field" id="karYtQueryInput" placeholder="Песня для субтитров LRCLIB" value="' + API.esc((ytArtistDraft && ytTitleDraft) ? (ytArtistDraft + ' — ' + ytTitleDraft) : ytTitleDraft) + '" maxlength="100">' +
                  '<button type="button" class="kar-con-chip" id="karYtFetchLrcBtn">Субтитры LRCLIB</button>' +
                '</div>' +
              '</div>' +
              '<textarea class="kar-lrc-area" id="karYtLrcInput" placeholder="Синхронные .lrc субтитры из LRCLIB или обычный текст…">' + API.esc(customLyricsDraft) + '</textarea>' +
              '<div class="p-between">' +
                '<div class="kar-nudge-group">' +
                  '<span class="kar-nudge-lbl">Синхрон</span>' +
                  '<button type="button" class="kar-nudge-btn" id="karYtOffMinus">-0.5</button>' +
                  '<span class="kar-nudge-val" id="karYtOffVal">' + fmtOffset(ytOffsetDraft) + '</span>' +
                  '<button type="button" class="kar-nudge-btn" id="karYtOffPlus">+0.5</button>' +
                '</div>' +
                '<button type="button" class="kar-btn-brass" id="karUseYtBtn"' + (isHost ? '' : ' disabled') + '>' + ICONS.link + '<span>Привязать YouTube</span></button>' +
              '</div>' +
            '</div>' +

            /* Compact Expandable Hairline Roles Drawer */
            '<details class="kar-roles-drawer" id="karRolesDrawer">' +
              '<summary class="kar-roles-sum">' +
                '<span class="kar-roles-sum-l">' +
                  ICONS.sliders +
                  '<span>Распределение строк</span>' +
                  '<span class="kar-mono-stat" id="karRolesCount">' + (lineCount ? ('· ' + lineCount + ' строк') : '') + '</span>' +
                '</span>' +
                '<span style="display:inline-flex;align-items:center;gap:10px">' +
                  (isHost
                    ? '<button type="button" class="kar-con-chip" id="karShuffleRolesBtn" style="padding:4px 9px;font-size:11px">' + ICONS.shuffle + '<span>Перетасовать</span></button>'
                    : '') +
                  ICONS.chevron +
                '</span>' +
              '</summary>' +
              '<div class="kar-roles-body" id="karLobbyLinesPreview">' +
                buildAssignedLinesPreviewHtml(snap, ng) +
              '</div>' +
            '</details>' +
          '</section>' +
        '</div>' +
      '</div>';

    bindLobbyEvents(root, snap, ng, isHost);
    updateSearchResultsDom();
    if (!searchAutoLoaded && !searchResults.length) {
      searchAutoLoaded = true;
      runTrackSearch('Король и Шут');
    }
  }

  function patchLobbyInPlace(root, snap, ng, isHost) {
    var deckEl = root.querySelector('#karDeckPanel');
    if (deckEl) {
      deckEl.innerHTML = buildDeckHtml(snap, ng, isHost);
      bindDeckEvents(deckEl, snap, ng, isHost);
    }
    var linesEl = root.querySelector('#karLobbyLinesPreview');
    if (linesEl) linesEl.innerHTML = buildAssignedLinesPreviewHtml(snap, ng);
    var cntEl = root.querySelector('#karRolesCount');
    var lineCount = (ng.track && ng.track.lines && ng.track.lines.length) || 0;
    if (cntEl) cntEl.textContent = lineCount ? ('· ' + lineCount + ' строк') : '';
    updateSearchResultsDom();
  }

  function bindLobbyEvents(root, snap, ng, isHost) {
    bindDeckEvents(root.querySelector('#karDeckPanel'), snap, ng, isHost);

    // Editorial underline tabs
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

    // Search form & monochrome artist quick-filters
    var sForm = root.querySelector('#karSearchForm');
    var sInp = root.querySelector('#karSearchInput');
    if (sInp) {
      sInp.addEventListener('input', function () { searchQuery = sInp.value; });
    }
    if (sForm && sInp) {
      sForm.addEventListener('submit', function (e) {
        e.preventDefault();
        API.sfx.click();
        root.querySelectorAll('[data-kar-chip]').forEach(function (c) {
          c.classList.toggle('active', (c.getAttribute('data-kar-chip') || '').toLowerCase() === sInp.value.trim().toLowerCase());
        });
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
      if (offValEl) offValEl.textContent = fmtOffset(ytOffsetDraft);
    });
    if (offP) offP.addEventListener('click', function () {
      ytOffsetDraft = Number((ytOffsetDraft + 0.5).toFixed(1));
      if (offValEl) offValEl.textContent = fmtOffset(ytOffsetDraft);
    });

    var useYtBtn = root.querySelector('#karUseYtBtn');
    if (useYtBtn) {
      useYtBtn.addEventListener('click', function () {
        if (!isHost) return;
        var yid = extractYoutubeId(ytUrlInp ? ytUrlInp.value : ytUrlDraft);
        if (!yid) {
          API.sfx.buzz();
          API.toast('Вставьте корректную ссылку на YouTube (youtube.com/watch?v=... или youtu.be/...).');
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

    // Shuffle button inside summary without toggling drawer
    var shufBtn = root.querySelector('#karShuffleRolesBtn');
    if (shufBtn) {
      shufBtn.addEventListener('click', function (e) {
        e.preventDefault();
        e.stopPropagation();
        if (!isHost) return;
        if (API.sfx.diceRattle) API.sfx.diceRattle();
        else API.sfx.pop();
        API.act('reroll_assignments', {});
      });
    }
  }

  // ── 11. CINEMA LIVE SINGING STAGE (Rutube + YouTube + WebAudio DSP + Exact Word Sweep) ──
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
    if (stopMedia) {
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
    var pauseBtn = document.getElementById('karPauseBtn');
    if (pauseBtn) {
      pauseBtn.classList.toggle('active', Boolean(ng && ng.isPaused));
      pauseBtn.innerHTML = (ng && ng.isPaused)
        ? (ICONS.play + '<span>Продолжить</span>')
        : (ICONS.pause + '<span>Пауза</span>');
    }
    var banner = document.getElementById('karPauseBanner');
    if (banner) {
      if (ng && ng.isPaused) {
        var who = ng.pausedByName || 'Игрок';
        var label = ng.pausedReason === 'ad'
          ? ('Реклама Rutube · ' + who)
          : (ng.pausedReason === 'buffering'
            ? ('Ждём буферизацию · ' + who)
            : ('На паузе · ' + who));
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
    stageState.globalPaused = Boolean(ng.isPaused);
    stageState.pausedAtSec = Math.max(0, Number(ng.pausedAtTrackSec || 0));
    if (ng.playStartedAtMs) stageState.startedAtMs = ng.playStartedAtMs;
    stageState.suppressSyncUntilMs = Date.now() + 900;
    updatePauseUiDom(ng);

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
      if (tr && tr.audioSource === 'rutube' && stageState.rtReady) {
        sendRutubeCmd('player:pause', {});
      }
      if (tr && tr.audioSource === 'youtube' && stageState.ytPlayer && stageState.ytReady) {
        try { stageState.ytPlayer.pauseVideo(); } catch (e) {}
      }
      var tcEl = document.getElementById('karStageTc');
      if (tcEl) tcEl.textContent = fmtSec(frozenSec) + ' / ' + fmtSec(stageState.durationSec);
      var barFill = document.getElementById('karStageBarFill');
      if (barFill) {
        var pct = Math.max(0, Math.min(100, (frozenSec / Math.max(1, stageState.durationSec)) * 100));
        barFill.style.width = pct.toFixed(2) + '%';
      }
      return;
    }

    var serverNow = Date.now() + serverClockOffsetMs;
    var targetSec = stageState.startedAtMs ? Math.max(0, (serverNow - stageState.startedAtMs) / 1000) : 0;
    if (targetSec > stageState.durationSec - 0.5) targetSec = Math.max(0, stageState.durationSec - 0.5);
    stageState.currentT = targetSec;
    stageState.playStartPerfMs = performance.now() - targetSec * 1000;

    if (!stageState.audioStarted && stageState.startedAtMs && stageState.startedAtMs - serverNow > 60) {
      return;
    }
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
    return players.map(function (p) {
      return '<div class="kar-singer-chip" data-kar-singer="' + API.esc(p.playerId) + '">' +
        '<span class="kar-av-ring" data-kar-ring="' + API.esc(p.playerId) + '" style="background:' + API.esc(p.color) + ';--ring-col:' + API.esc(p.color) + '">' +
          API.esc(p.avatar) +
        '</span>' +
        '<span class="kar-singer-name">' + API.esc(p.name) + '</span>' +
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
    var srcPill = document.getElementById('karStageSrcPill');
    if (srcPill) {
      srcPill.textContent = (stageState.vocalMode === 'minus' && meta.youtubeMinusId)
        ? 'YouTube · Студийный минус'
        : (stageState.vocalMode === 'backing' ? 'YouTube · С бэками' : 'YouTube · Полный трек');
    }
    if (stageState.ytPlayer && stageState.ytReady && desiredYt && desiredYt !== stageState.ytVideoId) {
      var resumeSec = Math.max(0, stageState.currentT || 0);
      stageState.ytVideoId = desiredYt;
      try {
        stageState.ytPlayer.loadVideoById({ videoId: desiredYt, startSeconds: resumeSec });
        stageState.ytPlayer.setVolume(Math.round(computeEffectiveIframeVolume(Boolean(meta.youtubeMinusId)) * 100));
      } catch (e) {}
      if (showToast) {
        API.toast(stageState.vocalMode === 'minus'
          ? ('YouTube минус · переход с ' + fmtSec(resumeSec))
          : ('Оригинал YouTube · переход с ' + fmtSec(resumeSec)));
      }
      return;
    }
    setTrackMasterVolume(stageState.trackVolume);
    if (showToast) {
      API.toast(stageState.vocalMode === 'backing' ? 'С бэками · YouTube приглушён до 55%' : 'Дорожка: ' + (stageState.vocalMode === 'minus' ? 'Минус' : 'Оригинал'));
    }
  }

  function syncStageRutubeVocalMode(ng, showToast) {
    var tr = ng && ng.track;
    if (!tr || tr.audioSource !== 'rutube') return;
    var meta = getTrackMediaMeta(tr);
    var desiredVid = pickActiveRutubeVideoId(tr, stageState.vocalMode);
    var ifr = document.getElementById('karRutubeIframe');
    var srcPill = document.getElementById('karStageSrcPill');
    if (srcPill) {
      srcPill.textContent = (stageState.vocalMode === 'minus' && meta.rutubeMinusId)
        ? 'Rutube · Студийный минус'
        : (stageState.vocalMode === 'backing' ? 'Rutube · С бэками' : 'Rutube · Полный трек');
    }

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
      if (showToast) {
        API.toast(stageState.vocalMode === 'minus'
          ? ('Студийный минус · переход с ' + fmtSec(resumeSec))
          : ('Оригинальная дорожка · переход с ' + fmtSec(resumeSec)));
      }
      return;
    }

    applyRutubeVolume(Boolean(meta.rutubeMinusId));
    if (showToast) {
      if (stageState.vocalMode === 'backing') {
        API.toast('С бэками · трек приглушён до 55%');
      } else if (stageState.vocalMode === 'minus' && !meta.rutubeMinusId) {
        API.toast('Отдельного минуса нет · оригинал приглушён');
      } else {
        API.toast('Оригинальная дорожка · 100%');
      }
    }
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
      stageState.rtPendingSeekSec = seekPos > 0.5 ? seekPos : 0;
      if (stageState.rtReady && stageState.rtVideoId === vid) {
        applyRutubeVolume();
        if (seekPos > 0.5) {
          sendRutubeCmd('player:setCurrentTime', { time: seekPos });
          stageState.rtPendingSeekSec = 0;
        } else {
          sendRutubeCmd('player:setCurrentTime', { time: 0 });
        }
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
      loadYoutubeApi(function () {
        var host = document.getElementById('karYtStageHost');
        if (!host || !window.YT || !window.YT.Player) return;
        var metaYt = getTrackMediaMeta(tr);
        var ytVol = Math.round(computeEffectiveIframeVolume(Boolean(metaYt.youtubeMinusId)) * 100);
        if (stageState.ytPlayer && stageState.ytVideoId === activeYtId && stageState.ytReady) {
          try {
            stageState.suppressSyncUntilMs = Math.max(stageState.suppressSyncUntilMs, Date.now() + 900);
            stageState.ytPlayer.seekTo(seekPos, true);
            stageState.ytPlayer.setVolume(ytVol);
            if (stageState.globalPaused) stageState.ytPlayer.pauseVideo();
            else stageState.ytPlayer.playVideo();
          } catch (e) {}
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
                stageState.suppressSyncUntilMs = Math.max(stageState.suppressSyncUntilMs, Date.now() + 900);
                ev.target.setVolume(ytVol);
                if (stageState.globalPaused) {
                  if (stageState.pausedAtSec > 0.2) ev.target.seekTo(stageState.pausedAtSec, true);
                  ev.target.pauseVideo();
                } else {
                  if (seekPos > 0.5) ev.target.seekTo(seekPos, true);
                  ev.target.playVideo();
                }
              } catch (e) {}
            },
            onStateChange: function (ev) {
              var ytSt = ev && typeof ev.data === 'number' ? ev.data : -99;
              if (ytSt !== 3 && stageState.ytBufTimer) {
                clearTimeout(stageState.ytBufTimer);
                stageState.ytBufTimer = null;
              }
              var curSnap = API.getSnap();
              var curNg = curSnap && curSnap.game ? normGame(curSnap.game) : null;
              if (!curNg || curNg.phase !== 'singing' || !curNg.track || curNg.track.audioSource !== 'youtube') return;

              if (ytSt === 3) {
                if (stageState.ytBufTimer) clearTimeout(stageState.ytBufTimer);
                stageState.ytBufTimer = setTimeout(function () {
                  stageState.ytBufTimer = null;
                  var s2 = API.getSnap();
                  var ng2 = s2 && s2.game ? normGame(s2.game) : null;
                  if (!ng2 || ng2.phase !== 'singing' || ng2.isPaused) return;
                  var curState = -1;
                  try { curState = stageState.ytPlayer && stageState.ytPlayer.getPlayerState ? stageState.ytPlayer.getPlayerState() : -1; } catch (e) {}
                  if (curState === 3) {
                    API.act('pause_track', {
                      positionSec: Number(currentPlaybackSec().toFixed(2)),
                      reason: 'buffering',
                    });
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

              if (ytSt === 2) {
                if (Date.now() >= stageState.suppressSyncUntilMs && stageState.audioStarted && !curNg.isPaused) {
                  API.act('pause_track', {
                    positionSec: Number(currentPlaybackSec().toFixed(2)),
                    reason: 'user',
                  });
                }
              }
            },
          },
        });
      });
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
    stageState.activeLineRenderKey = '';
    stageState.activeLineIdx = -1;
    stageState.lastIntroSec = -1;
    stageState.prompterFocusIdx = -1;
    cachedWordRanges = [];
    cachedActiveWordSpans = null;
    stageState.energySamples = 0;
    stageState.energySum = 0;
    stageState.energyScore = 0;
    stageState.startedAtMs = ng.playStartedAtMs || (Date.now() + serverClockOffsetMs);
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
    if (snapForRail) {
      ensurePrompterRailBuilt(snapForRail, ng, false);
    }
    var initLines = (tr && tr.lines) || [];
    syncPrompterRailState(-1, initLines.length ? 0 : -1, initLines, true);

    var unlockOv = document.getElementById('karUnlockOv');
    if (unlockOv) unlockOv.classList.add('hidden');

    // Preload HTML5 audio source during 3-2-1 lead-in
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
      var leadRemainingMs = stageState.startedAtMs - serverNow;
      if (leadRemainingMs <= 60 || forceUnlock) {
        var elapsed = Math.max(0, (serverNow - stageState.startedAtMs) / 1000);
        launchActualMediaPlayback(ng, elapsed, forceUnlock);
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
      body: JSON.stringify({
        playerId: API.me().playerId,
        action: 'report_energy',
        payload: { energy: energyInt },
      }),
    }).catch(function () {});
  }

  var cachedWordRanges = [];
  var cachedActiveWordSpans = null;

  function computePrompterRailSig(snap, ng) {
    var tr = ng && ng.track;
    var lines = (tr && tr.lines) || [];
    var meId = API.me().playerId || '';
    var plSig = ((snap && snap.players) || []).map(function (p) {
      return p.playerId + ':' + p.name + ':' + p.color;
    }).join('|');
    return (tr ? tr.id : '') + '::' + lines.length + '::' + (ng ? ng.assignmentSeed : 0) + '::' + meId + '::' + plSig;
  }

  function buildPrompterRailHtml(snap, ng, meId) {
    var tr = ng && ng.track;
    var lines = (tr && tr.lines) || [];
    if (!lines.length) {
      return '<div class="kar-prompter-empty">Субтитры для трека не найдены — пойте свободно</div>';
    }
    var out = [];
    var prevSingerKey = '';
    for (var i = 0; i < lines.length; i++) {
      var ln = lines[i];
      var isCh = Boolean(ln.isChorus || ln.singerId === 'ALL');
      var singerKey = isCh ? 'ALL' : String(ln.singerId || '');
      var isMine = Boolean(!isCh && ln.singerId === meId);
      var showTag = (i === 0 || singerKey !== prevSingerKey || Boolean(ln.challenge));
      prevSingerKey = singerKey;

      var tagHtml = '';
      if (showTag) {
        var pl = !isCh ? findPlayer(snap, ln.singerId) : null;
        var dotCol = isCh ? '#f0c674' : (pl && pl.color ? pl.color : '#a89eb0');
        var tagCls = 'kar-line-tag' + (isCh ? ' chorus' : (isMine ? ' mine' : ''));
        var tagLbl = isCh ? 'Хор' : (isMine ? 'Ваш выход' : (pl ? pl.name : 'Вокал'));
        var chalHtml = ln.challenge ? ('<span class="kar-line-chal">· ' + API.esc(ln.challenge) + '</span>') : '';
        tagHtml = '<div class="' + tagCls + '">' +
          '<span class="kar-singer-dot" style="background:' + API.esc(dotCol) + '"></span>' +
          '<span>' + API.esc(tagLbl) + '</span>' +
          chalHtml +
        '</div>';
      }

      out.push(
        '<div class="kar-line-row is-far" data-line-idx="' + i + '">' +
          tagHtml +
          '<div class="kar-line-text">' + buildWordSpansHtml(ln.text) + '</div>' +
        '</div>'
      );
    }
    out.push('<div class="kar-prompter-finale" id="karPrompterFinale">Финал композиции</div>');
    return out.join('');
  }

  function indexPrompterRows() {
    var rail = document.getElementById('karPrompterRail');
    if (!rail) {
      stageState.prompterRows = [];
      return;
    }
    var nodeList = rail.querySelectorAll('.kar-line-row');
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
    if (
      !forceRebuild &&
      stageState.prompterRailSig === sig &&
      stageState.prompterRows &&
      (stageState.prompterRows.length === lineLen)
    ) {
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
    var containerH = prompter.clientHeight || 280;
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
    var focalRatio = stageState.prompterFocalRatio || 0.32;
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
        if (diff < 0) {
          row.className = 'kar-line-row is-past';
          applyRowWordState(row, 'done');
        } else if (diff === 0) {
          row.className = 'kar-line-row is-active';
          applyRowWordState(row, 'active');
        } else if (diff === 1) {
          row.className = 'kar-line-row is-next-1';
          applyRowWordState(row, 'clean');
        } else if (diff === 2) {
          row.className = 'kar-line-row is-next-2';
          applyRowWordState(row, 'clean');
        } else if (diff === 3) {
          row.className = 'kar-line-row is-next-3';
          applyRowWordState(row, 'clean');
        } else {
          row.className = 'kar-line-row is-far';
          applyRowWordState(row, 'clean');
        }
      }
      var activeRowEl = rows[activeIdx] || null;
      cachedWordRanges = lines[activeIdx] ? computeWordRanges(lines[activeIdx].text) : [];
      cachedActiveWordSpans = activeRowEl ? activeRowEl.querySelectorAll('.kar-word') : null;
      stageState.prompterFocusIdx = activeIdx;
      stageState.prompterFocalRatio = 0.32;
    } else if (nextIdx >= 0) {
      for (var j = 0; j < rows.length; j++) {
        var rj = rows[j];
        var dj = j - nextIdx;
        if (dj < 0) {
          rj.className = 'kar-line-row is-past';
          applyRowWordState(rj, 'done');
        } else if (dj === 0) {
          rj.className = 'kar-line-row is-next-1';
          applyRowWordState(rj, 'clean');
        } else if (dj === 1) {
          rj.className = 'kar-line-row is-next-2';
          applyRowWordState(rj, 'clean');
        } else if (dj === 2) {
          rj.className = 'kar-line-row is-next-3';
          applyRowWordState(rj, 'clean');
        } else {
          rj.className = 'kar-line-row is-far';
          applyRowWordState(rj, 'clean');
        }
      }
      cachedWordRanges = [];
      cachedActiveWordSpans = null;
      stageState.prompterFocusIdx = nextIdx;
      stageState.prompterFocalRatio = 0.30;
    } else {
      for (var k = 0; k < rows.length; k++) {
        rows[k].className = 'kar-line-row is-past';
        applyRowWordState(rows[k], 'done');
      }
      cachedWordRanges = [];
      cachedActiveWordSpans = null;
      stageState.prompterFocusIdx = -2;
      stageState.prompterFocalRatio = 0.38;
    }

    repositionPrompterRail(Boolean(instant));
  }

  if (!window.__karPrompterResizeBound) {
    window.__karPrompterResizeBound = true;
    window.addEventListener('resize', function () {
      if (document.getElementById('karPrompterRail')) {
        repositionPrompterRail(true);
      }
    });
  }

  function singingStageFrame(nowMs) {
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

    // 1) Synchronized 3-2-1 Lead-In Countdown before startedAtMs (skipped when globally paused!)
    var serverNow = Date.now() + serverClockOffsetMs;
    var leadMs = stageState.startedAtMs ? (stageState.startedAtMs - serverNow) : 0;
    if (!stageState.globalPaused && leadMs > 60 && !stageState.audioStarted) {
      var cdNum = Math.ceil(leadMs / 1000);
      if (cdNum !== stageState.lastCountdownNum) {
        stageState.lastCountdownNum = cdNum;
        API.sfx.tick();
      }
      if (lines.length && (railRebuilt || stageState.prompterFocusIdx === -1)) {
        syncPrompterRailState(-1, 0, lines, true);
      }
      var spotCd = document.getElementById('karSpotlightPill');
      if (spotCd) {
        spotCd.className = 'kar-singer-cue chorus';
        spotCd.innerHTML = 'Приготовьтесь · Старт через ' + cdNum + '…';
      }
      var cdBar = document.getElementById('karIntroBar');
      var cdFill = document.getElementById('karIntroBarFill');
      if (cdBar && cdFill) {
        cdBar.classList.remove('hidden');
        cdFill.style.width = Math.max(0, Math.min(100, (1 - leadMs / 3200) * 100)).toFixed(1) + '%';
      }
      sampleVoiceLevels();
      drawStageVisualizer(document.getElementById('karStageCanvas'), nowMs, '#f0c674', true);
      stageState.rafId = requestAnimationFrame(singingStageFrame);
      return;
    }

    if (!stageState.globalPaused && !stageState.audioStarted) {
      var startElapsed = Math.max(0, (serverNow - (stageState.startedAtMs || serverNow)) / 1000);
      launchActualMediaPlayback(ng, startElapsed, false);
    }

    // 2) Master Playback Clock + Drift Sync (Global Pause Hold / Rutube / YouTube / HTML5 Audio)
    var rawT = 0;
    if (stageState.globalPaused) {
      rawT = stageState.pausedAtSec;
    } else {
      var expectedSec = stageState.startedAtMs ? Math.max(0, (serverNow - stageState.startedAtMs) / 1000) : 0;
      if (tr && tr.audioSource === 'rutube') {
        if (stageState.rtAdPlaying) {
          rawT = stageState.rtLastTime || 0;
        } else if (stageState.rtPlaying && stageState.rtLastPerf > 0) {
          rawT = stageState.rtLastTime + Math.min(0.45, (performance.now() - stageState.rtLastPerf) / 1000);
          if (
            stageState.rtReady &&
            rawT > 0.2 &&
            Math.abs(expectedSec - rawT) > 1.8 &&
            (Date.now() - stageState.lastIframeResyncMs) >= 4000 &&
            expectedSec < stageState.durationSec - 1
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
          // Hold cleanly at 0.00 until Rutube audio actually begins (never run ahead!)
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
            rawT > 0.2 &&
            Math.abs(expectedSec - rawT) > 1.8 &&
            (Date.now() - stageState.lastIframeResyncMs) >= 4000 &&
            expectedSec < stageState.durationSec - 1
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
          if (Math.abs(audioDrift) > 0.9 && isFinite(dsp.audioEl.duration) && expectedSec < dsp.audioEl.duration - 0.5) {
            stageState.suppressSyncUntilMs = Math.max(stageState.suppressSyncUntilMs, Date.now() + 900);
            try {
              dsp.audioEl.currentTime = expectedSec;
              dsp.audioEl.playbackRate = 1.0;
              rawT = expectedSec;
            } catch (e) {}
          } else if (Math.abs(audioDrift) > 0.16) {
            var targetRate = audioDrift > 0 ? 1.04 : 0.96;
            if (Math.abs(dsp.audioEl.playbackRate - targetRate) > 0.005) {
              dsp.audioEl.playbackRate = targetRate;
            }
          } else if (Math.abs(dsp.audioEl.playbackRate - 1.0) > 0.005) {
            dsp.audioEl.playbackRate = 1.0;
          }
        }
      } else {
        rawT = Math.max(0, expectedSec || ((performance.now() - stageState.playStartPerfMs) / 1000));
      }
    }
    stageState.currentT = rawT;
    var lyricT = rawT + stageState.syncOffsetSec;

    // 3) Update Timecode & Hairline Gold Progress Bar
    var tcEl = document.getElementById('karStageTc');
    if (tcEl) tcEl.textContent = fmtSec(rawT) + ' / ' + fmtSec(stageState.durationSec);
    var barFill = document.getElementById('karStageBarFill');
    if (barFill) {
      var pct = Math.max(0, Math.min(100, (rawT / Math.max(1, stageState.durationSec)) * 100));
      barFill.style.width = pct.toFixed(2) + '%';
    }

    // 4) Strict Non-Overlapping Active & Next Line Selection (ZERO +0.15 bleed!)
    var activeIdx = -1;
    var nextIdx = -1;
    for (var i = 0; i < lines.length; i++) {
      var lineStart = lines[i].startSec;
      var nextStart = (i + 1 < lines.length) ? lines[i + 1].startSec : Infinity;
      var lineEnd = Math.min(lines[i].endSec, nextStart - 0.01);
      if (lyricT >= lineStart && lyricT < nextStart) {
        if (lyricT <= lineEnd) {
          activeIdx = i;
        } else {
          nextIdx = i + 1 < lines.length ? i + 1 : -1;
        }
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

    // 5) Spotlight Singer + Auto-Gate + Chaos Challenge Badge + Smooth Multi-Line Reel
    var isChorus = Boolean(activeLine && (activeLine.isChorus || activeLine.singerId === 'ALL'));
    var activeSinger = activeLine && !isChorus ? findPlayer(snap, activeLine.singerId) : null;
    var isMyTurn = Boolean(activeLine && (isChorus || activeLine.singerId === meId));
    var myNextSoon = Boolean(nextLine && (nextLine.isChorus || nextLine.singerId === 'ALL' || nextLine.singerId === meId) && (nextLine.startSec - lyricT) <= 1.6);

    var wantGateOpen = isMyTurn || myNextSoon || !activeLine;
    if (rtc.autoGateOpen !== wantGateOpen) {
      rtc.autoGateOpen = wantGateOpen;
      updateMicRoutingGains();
    }

    var renderKey = activeIdx + ':' + nextIdx + ':' + (activeLine ? activeLine.singerId : '') + ':' + (nextLine ? nextLine.singerId : '') + ':' + (stageState.rtAdPlaying ? 'ad' : 'ok');
    if (stageState.activeLineRenderKey !== renderKey) {
      stageState.activeLineRenderKey = renderKey;
      stageState.activeLineIdx = activeIdx;
      stageState.lastIntroSec = -1;

      var spotEl = document.getElementById('karSpotlightPill');
      if (spotEl) {
        spotEl.className = 'kar-singer-cue';
        if (activeLine && !isChorus && activeLine.singerId === meId) spotEl.classList.add('my-turn');
        if (isChorus) spotEl.classList.add('chorus');
        if (stageState.rtAdPlaying) {
          spotEl.classList.add('chorus');
          spotEl.innerHTML = 'Реклама Rutube · старт сразу после';
        } else if (!lines.length) {
          spotEl.innerHTML = 'Свободное исполнение';
        } else if (!activeLine && nextLine) {
          var firstWait = Math.max(0, Math.ceil(nextLine.startSec - lyricT));
          var nChInit = Boolean(nextLine.isChorus || nextLine.singerId === 'ALL');
          var nextPl = !nChInit ? findPlayer(snap, nextLine.singerId) : null;
          stageState.lastIntroSec = firstWait;
          spotEl.innerHTML = (nextIdx === 0 ? 'Вступление' : 'Проигрыш') +
            (firstWait > 0 ? (' · ' + firstWait + '…') : '') +
            (nChInit ? ' · Хор' : (nextPl ? (' · ' + (nextIdx === 0 ? 'Первый: ' : 'Далее: ') + API.esc(nextPl.name)) : ''));
        } else if (isChorus) {
          spotEl.innerHTML = 'Поём хором';
        } else if (activeSinger) {
          spotEl.innerHTML = '<span class="kar-singer-dot" style="background:' + API.esc(activeSinger.color || '#f0c674') + '"></span>' +
            '<span>Сейчас поёт · ' + API.esc(activeSinger.name) + '</span>' +
            (activeSinger.playerId === meId ? '<span class="kar-cue-tag">Ваш выход</span>' : '');
        } else {
          spotEl.classList.add('chorus');
          spotEl.innerHTML = 'Финал композиции';
        }
      }

      var chEl = document.getElementById('karChaosBadge');
      if (chEl) {
        if (activeLine && activeLine.challenge) {
          chEl.textContent = activeLine.challenge;
          chEl.classList.remove('hidden');
        } else {
          chEl.classList.add('hidden');
        }
      }

      syncPrompterRailState(activeIdx, nextIdx, lines, railRebuilt);

      document.querySelectorAll('[data-kar-singer]').forEach(function (chip) {
        var pid = chip.getAttribute('data-kar-singer');
        var lit = Boolean(activeLine && (isChorus || activeLine.singerId === pid));
        chip.classList.toggle('singing', lit);
      });
    }

    // 6) Exact 60 FPS Progressive Word Sweep Starting Strictly at 0.0% of Word #1!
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
      var secLeft = Math.max(0, Math.ceil(dtWait));
      if (secLeft !== stageState.lastIntroSec) {
        stageState.lastIntroSec = secLeft;
        var spotWait = document.getElementById('karSpotlightPill');
        if (spotWait) {
          var nChW = Boolean(nextLine.isChorus || nextLine.singerId === 'ALL');
          var nPlW = !nChW ? findPlayer(snap, nextLine.singerId) : null;
          spotWait.className = 'kar-singer-cue';
          if (dtWait <= 2.2) {
            if (nChW) spotWait.classList.add('chorus');
            else if (nPlW && nPlW.playerId === meId) spotWait.classList.add('my-turn');
          }
          spotWait.innerHTML = (nextIdx === 0 ? 'Вступление' : 'Проигрыш') +
            (secLeft > 0 ? (' · ' + secLeft + '…') : '') +
            (nChW ? ' · Хор' : (nPlW ? (' · ' + (nextIdx === 0 ? 'Первый: ' : 'Далее: ') + API.esc(nPlW.name)) : ''));
        }
      }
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

    // 7) Voice Levels, Pitch/Drive Meter & Velvet Canvas Visualizer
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

    var cv = document.getElementById('karStageCanvas');
    drawStageVisualizer(cv, nowMs, activeSinger ? activeSinger.color : '#e11d48', isChorus);

    stageState.rafId = requestAnimationFrame(singingStageFrame);
  }

  function mountSingingStage(root, snap, ng, isHost) {
    var tr = ng.track || normTrack({});
    var meta = getTrackMediaMeta(tr);
    var isRt = Boolean(tr.audioSource === 'rutube' && (meta.rutubeId || meta.rutubeMinusId));
    var isYt = Boolean(tr.audioSource === 'youtube' && (meta.youtubeId || meta.youtubeMinusId));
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

    var stageSrcText = isRt
      ? ((stageState.vocalMode === 'minus' && meta.rutubeMinusId) ? 'Rutube · Студийный минус' : 'Rutube · Полный трек')
      : (isYt ? 'YouTube · Полный трек' : (tr.audioSource === 'uploaded' ? 'Студия · Vocal Remover' : 'Превью · Vocal Remover'));

    var pipHtml = '';
    if (isRt && stageState.rtVideoId) {
      pipHtml =
        '<div class="kar-pip-frame">' +
          '<div class="kar-pip-box">' +
            '<iframe id="karRutubeIframe" src="https://rutube.ru/play/embed/' + encodeURIComponent(stageState.rtVideoId) + '/" allow="autoplay; encrypted-media; clipboard-write; fullscreen" allowfullscreen></iframe>' +
          '</div>' +
          '<div class="kar-pip-hint hidden" id="karPipHint"></div>' +
        '</div>';
    } else if (isYt) {
      pipHtml =
        '<div class="kar-pip-frame">' +
          '<div class="kar-pip-box"><div id="karYtStageHost"></div></div>' +
          '<div class="kar-pip-hint hidden" id="karPipHint"></div>' +
        '</div>';
    }

    var hasStudioMinus = Boolean((isRt && meta.rutubeMinusId) || (isYt && meta.youtubeMinusId));

    root.innerHTML =
      '<div class="kar-wrap">' +
        /* Full-Bleed Dark Velvet Cinema Stage */
        '<div class="kar-stage-theater" id="karStageTheater">' +
          '<canvas class="kar-stage-canvas" id="karStageCanvas"></canvas>' +
          pipHtml +
          '<div class="kar-unlock-ov hidden" id="karUnlockOv">' +
            '<div style="color:var(--kar-brass,#f0c674)">' + ICONS.volume + '</div>' +
            '<div style="font-family:var(--display);font-size:17px;font-weight:700;color:var(--kar-ink,#faf6ef)">Браузер запросил подтверждение звука</div>' +
            '<button type="button" class="kar-stage-cta" id="karUnlockAudioBtn" style="width:auto;padding:12px 26px">' + ICONS.play + '<span>Включить звук сцены</span></button>' +
          '</div>' +

          '<div class="kar-stage-content">' +
            '<div>' +
              '<div class="kar-stage-bar">' +
                '<div class="kar-stage-id">' +
                  '<span class="kar-onair"><span class="kar-pulse-dot ruby"></span>ON AIR</span>' +
                  '<span class="kar-stage-song">' + API.esc(tr.artist + ' — ' + tr.title) + '</span>' +
                  '<span class="kar-stage-src-pill" id="karStageSrcPill">' + API.esc(stageSrcText) + '</span>' +
                '</div>' +
                '<div class="kar-stage-acts">' +
                  '<span class="kar-stage-tc" id="karStageTc">0:00 / ' + fmtSec(ng.effectiveDurationSec || tr.durationSec) + '</span>' +
                  '<button type="button" class="kar-con-chip' + (ng.isPaused ? ' active' : '') + '" id="karPauseBtn">' +
                    (ng.isPaused ? (ICONS.play + '<span>Продолжить</span>') : (ICONS.pause + '<span>Пауза</span>')) +
                  '</button>' +
                  (isHost
                    ? '<button type="button" class="kar-con-chip" id="karRestartSongBtn">' + ICONS.repeat + '<span>Сначала</span></button>' +
                      '<button type="button" class="kar-btn-brass" id="karFinishSingingBtn" style="padding:6px 12px;font-size:11.5px">' + ICONS.trophy + '<span>К голосованию</span></button>'
                    : '') +
                '</div>' +
              '</div>' +
              '<div class="kar-progress-track" id="karProgressBar" title="Нажмите для синхронной перемотки"><div class="kar-progress-fill" id="karStageBarFill"></div></div>' +
            '</div>' +

            '<div class="kar-stage-main">' +
              '<div class="kar-spot-area">' +
                '<div class="kar-singer-cue" id="karSpotlightPill">Настраиваем сцену…</div>' +
                '<div class="kar-chaos-badge hidden" id="karChaosBadge"></div>' +
              '</div>' +

              '<div class="kar-pause-banner' + (ng.isPaused ? '' : ' hidden') + '" id="karPauseBanner">' +
                '<span class="kar-pause-info">' + ICONS.pause + '<span id="karPauseText">На паузе</span></span>' +
                '<button type="button" class="kar-btn-brass" id="karResumeAllBtn" style="padding:5px 12px;font-size:11.5px">' + ICONS.play + '<span>Продолжить для всех</span></button>' +
              '</div>' +

              '<div class="kar-prompter" id="karPrompter">' +
                '<div class="kar-intro-bar hidden" id="karIntroBar"><div class="kar-intro-bar-fill" id="karIntroBarFill"></div></div>' +
                '<div class="kar-prompter-rail" id="karPrompterRail">' +
                  buildPrompterRailHtml(snap, ng, API.me().playerId) +
                '</div>' +
              '</div>' +

              '<div class="kar-singers-dock" id="karSingersDock">' +
                buildSingersDockHtml(snap) +
              '</div>' +
            '</div>' +
          '</div>' +
        '</div>' +

        /* ONE Slim Brushed-Metal Studio Mixer Console */
        '<div class="kar-mixer" id="karControlDeck">' +
          /* Row 1: Track Vocal Mode | Fine Sync Nudge | Sliders */
          '<div class="kar-mixer-row">' +
            '<div class="kar-mixer-seg">' +
              VOCAL_MODES.map(function (m) {
                var extraDot = (m.id === 'minus' && hasStudioMinus)
                  ? '<span class="kar-pulse-dot ready" title="Студийный минус доступен"></span>'
                  : '';
                return '<button type="button" class="' + (stageState.vocalMode === m.id ? 'active' : '') + '" data-kar-live-vocal="' + m.id + '">' + m.shortLabel + extraDot + '</button>';
              }).join('') +
            '</div>' +

            '<div class="kar-nudge-group">' +
              '<span class="kar-nudge-lbl">Синхрон</span>' +
              '<button type="button" class="kar-nudge-btn" data-kar-off="-0.5">-0.5</button>' +
              '<button type="button" class="kar-nudge-btn" data-kar-off="-0.2">-0.2</button>' +
              '<span class="kar-nudge-val" id="karLiveOffVal" title="Нажмите для сброса в 0.0с">' + fmtOffset(stageState.syncOffsetSec) + '</span>' +
              '<button type="button" class="kar-nudge-btn" data-kar-off="0.2">+0.2</button>' +
              '<button type="button" class="kar-nudge-btn" data-kar-off="0.5">+0.5</button>' +
            '</div>' +

            '<div class="kar-sliders">' +
              '<label class="kar-slider-wrap" title="Громкость трека"><span>Трек</span><input type="range" class="kar-slider" id="karTrackVol" min="0" max="100" value="' + Math.round(stageState.trackVolume * 100) + '"><span class="kar-slider-val" id="karTrackVolVal">' + Math.round(stageState.trackVolume * 100) + '%</span></label>' +
              '<label class="kar-slider-wrap" title="Громкость голосов"><span>Голоса</span><input type="range" class="kar-slider" id="karVoicesVol" min="0" max="100" value="' + Math.round(stageState.voicesVolume * 100) + '"><span class="kar-slider-val" id="karVoicesVolVal">' + Math.round(stageState.voicesVolume * 100) + '%</span></label>' +
            '</div>' +
          '</div>' +

          /* Row 2: WebRTC Mic Console | Analog Pitch & Drive Meter | Subtle Hype */
          '<div class="kar-mixer-row">' +
            '<div style="display:flex;align-items:center;gap:7px;flex-wrap:wrap">' +
              '<button type="button" class="kar-mic-toggle' + (rtc.micEnabled && !rtc.micMuted ? ' on' : (rtc.micEnabled ? ' muted' : '')) + '" data-kar-mic-toggle="1" style="flex:0 1 auto">' +
                '<span class="kar-mic-left">' +
                  '<span data-kar-mic-ico="1">' + ((rtc.micEnabled && rtc.micMuted) ? ICONS.micOff : ICONS.mic) + '</span>' +
                  '<span data-kar-mic-lbl="1">' + (!rtc.micEnabled ? 'Включить микрофон' : (rtc.micMuted ? 'Микрофон на паузе' : 'В эфире (WebRTC)')) + '</span>' +
                '</span>' +
                '<span class="kar-mic-meter"><span class="kar-mic-meter-fill" data-kar-mic-fill="1"></span></span>' +
              '</button>' +
              '<button type="button" class="kar-con-chip' + (rtc.micEnabled && rtc.micMuted ? ' active' : '') + '" data-kar-mute-btn="1"' + (rtc.micEnabled ? '' : ' disabled') + '>' + (rtc.micMuted ? 'Вкл. голос' : 'Мьют') + '</button>' +
              '<button type="button" class="kar-con-chip' + (rtc.reverbOn ? ' active' : '') + '" data-kar-reverb-btn="1">' + ICONS.wave + '<span>Эхо</span></button>' +
              '<button type="button" class="kar-con-chip' + (rtc.monitorOn ? ' active' : '') + '" data-kar-monitor-btn="1" title="Самопрослушивание (в наушниках)">' + ICONS.headphones + '<span>Монитор</span></button>' +
              '<button type="button" class="kar-con-chip' + (rtc.autoGateOn ? ' active' : '') + '" data-kar-gate-btn="1">' + (rtc.autoGateOn ? 'Авто-гейт: ВКЛ' : 'Авто-гейт') + '</button>' +
              '<button type="button" class="kar-con-chip active" data-kar-unlock-voice="1" style="display:' + (rtc.autoplayBlocked ? 'inline-flex' : 'none') + '">' + ICONS.volume + '<span>Звук друзей</span></button>' +
              '<span class="kar-mono-stat" data-kar-voice-status="1" style="font-size:10.5px">' + API.esc(computeVoiceStatusText()) + '</span>' +
            '</div>' +

            '<div style="display:flex;align-items:center;gap:10px;flex-wrap:wrap">' +
              '<div class="kar-analog-meter">' +
                '<span>Нота <b style="color:var(--kar-ink,#faf6ef)" id="karMyNoteVal">—</b></span>' +
                '<div class="kar-energy-track"><div class="kar-energy-fill" id="karMyEnergyFill"></div></div>' +
                '<span>Драйв <b style="color:var(--kar-brass,#f0c674)" id="karMyEnergyScore">0%</b></span>' +
              '</div>' +
              '<div class="kar-hype-strip">' +
                CHEER_EMOJIS.map(function (em) {
                  return '<button type="button" class="kar-cheer-btn" data-kar-cheer="' + em + '" title="Реакция зала">' + em + '</button>';
                }).join('') +
              '</div>' +
            '</div>' +
          '</div>' +
        '</div>' +
      '</div>';

    bindCommonVoiceButtons(root);

    // Live 3-mode Track Switch (Rutube Original ↔ Studio Minus / Backing Volume / WebAudio Mid-Side DSP)
    root.querySelectorAll('[data-kar-live-vocal]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var vm = btn.getAttribute('data-kar-live-vocal') || 'plus';
        applyVocalModeDsp(vm, false);
        API.sfx.click();
        root.querySelectorAll('[data-kar-live-vocal]').forEach(function (b) {
          b.classList.toggle('active', b.getAttribute('data-kar-live-vocal') === vm);
        });
        var curSnap = API.getSnap();
        var curNg = curSnap && curSnap.game ? normGame(curSnap.game) : ng;
        if (curNg.track && curNg.track.audioSource === 'rutube') {
          syncStageRutubeVocalMode(curNg, true);
        } else if (curNg.track && curNg.track.audioSource === 'youtube') {
          syncStageYoutubeVocalMode(curNg, true);
        } else {
          var modeNames = { plus: 'Оригинал', backing: 'С бэками (DSP)', minus: 'Минус (Vocal Remover)' };
          API.toast('Дорожка: ' + (modeNames[vm] || vm));
        }
        if (isHost) API.act('set_config', { vocalMode: vm });
      });
    });

    // Fine Sync Nudge (±0.2с / ±0.5с + click to reset 0.0с)
    var syncValEl = root.querySelector('#karLiveOffVal');
    var applyOffset = function (nextOff) {
      stageState.syncOffsetSec = Number(Math.max(-10, Math.min(60, nextOff)).toFixed(1));
      if (syncValEl) syncValEl.textContent = fmtOffset(stageState.syncOffsetSec);
      if (isHost) API.act('set_config', { lyricsOffsetSec: stageState.syncOffsetSec });
    };
    root.querySelectorAll('[data-kar-off]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var delta = Number(btn.getAttribute('data-kar-off') || 0);
        API.sfx.click();
        applyOffset(stageState.syncOffsetSec + delta);
      });
    });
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

    // Autoplay unlock button (HTML5 audio + WebRTC remote voices)
    var unlockBtn = root.querySelector('#karUnlockAudioBtn');
    if (unlockBtn) {
      unlockBtn.addEventListener('click', function () {
        var ctx = getAudioCtx();
        if (ctx) ctx.resume().catch(function () {});
        resumeAllRemoteVoices();
        var cur = API.getSnap();
        startSingingMedia(cur && cur.game ? normGame(cur.game) : ng, true);
      });
    }

    // Global synchronized pause / resume & seekable progress bar (available to ALL players!)
    var pauseBtn = root.querySelector('#karPauseBtn');
    if (pauseBtn) {
      pauseBtn.addEventListener('click', function () {
        API.sfx.click();
        toggleGlobalPause();
      });
    }
    var resumeAllBtn = root.querySelector('#karResumeAllBtn');
    if (resumeAllBtn) {
      resumeAllBtn.addEventListener('click', function () {
        API.sfx.click();
        API.act('resume_track', {});
      });
    }
    var progBar = root.querySelector('#karProgressBar');
    if (progBar) {
      progBar.addEventListener('click', function (ev) {
        var rect = progBar.getBoundingClientRect();
        if (!rect || rect.width <= 0) return;
        var ratio = Math.max(0, Math.min(1, (ev.clientX - rect.left) / rect.width));
        var targetSec = Number((ratio * Math.max(1, stageState.durationSec)).toFixed(2));
        API.sfx.click();
        API.act('seek_track', { positionSec: targetSec });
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

    // Audience hype cheers
    root.querySelectorAll('[data-kar-cheer]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var em = btn.getAttribute('data-kar-cheer') || '🔥';
        API.sfx.pop();
        spawnStageSparks(em, 10);
        fetch('/api/games/karaoke/rooms/' + encodeURIComponent(API.boot.roomId) + '/react', {
          method: 'POST',
          headers: { 'content-type': 'application/json' },
          body: JSON.stringify({ playerId: API.me().playerId, emoji: em }),
        }).catch(function () {});
      });
    });

    stageState.prompterRailSig = computePrompterRailSig(snap, ng);
    stageState.prompterFocusIdx = -1;
    stageState.lastIntroSec = -1;
    indexPrompterRows();
    requestAnimationFrame(function () {
      var mountLines = (tr && tr.lines) || [];
      if (stageState.activeLineIdx >= 0) {
        repositionPrompterRail(true);
      } else {
        syncPrompterRailState(-1, mountLines.length ? 0 : -1, mountLines, true);
      }
    });

    stageState.seq = ng.playbackSeq;
    stageState.trackId = tr.id;
    startSingingMedia(ng, false);
  }

  // ── 12. VOTING & VELVET CHAMPAGNE GOLD PODIUM ──
  function timerPillHtml(endsAtMs) {
    if (!endsAtMs) return '';
    return '<span class="p-timer" style="background:rgba(240,198,116,0.12);border-color:rgba(240,198,116,0.4);color:#f0c674" data-countdown-ms="' + endsAtMs + '">' + API.fmtTimer(API.timeLeftSec(endsAtMs)) + '</span>';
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
        '<div class="kar-panel">' +
          '<div class="kar-vote-head">' +
            '<div>' +
              '<div class="kar-kicker">Голосование клуба · Раунд ' + ng.roundNumber + '</div>' +
              '<h1 class="kar-h1">Звезда выступления</h1>' +
              '<div class="kar-sub">Проголосовали: <b style="color:var(--kar-ink,#faf6ef)">' + votedCount + ' / ' + totalPlayers + '</b> · Отдайте Золотой микрофон лучшему вокалисту</div>' +
            '</div>' +
            '<div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap">' +
              timerPillHtml(ng.phaseEndsAtMs) +
              '<button type="button" class="kar-mic-toggle' + (rtc.micEnabled && !rtc.micMuted ? ' on' : (rtc.micEnabled ? ' muted' : '')) + '" data-kar-mic-toggle="1" style="flex:0 1 auto">' +
                '<span class="kar-mic-left">' +
                  '<span data-kar-mic-ico="1">' + ((rtc.micEnabled && rtc.micMuted) ? ICONS.micOff : ICONS.mic) + '</span>' +
                  '<span data-kar-mic-lbl="1">' + (!rtc.micEnabled ? 'Включить микрофон' : (rtc.micMuted ? 'Микрофон на паузе' : 'В эфире (WebRTC)')) + '</span>' +
                '</span>' +
                '<span class="kar-mic-meter"><span class="kar-mic-meter-fill" data-kar-mic-fill="1"></span></span>' +
              '</button>' +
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
                  '<span class="kar-av-ring" style="background:' + API.esc(c.color || '#e11d48') + ';width:42px;height:42px;font-size:21px">' + API.esc(c.avatar || '🎤') + '</span>' +
                  '<span style="color:' + (picked ? '#f0c674' : 'var(--kar-dim,#746a7d)') + '">' + (picked ? ICONS.starFill : ICONS.star) + '</span>' +
                '</div>' +
                '<div style="font-family:var(--display);font-size:15.5px;font-weight:700;color:var(--kar-ink,#faf6ef)">' + API.esc(c.name) + '</div>' +
                '<div class="kar-mono-stat">Строк: ' + linesNum + ' · Пик: ' + energyPct + '%' + (c.vocalPoints ? (' · +' + Number(c.vocalPoints)) : '') + '</div>' +
                '<div class="kar-energy-track" style="width:100%"><div class="kar-energy-fill" style="width:' + energyPct + '%"></div></div>' +
                '<div style="font-size:12px;font-weight:600;color:' + (picked ? '#f0c674' : 'var(--kar-muted,#a89eb0)') + '">' +
                  (picked ? 'Голос отдан' : (canPick ? 'Отдать Золотой микрофон' : 'Ваше выступление')) +
                '</div>' +
              '</button>';
            }).join('') +
          '</div>' +

          '<div style="display:flex;justify-content:center;margin-top:20px">' +
            (isHost
              ? '<button type="button" class="kar-stage-cta" id="karFinishVoteBtn" style="width:auto;padding:12px 28px">' + ICONS.trophy + '<span>Подвести итоги</span></button>'
              : '<span class="kar-mono-stat">Итоги появятся, когда все проголосуют</span>') +
          '</div>' +
        '</div>' +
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

    var podiumList = (board.length ? board : results).slice(0, 3);
    var podiumOrdered = podiumList.length >= 2 ? [podiumList[1], podiumList[0], podiumList[2]].filter(Boolean) : podiumList;

    root.innerHTML =
      '<div class="kar-wrap">' +
        '<div class="kar-panel" style="display:flex;flex-direction:column;gap:20px">' +
          '<div style="text-align:center;display:flex;flex-direction:column;align-items:center;gap:6px">' +
            '<div class="kar-kicker">Итоги выступления · Раунд ' + ng.roundNumber + '</div>' +
            '<h1 class="kar-h1">Подиум зала</h1>' +
            (winners.length
              ? '<div class="kar-sub">Золотой микрофон за <span style="color:var(--kar-ink,#faf6ef)">«' + API.esc(tr ? tr.title : 'композицию') + '»</span> — <b style="color:var(--kar-brass,#f0c674)">' +
                  API.esc(winners.map(function (w) { return w.name; }).join(', ')) +
                '</b></div>'
              : '<div class="kar-sub">Выступление завершено — аплодисменты всем участникам!</div>') +
          '</div>' +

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
                    '<div class="kar-rank-num">#' + rank + ' МЕСТО</div>' +
                    '<div style="font-size:34px;margin:8px 0 4px">' + API.esc(p.avatar || '🎤') + '</div>' +
                    '<div style="font-family:var(--display);font-size:15px;font-weight:700;color:var(--kar-ink,#faf6ef)">' + API.esc(p.name) + '</div>' +
                    '<div style="font-family:var(--mono);font-size:19px;font-weight:700;color:var(--kar-brass,#f0c674);margin-top:4px">' + Number(p.score != null ? p.score : (p.pointsEarned || 0)) + ' очк.</div>' +
                    '<div class="kar-mono-stat" style="margin-top:4px">Звёзд: ' + Number(p.stars || 0) + ' · Драйв ' + en + '%</div>' +
                    '<div class="kar-energy-track" style="width:100%;margin-top:8px"><div class="kar-energy-fill" style="width:' + en + '%"></div></div>' +
                  '</div>';
                }).join('') +
              '</div>'
            : '') +

          (results.length
            ? '<div class="kar-star-grid" style="margin-top:0">' +
                results.map(function (r) {
                  var isWin = Boolean(r.isStarWinner || r.isWinner || r.isStar || r.rank === 1);
                  var en = Math.max(12, Math.min(100, Number(r.peakEnergy || r.avgEnergy || r.energy || 72)));
                  return '<div class="kar-star-card' + (isWin ? ' winner' : '') + '">' +
                    '<div class="p-between">' +
                      '<span style="font-size:26px">' + API.esc(r.avatar || '🎤') + '</span>' +
                      '<span class="kar-studio-tag">' + API.esc(r.award || r.badge || (isWin ? 'Звезда KTV' : 'Вокалист')) + '</span>' +
                    '</div>' +
                    '<div style="font-family:var(--display);font-size:14.5px;font-weight:700;color:var(--kar-ink,#faf6ef)">' + API.esc(r.name) + '</div>' +
                    '<div class="kar-energy-track" style="width:100%"><div class="kar-energy-fill" style="width:' + en + '%"></div></div>' +
                    '<div class="p-between kar-mono-stat">' +
                      '<span>Голосов: ' + Number(r.votes || 0) + ' · ' + en + '%</span>' +
                      '<span style="color:var(--kar-sage,#6ee7b7);font-weight:700">+' + Number(r.pointsEarned || 0) + '</span>' +
                    '</div>' +
                  '</div>';
                }).join('') +
              '</div>'
            : '') +

          '<div style="display:flex;align-items:center;justify-content:center;gap:10px;flex-wrap:wrap;padding-top:6px;border-top:1px solid var(--kar-hair,rgba(255,244,228,0.08))">' +
            (isHost
              ? '<button type="button" class="kar-stage-cta" id="karSingAgainBtn" style="width:auto;padding:12px 24px">' + ICONS.mic + '<span>Выбрать следующую</span></button>' +
                '<button type="button" class="kar-con-chip" id="karEncoreBtn" style="padding:10px 15px">' + ICONS.repeat + '<span>На бис</span></button>'
              : '<span class="kar-mono-stat">Ожидаем следующую песню от хоста</span>') +
            '<button type="button" class="kar-btn-brass" id="karApplauseBtn">Аплодисменты</button>' +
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

  // ── 13. Keyboard Shortcuts (Space = Global Pause/Resume, M = Mute/Unmute Mic during Singing) ──
  document.addEventListener('keydown', function (e) {
    if (e.ctrlKey || e.altKey || e.metaKey) return;
    var snap = API.getSnap();
    if (!snap || snap.gameId !== 'karaoke' || !snap.game || snap.game.phase !== 'singing') return;
    var ae = document.activeElement;
    var tag = ae && ae.tagName;
    if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || (ae && ae.isContentEditable)) return;
    if ((e.code === 'Space' || e.key === ' ') && tag !== 'BUTTON' && tag !== 'A') {
      e.preventDefault();
      API.sfx.click();
      toggleGlobalPause();
      return;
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

  // ── 14. Main Renderer & Lifecycle Dispatcher (lastSig Deduplication Excluding snap.chat!) ──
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

    // SINGING PHASE: NEVER wipe active audio / Rutube / YouTube / WebRTC / canvas on chat or peer joins!
    if (ng.phase === 'singing') {
      var sKey = 'sing:' + ng.roundNumber + ':' + (ng.track ? (ng.track.id + ':' + ng.track.audioSource) : '') + ':' + (isHost ? 1 : 0);
      if (mountedPhaseKey === sKey && root.querySelector('#karStageTheater')) {
        if (ng.vocalMode !== stageState.vocalMode) {
          applyVocalModeDsp(ng.vocalMode, false);
          root.querySelectorAll('[data-kar-live-vocal]').forEach(function (b) {
            b.classList.toggle('active', b.getAttribute('data-kar-live-vocal') === ng.vocalMode);
          });
          if (ng.track && ng.track.audioSource === 'rutube') {
            syncStageRutubeVocalMode(ng, false);
          } else if (ng.track && ng.track.audioSource === 'youtube') {
            syncStageYoutubeVocalMode(ng, false);
          }
        }
        if (Math.abs((ng.offsetSec || 0) - stageState.syncOffsetSec) > 0.05) {
          stageState.syncOffsetSec = ng.offsetSec || 0;
          var oEl = root.querySelector('#karLiveOffVal');
          if (oEl) oEl.textContent = fmtOffset(stageState.syncOffsetSec);
        }
        if (ng.playbackSeq !== stageState.seq) {
          stageState.seq = ng.playbackSeq;
          startSingingMedia(ng, false);
        } else if (ng.syncRev !== stageState.appliedSyncRev || Boolean(ng.isPaused) !== stageState.globalPaused) {
          applyGlobalPlaybackSync(ng);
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

    // LOBBY PHASE: patch dynamic sections in place so #karSearchInput, drafts & roles drawer are NEVER wiped!
    if (ng.phase === 'lobby') {
      var lobSig = JSON.stringify({
        h: isHost,
        r: ng.roundNumber,
        as: ng.assignmentSeed,
        dm: ng.distributionMode,
        vm: ng.vocalMode,
        off: ng.offsetSec,
        ed: ng.effectiveDurationSec,
        tr: ng.track
          ? (
              ng.track.id + ':' + ng.track.title + ':' + ng.track.audioSource + ':' +
              ng.track.rutubeId + ':' + ng.track.rutubeMinusId + ':' + ng.track.youtubeId + ':' + ng.track.youtubeMinusId + ':' +
              ng.track.durationSec + ':' + ng.track.lines.length + ':' +
              ng.track.lines.map(function (l) { return l.singerId + (l.challenge ? '!' : ''); }).join(',')
            )
          : '',
        pl: (snap.players || []).map(function (p) { return p.playerId + ':' + p.name + ':' + p.avatar; }),
      });
      if (lobSig === lastSig) return;
      lastSig = lobSig;
      var lobKey = 'lobby:' + ng.roundNumber + ':' + (isHost ? 1 : 0);
      if (mountedPhaseKey === lobKey && root.querySelector('#karDeckPanel')) {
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
