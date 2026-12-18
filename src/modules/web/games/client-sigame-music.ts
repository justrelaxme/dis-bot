/**
 * Клиентские скрипты для двух медиа-игр хаба `/games`:
 * 1. `SIGAME_CLIENT_SCRIPT` — Своя Игра (Jeopardy-табло, `.siq` drag-and-drop, баззер на Пробел, медиа, Кот в мешке, Ставка, апелляции)
 * 2. `MUSIC_CLIENT_SCRIPT` — Угадай мелодию (живой iTunes 30с плеер + WebAudio чиптюн-синтезатор, размытие обложки, эквалайзер, Kahoot/ввод)
 *
 * Все скрипты: vanilla ES2020, без внешних зависимостей, с `lastSig`-защитой от
 * перерисовки при сообщениях чата и сохранением ввода, аудио и hover-состояний.
 */

export const SIGAME_CLIENT_SCRIPT = String.raw`(function () {
  var API = window.PARTY_API;
  if (!API) return;

  API.injectStyle('sigExtraCss',
    '.sig-episode-hero{position:relative;overflow:hidden;display:flex;align-items:center;justify-content:space-between;gap:16px;flex-wrap:wrap;' +
    'padding:18px 20px;border-radius:18px;border:2px solid rgba(250,204,21,0.68);' +
    'background:radial-gradient(circle at 12% 0%,rgba(56,189,248,0.28),transparent 48%),radial-gradient(circle at 88% 100%,rgba(250,204,21,0.22),transparent 52%),linear-gradient(145deg,#0d2670 0%,#06133d 62%,#091a4f 100%);' +
    'box-shadow:0 16px 38px rgba(0,0,0,0.52),inset 0 1px 0 rgba(255,255,255,0.22),0 0 32px rgba(250,204,21,0.14)}' +
    '.sig-episode-hero::after{content:"";position:absolute;top:0;bottom:0;width:45%;left:-55%;pointer-events:none;' +
    'background:linear-gradient(105deg,transparent 0%,rgba(254,240,138,0.12) 48%,transparent 100%);animation:sigSheen 5.5s ease-in-out infinite}' +
    '@keyframes sigSheen{0%,55%{left:-55%}100%{left:125%}}' +
    '.sig-episode-left{position:relative;z-index:1;display:flex;align-items:center;gap:14px;flex:1;min-width:240px}' +
    '.sig-episode-crest{width:54px;height:54px;border-radius:14px;flex-shrink:0;display:grid;place-items:center;' +
    'background:linear-gradient(155deg,#1d4ed8,#0b1c54);border:2px solid rgba(250,204,21,0.72);' +
    'box-shadow:0 6px 18px rgba(0,0,0,0.42),inset 0 1px 0 rgba(255,255,255,0.28)}' +
    '.sig-episode-info{display:flex;flex-direction:column;gap:4px;min-width:0}' +
    '.sig-episode-kicker{display:inline-flex;align-items:center;gap:7px;flex-wrap:wrap;font-family:var(--mono);font-size:10px;font-weight:800;letter-spacing:0.1em;text-transform:uppercase;color:#fde047}' +
    '.sig-episode-title{margin:0;font-family:var(--display);font-size:clamp(18px,2.5vw,26px);font-weight:800;color:#fff;line-height:1.18;text-shadow:0 2px 16px rgba(56,189,248,0.42)}' +
    '.sig-episode-meta{font-size:12px;color:#bfdbfe;display:flex;align-items:center;gap:8px;flex-wrap:wrap;font-weight:600}' +
    '.sig-episode-cta{position:relative;z-index:1;display:flex;flex-direction:column;align-items:flex-end;gap:6px}' +
    '.sig-air-btn{display:inline-flex;align-items:center;justify-content:center;gap:9px;padding:15px 28px;border-radius:15px;cursor:pointer;' +
    'border:2px solid #fef08a;background:linear-gradient(180deg,#fef08a 0%,#facc15 48%,#d97706 100%);color:#1b1002;' +
    'font-family:var(--display);font-size:clamp(15px,1.9vw,19px);font-weight:900;letter-spacing:0.06em;text-transform:uppercase;' +
    'box-shadow:0 6px 0 #92400e,0 12px 30px rgba(250,204,21,0.42),inset 0 2px 0 rgba(255,255,255,0.65);' +
    'transition:transform 0.08s,box-shadow 0.08s,filter 0.14s}' +
    '.sig-air-btn:hover:not(:disabled){filter:brightness(1.08);transform:translateY(-2px);box-shadow:0 8px 0 #92400e,0 16px 36px rgba(250,204,21,0.52),inset 0 2px 0 rgba(255,255,255,0.7)}' +
    '.sig-air-btn:active:not(:disabled){transform:translateY(4px);box-shadow:0 2px 0 #92400e,0 4px 14px rgba(250,204,21,0.34)}' +
    '.sig-catalog-wrap{display:flex;flex-direction:column;gap:10px}' +
    '.sig-pack-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(216px,1fr));gap:10px;padding:2px;align-items:stretch}' +
    '.sig-pack-card{position:relative;display:flex;flex-direction:column;justify-content:space-between;gap:7px;min-height:132px;height:100%;padding:11px 12px;border-radius:12px;' +
    'border:1.5px solid rgba(255,255,255,0.14);background:linear-gradient(160deg,rgba(15,32,78,0.88),rgba(8,15,38,0.94));' +
    'text-align:left;cursor:pointer;transition:transform 0.12s,border-color 0.16s,box-shadow 0.16s}' +
    '.sig-pack-card:hover:not(:disabled){transform:translateY(-2px);border-color:#60a5fa;box-shadow:0 8px 20px rgba(0,0,0,0.36)}' +
    '.sig-pack-card.active{border-color:#facc15;background:linear-gradient(155deg,rgba(30,58,138,0.95),rgba(19,34,82,0.98));' +
    'box-shadow:0 0 0 2px rgba(250,204,21,0.36),0 10px 24px rgba(250,204,21,0.18)}' +
    '.sig-pack-card:disabled{cursor:default;opacity:0.86}' +
    '.sig-pack-head{display:flex;align-items:center;justify-content:space-between;gap:6px;min-height:22px}' +
    '.sig-pack-sel{display:inline-flex;align-items:center;gap:3px;color:#fde047;font-family:var(--mono);font-size:10px;font-weight:800;letter-spacing:0.06em;text-transform:uppercase;flex-shrink:0}' +
    '.sig-pack-title{font-family:var(--display);font-size:12px;font-weight:700;color:#fff;line-height:1.34;min-height:calc(1.34em * 2);display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}' +
    '.sig-pack-foot{display:flex;flex-direction:column;gap:5px;margin-top:auto}' +
    '.sig-pack-meta{font-family:var(--mono);font-size:10px;color:#9eb2cf;display:flex;align-items:center;gap:5px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}' +
    '.sig-pack-tag{display:inline-flex;align-items:center;gap:4px;font-family:var(--mono);font-size:9.5px;font-weight:800;letter-spacing:0.06em;text-transform:uppercase;padding:2px 7px;border-radius:6px;' +
    'background:rgba(56,189,248,0.14);border:1px solid rgba(56,189,248,0.38);color:#bae6fd}' +
    '.sig-pack-tag .sig-ico{width:11px;height:11px;vertical-align:0}' +
    '.sig-pack-tag.siq{background:rgba(250,204,21,0.16);border-color:rgba(250,204,21,0.5);color:#fef08a}' +
    '.sig-pack-tag.music{background:rgba(245,158,11,0.16);border-color:rgba(245,158,11,0.48);color:#fde68a}' +
    '.sig-pack-tag.cat-games{background:rgba(56,189,248,0.15);border-color:rgba(56,189,248,0.42);color:#bae6fd}' +
    '.sig-pack-tag.cat-cinema{background:rgba(251,146,60,0.15);border-color:rgba(251,146,60,0.44);color:#fed7aa}' +
    '.sig-pack-tag.cat-memes{background:rgba(167,139,250,0.16);border-color:rgba(167,139,250,0.44);color:#ddd6fe}' +
    '.sig-pack-tag.cat-world{background:rgba(52,211,153,0.14);border-color:rgba(52,211,153,0.42);color:#a7f3d0}' +
    '.sig-pack-pills{display:flex;gap:4px;flex-wrap:nowrap;overflow:hidden;min-height:18px}' +
    '.sig-pack-pill{font-size:9.5px;font-weight:700;padding:1px 6px;border-radius:999px;background:rgba(255,255,255,0.07);color:#cbd5e1;white-space:nowrap;flex-shrink:0}' +
    '.sig-toolbar{display:flex;flex-direction:column;gap:7px}' +
    '.sig-search-row{display:flex;gap:8px;align-items:center;flex-wrap:wrap}' +
    '.sig-search-box{position:relative;flex:1;min-width:210px}' +
    '.sig-search-box input{width:100%;padding:8px 32px 8px 32px;font-size:13px}' +
    '.sig-search-ico{position:absolute;left:10px;top:50%;transform:translateY(-50%);font-size:13px;opacity:0.75;pointer-events:none}' +
    '.sig-search-clr{position:absolute;right:7px;top:50%;transform:translateY(-50%);border:0;background:rgba(255,255,255,0.1);' +
    'color:#e2e8f0;width:22px;height:22px;border-radius:50%;cursor:pointer;font-size:11px;display:grid;place-items:center}' +
    '.sig-search-clr:hover{background:rgba(255,255,255,0.22)}' +
    '.sig-chips{display:flex;gap:5px;flex-wrap:wrap}' +
    '.sig-chip{padding:5px 10px;border-radius:999px;border:1.5px solid rgba(255,255,255,0.15);background:rgba(12,24,58,0.82);' +
    'color:#cbd5e1;font-size:11.5px;font-weight:700;cursor:pointer;transition:transform 0.1s,border-color 0.14s,background 0.14s,color 0.14s}' +
    '.sig-chip:hover{border-color:#60a5fa;color:#fff;transform:translateY(-1px)}' +
    '.sig-chip.active{border-color:#facc15;background:linear-gradient(135deg,rgba(250,204,21,0.24),rgba(56,189,248,0.18));color:#fef08a;box-shadow:0 0 12px rgba(250,204,21,0.2)}' +
    '.sig-pack-tabs{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px;padding:4px;border-radius:14px;' +
    'background:rgba(4,10,28,0.78);border:1.5px solid rgba(96,165,250,0.28)}' +
    '.sig-pack-tab{display:flex;align-items:center;justify-content:center;gap:7px;padding:10px 12px;border-radius:10px;' +
    'border:1.5px solid transparent;background:transparent;color:#9eb2cf;font-family:var(--display);font-size:12.5px;font-weight:800;' +
    'cursor:pointer;text-align:center;line-height:1.25;transition:background 0.14s,border-color 0.14s,color 0.14s,box-shadow 0.14s,transform 0.1s}' +
    '.sig-pack-tab:hover:not(.active){background:rgba(56,189,248,0.1);color:#e2e8f0;border-color:rgba(96,165,250,0.34)}' +
    '.sig-pack-tab.active{background:linear-gradient(135deg,rgba(30,58,138,0.96),rgba(17,36,88,0.98));border-color:#facc15;color:#fef08a;' +
    'box-shadow:0 0 0 1px rgba(250,204,21,0.32),0 6px 18px rgba(250,204,21,0.16)}' +
    '.sig-comm-pane{display:flex;flex-direction:column;gap:10px}' +
    '.sig-comm-subbar{display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap}' +
    '.sig-comm-stat{font-size:11px;color:#93c5fd;font-weight:700}' +
    '.sig-comm-qchip{background:rgba(30,58,138,0.45);border-color:rgba(96,165,250,0.28);color:#dbeafe;font-size:11px;padding:4px 9px}' +
    '.sig-comm-qchip:hover{border-color:#38bdf8;background:rgba(37,99,235,0.42);color:#fff}' +
    '.sig-comm-qchip.active{border-color:#38bdf8;background:rgba(56,189,248,0.24);color:#e0f2fe;box-shadow:0 0 10px rgba(56,189,248,0.22)}' +
    '.sig-comm-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(252px,1fr));gap:10px;padding:2px;align-items:stretch}' +
    '.sig-comm-card{position:relative;display:flex;flex-direction:column;justify-content:space-between;gap:8px;min-height:178px;height:100%;padding:11px 12px;border-radius:13px;' +
    'border:1.5px solid rgba(96,165,250,0.24);background:linear-gradient(160deg,rgba(15,32,78,0.9),rgba(7,14,36,0.96));' +
    'transition:transform 0.12s,border-color 0.16s,box-shadow 0.16s}' +
    '.sig-comm-card:hover{transform:translateY(-2px);border-color:rgba(96,165,250,0.68);box-shadow:0 10px 24px rgba(0,0,0,0.4)}' +
    '.sig-comm-card.selected{border-color:#facc15;box-shadow:0 0 0 2px rgba(250,204,21,0.32),0 10px 24px rgba(250,204,21,0.16)}' +
    '.sig-comm-head{display:flex;flex-direction:column;gap:4px}' +
    '.sig-comm-title{font-family:var(--display);font-size:12.5px;font-weight:800;color:#fff;line-height:1.3;min-height:calc(1.3em * 2);display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden;word-break:break-word}' +
    '.sig-comm-author{display:inline-flex;align-items:center;gap:5px;font-size:11px;color:#93c5fd;font-weight:600;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}' +
    '.sig-comm-metrics{display:flex;align-items:center;gap:5px;flex-wrap:wrap;font-size:10.5px;color:#cbd5e1;font-family:var(--mono)}' +
    '.sig-comm-badge{padding:2px 6px;border-radius:999px;background:rgba(255,255,255,0.07);border:1px solid rgba(255,255,255,0.12);color:#e2e8f0;font-weight:700}' +
    '.sig-comm-badge.size{background:rgba(56,189,248,0.13);border-color:rgba(56,189,248,0.35);color:#bae6fd}' +
    '.sig-comm-media{font-size:11px;color:#9eb2cf;display:flex;align-items:center;gap:8px;flex-wrap:wrap;font-family:var(--mono)}' +
    '.sig-comm-mitem{display:inline-flex;align-items:center;gap:4px}' +
    '.sig-comm-themes{display:flex;gap:4px;flex-wrap:wrap;margin-top:2px}' +
    '.sig-comm-theme{font-size:10px;font-weight:600;padding:2px 6px;border-radius:7px;background:rgba(255,255,255,0.06);border:1px solid rgba(255,255,255,0.09);color:#cbd5e1;max-width:100%;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}' +
    '.sig-comm-act{width:100%;justify-content:center;margin-top:2px}' +
    '.sig-comm-state{grid-column:1/-1;padding:24px 16px;border-radius:14px;text-align:center;border:1.5px dashed rgba(96,165,250,0.3);' +
    'background:rgba(8,16,38,0.68);display:flex;flex-direction:column;align-items:center;gap:8px;color:#cbd5e1;font-size:13px}' +
    '.sig-import-drawer>summary{color:#fef08a !important;font-family:var(--display);font-size:12px;font-weight:800;letter-spacing:0.01em}' +
    '.sig-import-drawer>summary::after{content:"Открыть ▾" !important}' +
    '.sig-import-drawer[open]>summary::after{content:"Свернуть ▴" !important}' +
    '.sig-url-bar{display:flex;flex-direction:column;gap:8px;padding:12px 14px;border-radius:14px;' +
    'background:linear-gradient(135deg,rgba(12,28,70,0.88),rgba(8,16,40,0.94));border:1.5px solid rgba(56,189,248,0.38)}' +
    '.sig-url-form{display:flex;gap:8px;flex-wrap:wrap;align-items:center}' +
    '.sig-url-form input{flex:1;min-width:210px}' +
    '.sig-music-gen{position:relative;display:flex;flex-direction:column;gap:9px;padding:13px 15px;border-radius:14px;' +
    'border:1.5px solid rgba(245,158,11,0.44);' +
    'background:radial-gradient(circle at 8% 0%,rgba(245,158,11,0.14),transparent 54%),radial-gradient(circle at 92% 100%,rgba(56,189,248,0.16),transparent 52%),linear-gradient(135deg,rgba(18,32,74,0.92),rgba(10,18,46,0.96));' +
    'box-shadow:0 8px 24px rgba(0,0,0,0.36),inset 0 1px 0 rgba(255,255,255,0.1)}' +
    '.sig-music-form{display:flex;gap:8px;flex-wrap:wrap;align-items:center}' +
    '.sig-music-form input{flex:1;min-width:210px}' +
    '.sig-ico{width:14px;height:14px;flex-shrink:0;display:inline-block;vertical-align:-2px}' +
    '.sig-ico-xl{width:40px;height:40px;flex-shrink:0;display:inline-block;color:#fde047}' +
    '.sig-ico-buzz{width:28px;height:28px;flex-shrink:0;display:inline-block}' +
    '.sig-special-crest{width:68px;height:68px;border-radius:18px;display:grid;place-items:center;background:rgba(250,204,21,0.14);border:1.5px solid rgba(250,204,21,0.52);color:#fde047;box-shadow:0 8px 22px rgba(0,0,0,0.38)}' +
    '.sig-rank-tag{display:inline-flex;align-items:center;justify-content:center;padding:3px 10px;border-radius:999px;font-family:var(--mono);font-size:13px;font-weight:800;letter-spacing:0.06em;background:rgba(255,255,255,0.08);border:1px solid rgba(255,255,255,0.18);color:#e2e8f0}' +
    '.sig-pod.r1 .sig-rank-tag{background:rgba(250,204,21,0.2);border-color:#facc15;color:#fef08a}' +
    '.sig-pod.r2 .sig-rank-tag{background:rgba(203,213,225,0.18);border-color:#cbd5e1;color:#f1f5f9}' +
    '.sig-pod.r3 .sig-rank-tag{background:rgba(251,146,60,0.18);border-color:#fb923c;color:#fed7aa}' +
    '.sig-media-status{padding:7px 12px;border-radius:10px;background:rgba(251,113,133,0.14);border:1px solid rgba(251,113,133,0.45);color:#fecdd3;font-size:12px;font-weight:700;text-align:center}' +
    '.sig-spin{display:inline-block;width:14px;height:14px;border:2px solid rgba(255,255,255,0.3);border-top-color:#fff;border-radius:50%;animation:sigSpin 0.7s linear infinite;vertical-align:-2px;margin-right:6px}' +
    '@keyframes sigSpin{to{transform:rotate(360deg)}}' +
    '.sig-studio-banner{position:relative;overflow:hidden;padding:12px 16px;border-radius:14px;' +
    'border:1.5px solid rgba(250,204,21,0.52);' +
    'background:radial-gradient(circle at 18% 0%,rgba(56,189,248,0.26),transparent 52%),radial-gradient(circle at 86% 100%,rgba(250,204,21,0.2),transparent 52%),linear-gradient(135deg,#0b1c52 0%,#071133 65%,#0d1b4a 100%);' +
    'box-shadow:0 10px 26px rgba(0,0,0,0.42),inset 0 1px 0 rgba(255,255,255,0.14);display:flex;flex-direction:column;gap:8px}' +
    '.sig-live-badge{display:inline-flex;align-items:center;gap:7px;padding:4px 11px;border-radius:999px;' +
    'background:rgba(239,68,68,0.2);border:1px solid rgba(248,113,113,0.68);color:#fecaca;' +
    'font-family:var(--mono);font-size:10px;font-weight:800;letter-spacing:0.08em;text-transform:uppercase}' +
    '.sig-live-dot{width:7px;height:7px;border-radius:50%;background:#ef4444;box-shadow:0 0 10px #ef4444;animation:sigLivePulse 1.05s ease-in-out infinite alternate}' +
    '@keyframes sigLivePulse{from{opacity:0.42;transform:scale(0.85)}to{opacity:1;transform:scale(1.18)}}' +
    '.sig-studio-title{margin:0;font-family:var(--display);font-size:clamp(17px,2.2vw,23px);font-weight:800;letter-spacing:0.01em;color:#fff;text-shadow:0 2px 14px rgba(56,189,248,0.42)}' +
    '.sig-dropzone{position:relative;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:5px;' +
    'padding:14px 12px;border-radius:14px;text-align:center;cursor:pointer;' +
    'border:2px dashed rgba(250,204,21,0.52);background:linear-gradient(135deg,rgba(29,78,216,0.14),rgba(250,204,21,0.08));' +
    'transition:border-color 0.16s,background 0.16s,transform 0.14s}' +
    '.sig-dropzone:hover,.sig-dropzone.drag-over{border-color:#fde047;background:linear-gradient(135deg,rgba(37,99,235,0.28),rgba(250,204,21,0.18));transform:translateY(-1px)}' +
    '.sig-dropzone.uploading{pointer-events:none;opacity:0.78}' +
    '.sig-dropzone input[type=file]{position:absolute;inset:0;opacity:0;cursor:pointer;width:100%;height:100%}' +

    /* ── TV Studio Player Lecterns (Jeopardy Stands + Status Lamp + LED Score) ── */
    '.sig-score-strip{display:flex;gap:10px;flex-wrap:wrap;justify-content:center}' +
    '.sig-lectern{position:relative;flex:1 1 138px;min-width:128px;max-width:215px;display:flex;flex-direction:column;gap:6px;' +
    'padding:11px 10px 9px;border-radius:13px 13px 9px 9px;overflow:hidden;' +
    'background:linear-gradient(180deg,#12296e 0%,#081642 60%,#040c29 100%);' +
    'border:1.5px solid rgba(148,163,184,0.34);' +
    'box-shadow:0 8px 20px rgba(0,0,0,0.46),inset 0 1px 0 rgba(255,255,255,0.18),inset 0 -3px 0 rgba(0,0,0,0.55);' +
    'transition:transform 0.16s,border-color 0.18s,box-shadow 0.18s}' +
    '.sig-lectern-lamp{position:absolute;top:0;left:12px;right:12px;height:4px;border-radius:0 0 4px 4px;' +
    'background:rgba(96,165,250,0.32);transition:background 0.18s,box-shadow 0.18s}' +
    '.sig-lectern.chooser{border-color:#facc15;box-shadow:0 0 22px rgba(250,204,21,0.28),0 8px 22px rgba(0,0,0,0.5),inset 0 1px 0 rgba(254,240,138,0.4)}' +
    '.sig-lectern.chooser .sig-lectern-lamp{background:linear-gradient(90deg,#f59e0b,#fef08a,#f59e0b);box-shadow:0 0 16px rgba(250,204,21,0.95),0 3px 12px rgba(250,204,21,0.6)}' +
    '.sig-lectern.buzzed{border-color:#22d3ee;transform:translateY(-3px);box-shadow:0 0 28px rgba(34,211,238,0.44),0 10px 24px rgba(0,0,0,0.55)}' +
    '.sig-lectern.buzzed .sig-lectern-lamp{background:linear-gradient(90deg,#06b6d4,#a5f3fc,#06b6d4);box-shadow:0 0 18px #22d3ee,0 4px 16px rgba(34,211,238,0.85);animation:sigLampPulse 0.55s ease-in-out infinite alternate}' +
    '@keyframes sigLampPulse{from{opacity:0.65;filter:brightness(0.9)}to{opacity:1;filter:brightness(1.35)}}' +
    '.sig-lectern.me{box-shadow:inset 0 0 0 1px rgba(255,255,255,0.42),0 8px 20px rgba(0,0,0,0.48)}' +
    '.sig-lectern.chooser.me{box-shadow:inset 0 0 0 1px rgba(254,240,138,0.65),0 0 24px rgba(250,204,21,0.32),0 8px 22px rgba(0,0,0,0.5)}' +
    '.sig-lectern.buzzed.me{box-shadow:inset 0 0 0 1px rgba(165,243,252,0.75),0 0 28px rgba(34,211,238,0.46),0 10px 24px rgba(0,0,0,0.55)}' +
    '.sig-lectern-led{display:flex;align-items:baseline;justify-content:center;gap:6px;padding:5px 8px;border-radius:7px;' +
    'background:linear-gradient(180deg,#020718 0%,#051030 100%);border:1px solid rgba(56,189,248,0.32);' +
    'box-shadow:inset 0 2px 8px rgba(0,0,0,0.85)}' +
    '.sig-score-val{font-family:var(--mono);font-variant-numeric:tabular-nums;font-size:18px;font-weight:800;letter-spacing:0.04em;color:#fde047;text-shadow:0 0 10px rgba(250,204,21,0.52);line-height:1.1}' +
    '.sig-score-val.neg{color:#fb7185;text-shadow:0 0 10px rgba(251,113,133,0.55)}' +
    '.sig-lectern-delta{font-family:var(--mono);font-variant-numeric:tabular-nums;font-size:10.5px;font-weight:800}' +
    '.sig-lectern-plate{display:flex;align-items:center;justify-content:center;gap:6px;font-size:11.5px;font-weight:800;color:#e8f1ff;min-width:0}' +
    '.sig-lectern-name{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}' +

    /* ── 3D TV Studio Game Board ── */
    '.sig-board-wrap{overflow-x:auto;border-radius:16px;padding:10px;' +
    'background:linear-gradient(180deg,#081748 0%,#040b29 100%);' +
    'border:2px solid rgba(250,204,21,0.58);box-shadow:0 18px 44px rgba(0,0,0,0.56),inset 0 0 38px rgba(37,99,235,0.28)}' +
    '.sig-board{display:flex;flex-direction:column;gap:8px;min-width:560px}' +
    '.sig-row{display:grid;gap:8px;align-items:stretch}' +
    '.sig-theme{display:flex;align-items:center;padding:10px 13px;border-radius:11px;' +
    'background:linear-gradient(135deg,#132c75 0%,#0b1a4d 100%);border:1.5px solid rgba(96,165,250,0.45);' +
    'font-family:var(--display);font-size:clamp(11px,1.25vw,13px);font-weight:700;color:#eef6ff;line-height:1.25;' +
    'text-shadow:0 2px 8px rgba(0,0,0,0.55);box-shadow:inset 0 1px 0 rgba(255,255,255,0.14)}' +
    '.sig-cell{min-height:58px;border-radius:11px;border:2px solid rgba(250,204,21,0.62);' +
    'background:linear-gradient(165deg,#2563eb 0%,#1e3a8a 56%,#132154 100%);' +
    'font-family:var(--display);font-variant-numeric:tabular-nums;font-size:clamp(15px,2vw,22px);font-weight:800;color:#fde047;' +
    'text-shadow:0 2px 10px rgba(0,0,0,0.7);cursor:pointer;display:grid;place-items:center;' +
    'box-shadow:inset 0 1px 0 rgba(255,255,255,0.28),0 4px 0 #09153f;' +
    'transition:transform 0.12s,box-shadow 0.14s,border-color 0.14s,filter 0.14s}' +
    '.sig-cell:hover:not(:disabled){transform:translateY(-2px) scale(1.03);border-color:#fef08a;filter:brightness(1.16);' +
    'box-shadow:inset 0 1px 0 rgba(255,255,255,0.4),0 6px 0 #09153f,0 0 24px rgba(250,204,21,0.48)}' +
    '.sig-cell:active:not(:disabled),.sig-cell.picking{transform:translateY(2px) scale(0.98);border-color:#fff;filter:brightness(1.3);' +
    'box-shadow:0 1px 0 #09153f,0 0 32px rgba(254,240,138,0.85)}' +
    '.sig-cell:disabled:not(.used){cursor:default;opacity:0.88}' +
    '.sig-cell.used{background:rgba(7,15,42,0.48);border-color:rgba(255,255,255,0.07);color:transparent;cursor:default;pointer-events:none;opacity:0.28;box-shadow:none}' +

    '.sig-special-card{padding:clamp(20px,3vw,30px);border-radius:20px;text-align:center;' +
    'display:flex;flex-direction:column;align-items:center;gap:14px}' +
    '.sig-special-card.cat{background:linear-gradient(145deg,rgba(168,85,247,0.24),rgba(234,179,8,0.14),rgba(10,18,44,0.95));' +
    'border:2px solid rgba(250,204,21,0.7);box-shadow:0 0 36px rgba(168,85,247,0.24)}' +
    '.sig-special-card.stake{background:linear-gradient(145deg,rgba(250,204,21,0.24),rgba(249,115,22,0.14),rgba(10,18,44,0.95));' +
    'border:2px solid rgba(250,204,21,0.78);box-shadow:0 0 36px rgba(250,204,21,0.24)}' +
    '.sig-cat-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(175px,1fr));gap:10px;width:100%;max-width:680px}' +
    '.sig-cat-btn{display:flex;align-items:center;gap:10px;padding:12px 14px;border-radius:14px;cursor:pointer;' +
    'border:1.5px solid rgba(250,204,21,0.42);background:rgba(15,23,54,0.88);color:#fff;font-weight:800;text-align:left;' +
    'transition:transform 0.12s,border-color 0.14s,background 0.14s}' +
    '.sig-cat-btn:hover{transform:translateY(-2px);border-color:#fde047;background:rgba(30,58,138,0.88)}' +
    '.sig-q-stage{position:relative;padding:clamp(20px,3vw,32px);border-radius:20px;text-align:center;' +
    'background:linear-gradient(160deg,#0f2768 0%,#08143b 65%,#060d28 100%);' +
    'border:2px solid rgba(250,204,21,0.58);box-shadow:0 16px 40px rgba(0,0,0,0.48),inset 0 0 42px rgba(37,99,235,0.22);' +
    'display:flex;flex-direction:column;align-items:center;gap:16px;transition:box-shadow 0.2s,border-color 0.2s}' +
    '.sig-q-stage.buzz-flash{border-color:#22d3ee;box-shadow:0 0 56px rgba(34,211,238,0.55),inset 0 0 60px rgba(250,204,21,0.28)}' +
    '.sig-q-text{margin:0;font-family:var(--display);font-size:clamp(17px,2.5vw,26px);font-weight:700;line-height:1.4;color:#fff;max-width:780px}' +
    '.sig-price-pill{display:inline-flex;align-items:center;gap:6px;padding:6px 14px;border-radius:999px;' +
    'background:linear-gradient(135deg,#fde047,#f59e0b);color:#1f1202;font-family:var(--display);font-variant-numeric:tabular-nums;font-size:13px;font-weight:800;' +
    'box-shadow:0 0 20px rgba(250,204,21,0.4)}' +
    '.sig-progress{width:100%;height:7px;border-radius:999px;background:rgba(255,255,255,0.1);overflow:hidden}' +
    '.sig-progress-fill{height:100%;border-radius:999px;background:linear-gradient(90deg,#38bdf8,#facc15);transition:width 0.45s linear}' +
    '.sig-media-box{width:100%;max-width:640px;display:flex;flex-direction:column;align-items:center;gap:10px}' +
    '.sig-media-img{max-width:100%;max-height:360px;border-radius:14px;border:2px solid rgba(255,255,255,0.2);object-fit:contain;background:#030712;box-shadow:0 12px 30px rgba(0,0,0,0.5)}' +
    '.sig-media-video{width:100%;max-height:360px;border-radius:14px;border:2px solid rgba(255,255,255,0.2);background:#000}' +
    '.sig-media-audio{width:100%;max-width:480px}' +
    '.sig-vol-bar{display:flex;align-items:center;gap:10px;padding:7px 13px;border-radius:12px;background:rgba(4,9,24,0.76);border:1px solid rgba(255,255,255,0.14);font-size:12px;font-weight:700}' +
    '.sig-vol-bar input[type=range]{width:120px;accent-color:#facc15;cursor:pointer}' +

    /* ── Physical 3D Red Dome Studio Buzzer (148x148px + Brushed Chrome Ring) ── */
    '.sig-buzzer-wrap{display:flex;flex-direction:column;align-items:center;gap:12px;padding:6px 0}' +
    '.sig-buzzer-ring{position:relative;display:grid;place-items:center;padding:12px;border-radius:50%;' +
    'background:conic-gradient(from 32deg,#e2e8f0 0deg,#475569 55deg,#f8fafc 118deg,#64748b 185deg,#cbd5e1 248deg,#334155 312deg,#e2e8f0 360deg);' +
    'border:2px solid #94a3b8;box-shadow:0 16px 36px rgba(0,0,0,0.68),0 0 42px rgba(239,68,68,0.24),inset 0 2px 3px rgba(255,255,255,0.78),inset 0 -3px 6px rgba(15,23,42,0.72)}' +
    '.sig-buzzer-ring::before{content:"";position:absolute;inset:7px;border-radius:50%;background:radial-gradient(circle,#1e293b,#090d16);box-shadow:inset 0 4px 10px rgba(0,0,0,0.9)}' +
    '.sig-buzz-btn{position:relative;z-index:2;width:148px;height:148px;border-radius:50%;border:2px solid rgba(254,202,202,0.55);cursor:pointer;' +
    'display:flex;flex-direction:column;align-items:center;justify-content:center;gap:2px;padding:0;user-select:none;' +
    'background:radial-gradient(circle at 34% 26%,#ff9e9e 0%,#ef4444 26%,#dc2626 58%,#991b1b 88%,#7f1d1d 100%);color:#fff;' +
    'font-family:var(--display);font-size:15px;font-weight:900;letter-spacing:0.05em;text-shadow:0 2px 6px rgba(69,10,10,0.9);' +
    'box-shadow:0 10px 0 #7f1d1d,0 18px 34px rgba(220,38,38,0.55),inset 0 -8px 16px rgba(69,10,10,0.65),inset 0 3px 6px rgba(255,255,255,0.4);' +
    'animation:sigBuzzGlow 1.25s ease-in-out infinite alternate;transition:transform 0.06s cubic-bezier(0.22,1,0.36,1),box-shadow 0.06s,filter 0.12s}' +
    '.sig-buzz-btn::before{content:"";position:absolute;top:14px;left:26px;width:54px;height:28px;border-radius:50%;pointer-events:none;' +
    'background:radial-gradient(ellipse at 50% 40%,rgba(255,255,255,0.72) 0%,rgba(255,255,255,0.18) 58%,transparent 100%);transform:rotate(-20deg)}' +
    '.sig-buzz-btn:hover:not(:disabled){filter:brightness(1.1);transform:translateY(-2px);' +
    'box-shadow:0 12px 0 #7f1d1d,0 22px 42px rgba(239,68,68,0.68),inset 0 -8px 16px rgba(69,10,10,0.65),inset 0 3px 8px rgba(255,255,255,0.48)}' +
    '.sig-buzz-btn:active:not(:disabled),.sig-buzz-btn.pressed{transform:translateY(7px) !important;animation:none;' +
    'box-shadow:0 3px 0 #7f1d1d,0 6px 16px rgba(220,38,38,0.5),inset 0 -3px 8px rgba(69,10,10,0.75),inset 0 2px 4px rgba(255,255,255,0.3) !important}' +
    '.sig-buzz-btn:disabled{opacity:0.45;cursor:not-allowed;animation:none}' +
    '.sig-buzz-bolt{font-size:28px;line-height:1;filter:drop-shadow(0 2px 6px rgba(0,0,0,0.5))}' +
    '.sig-buzz-kbd{display:inline-flex;align-items:center;gap:6px;padding:4px 12px;border-radius:999px;' +
    'background:rgba(4,9,24,0.72);border:1px solid rgba(250,204,21,0.35);font-family:var(--mono);font-size:11px;font-weight:700;color:#cbd5e1}' +
    '.sig-buzz-kbd kbd{padding:1px 7px;border-radius:5px;background:rgba(250,204,21,0.18);border:1px solid rgba(250,204,21,0.55);color:#fef08a;font-weight:800}' +
    '@keyframes sigBuzzGlow{from{box-shadow:0 10px 0 #7f1d1d,0 14px 28px rgba(239,68,68,0.45),inset 0 -8px 16px rgba(69,10,10,0.65),inset 0 3px 6px rgba(255,255,255,0.4)}to{box-shadow:0 10px 0 #7f1d1d,0 20px 44px rgba(250,204,21,0.62),inset 0 -8px 16px rgba(69,10,10,0.65),inset 0 3px 8px rgba(255,255,255,0.5)}}' +

    '.sig-ans-box{width:min(560px,100%);display:flex;flex-direction:column;gap:10px;padding:16px;border-radius:16px;' +
    'background:rgba(56,189,248,0.14);border:2px solid #38bdf8;box-shadow:0 0 26px rgba(56,189,248,0.22)}' +
    '.sig-ans-form{display:flex;gap:8px;flex-wrap:wrap}' +
    '.sig-ans-form input{flex:1;min-width:200px;font-size:16px;padding:12px 14px}' +
    '.sig-reveal-ans{padding:16px 20px;border-radius:16px;width:100%;max-width:680px;text-align:center;' +
    'background:linear-gradient(135deg,rgba(52,211,153,0.2),rgba(16,185,129,0.08));border:2px solid rgba(52,211,153,0.65)}' +
    '.sig-attempt-row{display:flex;align-items:center;gap:8px;padding:9px 12px;border-radius:12px;font-size:13px;font-weight:700;' +
    'background:rgba(255,255,255,0.05);border:1.5px solid rgba(255,255,255,0.12)}' +
    '.sig-attempt-row.ok{border-color:#34d399;background:rgba(52,211,153,0.14)}' +
    '.sig-attempt-row.bad{border-color:#fb7185;background:rgba(251,113,133,0.14)}' +
    '.sig-appeal-box{display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap;padding:13px 16px;' +
    'border-radius:14px;background:rgba(250,204,21,0.12);border:1.5px solid rgba(250,204,21,0.55)}' +
    '.sig-podium{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:10px;align-items:end;margin:14px 0}' +
    '.sig-pod{border-radius:16px;padding:14px 10px;text-align:center;border:1.5px solid var(--line);background:rgba(255,255,255,0.05)}' +
    '.sig-pod.r1{border-color:#facc15;background:linear-gradient(180deg,rgba(250,204,21,0.25),rgba(15,23,42,0.92));padding-top:24px}' +
    '.sig-pod.r2{border-color:#cbd5e1;background:linear-gradient(180deg,rgba(203,213,225,0.16),rgba(15,23,42,0.92))}' +
    '.sig-pod.r3{border-color:#fb923c;background:linear-gradient(180deg,rgba(251,146,60,0.16),rgba(15,23,42,0.92))}' +
    '@media(max-width:680px){.sig-podium{grid-template-columns:1fr}.sig-board{min-width:460px}.sig-episode-cta{width:100%;align-items:stretch}.sig-air-btn{width:100%}.sig-pack-tabs{grid-template-columns:1fr}}'
  );

  var LS_VOL = 'giga_sig_vol_v1';
  var savedVol = Number(localStorage.getItem(LS_VOL));
  if (!isFinite(savedVol) || savedVol < 0 || savedVol > 1) savedVol = 0.75;

  var lastSig = '';
  var lastPhase = '';
  var mountedKey = '';
  var uploadingSiq = false;
  var uploadStatusText = '';
  var importingUrl = false;
  var generatingMusicPack = false;
  var packSearch = '';
  var packFilter = 'all';
  var siqUrlDraft = '';
  var musicQueryDraft = '';
  var lastLobbyPacksSig = '';
  var buzzInFlight = false;
  var lastAutoplayedQId = '';
  var stakeDraft = 100;
  var importDrawerOpen = false;
  var rulesDrawerOpen = false;
  var packTab = 'local';
  var commQuery = '';
  var commSort = 'popular';
  var commLoading = false;
  var commError = '';
  var commTotal = 0;
  var commItems = [];
  var commImportingId = '';
  var commLoadedOnce = false;
  var commReqSeq = 0;
  var commImportedMap = {};

  var PACK_FILTERS = [
    { id: 'all', label: 'Все' },
    { id: 'games', label: 'Игры' },
    { id: 'cinema', label: 'Кино/Аниме' },
    { id: 'music', label: 'Музыка' },
    { id: 'memes', label: 'Мемы/IT' },
    { id: 'siq', label: 'Загруженные .siq' },
  ];

  var SIG_ICON_PATHS = {
    play: '<polygon points="6 4 20 12 6 20 6 4" fill="currentColor"/>',
    search: '<circle cx="11" cy="11" r="7"/><line x1="21" y1="21" x2="16.65" y2="16.65"/>',
    refresh: '<polyline points="1 4 1 10 7 10"/><path d="M3.51 15a9 9 0 1 0 2.13-9.36L1 10"/>',
    bolt: '<polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2"/>',
    link: '<path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71"/><path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71"/>',
    spark: '<path d="M12 2l2.4 7.2L22 12l-7.6 2.8L12 22l-2.4-7.2L2 12l7.6-2.8z"/>',
    skip: '<polygon points="5 4 15 12 5 20 5 4"/><line x1="19" y1="5" x2="19" y2="19"/>',
    scale: '<line x1="12" y1="3" x2="12" y2="21"/><path d="M5 7h14"/><path d="M5 7l-3 7h6l-3-7z"/><path d="M19 7l-3 7h6l-3-7z"/><line x1="8" y1="21" x2="16" y2="21"/>',
    globe: '<circle cx="12" cy="12" r="9"/><line x1="3" y1="12" x2="21" y2="12"/><path d="M12 3a14 14 0 0 1 0 18"/><path d="M12 3a14 14 0 0 0 0 18"/>',
    layers: '<polygon points="12 2 2 7 12 12 22 7 12 2"/><polyline points="2 17 12 22 22 17"/><polyline points="2 12 12 17 22 12"/>',
    flame: '<path d="M12 2c.5 4-3 6-3 10a5 5 0 0 0 10 0c0-3-2-5.5-3.5-7.5-.3 1.8-1.5 2.5-2.5 2.5 0-2-.2-3.8-1-5z"/>',
    clock: '<circle cx="12" cy="12" r="9"/><polyline points="12 7 12 12 15 14"/>',
    coins: '<circle cx="9" cy="9" r="6"/><path d="M15 9a6 6 0 1 1-6 6"/>',
    check: '<polyline points="20 6 9 17 4 12"/>',
    volume: '<polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/><path d="M15.54 8.46a5 5 0 0 1 0 7.07"/>',
    music: '<path d="M9 18V5l12-2v13"/><circle cx="6" cy="18" r="3"/><circle cx="18" cy="16" r="3"/>',
    upload: '<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="17 8 12 3 7 8"/><line x1="12" y1="3" x2="12" y2="15"/>',
    arrowRight: '<line x1="5" y1="12" x2="19" y2="12"/><polyline points="12 5 19 12 12 19"/>',
    gamepad: '<rect x="2" y="6" width="20" height="12" rx="4"/><line x1="6" y1="12" x2="10" y2="12"/><line x1="8" y1="10" x2="8" y2="14"/><circle cx="15.5" cy="11" r="1"/><circle cx="17.5" cy="13" r="1"/>',
    film: '<rect x="2" y="4" width="20" height="16" rx="2"/><line x1="7" y1="4" x2="7" y2="20"/><line x1="17" y1="4" x2="17" y2="20"/><line x1="2" y1="12" x2="22" y2="12"/>',
    cpu: '<rect x="5" y="5" width="14" height="14" rx="2"/><rect x="9" y="9" width="6" height="6"/><line x1="9" y1="2" x2="9" y2="5"/><line x1="15" y1="2" x2="15" y2="5"/><line x1="9" y1="19" x2="9" y2="22"/><line x1="15" y1="19" x2="15" y2="22"/><line x1="2" y1="9" x2="5" y2="9"/><line x1="2" y1="15" x2="5" y2="15"/><line x1="19" y1="9" x2="22" y2="9"/><line x1="19" y1="15" x2="22" y2="15"/>',
    folder: '<path d="M22 19a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5l2 3h9a2 2 0 0 1 2 2z"/>',
    tv: '<rect x="2" y="7" width="20" height="14" rx="2"/><polyline points="17 2 12 7 7 2"/>',
    user: '<path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/>',
    image: '<rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="8.5" cy="8.5" r="1.5"/><polyline points="21 15 16 10 5 21"/>',
    video: '<polygon points="23 7 16 12 23 17 23 7"/><rect x="1" y="5" width="15" height="14" rx="2"/>',
    target: '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1.5"/>',
    mic: '<path d="M12 2a3 3 0 0 0-3 3v7a3 3 0 0 0 6 0V5a3 3 0 0 0-3-3z"/><path d="M19 10v2a7 7 0 0 1-14 0v-2"/><line x1="12" y1="19" x2="12" y2="22"/>',
    trophy: '<path d="M6 9H4.5a2.5 2.5 0 0 1 0-5H6"/><path d="M18 9h1.5a2.5 2.5 0 0 0 0-5H18"/><path d="M4 22h16"/><path d="M10 14.66V17c0 .55-.47.98-.97 1.21C7.85 18.75 7 20.24 7 22"/><path d="M14 14.66V17c0 .55.47.98.97 1.21C16.15 18.75 17 20.24 17 22"/><path d="M18 2H6v7a6 6 0 0 0 12 0V2Z"/>',
    gift: '<polyline points="20 12 20 22 4 22 4 12"/><rect x="2" y="7" width="20" height="5"/><line x1="12" y1="22" x2="12" y2="7"/><path d="M12 7H7.5a2.5 2.5 0 0 1 0-5C11 2 12 7 12 7z"/><path d="M12 7h4.5a2.5 2.5 0 0 0 0-5C13 2 12 7 12 7z"/>',
    x: '<line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/>',
  };

  function sigIcon(name, cls) {
    var path = SIG_ICON_PATHS[name] || SIG_ICON_PATHS.play;
    return '<svg class="' + (cls || 'sig-ico') + '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + path + '</svg>';
  }

  function stripLeadingEmoji(str) {
    var raw = String(str || '');
    var cleaned = raw.replace(/^(?:[\u2300-\u27BF\uFE0E\uFE0F\u200D]|[\uD83C-\uDBFF][\uDC00-\uDFFF]|\s)+/, '').trim();
    return cleaned || raw.trim();
  }

  function packCategoryInfo(pk) {
    var src = (pk && (pk.source || (pk.builtin ? 'builtin' : 'siq'))) || 'builtin';
    var cat = (pk && pk.category ? String(pk.category) : '').toLowerCase();
    if (src === 'music') return { cls: 'sig-pack-tag music', icon: 'music', label: 'AUDIO' };
    if (src === 'siq' || (pk && !pk.builtin)) return { cls: 'sig-pack-tag siq', icon: 'folder', label: '.SIQ' };
    if (cat === 'games') return { cls: 'sig-pack-tag cat-games', icon: 'gamepad', label: 'GAMES' };
    if (cat === 'cinema') return { cls: 'sig-pack-tag cat-cinema', icon: 'film', label: 'CINEMA' };
    if (cat === 'music') return { cls: 'sig-pack-tag music', icon: 'music', label: 'MUSIC' };
    if (cat === 'memes') return { cls: 'sig-pack-tag cat-memes', icon: 'cpu', label: 'MEMES / IT' };
    if (cat === 'world') return { cls: 'sig-pack-tag cat-world', icon: 'globe', label: 'WORLD' };
    return { cls: 'sig-pack-tag', icon: 'tv', label: 'STUDIO' };
  }

  function episodeTagHtml(pack) {
    var info = packCategoryInfo(pack);
    return sigIcon(info.icon) + ' ' + info.label;
  }

  var COMM_SORTS = [
    { id: 'popular', icon: 'flame', label: 'Популярные' },
    { id: 'newest', icon: 'clock', label: 'Новые' },
    { id: 'small', icon: 'bolt', label: 'Лёгкие' },
  ];

  var COMM_QUICK_CHIPS = ['Аниме', 'Дота', 'Мемы', 'Фильмы', 'Музыка', 'Игры', 'Геншин', 'CS2'];

  function packMatchesFilter(pk, filterId, query) {
    var tagsStr = (pk.tags && pk.tags.length) ? pk.tags.join(' ') : '';
    var hay = ((pk.title || '') + ' ' + (pk.author || '') + ' ' + tagsStr + ' ' + (pk.id || '')).toLowerCase();
    var cat = (pk.category || '').toLowerCase();
    var src = pk.source || (pk.builtin ? 'builtin' : 'siq');

    if (filterId === 'games') {
      if (cat !== 'games' && !/игр|шутер|кибер|dota|cs2|deadlock|valorant|геншин|гача/.test(hay)) return false;
    } else if (filterId === 'cinema') {
      if (cat !== 'cinema' && !/кино|сериал|аниме|манга|поп-культ/.test(hay)) return false;
    } else if (filterId === 'music') {
      if (src !== 'music' && cat !== 'music' && !/музык|рок|рэп|аудио|трек|опенин/.test(hay)) return false;
    } else if (filterId === 'memes') {
      if (cat !== 'memes' && !/мем|twitch|стрим|наук|космос|\bit\b|эрудиц/.test(hay)) return false;
    } else if (filterId === 'siq') {
      if (pk.builtin) return false;
    }

    var q = (query || '').trim().toLowerCase();
    if (q && hay.indexOf(q) < 0) return false;
    return true;
  }

  function renderPackCardsHtml(packs, selectedPackId, isHost) {
    var filtered = (packs || []).filter(function (pk) {
      return packMatchesFilter(pk, packFilter, packSearch);
    });
    if (!filtered.length) {
      return '<div style="grid-column:1/-1;padding:18px;border-radius:14px;text-align:center;border:1.5px dashed rgba(255,255,255,0.18);background:rgba(8,16,38,0.6)">' +
        '<div style="font-size:13px;color:#cbd5e1;margin-bottom:8px">По фильтру ничего не найдено</div>' +
        '<button type="button" class="p-btn p-btn-ghost p-btn-sm" id="sigResetFilterBtn">Сбросить поиск и фильтры</button>' +
      '</div>';
    }
    return filtered.map(function (pk) {
      var active = selectedPackId === pk.id ? ' active' : '';
      var catInfo = packCategoryInfo(pk);
      var cleanTitle = stripLeadingEmoji(pk.title);
      var pills = (pk.tags && pk.tags.length)
        ? '<div class="sig-pack-pills">' + pk.tags.slice(0, 3).map(function (tg) {
            return '<span class="sig-pack-pill">#' + API.esc(tg) + '</span>';
          }).join('') + '</div>'
        : '<div class="sig-pack-pills"></div>';
      return '<button type="button" class="sig-pack-card' + active + '" data-sig-pack="' + API.esc(pk.id) + '"' + (isHost ? '' : ' disabled') + '>' +
        '<div class="sig-pack-head">' +
          '<span class="' + catInfo.cls + '">' + sigIcon(catInfo.icon) + ' ' + catInfo.label + '</span>' +
          (selectedPackId === pk.id ? '<span class="sig-pack-sel">' + sigIcon('check') + ' Выбран</span>' : '') +
        '</div>' +
        '<div class="sig-pack-title">' + API.esc(cleanTitle) + '</div>' +
        '<div class="sig-pack-foot">' +
          '<div class="sig-pack-meta">' +
            '<span>' + pk.rounds + ' раунд.</span>' +
            '<span>·</span>' +
            '<span>' + pk.questionCount + ' вопр.</span>' +
            (pk.author ? '<span>· ' + API.esc(pk.author) + '</span>' : '') +
          '</div>' +
          pills +
        '</div>' +
      '</button>';
    }).join('');
  }

  function refreshPackGrid(root, packs, selectedPackId, isHost) {
    var grid = root && root.querySelector('#sigPackGrid');
    var countEl = root && root.querySelector('#sigPackCount');
    if (!grid) return;
    var filteredCount = (packs || []).filter(function (pk) {
      return packMatchesFilter(pk, packFilter, packSearch);
    }).length;
    if (countEl) {
      countEl.textContent = filteredCount === (packs || []).length
        ? String((packs || []).length)
        : (filteredCount + ' из ' + (packs || []).length);
    }
    grid.innerHTML = renderPackCardsHtml(packs, selectedPackId, isHost);

    var resetBtn = grid.querySelector('#sigResetFilterBtn');
    if (resetBtn) {
      resetBtn.addEventListener('click', function () {
        packSearch = '';
        packFilter = 'all';
        var sInp = root.querySelector('#sigPackSearch');
        if (sInp) sInp.value = '';
        var clrBtn = root.querySelector('#sigSearchClearBtn');
        if (clrBtn) clrBtn.classList.add('hidden');
        root.querySelectorAll('[data-sig-filter]').forEach(function (ch) {
          ch.classList.toggle('active', ch.getAttribute('data-sig-filter') === 'all');
        });
        refreshPackGrid(root, packs, selectedPackId, isHost);
      });
    }

    if (isHost) {
      grid.querySelectorAll('[data-sig-pack]').forEach(function (b) {
        b.addEventListener('click', function () {
          API.sfx.click();
          API.act('select_pack', { packId: b.getAttribute('data-sig-pack') });
        });
      });
    }
  }

  function fmtRuNum(n) {
    var num = Math.max(0, Math.round(Number(n) || 0));
    return String(num).replace(/\B(?=(\d{3})+(?!\d))/g, ' ');
  }

  function packExistsInList(packs, packId) {
    if (!packId || !packs) return false;
    for (var i = 0; i < packs.length; i++) {
      if (packs[i].id === packId) return true;
    }
    return false;
  }

  function getLiveLobbyCtx() {
    var s = API.getSnap();
    var gg = s && s.game;
    return {
      packs: (gg && gg.availablePacks) || [],
      sel: (gg && ((gg.config && gg.config.packId) || gg.packId)) || '',
      host: Boolean(s && s.hostId === API.me().playerId),
    };
  }

  function commMetaHtml() {
    if (commLoading) return 'Ищем паки в каталоге FirePacks...';
    if (commError) return '<span style="color:#fda4af">Не удалось загрузить каталог</span>';
    if (!commLoadedOnce) return '10 900+ паков сообщества FirePacks';
    var qTrim = (commQuery || '').trim();
    if (commItems.length > 0) {
      var tot = fmtRuNum(commTotal || commItems.length);
      return qTrim
        ? ('Показано ' + commItems.length + ' из ' + tot + ' по запросу «' + API.esc(qTrim) + '»')
        : ('Показано ' + commItems.length + ' из ' + tot + ' паков сообщества');
    }
    return qTrim
      ? ('Ничего не найдено по запросу «' + API.esc(qTrim) + '»')
      : 'Каталог временно пуст';
  }

  function renderCommCardsHtml(packs, selectedPackId, isHost) {
    if (commLoading || !commLoadedOnce) {
      return '<div class="sig-comm-state">' +
        '<span class="sig-spin" style="width:20px;height:20px;border-width:2.5px;margin:0"></span>' +
        '<div style="font-weight:700;color:#e2e8f0">Загружаем каталог сообщества FirePacks...</div>' +
      '</div>';
    }
    if (commError) {
      return '<div class="sig-comm-state" style="border-color:rgba(251,113,133,0.45)">' +
        '<div style="color:#fecdd3;font-weight:700">' + API.esc(commError) + '</div>' +
        '<button type="button" class="p-btn p-btn-ghost p-btn-sm" id="sigCommRetryBtn">' + sigIcon('refresh') + ' Повторить поиск</button>' +
      '</div>';
    }
    if (!commItems.length) {
      return '<div class="sig-comm-state">' +
        '<div>По запросу ничего не найдено (отображаются паки до 32 МБ)</div>' +
        '<button type="button" class="p-btn p-btn-ghost p-btn-sm" id="sigCommResetBtn">' + sigIcon('flame') + ' Показать популярные паки</button>' +
      '</div>';
    }

    var anyImporting = Boolean(commImportingId);
    return commItems.map(function (item) {
      var isImporting = commImportingId === item.id;
      var mappedPackId = commImportedMap[item.id];
      var hasImported = Boolean(mappedPackId && packExistsInList(packs, mappedPackId));
      var isSelected = Boolean(hasImported && selectedPackId === mappedPackId);
      var themes = Array.isArray(item.themes) ? item.themes : [];
      var shownThemes = themes.slice(0, 5);
      var extraThemes = themes.length > 5 ? (themes.length - 5) : 0;

      var themesHtml = shownThemes.length
        ? '<div class="sig-comm-themes">' +
            shownThemes.map(function (t) {
              return '<span class="sig-comm-theme">' + API.esc(t) + '</span>';
            }).join('') +
            (extraThemes > 0 ? '<span class="sig-comm-theme" style="color:#93c5fd">+' + extraThemes + '</span>' : '') +
          '</div>'
        : '';

      var btnCls = isSelected ? 'p-btn p-btn-ghost p-btn-sm sig-comm-act' : 'p-btn p-btn-gold p-btn-sm sig-comm-act';
      var btnHtml;
      var btnDisabled = !isHost || anyImporting || isSelected;
      if (isImporting) {
        btnHtml = '<span class="sig-spin"></span>Скачиваем .siq...';
      } else if (isSelected) {
        btnHtml = sigIcon('check') + ' Выбран в комнате';
      } else if (hasImported) {
        btnHtml = sigIcon('check') + ' Выбрать загруженный';
      } else {
        btnHtml = sigIcon('bolt') + ' Загрузить и выбрать';
      }

      return '<div class="sig-comm-card' + (isSelected ? ' selected' : '') + '">' +
        '<div class="sig-comm-head">' +
          '<div class="sig-comm-title">' + API.esc(stripLeadingEmoji(item.name || 'Пользовательский пак')) + '</div>' +
          '<div class="sig-comm-author">' + sigIcon('user') + ' ' + API.esc(item.author || 'Сообщество') + '</div>' +
          '<div class="sig-comm-metrics">' +
            '<span class="sig-comm-badge">' + (item.questionCount || 0) + ' вопросов</span>' +
            '<span class="sig-comm-badge size">' + (item.sizeMb || 0.1) + ' МБ</span>' +
          '</div>' +
          '<div class="sig-comm-media">' +
            '<span class="sig-comm-mitem">' + sigIcon('image') + ' ' + (item.imageCount || 0) + '</span>' +
            '<span class="sig-comm-mitem">' + sigIcon('music') + ' ' + (item.audioCount || 0) + '</span>' +
            '<span class="sig-comm-mitem">' + sigIcon('video') + ' ' + (item.videoCount || 0) + '</span>' +
          '</div>' +
          themesHtml +
        '</div>' +
        '<button type="button" class="' + btnCls + '" data-sig-comm-import="' + API.esc(item.id) + '"' +
          (btnDisabled ? ' disabled' : '') +
          (!isHost ? ' title="Загружать и выбирать паки может только хост"' : '') + '>' +
          btnHtml +
        '</button>' +
      '</div>';
    }).join('');
  }

  function findCommunityItem(itemId) {
    for (var i = 0; i < commItems.length; i++) {
      if (commItems[i].id === itemId) return commItems[i];
    }
    return null;
  }

  function refreshCommPanel(root) {
    if (!root) return;
    var ctx = getLiveLobbyCtx();
    var metaEl = root.querySelector('#sigCommMeta');
    if (metaEl) metaEl.innerHTML = commMetaHtml();

    var searchBtn = root.querySelector('#sigCommSearchBtn');
    if (searchBtn) {
      searchBtn.disabled = commLoading;
      searchBtn.innerHTML = commLoading ? '<span class="sig-spin"></span>Ищем...' : (sigIcon('search') + ' Найти');
    }

    root.querySelectorAll('[data-sig-comm-sort]').forEach(function (ch) {
      ch.classList.toggle('active', ch.getAttribute('data-sig-comm-sort') === commSort);
    });

    var qLower = (commQuery || '').trim().toLowerCase();
    root.querySelectorAll('[data-sig-comm-tag]').forEach(function (ch) {
      var tg = (ch.getAttribute('data-sig-comm-tag') || '').toLowerCase();
      ch.classList.toggle('active', Boolean(qLower) && tg === qLower);
    });

    var grid = root.querySelector('#sigCommGrid');
    if (!grid) return;
    grid.innerHTML = renderCommCardsHtml(ctx.packs, ctx.sel, ctx.host);

    var retryBtn = grid.querySelector('#sigCommRetryBtn');
    if (retryBtn) {
      retryBtn.addEventListener('click', function () {
        API.sfx.click();
        fetchCommunityPacks(root, commQuery, commSort);
      });
    }
    var resetBtn = grid.querySelector('#sigCommResetBtn');
    if (resetBtn) {
      resetBtn.addEventListener('click', function () {
        API.sfx.click();
        commQuery = '';
        commSort = 'popular';
        var inp = root.querySelector('#sigCommSearch');
        if (inp) inp.value = '';
        var clr = root.querySelector('#sigCommClearBtn');
        if (clr) clr.classList.add('hidden');
        fetchCommunityPacks(root, '', 'popular');
      });
    }

    if (ctx.host) {
      grid.querySelectorAll('[data-sig-comm-import]').forEach(function (btn) {
        btn.addEventListener('click', function () {
          var itemId = btn.getAttribute('data-sig-comm-import');
          var item = findCommunityItem(itemId);
          if (!item) return;
          var liveCtx = getLiveLobbyCtx();
          var existingId = commImportedMap[item.id];
          if (existingId && packExistsInList(liveCtx.packs, existingId)) {
            API.sfx.click();
            API.act('select_pack', { packId: existingId });
            return;
          }
          handleImportCommunityPack(root, item);
        });
      });
    }
  }

  function fetchCommunityPacks(root, query, sort) {
    var cleanQ = (query || '').trim().slice(0, 80);
    var cleanSort = (sort === 'newest' || sort === 'small') ? sort : 'popular';
    commQuery = cleanQ;
    commSort = cleanSort;
    commLoadedOnce = true;
    commLoading = true;
    commError = '';
    var reqId = ++commReqSeq;

    refreshCommPanel(root);

    var qs = 'q=' + encodeURIComponent(cleanQ) + '&sort=' + encodeURIComponent(cleanSort);
    fetch('/api/games/sigame/search-community?' + qs, {
      headers: { accept: 'application/json' },
    })
      .then(function (res) {
        return res.json().catch(function () { return {}; }).then(function (data) {
          if (!res.ok || (data && (data.ok === false || data.unavailable || data.error))) {
            throw new Error((data && data.error) || ('Ошибка каталога (' + res.status + ')'));
          }
          return data;
        });
      })
      .then(function (data) {
        if (reqId !== commReqSeq) return;
        commLoading = false;
        commError = '';
        commTotal = Number(data && data.total) || 0;
        commItems = Array.isArray(data && data.items) ? data.items : [];
        refreshCommPanel(root);
      })
      .catch(function (err) {
        if (reqId !== commReqSeq) return;
        commLoading = false;
        commError = (err && err.message) || 'Не удалось загрузить каталог сообщества.';
        refreshCommPanel(root);
      });
  }

  function handleImportCommunityPack(root, item) {
    if (!item || !item.downloadUrl || commImportingId) return;
    commImportingId = item.id;
    API.sfx.click();
    refreshCommPanel(root);

    fetch('/api/games/sigame/import-url', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({
        url: item.downloadUrl,
        title: (item.name || 'Пак сообщества').slice(0, 100),
      }),
    })
      .then(function (res) {
        return res.json().catch(function () { return {}; }).then(function (data) {
          if (!res.ok) throw new Error((data && data.error) || ('Ошибка импорта (' + res.status + ')'));
          return data;
        });
      })
      .then(function (data) {
        var pack = (data && data.pack) || data;
        if (!pack || !pack.id) throw new Error('Сервер не вернул импортированный пак.');
        commImportedMap[item.id] = pack.id;
        return API.act('select_pack', { packId: pack.id }).then(function () {
          return pack;
        });
      })
      .then(function (pack) {
        commImportingId = '';
        API.sfx.pop();
        var cleanImportedTitle = stripLeadingEmoji(pack.title || item.name);
        API.toast('Пак «' + cleanImportedTitle + '» загружен и выбран!');
        var epTitleEl = root && root.querySelector('#sigEpisodeTitle');
        if (epTitleEl) epTitleEl.textContent = cleanImportedTitle;
        var epTagEl = root && root.querySelector('#sigEpisodeTag');
        if (epTagEl) {
          epTagEl.className = 'sig-pack-tag siq';
          epTagEl.innerHTML = sigIcon('folder') + ' .SIQ';
        }
        var epMetaEl = root && root.querySelector('#sigEpisodeMeta');
        if (epMetaEl) epMetaEl.textContent = formatPackEpisodeStats(pack);
        refreshCommPanel(root);
      })
      .catch(function (err) {
        commImportingId = '';
        API.sfx.buzz();
        API.toast((err && err.message) || 'Не удалось скачать .siq из каталога сообщества.');
        refreshCommPanel(root);
      });
  }

  function findPlayer(snap, pid) {
    if (!pid || !snap || !snap.players) return null;
    for (var i = 0; i < snap.players.length; i++) {
      if (snap.players[i].playerId === pid) return snap.players[i];
    }
    return null;
  }

  function timerHtml(endsAtMs) {
    if (!endsAtMs) return '';
    var sec = API.timeLeftSec(endsAtMs);
    var cls = 'p-timer' + (sec <= 5 && sec > 0 ? ' danger' : sec <= 15 && sec > 5 ? ' warn' : '');
    return '<span class="' + cls + '" data-countdown-ms="' + endsAtMs + '">' + sigIcon('clock') + ' ' + API.fmtTimer(sec) + '</span>';
  }

  function computeProgressPct(g) {
    if (!g || !g.phaseStartedAtMs || !g.phaseEndsAtMs) return 0;
    var total = Math.max(1000, g.phaseEndsAtMs - g.phaseStartedAtMs);
    var left = Math.max(0, API.timeLeftSec(g.phaseEndsAtMs) * 1000);
    return Math.max(0, Math.min(100, Math.round((left / total) * 100)));
  }

  function scoreStripHtml(snap, g, meId) {
    var list = (g.leaderboard && g.leaderboard.length)
      ? g.leaderboard
      : (snap.players || []).map(function (p) {
          return {
            playerId: p.playerId,
            name: p.name,
            avatar: p.avatar,
            color: p.color,
            score: (g.scores && g.scores[p.playerId]) || 0,
            delta: 0,
          };
        });
    return '<div class="sig-score-strip">' +
      list.map(function (p) {
        var isChooser = g.chooserId === p.playerId;
        var isBuzzed = g.buzzedPlayerId === p.playerId;
        var isMe = p.playerId === meId;
        var cls = 'sig-lectern' + (isBuzzed ? ' buzzed' : isChooser ? ' chooser' : '') + (isMe ? ' me' : '');
        var valCls = 'sig-score-val' + (p.score < 0 ? ' neg' : '');
        var deltaHtml = p.delta
          ? '<span class="sig-lectern-delta" style="color:' + (p.delta > 0 ? '#34d399' : '#fb7185') + '">' +
              (p.delta > 0 ? '+' : '') + p.delta +
            '</span>'
          : '';
        return '<div class="' + cls + '">' +
          '<span class="sig-lectern-lamp" aria-hidden="true"></span>' +
          '<div class="sig-lectern-led">' +
            '<span class="' + valCls + '">' + p.score + '</span>' +
            deltaHtml +
          '</div>' +
          '<div class="sig-lectern-plate">' +
            '<span class="pr-av" style="width:20px;height:20px;font-size:11px;background:' + API.esc(p.color) + '">' + API.esc(p.avatar) + '</span>' +
            '<span class="sig-lectern-name">' + (isBuzzed ? sigIcon('mic') + ' ' : isChooser ? sigIcon('target') + ' ' : '') + API.esc(p.name) + '</span>' +
          '</div>' +
        '</div>';
      }).join('') +
    '</div>';
  }

  function mediaBlockHtml(q, shouldAutoplay) {
    if (!q || !q.mediaUrl || !q.mediaType || q.mediaType === 'none') return '';
    var url = API.esc(q.mediaUrl);
    var volPct = Math.round(savedVol * 100);
    if (q.mediaType === 'image') {
      return '<div class="sig-media-box">' +
        '<img class="sig-media-img" id="sigMediaImg" src="' + url + '" alt="Медиа вопроса">' +
        '<div class="sig-media-status hidden" id="sigMediaStatus"></div>' +
      '</div>';
    }
    var autoAttr = shouldAutoplay ? ' autoplay' : '';
    var volControl =
      '<div class="sig-vol-bar">' +
        '<span style="display:inline-flex;align-items:center;gap:5px">' + sigIcon('volume') + ' Громкость</span>' +
        '<input type="range" id="sigVolRange" min="0" max="100" value="' + volPct + '">' +
        '<span id="sigVolLabel" style="font-family:var(--mono);min-width:34px;text-align:right">' + volPct + '%</span>' +
        '<button type="button" class="p-btn p-btn-gold p-btn-sm hidden" id="sigMediaPlayBtn">' + sigIcon('play') + ' Включить</button>' +
      '</div>' +
      '<div class="sig-media-status hidden" id="sigMediaStatus"></div>';
    if (q.mediaType === 'audio') {
      return '<div class="sig-media-box">' +
        '<audio class="sig-media-audio" id="sigMediaEl" controls playsinline' + autoAttr + ' src="' + url + '"></audio>' +
        volControl +
      '</div>';
    }
    if (q.mediaType === 'video') {
      return '<div class="sig-media-box">' +
        '<video class="sig-media-video" id="sigMediaEl" controls playsinline' + autoAttr + ' src="' + url + '"></video>' +
        volControl +
      '</div>';
    }
    return '';
  }

  function bindMediaControls(root, shouldAutoplay) {
    var imgEl = root.querySelector('#sigMediaImg');
    var statusEl = root.querySelector('#sigMediaStatus');
    if (imgEl) {
      imgEl.addEventListener('error', function () {
        imgEl.style.display = 'none';
        if (statusEl) {
          statusEl.textContent = 'Изображение вопроса не удалось загрузить — внешний источник недоступен.';
          statusEl.classList.remove('hidden');
        }
        API.toast('Изображение вопроса не загрузилось — внешний источник недоступен.');
      });
    }

    var mediaEl = root.querySelector('#sigMediaEl');
    var volRange = root.querySelector('#sigVolRange');
    var volLabel = root.querySelector('#sigVolLabel');
    var playBtn = root.querySelector('#sigMediaPlayBtn');
    if (!mediaEl) return;

    mediaEl.volume = savedVol;
    var hadMediaErr = false;
    var warnedThisEl = false;
    var stallTimer = 0;

    function clearStallTimer() {
      if (stallTimer) {
        clearTimeout(stallTimer);
        stallTimer = 0;
      }
    }

    function showMediaWarn(inlineText, toastText) {
      if (statusEl) {
        statusEl.textContent = inlineText;
        statusEl.classList.remove('hidden');
      }
      if (playBtn) {
        playBtn.innerHTML = sigIcon('refresh') + ' Повторить';
        playBtn.classList.remove('hidden');
      }
      if (!warnedThisEl) {
        warnedThisEl = true;
        API.toast(toastText);
      }
    }

    function clearMediaWarn() {
      clearStallTimer();
      hadMediaErr = false;
      if (statusEl) statusEl.classList.add('hidden');
    }

    mediaEl.addEventListener('error', function () {
      if (!mediaEl.getAttribute('src')) return;
      clearStallTimer();
      hadMediaErr = true;
      showMediaWarn(
        'Медиафайл не удалось загрузить — внешний превью-источник недоступен. Можно нажать «Повторить» или пропустить вопрос.',
        'Медиа вопроса не загрузилось — внешний источник недоступен.'
      );
    });

    function onMediaStalled() {
      if (!mediaEl.getAttribute('src') || mediaEl.paused || mediaEl.ended || hadMediaErr) return;
      clearStallTimer();
      stallTimer = setTimeout(function () {
        if (!mediaEl.isConnected || mediaEl.paused || mediaEl.ended || mediaEl.readyState >= 3) return;
        showMediaWarn(
          'Загрузка медиа задерживается — нажми «Повторить» для перезапуска потока.',
          'Медиа вопроса грузится слишком медленно — попробуй нажать «Повторить».'
        );
      }, 4500);
    }

    mediaEl.addEventListener('stalled', onMediaStalled);
    mediaEl.addEventListener('waiting', onMediaStalled);
    mediaEl.addEventListener('playing', clearMediaWarn);
    mediaEl.addEventListener('canplay', clearMediaWarn);
    mediaEl.addEventListener('pause', clearStallTimer);
    mediaEl.addEventListener('ended', clearStallTimer);

    if (volRange) {
      volRange.addEventListener('input', function () {
        var pct = Math.max(0, Math.min(100, Number(volRange.value) || 0));
        savedVol = pct / 100;
        localStorage.setItem(LS_VOL, String(savedVol));
        mediaEl.volume = savedVol;
        if (volLabel) volLabel.textContent = pct + '%';
      });
    }

    mediaEl.addEventListener('volumechange', function () {
      if (typeof mediaEl.volume !== 'number') return;
      savedVol = mediaEl.muted ? 0 : mediaEl.volume;
      var pct = Math.round(savedVol * 100);
      localStorage.setItem(LS_VOL, String(savedVol));
      if (volRange) volRange.value = String(pct);
      if (volLabel) volLabel.textContent = pct + '%';
    });

    if (playBtn) {
      playBtn.addEventListener('click', function () {
        mediaEl.volume = savedVol;
        if (hadMediaErr) {
          hadMediaErr = false;
          try { mediaEl.load(); } catch (err) {}
        }
        var pr = mediaEl.play();
        if (pr && pr.then) {
          pr.then(function () {
            clearMediaWarn();
            playBtn.classList.add('hidden');
          }).catch(function () {});
        } else {
          playBtn.classList.add('hidden');
        }
      });
    }

    if (shouldAutoplay) {
      try {
        var p = mediaEl.play();
        if (p && p.catch) {
          p.catch(function () {
            if (playBtn) {
              playBtn.innerHTML = sigIcon('play') + ' Включить';
              playBtn.classList.remove('hidden');
            }
          });
        }
      } catch (err) {
        if (playBtn) {
          playBtn.innerHTML = sigIcon('play') + ' Включить';
          playBtn.classList.remove('hidden');
        }
      }
    }
  }

  function pauseExistingMedia(root) {
    if (!root) return;
    var el = root.querySelector('#sigMediaEl');
    if (el && el.pause) {
      try { el.pause(); } catch (err) {}
    }
  }

  function readFileBuffer(file) {
    if (file.arrayBuffer) return file.arrayBuffer();
    return new Promise(function (resolve, reject) {
      var fr = new FileReader();
      fr.onload = function () { resolve(fr.result); };
      fr.onerror = function () { reject(new Error('Ошибка чтения файла.')); };
      fr.readAsArrayBuffer(file);
    });
  }

  function handleSiqUpload(file, root) {
    if (!file || uploadingSiq) return;
    var MAX_BYTES = 30 * 1024 * 1024;
    if (file.size > MAX_BYTES) {
      API.sfx.buzz();
      API.toast('Файл слишком большой! Максимум 30 МБ.');
      return;
    }
    var lower = (file.name || '').toLowerCase();
    if (lower && !lower.endsWith('.siq') && !lower.endsWith('.zip')) {
      API.sfx.buzz();
      API.toast('Нужен файл формата .siq или .zip');
      return;
    }

    uploadingSiq = true;
    uploadStatusText = 'Загружаем и разбираем «' + file.name + '»...';
    var statusEl = root && root.querySelector('#sigUploadStatus');
    var dzEl = root && root.querySelector('#sigDropZone');
    if (statusEl) statusEl.textContent = uploadStatusText;
    if (dzEl) dzEl.classList.add('uploading');

    readFileBuffer(file)
      .then(function (buf) {
        return fetch('/api/games/sigame/upload-siq?filename=' + encodeURIComponent(file.name), {
          method: 'POST',
          headers: { 'content-type': 'application/octet-stream' },
          body: buf,
        });
      })
      .then(function (res) {
        return res.json().catch(function () { return {}; }).then(function (data) {
          if (!res.ok) throw new Error((data && data.error) || ('Ошибка загрузки (' + res.status + ')'));
          return data;
        });
      })
      .then(function (data) {
        uploadingSiq = false;
        uploadStatusText = '';
        var pack = data && data.pack;
        if (!pack || !pack.id) throw new Error('Сервер не вернул данные загруженного пака.');
        API.sfx.pop();
        API.toast('Пак «' + (pack.title || file.name) + '» загружен!');
        return API.act('select_pack', { packId: pack.id });
      })
      .catch(function (err) {
        uploadingSiq = false;
        uploadStatusText = '';
        API.sfx.buzz();
        API.toast((err && err.message) || 'Не удалось загрузить .siq пак.');
        lastSig = '';
        var snap = API.getSnap();
        if (snap && root) renderSigame(root, snap);
      });
  }

  function handleSiqUrlImport(root) {
    if (importingUrl) return;
    var urlInp = root && root.querySelector('#sigUrlInput');
    var rawUrl = (urlInp ? urlInp.value : siqUrlDraft || '').trim();
    if (!rawUrl || !/^https?:\/\//i.test(rawUrl)) {
      API.sfx.buzz();
      API.toast('Укажи прямую ссылку на .siq файл (http:// или https://).');
      return;
    }

    importingUrl = true;
    siqUrlDraft = rawUrl;
    var btn = root && root.querySelector('#sigImportUrlBtn');
    if (btn) {
      btn.disabled = true;
      btn.innerHTML = '<span class="sig-spin"></span>Скачиваем...';
    }

    fetch('/api/games/sigame/import-url', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ url: rawUrl }),
    })
      .then(function (res) {
        return res.json().catch(function () { return {}; }).then(function (data) {
          if (!res.ok) throw new Error((data && data.error) || ('Ошибка импорта (' + res.status + ')'));
          return data;
        });
      })
      .then(function (data) {
        importingUrl = false;
        siqUrlDraft = '';
        var pack = (data && data.pack) || data;
        if (!pack || !pack.id) throw new Error('Сервер не вернул импортированный пак.');
        API.sfx.pop();
        API.toast('Пак «' + stripLeadingEmoji(pack.title || 'SIGame') + '» загружен по ссылке!');
        return API.act('select_pack', { packId: pack.id });
      })
      .catch(function (err) {
        importingUrl = false;
        API.sfx.buzz();
        API.toast((err && err.message) || 'Не удалось загрузить .siq по ссылке.');
        if (btn && btn.isConnected) {
          btn.disabled = false;
          btn.innerHTML = sigIcon('link') + ' Импортировать';
        }
      });
  }

  function handleGenerateMusicPack(root) {
    if (generatingMusicPack) return;
    var qInp = root && root.querySelector('#sigMusicQueryInput');
    var liveQuery = (qInp ? qInp.value : musicQueryDraft || '').trim();
    musicQueryDraft = liveQuery;
    generatingMusicPack = true;

    var btn = root && root.querySelector('#sigGenMusicBtn');
    if (btn) {
      btn.disabled = true;
      btn.innerHTML = '<span class="sig-spin"></span>Подбираем 25 треков...';
    }

    fetch('/api/games/sigame/generate-music-pack', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ query: liveQuery }),
    })
      .then(function (res) {
        return res.json().catch(function () { return {}; }).then(function (data) {
          if (!res.ok) throw new Error((data && data.error) || ('Ошибка генерации (' + res.status + ')'));
          return data;
        });
      })
      .then(function (data) {
        generatingMusicPack = false;
        var pack = (data && data.pack) || data;
        if (!pack || !pack.id) throw new Error('Сервер не вернул музыкальный пак.');
        API.sfx.pop();
        API.toast('Пак «' + stripLeadingEmoji(pack.title || 'Музыкальный SIGame') + '» готов (' + (pack.questionCount || 25) + ' треков)!');
        return API.act('select_pack', { packId: pack.id });
      })
      .catch(function (err) {
        generatingMusicPack = false;
        API.sfx.buzz();
        API.toast((err && err.message) || 'Не удалось сгенерировать музыкальный пак.');
        if (btn && btn.isConnected) {
          btn.disabled = false;
          btn.innerHTML = sigIcon('spark') + ' Сгенерировать пак (25 треков)';
        }
      });
  }

  function triggerBuzz() {
    var snap = API.getSnap();
    if (!snap || snap.gameId !== 'sigame' || !snap.game) return;
    var g = snap.game;
    if (g.phase !== 'question' || !g.canBuzz || buzzInFlight) return;
    buzzInFlight = true;
    var dome = document.getElementById('sigBuzzBtn');
    if (dome) dome.classList.add('pressed');
    var stageEl = document.querySelector('.sig-q-stage');
    if (stageEl) stageEl.classList.add('buzz-flash');
    if (API.sfx.buzzerHorn) API.sfx.buzzerHorn();
    else API.sfx.pop();
    API.act('buzz', {}).then(function () {
      buzzInFlight = false;
    }, function () {
      buzzInFlight = false;
      if (dome && dome.isConnected) dome.classList.remove('pressed');
      if (stageEl && stageEl.isConnected) stageEl.classList.remove('buzz-flash');
    });
  }

  // Global Space keydown for instant buzzer
  document.addEventListener('keydown', function (e) {
    if (e.code !== 'Space' && e.key !== ' ') return;
    var snap = API.getSnap();
    if (!snap || snap.gameId !== 'sigame' || !snap.game) return;
    if (snap.game.phase !== 'question' || !snap.game.canBuzz) return;
    var modal = document.getElementById('prProfileModal');
    if (modal && modal.classList.contains('open')) return;
    var ae = document.activeElement;
    var tag = ae && ae.tagName;
    if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || (ae && ae.isContentEditable)) return;
    e.preventDefault();
    triggerBuzz();
  });

  function findActivePack(packs, selectedId) {
    var list = packs || [];
    for (var i = 0; i < list.length; i++) {
      if (list[i].id === selectedId) return list[i];
    }
    return list[0] || null;
  }

  function formatPackEpisodeStats(pack) {
    if (!pack) return 'Готов к запуску в эфир';
    var parts = [pack.rounds + ' раунд.', pack.questionCount + ' вопр.'];
    if (pack.author) parts.push('Автор: ' + pack.author);
    return parts.join(' · ');
  }

  function formatPackEpisodeTagsHtml(pack) {
    if (!pack || !pack.tags || !pack.tags.length) return '';
    return '<span class="sig-pack-pills" style="margin-top:0">' +
      pack.tags.slice(0, 3).map(function (tg) {
        return '<span class="sig-pack-pill">#' + API.esc(tg) + '</span>';
      }).join('') +
    '</span>';
  }

  function renderLobby(root, snap, g, isHost) {
    var packs = g.availablePacks || [];
    var cfg = g.config || {};
    var selectedId = cfg.packId || g.packId;
    var activePack = findActivePack(packs, selectedId);
    lastLobbyPacksSig = selectedId + '|' + packs.map(function (x) { return x.id + ':' + x.questionCount; }).join(',');

    var filteredCount = packs.filter(function (pk) {
      return packMatchesFilter(pk, packFilter, packSearch);
    }).length;
    var countText = filteredCount === packs.length ? String(packs.length) : (filteredCount + ' из ' + packs.length);

    var epTitle = stripLeadingEmoji((activePack && activePack.title) || g.packTitle || 'Выберите пак');
    var epInfo = packCategoryInfo(activePack);
    var epTagCls = epInfo.cls;
    var epTagHtml = episodeTagHtml(activePack);
    var epStats = formatPackEpisodeStats(activePack);
    var epTagsHtml = formatPackEpisodeTagsHtml(activePack);
    var rulesSummary = 'Правила эфира · Штрафы: ' + (cfg.penalties ? 'Вкл' : 'Выкл') + ' · Баззер ' + (cfg.buzzSeconds || 20) + 'с · Ответ ' + (cfg.answerSeconds || 15) + 'с';
    var openImport = importDrawerOpen || uploadingSiq || importingUrl || generatingMusicPack;

    var studioSvg =
      '<svg width="32" height="32" viewBox="0 0 36 36" fill="none" aria-hidden="true">' +
        '<rect x="4" y="8" width="28" height="20" rx="4" fill="#071440" stroke="#facc15" stroke-width="2.2"/>' +
        '<line x1="12" y1="8" x2="12" y2="28" stroke="#38bdf8" stroke-width="1.4" opacity="0.65"/>' +
        '<line x1="24" y1="8" x2="24" y2="28" stroke="#38bdf8" stroke-width="1.4" opacity="0.65"/>' +
        '<line x1="4" y1="18" x2="32" y2="18" stroke="#38bdf8" stroke-width="1.4" opacity="0.65"/>' +
        '<polygon points="18,11 20,16 25,16 21,19 22.5,24 18,21 13.5,24 15,19 11,16 16,16" fill="#fde047"/>' +
      '</svg>';

    root.innerHTML =
      API.inviteBarHtml() +
      '<div class="sig-episode-hero">' +
        '<div class="sig-episode-left">' +
          '<div class="sig-episode-crest">' + studioSvg + '</div>' +
          '<div class="sig-episode-info">' +
            '<div class="sig-episode-kicker">' +
              '<span class="sig-live-badge"><span class="sig-live-dot"></span>ЭПИЗОД ВЕЧЕРА</span>' +
              '<span class="' + epTagCls + '" id="sigEpisodeTag">' + epTagHtml + '</span>' +
            '</div>' +
            '<h1 class="sig-episode-title" id="sigEpisodeTitle">' + API.esc(epTitle) + '</h1>' +
            '<div class="sig-episode-meta">' +
              '<span id="sigEpisodeMeta">' + API.esc(epStats) + '</span>' +
              '<span>·</span>' +
              '<span id="sigLobbyFooterMeta">Игроков: <b>' + snap.players.length + '</b></span>' +
              '<span id="sigEpisodeTags">' + epTagsHtml + '</span>' +
            '</div>' +
          '</div>' +
        '</div>' +
        '<div class="sig-episode-cta">' +
          (isHost
            ? '<button type="button" class="sig-air-btn" id="sigStartBtn">' + sigIcon('play') + ' В ЭФИР</button>'
            : '<span class="p-badge" style="border-color:#facc15;color:#fef08a;padding:9px 14px;font-size:12px">Ждём команду «В ЭФИР»</span>') +
        '</div>' +
      '</div>' +

      '<div class="p-card p-card-glow" style="display:flex;flex-direction:column;gap:14px">' +
        '<div class="sig-catalog-wrap">' +
          '<div class="sig-pack-tabs" role="tablist" aria-label="Каталоги паков">' +
            '<button type="button" role="tab" class="sig-pack-tab' + (packTab === 'local' ? ' active' : '') + '" data-sig-tab="local" aria-selected="' + (packTab === 'local' ? 'true' : 'false') + '">' + sigIcon('layers') + ' Наши паки (10+)</button>' +
            '<button type="button" role="tab" class="sig-pack-tab' + (packTab === 'community' ? ' active' : '') + '" data-sig-tab="community" aria-selected="' + (packTab === 'community' ? 'true' : 'false') + '">' + sigIcon('globe') + ' Каталог сообщества (10 900+ паков)</button>' +
          '</div>' +

          '<div class="sig-catalog-wrap' + (packTab === 'local' ? '' : ' hidden') + '" id="sigLocalPane">' +
            '<div class="p-between" style="gap:8px">' +
              '<span class="p-label" style="margin:0">Каталог паков (<span id="sigPackCount">' + countText + '</span>)</span>' +
              '<span style="font-size:11px;color:#9eb2cf">' + (isHost ? 'Выбери пак кликом' : 'Обзор паков комнаты') + '</span>' +
            '</div>' +
            '<div class="sig-toolbar">' +
              '<div class="sig-search-row">' +
                '<div class="sig-search-box">' +
                  '<span class="sig-search-ico">' + sigIcon('search') + '</span>' +
                  '<input class="p-input" id="sigPackSearch" type="text" maxlength="64" placeholder="Поиск паков по названию, теме или тегу (Аниме, CS2, Рок, Мемы...)" value="' + API.esc(packSearch) + '" autocomplete="off">' +
                  '<button type="button" class="sig-search-clr' + (packSearch ? '' : ' hidden') + '" id="sigSearchClearBtn" aria-label="Очистить поиск">✕</button>' +
                '</div>' +
              '</div>' +
              '<div class="sig-chips" id="sigFilterChips">' +
                PACK_FILTERS.map(function (fl) {
                  var act = packFilter === fl.id ? ' active' : '';
                  return '<button type="button" class="sig-chip' + act + '" data-sig-filter="' + fl.id + '">' + fl.label + '</button>';
                }).join('') +
              '</div>' +
            '</div>' +
            '<div class="sig-pack-grid" id="sigPackGrid">' +
              renderPackCardsHtml(packs, selectedId, isHost) +
            '</div>' +
          '</div>' +

          '<div class="sig-comm-pane' + (packTab === 'community' ? '' : ' hidden') + '" id="sigCommPane">' +
            '<div class="p-between" style="gap:8px;flex-wrap:wrap">' +
              '<span class="p-label" style="margin:0;color:#bae6fd">Живой каталог FirePacks</span>' +
              '<span class="sig-comm-stat" id="sigCommMeta">' + commMetaHtml() + '</span>' +
            '</div>' +
            '<div class="sig-toolbar">' +
              '<form class="sig-search-row" id="sigCommSearchForm">' +
                '<div class="sig-search-box">' +
                  '<span class="sig-search-ico">' + sigIcon('search') + '</span>' +
                  '<input class="p-input" id="sigCommSearch" type="text" maxlength="80" placeholder="Поиск среди 10 900+ .siq паков (Аниме, Дота, Мемы, Фильмы...)" value="' + API.esc(commQuery) + '" autocomplete="off">' +
                  '<button type="button" class="sig-search-clr' + (commQuery ? '' : ' hidden') + '" id="sigCommClearBtn" aria-label="Очистить поиск">✕</button>' +
                '</div>' +
                '<button type="submit" class="p-btn p-btn-gold" id="sigCommSearchBtn" style="white-space:nowrap;flex-shrink:0"' + (commLoading ? ' disabled' : '') + '>' +
                  (commLoading ? '<span class="sig-spin"></span>Ищем...' : (sigIcon('search') + ' Найти')) +
                '</button>' +
              '</form>' +
              '<div class="sig-comm-subbar">' +
                '<div class="sig-chips" id="sigCommSortChips">' +
                  COMM_SORTS.map(function (st) {
                    var act = commSort === st.id ? ' active' : '';
                    return '<button type="button" class="sig-chip' + act + '" data-sig-comm-sort="' + st.id + '" style="display:inline-flex;align-items:center;gap:5px">' + sigIcon(st.icon) + ' ' + st.label + '</button>';
                  }).join('') +
                '</div>' +
                (!isHost ? '<span style="font-size:11px;color:#9eb2cf">Загружать паки может только хост</span>' : '') +
              '</div>' +
              '<div class="sig-chips" id="sigCommQuickChips">' +
                COMM_QUICK_CHIPS.map(function (tag) {
                  var act = (commQuery || '').trim().toLowerCase() === tag.toLowerCase() ? ' active' : '';
                  return '<button type="button" class="sig-chip sig-comm-qchip' + act + '" data-sig-comm-tag="' + API.esc(tag) + '">' + API.esc(tag) + '</button>';
                }).join('') +
              '</div>' +
            '</div>' +
            '<div class="sig-comm-grid" id="sigCommGrid">' +
              renderCommCardsHtml(packs, selectedId, isHost) +
            '</div>' +
          '</div>' +
        '</div>' +

        (isHost
          ? '<details class="p-rules-drawer sig-import-drawer" id="sigImportDrawer"' + (openImport ? ' open' : '') + '>' +
              '<summary>Загрузить .siq (файл / URL) или сгенерировать 25 муз-треков</summary>' +
              '<div class="p-rules-drawer-body">' +
                '<div class="sig-dropzone' + (uploadingSiq ? ' uploading' : '') + '" id="sigDropZone">' +
                  '<input type="file" id="sigSiqInput" accept=".siq,.zip">' +
                  '<div style="color:#facc15">' + sigIcon('upload') + '</div>' +
                  '<div style="font-family:var(--display);font-size:13px;font-weight:700;color:#fef08a" id="sigUploadStatus">' +
                    API.esc(uploadStatusText || 'Перетащи сюда свой .siq пак или нажми для выбора файла') +
                  '</div>' +
                  '<div style="font-size:11px;color:#9eb2cf">Поддерживаются SIGame .siq / .zip до 30 МБ (текст, картинки, MP3, MP4)</div>' +
                '</div>' +

                '<div class="sig-url-bar">' +
                  '<span class="p-label" style="margin:0;color:#bae6fd">Загрузить .siq по ссылке (URL)</span>' +
                  '<form class="sig-url-form" id="sigUrlForm">' +
                    '<input class="p-input" id="sigUrlInput" type="url" maxlength="512" placeholder="https://example.com/pack.siq — прямая ссылка на .siq архив" value="' + API.esc(siqUrlDraft) + '" autocomplete="off">' +
                    '<button type="submit" class="p-btn p-btn-primary" id="sigImportUrlBtn" style="white-space:nowrap;flex-shrink:0"' + (importingUrl ? ' disabled' : '') + '>' +
                      (importingUrl ? '<span class="sig-spin"></span>Скачиваем...' : (sigIcon('link') + ' Импортировать')) +
                    '</button>' +
                  '</form>' +
                '</div>' +

                '<div class="sig-music-gen">' +
                  '<div class="p-between" style="gap:8px;flex-wrap:wrap">' +
                    '<div>' +
                      '<div style="font-family:var(--display);font-size:13.5px;font-weight:800;color:#fff">Авто-музыкальный пак (25 живых треков)</div>' +
                      '<div style="font-size:11px;color:#e9d5ff;margin-top:2px">5 тем × 5 вопросов (100–500) с настоящими 30-секундными аудио-превью iTunes!</div>' +
                    '</div>' +
                    '<span class="sig-pack-tag music">LIVE AUDIO</span>' +
                  '</div>' +
                  '<form class="sig-music-form" id="sigMusicGenForm">' +
                    '<input class="p-input" id="sigMusicQueryInput" maxlength="80" placeholder="Пусто = Микс 5 жанров, или впиши артиста: Король и Шут / Аниме / Рок" value="' + API.esc(musicQueryDraft) + '" autocomplete="off">' +
                    '<button type="submit" class="p-btn p-btn-gold" id="sigGenMusicBtn" style="white-space:nowrap;flex-shrink:0"' + (generatingMusicPack ? ' disabled' : '') + '>' +
                      (generatingMusicPack ? '<span class="sig-spin"></span>Подбираем 25 треков...' : (sigIcon('spark') + ' Сгенерировать пак (25 треков)')) +
                    '</button>' +
                  '</form>' +
                '</div>' +
              '</div>' +
            '</details>'
          : '<div class="p-badge" style="justify-content:center;padding:8px 12px">Хост комнаты может выбрать пак, сгенерировать 25 муз-треков или загрузить .siq</div>') +

        '<details class="p-rules-drawer" id="sigRulesDrawer"' + (rulesDrawerOpen ? ' open' : '') + '>' +
          '<summary>' + API.esc(rulesSummary) + '</summary>' +
          '<div class="p-rules-drawer-body">' +
            '<div class="p-grid-3">' +
              '<div>' +
                '<span class="p-label">Штрафы за ошибку</span>' +
                '<div class="p-seg">' +
                  '<button type="button" class="' + (cfg.penalties ? 'active' : '') + '" data-sig-pen="1"' + (isHost ? '' : ' disabled') + '>Вкл</button>' +
                  '<button type="button" class="' + (!cfg.penalties ? 'active' : '') + '" data-sig-pen="0"' + (isHost ? '' : ' disabled') + '>Выкл</button>' +
                '</div>' +
              '</div>' +
              '<div>' +
                '<span class="p-label">Таймер баззера</span>' +
                '<div class="p-seg">' +
                  [15, 20, 25].map(function (s) {
                    return '<button type="button" class="' + (cfg.buzzSeconds === s ? 'active' : '') + '" data-sig-buzz="' + s + '"' + (isHost ? '' : ' disabled') + '>' + s + 'с</button>';
                  }).join('') +
                '</div>' +
              '</div>' +
              '<div>' +
                '<span class="p-label">Время на ответ</span>' +
                '<div class="p-seg">' +
                  [15, 20].map(function (s) {
                    return '<button type="button" class="' + (cfg.answerSeconds === s ? 'active' : '') + '" data-sig-ans="' + s + '"' + (isHost ? '' : ' disabled') + '>' + s + 'с</button>';
                  }).join('') +
                '</div>' +
              '</div>' +
            '</div>' +
          '</div>' +
        '</details>' +
      '</div>';

    // Preserve drawer toggle states across re-renders
    var impDr = root.querySelector('#sigImportDrawer');
    if (impDr) {
      impDr.addEventListener('toggle', function () {
        importDrawerOpen = impDr.open;
      });
    }
    var rulDr = root.querySelector('#sigRulesDrawer');
    if (rulDr) {
      rulDr.addEventListener('toggle', function () {
        rulesDrawerOpen = rulDr.open;
      });
    }

    // Search & filter chips (available to everyone so non-hosts can browse packs too)
    var searchInp = root.querySelector('#sigPackSearch');
    var clrSearchBtn = root.querySelector('#sigSearchClearBtn');
    function getLivePacksCtx() {
      var s = API.getSnap();
      var gg = s && s.game;
      return {
        packs: (gg && gg.availablePacks) || packs,
        sel: (gg && ((gg.config && gg.config.packId) || gg.packId)) || selectedId,
        host: s ? (s.hostId === API.me().playerId) : isHost,
      };
    }

    if (searchInp) {
      searchInp.addEventListener('input', function () {
        packSearch = searchInp.value || '';
        if (clrSearchBtn) clrSearchBtn.classList.toggle('hidden', !packSearch);
        var ctx = getLivePacksCtx();
        refreshPackGrid(root, ctx.packs, ctx.sel, ctx.host);
      });
    }
    if (clrSearchBtn && searchInp) {
      clrSearchBtn.addEventListener('click', function () {
        packSearch = '';
        searchInp.value = '';
        clrSearchBtn.classList.add('hidden');
        var ctx = getLivePacksCtx();
        refreshPackGrid(root, ctx.packs, ctx.sel, ctx.host);
        try { searchInp.focus(); } catch (err) {}
      });
    }
    root.querySelectorAll('[data-sig-filter]').forEach(function (chip) {
      chip.addEventListener('click', function () {
        API.sfx.click();
        packFilter = chip.getAttribute('data-sig-filter') || 'all';
        root.querySelectorAll('[data-sig-filter]').forEach(function (c) {
          c.classList.toggle('active', c === chip);
        });
        var ctx = getLivePacksCtx();
        refreshPackGrid(root, ctx.packs, ctx.sel, ctx.host);
      });
    });

    // Bind initial pack cards & empty-state reset button
    refreshPackGrid(root, packs, selectedId, isHost);

    // 2-tab switcher (Наши паки / Каталог сообщества 10 900+ паков)
    var localPane = root.querySelector('#sigLocalPane');
    var commPane = root.querySelector('#sigCommPane');
    root.querySelectorAll('[data-sig-tab]').forEach(function (tabBtn) {
      tabBtn.addEventListener('click', function () {
        var nextTab = tabBtn.getAttribute('data-sig-tab') === 'community' ? 'community' : 'local';
        if (nextTab === packTab) return;
        API.sfx.click();
        packTab = nextTab;
        root.querySelectorAll('[data-sig-tab]').forEach(function (tb) {
          var isAct = tb.getAttribute('data-sig-tab') === packTab;
          tb.classList.toggle('active', isAct);
          tb.setAttribute('aria-selected', isAct ? 'true' : 'false');
        });
        if (localPane) localPane.classList.toggle('hidden', packTab !== 'local');
        if (commPane) commPane.classList.toggle('hidden', packTab !== 'community');
        if (packTab === 'community') {
          if (!commLoadedOnce && !commLoading) {
            fetchCommunityPacks(root, commQuery, commSort);
          } else {
            refreshCommPanel(root);
          }
        }
      });
    });

    // Community catalog search, sort chips, and quick Russian search chips
    var commForm = root.querySelector('#sigCommSearchForm');
    var commInp = root.querySelector('#sigCommSearch');
    var commClrBtn = root.querySelector('#sigCommClearBtn');
    if (commInp) {
      commInp.addEventListener('input', function () {
        commQuery = commInp.value || '';
        if (commClrBtn) commClrBtn.classList.toggle('hidden', !commQuery);
      });
    }
    if (commForm) {
      commForm.addEventListener('submit', function (e) {
        e.preventDefault();
        API.sfx.click();
        var liveQ = commInp ? (commInp.value || '') : commQuery;
        fetchCommunityPacks(root, liveQ, commSort);
      });
    }
    if (commClrBtn && commInp) {
      commClrBtn.addEventListener('click', function () {
        API.sfx.click();
        commQuery = '';
        commInp.value = '';
        commClrBtn.classList.add('hidden');
        fetchCommunityPacks(root, '', commSort);
        try { commInp.focus(); } catch (err) {}
      });
    }
    root.querySelectorAll('[data-sig-comm-sort]').forEach(function (chip) {
      chip.addEventListener('click', function () {
        API.sfx.click();
        var nextSort = chip.getAttribute('data-sig-comm-sort') || 'popular';
        var liveQ = commInp ? (commInp.value || '') : commQuery;
        fetchCommunityPacks(root, liveQ, nextSort);
      });
    });
    root.querySelectorAll('[data-sig-comm-tag]').forEach(function (chip) {
      chip.addEventListener('click', function () {
        API.sfx.click();
        var tag = chip.getAttribute('data-sig-comm-tag') || '';
        var sameActive = Boolean(tag) && !commError && commItems.length > 0 &&
          (commQuery || '').trim().toLowerCase() === tag.toLowerCase();
        var nextQ = sameActive ? '' : tag;
        commQuery = nextQ;
        if (commInp) commInp.value = nextQ;
        if (commClrBtn) commClrBtn.classList.toggle('hidden', !nextQ);
        fetchCommunityPacks(root, nextQ, commSort);
      });
    });

    if (packTab === 'community' && !commLoadedOnce && !commLoading) {
      fetchCommunityPacks(root, commQuery, commSort);
    } else {
      refreshCommPanel(root);
    }

    if (isHost) {
      root.querySelectorAll('[data-sig-pen]').forEach(function (b) {
        b.addEventListener('click', function () {
          API.sfx.click();
          API.act('config', { penalties: b.getAttribute('data-sig-pen') === '1' });
        });
      });
      root.querySelectorAll('[data-sig-buzz]').forEach(function (b) {
        b.addEventListener('click', function () {
          API.sfx.click();
          API.act('config', { buzzSeconds: Number(b.getAttribute('data-sig-buzz')) });
        });
      });
      root.querySelectorAll('[data-sig-ans]').forEach(function (b) {
        b.addEventListener('click', function () {
          API.sfx.click();
          API.act('config', { answerSeconds: Number(b.getAttribute('data-sig-ans')) });
        });
      });
      var startBtn = root.querySelector('#sigStartBtn');
      if (startBtn) {
        startBtn.addEventListener('click', function () {
          if (API.sfx.fanfare) API.sfx.fanfare();
          else API.sfx.pop();
          API.act('start', {});
        });
      }

      var urlInp = root.querySelector('#sigUrlInput');
      var urlForm = root.querySelector('#sigUrlForm');
      if (urlInp) {
        urlInp.addEventListener('input', function () {
          siqUrlDraft = urlInp.value || '';
        });
      }
      if (urlForm) {
        urlForm.addEventListener('submit', function (e) {
          e.preventDefault();
          handleSiqUrlImport(root);
        });
      }

      var musicInp = root.querySelector('#sigMusicQueryInput');
      var musicForm = root.querySelector('#sigMusicGenForm');
      if (musicInp) {
        musicInp.addEventListener('input', function () {
          musicQueryDraft = musicInp.value || '';
        });
      }
      if (musicForm) {
        musicForm.addEventListener('submit', function (e) {
          e.preventDefault();
          handleGenerateMusicPack(root);
        });
      }

      var dz = root.querySelector('#sigDropZone');
      var fileInp = root.querySelector('#sigSiqInput');
      if (fileInp) {
        fileInp.addEventListener('change', function () {
          var f = fileInp.files && fileInp.files[0];
          if (f) handleSiqUpload(f, root);
          fileInp.value = '';
        });
      }
      if (dz) {
        ['dragenter', 'dragover'].forEach(function (evName) {
          dz.addEventListener(evName, function (e) {
            e.preventDefault();
            e.stopPropagation();
            dz.classList.add('drag-over');
          });
        });
        ['dragleave', 'drop'].forEach(function (evName) {
          dz.addEventListener(evName, function (e) {
            e.preventDefault();
            e.stopPropagation();
            dz.classList.remove('drag-over');
          });
        });
        dz.addEventListener('drop', function (e) {
          var f = e.dataTransfer && e.dataTransfer.files && e.dataTransfer.files[0];
          if (f) handleSiqUpload(f, root);
        });
      }
    }
  }

  function renderBoard(root, snap, g, isHost, meId) {
    var chooser = findPlayer(snap, g.chooserId);
    var chooserLabel = chooser ? (chooser.avatar + ' ' + chooser.name) : 'Ведущий';
    var canPick = g.chooserId === meId || isHost;
    var rows = g.board || [];
    var maxCols = 5;
    for (var i = 0; i < rows.length; i++) {
      if (rows[i].cells && rows[i].cells.length > maxCols) maxCols = rows[i].cells.length;
    }
    var colTpl = 'minmax(160px, 1.55fr) repeat(' + maxCols + ', minmax(68px, 1fr))';

    root.innerHTML =
      '<div class="p-card p-card-glow" style="display:flex;flex-direction:column;gap:14px">' +
        scoreStripHtml(snap, g, meId) +
        '<div class="sig-studio-banner">' +
          '<div class="p-between" style="gap:10px;flex-wrap:wrap">' +
            '<div class="p-row" style="gap:8px;flex-wrap:wrap">' +
              '<span class="p-badge" style="border-color:#facc15;color:#fef08a">РАУНД ' + g.roundNumber + ' / ' + g.totalRounds + '</span>' +
              '<span class="p-badge">Осталось: ' + g.remainingQuestions + '</span>' +
            '</div>' +
            '<div class="p-row" style="gap:8px;flex-wrap:wrap">' +
              '<span class="p-badge" style="border-color:#38bdf8;color:#bae6fd">' + sigIcon('target') + ' Выбирает: <b>' + API.esc(chooserLabel) + '</b></span>' +
              (isHost ? '<button type="button" class="p-btn p-btn-ghost p-btn-sm" id="sigLobbyBtn">В лобби</button>' : '') +
            '</div>' +
          '</div>' +
          '<div style="display:flex;flex-direction:column;gap:2px">' +
            '<h2 class="sig-studio-title">' + API.esc(stripLeadingEmoji(g.roundName || g.packTitle || 'Игровое табло')) + '</h2>' +
            (g.packTitle && g.roundName && g.packTitle !== g.roundName
              ? '<div style="font-size:12px;color:#93c5fd;font-weight:700">' + API.esc(stripLeadingEmoji(g.packTitle)) + '</div>'
              : '') +
          '</div>' +
        '</div>' +
        '<div class="sig-board-wrap">' +
          '<div class="sig-board">' +
            rows.map(function (theme) {
              var cellsHtml = '';
              for (var c = 0; c < maxCols; c++) {
                var cell = theme.cells && theme.cells[c];
                if (!cell) {
                  cellsHtml += '<div class="sig-cell used" aria-hidden="true"></div>';
                } else if (cell.used) {
                  cellsHtml += '<button type="button" class="sig-cell used" disabled aria-label="Разыгран">·</button>';
                } else {
                  cellsHtml += '<button type="button" class="sig-cell" data-sig-t="' + theme.themeIdx + '" data-sig-q="' + cell.qIdx + '"' +
                    (canPick ? '' : ' disabled') + '>' + cell.price + '</button>';
                }
              }
              return '<div class="sig-row" style="grid-template-columns:' + colTpl + '">' +
                '<div class="sig-theme">' + API.esc(theme.name) + '</div>' +
                cellsHtml +
              '</div>';
            }).join('') +
          '</div>' +
        '</div>' +
        (canPick
          ? '<div style="text-align:center;font-size:12px;color:#fde047;font-weight:700">Твоя очередь — выбери любой золотой номинал на табло.</div>'
          : '<div style="text-align:center;font-size:12px;color:#9eb2cf">Ждём, пока ' + API.esc(chooserLabel) + ' откроет следующий вопрос...</div>') +
      '</div>';

    if (canPick) {
      root.querySelectorAll('[data-sig-t]').forEach(function (btn) {
        btn.addEventListener('click', function () {
          btn.classList.add('picking');
          API.sfx.pop();
          API.act('pick_cell', {
            themeIdx: Number(btn.getAttribute('data-sig-t')),
            qIdx: Number(btn.getAttribute('data-sig-q')),
          });
        });
      });
    }
    var lBtn = root.querySelector('#sigLobbyBtn');
    if (lBtn) {
      lBtn.addEventListener('click', function () {
        API.sfx.click();
        API.act('to_lobby', {});
      });
    }
  }

  function renderCatAssign(root, snap, g, isHost, meId) {
    var q = g.currentQuestion;
    var chooser = findPlayer(snap, g.chooserId);
    var chooserLabel = chooser ? (chooser.avatar + ' ' + chooser.name) : 'Ведущий';
    var canPick = g.chooserId === meId || isHost;

    root.innerHTML =
      '<div class="p-card p-card-glow" style="display:flex;flex-direction:column;gap:14px">' +
        scoreStripHtml(snap, g, meId) +
        '<div class="p-between">' +
          '<div class="p-row">' +
            '<span class="p-badge">Раунд ' + g.roundNumber + ' / ' + g.totalRounds + '</span>' +
            (q ? '<span class="sig-price-pill">' + sigIcon('gift') + ' ' + q.effectivePrice + '</span>' : '') +
          '</div>' +
          '<div class="p-row">' +
            timerHtml(g.phaseEndsAtMs) +
            (isHost ? '<button type="button" class="p-btn p-btn-ghost p-btn-sm" id="sigSkipBtn">' + sigIcon('skip') + ' Пропустить</button>' : '') +
          '</div>' +
        '</div>' +
        '<div class="sig-progress"><div class="sig-progress-fill" id="sigTimeBar" style="width:' + computeProgressPct(g) + '%"></div></div>' +
        '<div class="sig-special-card cat">' +
          '<div class="sig-special-crest">' + sigIcon('gift', 'sig-ico-xl') + '</div>' +
          '<h1 class="p-h1" style="color:#fde047">КОТ В МЕШКЕ!</h1>' +
          '<p class="p-sub" style="margin:0;max-width:520px;color:#e2ecff">' +
            (q ? 'Тема: <b>«' + API.esc(q.themeName) + '»</b> · Номинал: <b style="color:#fde047">' + q.effectivePrice + '</b>. ' : '') +
            'Этот вопрос нельзя оставить без ответа — ' + API.esc(chooserLabel) + ' выбирает, кому его передать!' +
          '</p>' +
          (canPick
            ? '<div class="sig-cat-grid">' +
                (snap.players || []).map(function (p) {
                  var sc = (g.scores && g.scores[p.playerId]) || 0;
                  return '<button type="button" class="sig-cat-btn" data-sig-cat="' + API.esc(p.playerId) + '">' +
                    '<span class="pr-av" style="background:' + API.esc(p.color) + '">' + API.esc(p.avatar) + '</span>' +
                    '<span style="flex:1;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">' + API.esc(p.name) + '</span>' +
                    '<span style="font-family:var(--mono);font-size:12px;color:#fde047">' + sc + '</span>' +
                  '</button>';
                }).join('') +
              '</div>'
            : '<span class="p-badge" style="padding:8px 14px;font-size:13px">' + sigIcon('clock') + ' ' + API.esc(chooserLabel) + ' решает, кому отдать Кота...</span>') +
        '</div>' +
      '</div>';

    if (canPick) {
      root.querySelectorAll('[data-sig-cat]').forEach(function (btn) {
        btn.addEventListener('click', function () {
          API.sfx.pop();
          API.act('assign_cat', { targetId: btn.getAttribute('data-sig-cat') });
        });
      });
    }
    var skipBtn = root.querySelector('#sigSkipBtn');
    if (skipBtn) skipBtn.addEventListener('click', function () { API.sfx.click(); API.act('skip_question', {}); });
  }

  function renderStake(root, snap, g, isHost, meId) {
    var q = g.currentQuestion;
    var range = g.stakeRange || { min: 100, max: Math.max(100, (q && q.price) || 500) };
    var chooser = findPlayer(snap, g.chooserId);
    var chooserLabel = chooser ? (chooser.avatar + ' ' + chooser.name) : 'Ведущий';
    var canStake = g.chooserId === meId || isHost;
    var defaultAmt = Math.min(range.max, Math.max(range.min, (q && q.price) || range.min));
    if (stakeDraft < range.min || stakeDraft > range.max) stakeDraft = defaultAmt;

    root.innerHTML =
      '<div class="p-card p-card-glow" style="display:flex;flex-direction:column;gap:14px">' +
        '<div id="sigStakeScores">' + scoreStripHtml(snap, g, meId) + '</div>' +
        '<div class="p-between">' +
          '<div class="p-row">' +
            '<span class="p-badge">Раунд ' + g.roundNumber + ' / ' + g.totalRounds + '</span>' +
            (q ? '<span class="p-badge" style="border-color:#facc15;color:#fef08a">' + API.esc(q.themeName) + '</span>' : '') +
          '</div>' +
          '<div class="p-row">' +
            timerHtml(g.phaseEndsAtMs) +
            (isHost ? '<button type="button" class="p-btn p-btn-ghost p-btn-sm" id="sigSkipBtn">' + sigIcon('skip') + ' Пропустить</button>' : '') +
          '</div>' +
        '</div>' +
        '<div class="sig-progress"><div class="sig-progress-fill" id="sigTimeBar" style="width:' + computeProgressPct(g) + '%"></div></div>' +
        '<div class="sig-special-card stake">' +
          '<div class="sig-special-crest">' + sigIcon('coins', 'sig-ico-xl') + '</div>' +
          '<h1 class="p-h1" style="color:#fde047">ВОПРОС СО СТАВКОЙ!</h1>' +
          '<p class="p-sub" style="margin:0;max-width:520px;color:#e2ecff">' +
            API.esc(chooserLabel) + ' может поставить от <b style="color:#fde047">' + range.min + '</b> до <b style="color:#fde047">' + range.max + '</b> очков и пойти ва-банк!' +
          '</p>' +
          (canStake
            ? '<div style="width:min(460px,100%);display:flex;flex-direction:column;gap:12px">' +
                '<div style="font-family:var(--display);font-size:32px;font-weight:800;color:#fde047" id="sigStakeBig">' + stakeDraft + '</div>' +
                '<input type="range" id="sigStakeRange" min="' + range.min + '" max="' + range.max + '" step="10" value="' + stakeDraft + '" style="width:100%;accent-color:#facc15;cursor:pointer">' +
                '<div class="p-row" style="justify-content:center">' +
                  '<input type="number" class="p-input" id="sigStakeNum" min="' + range.min + '" max="' + range.max + '" value="' + stakeDraft + '" style="width:140px;text-align:center;font-family:var(--mono)">' +
                  '<button type="button" class="p-btn p-btn-ghost p-btn-sm" data-sig-quick="' + range.min + '">Мин (' + range.min + ')</button>' +
                  '<button type="button" class="p-btn p-btn-ghost p-btn-sm" data-sig-quick="' + defaultAmt + '">Номинал (' + defaultAmt + ')</button>' +
                  '<button type="button" class="p-btn p-btn-red p-btn-sm" data-sig-quick="' + range.max + '">' + sigIcon('flame') + ' Ва-банк (' + range.max + ')</button>' +
                '</div>' +
                '<button type="button" class="p-btn p-btn-gold p-btn-lg" id="sigPlaceStakeBtn">' + sigIcon('coins') + ' Сделать ставку!</button>' +
              '</div>'
            : '<span class="p-badge" style="padding:8px 14px;font-size:13px">' + sigIcon('clock') + ' ' + API.esc(chooserLabel) + ' выбирает размер ставки...</span>') +
        '</div>' +
      '</div>';

    if (canStake) {
      var rng = root.querySelector('#sigStakeRange');
      var num = root.querySelector('#sigStakeNum');
      var big = root.querySelector('#sigStakeBig');
      function syncStake(v) {
        var n = Math.round(Number(v) || range.min);
        if (n < range.min) n = range.min;
        if (n > range.max) n = range.max;
        stakeDraft = n;
        if (rng) rng.value = String(n);
        if (num) num.value = String(n);
        if (big) big.textContent = String(n);
      }
      if (rng) rng.addEventListener('input', function () { syncStake(rng.value); });
      if (num) num.addEventListener('input', function () { syncStake(num.value); });
      root.querySelectorAll('[data-sig-quick]').forEach(function (b) {
        b.addEventListener('click', function () {
          API.sfx.click();
          syncStake(b.getAttribute('data-sig-quick'));
        });
      });
      var placeBtn = root.querySelector('#sigPlaceStakeBtn');
      if (placeBtn) {
        placeBtn.addEventListener('click', function () {
          API.sfx.pop();
          API.act('place_stake', { amount: stakeDraft });
        });
      }
    }
    var skipBtn = root.querySelector('#sigSkipBtn');
    if (skipBtn) skipBtn.addEventListener('click', function () { API.sfx.click(); API.act('skip_question', {}); });
  }

  function renderQuestionOrAnswering(root, snap, g, isHost, meId) {
    var q = g.currentQuestion;
    if (!q) return;
    var isAnswering = g.phase === 'answering';
    var buzzedPlayer = findPlayer(snap, g.buzzedPlayerId);
    var buzzedLabel = buzzedPlayer ? (buzzedPlayer.avatar + ' ' + buzzedPlayer.name) : 'Игрок';
    var alreadyTried = (g.triedPlayerIds || []).indexOf(meId) >= 0;
    var typeTag = q.type === 'cat' ? (sigIcon('gift') + ' Кот в мешке') : q.type === 'stake' ? (sigIcon('coins') + ' Ставка') : '';
    var shouldAutoplay = Boolean(
      q.mediaUrl &&
      (q.mediaType === 'audio' || q.mediaType === 'video') &&
      q.id !== lastAutoplayedQId
    );
    if (shouldAutoplay) lastAutoplayedQId = q.id;

    var actionBlock = '';
    if (!isAnswering) {
      if (g.canBuzz) {
        actionBlock =
          '<div class="sig-buzzer-wrap">' +
            '<div class="sig-buzzer-ring">' +
              '<button type="button" class="sig-buzz-btn" id="sigBuzzBtn">' +
                '<span class="sig-buzz-bolt" aria-hidden="true">' + sigIcon('bolt', 'sig-ico-buzz') + '</span>' +
                '<span>ОТВЕТИТЬ</span>' +
              '</button>' +
            '</div>' +
            '<div class="sig-buzz-kbd">Жми кнопку или <kbd>ПРОБЕЛ</kbd> быстрее всех!</div>' +
          '</div>';
      } else if (alreadyTried) {
        actionBlock = '<span class="p-badge" style="border-color:#fb7185;color:#fecdd3;padding:8px 14px;font-size:13px">' + sigIcon('x') + ' Ты уже пробовал ответить на этот вопрос — ждём остальных</span>';
      } else {
        actionBlock = '<span class="p-badge" style="padding:8px 14px">' + sigIcon('clock') + ' Ожидание ответа...</span>';
      }
    } else if (g.canAnswer) {
      actionBlock =
        '<div class="sig-ans-box">' +
          '<div style="font-family:var(--display);font-size:14px;font-weight:700;color:#bae6fd;display:inline-flex;align-items:center;justify-content:center;gap:6px">' + sigIcon('mic') + ' Твой ход! Вводи ответ:</div>' +
          '<form class="sig-ans-form" id="sigAnswerForm">' +
            '<input class="p-input" id="sigAnswerInput" placeholder="Напиши ответ и жми Enter..." maxlength="160" autocomplete="off">' +
            '<button type="submit" class="p-btn p-btn-gold p-btn-lg">Отправить ответ →</button>' +
          '</form>' +
        '</div>';
    } else {
      actionBlock =
        '<div class="p-badge" style="border-color:#38bdf8;color:#bae6fd;padding:10px 18px;font-size:15px">' +
          sigIcon('mic') + ' Отвечает <b>' + API.esc(buzzedLabel) + '</b>...' +
        '</div>';
    }

    var wrongAttempts = (g.attempts || []).filter(function (a) { return !a.correct; });
    var triedHtml = wrongAttempts.length
      ? '<div class="p-row" style="justify-content:center">' +
          wrongAttempts.map(function (a) {
            return '<span class="p-badge" style="border-color:rgba(251,113,133,0.5);color:#fecdd3">' +
              API.esc(a.avatar + ' ' + a.playerName) + ': «' + API.esc(a.text) + '» ' + sigIcon('x') +
            '</span>';
          }).join('') +
        '</div>'
      : '';

    root.innerHTML =
      '<div class="p-card p-card-glow" style="display:flex;flex-direction:column;gap:14px">' +
        '<div id="sigQScoreStrip">' + scoreStripHtml(snap, g, meId) + '</div>' +
        '<div class="p-between">' +
          '<div class="p-row">' +
            '<span class="p-badge">Раунд ' + g.roundNumber + ' / ' + g.totalRounds + '</span>' +
            '<span class="p-badge" style="border-color:#60a5fa;color:#dbeafe">' + API.esc(q.themeName) + '</span>' +
            '<span class="sig-price-pill">' + sigIcon('coins') + ' ' + q.effectivePrice + '</span>' +
            (typeTag ? '<span class="p-badge" style="border-color:#facc15;color:#fef08a">' + typeTag + '</span>' : '') +
          '</div>' +
          '<div class="p-row">' +
            timerHtml(g.phaseEndsAtMs) +
            (isHost ? '<button type="button" class="p-btn p-btn-ghost p-btn-sm" id="sigSkipBtn">' + sigIcon('skip') + ' Пропустить</button>' : '') +
          '</div>' +
        '</div>' +
        '<div class="sig-progress"><div class="sig-progress-fill" id="sigTimeBar" style="width:' + computeProgressPct(g) + '%"></div></div>' +
        '<div class="sig-q-stage">' +
          mediaBlockHtml(q, shouldAutoplay) +
          '<h2 class="sig-q-text">' + API.esc(q.prompt || 'Ответьте на вопрос') + '</h2>' +
          actionBlock +
          triedHtml +
        '</div>' +
      '</div>';

    bindMediaControls(root, shouldAutoplay);

    var buzzBtn = root.querySelector('#sigBuzzBtn');
    if (buzzBtn) {
      buzzBtn.addEventListener('click', triggerBuzz);
    }

    var ansForm = root.querySelector('#sigAnswerForm');
    var ansInp = root.querySelector('#sigAnswerInput');
    if (ansInp) {
      setTimeout(function () { try { ansInp.focus(); } catch (err) {} }, 25);
    }
    if (ansForm && ansInp) {
      ansForm.addEventListener('submit', function (e) {
        e.preventDefault();
        var txt = (ansInp.value || '').trim();
        if (!txt) {
          API.toast('Введи текст ответа!');
          return;
        }
        ansInp.disabled = true;
        API.sfx.pop();
        API.act('submit_answer', { text: txt }).catch(function () {
          ansInp.disabled = false;
          try { ansInp.focus(); } catch (err) {}
        });
      });
    }

    var skipBtn = root.querySelector('#sigSkipBtn');
    if (skipBtn) {
      skipBtn.addEventListener('click', function () {
        API.sfx.click();
        API.act('skip_question', {});
      });
    }
  }

  function renderReveal(root, snap, g, isHost, meId) {
    var q = g.currentQuestion;
    var primaryAns = (q && (q.primaryAnswer || (q.answers && q.answers[0]))) || '—';
    var altAnswers = (q && q.answers && q.answers.length > 1) ? q.answers.slice(1) : [];
    var attempts = g.attempts || [];
    var lastAtt = g.lastAttempt;
    var appeal = g.appeal;

    var appealHtml = '';
    if (appeal) {
      var votesCount = appeal.otherVotesCount != null ? appeal.otherVotesCount : (appeal.votesCount || 0);
      var needed = appeal.requiredVotes != null ? appeal.requiredVotes : (appeal.needed || 1);
      if (appeal.approved) {
        appealHtml =
          '<div class="sig-appeal-box" style="border-color:#34d399;background:rgba(52,211,153,0.16)">' +
            '<span style="font-weight:800;color:#bbf7d0">' + sigIcon('scale') + ' Апелляция одобрена! Ответ «' + API.esc(appeal.answerText) + '» засчитан игроку ' + API.esc(appeal.targetPlayerName) + '!</span>' +
          '</div>';
      } else if (appeal.eligible) {
        appealHtml =
          '<div class="sig-appeal-box">' +
            '<div style="font-size:13px;line-height:1.4">' +
              '<b style="color:#fef08a">' + sigIcon('scale') + ' Спорный ответ?</b> Игрок <b>' + API.esc(appeal.targetPlayerName) + '</b> ответил «<b>' + API.esc(appeal.answerText) + '</b>».' +
            '</div>' +
            (appeal.canVote
              ? '<button type="button" class="p-btn p-btn-gold p-btn-sm" id="sigAppealBtn">' + sigIcon('scale') + ' Засчитать спорный ответ (' + votesCount + '/' + needed + ')</button>'
              : '<span class="p-badge" style="border-color:#34d399;color:#bbf7d0">' + sigIcon('check') + ' Голос учтён (' + votesCount + '/' + needed + ')</span>') +
          '</div>';
      }
    }

    var attemptsHtml = '';
    if (attempts.length > 0) {
      attemptsHtml =
        '<div style="display:flex;flex-direction:column;gap:6px">' +
          '<span class="p-label" style="margin:0">Попытки игроков</span>' +
          attempts.map(function (a) {
            var cls = 'sig-attempt-row ' + (a.correct ? 'ok' : 'bad');
            var deltaTxt = a.delta > 0 ? ('+' + a.delta) : String(a.delta);
            return '<div class="' + cls + '">' +
              '<span class="pr-av" style="background:' + API.esc(a.color) + '">' + API.esc(a.avatar) + '</span>' +
              '<span style="font-weight:800">' + API.esc(a.playerName) + '</span>' +
              '<span style="flex:1;color:#cbd5e1">«' + API.esc(a.text) + '»' + (a.appealed ? (' ' + sigIcon('scale')) : '') + '</span>' +
              '<span style="font-family:var(--mono);font-weight:800;display:inline-flex;align-items:center;gap:4px;color:' + (a.correct ? '#34d399' : '#fb7185') + '">' +
                (a.correct ? sigIcon('check') : sigIcon('x')) + ' ' + deltaTxt +
              '</span>' +
            '</div>';
          }).join('') +
        '</div>';
    } else if (lastAtt) {
      attemptsHtml =
        '<div class="sig-attempt-row ' + (lastAtt.correct ? 'ok' : 'bad') + '">' +
          '<span class="pr-av" style="background:' + API.esc(lastAtt.color) + '">' + API.esc(lastAtt.avatar) + '</span>' +
          '<span>' + API.esc(lastAtt.playerName) + ': «' + API.esc(lastAtt.text) + '»</span>' +
        '</div>';
    } else {
      attemptsHtml = '<div class="p-badge" style="align-self:center;padding:7px 14px">' + sigIcon('clock') + ' Никто не ответил на этот вопрос</div>';
    }

    root.innerHTML =
      '<div class="p-card p-card-glow" style="display:flex;flex-direction:column;gap:14px">' +
        scoreStripHtml(snap, g, meId) +
        '<div class="p-between">' +
          '<div class="p-row">' +
            '<span class="p-badge">Раунд ' + g.roundNumber + ' / ' + g.totalRounds + '</span>' +
            (q ? '<span class="p-badge" style="border-color:#60a5fa;color:#dbeafe">' + API.esc(q.themeName) + '</span>' : '') +
            (q ? '<span class="sig-price-pill">' + sigIcon('coins') + ' ' + q.effectivePrice + '</span>' : '') +
          '</div>' +
          timerHtml(g.phaseEndsAtMs) +
        '</div>' +
        '<div class="sig-progress"><div class="sig-progress-fill" id="sigTimeBar" style="width:' + computeProgressPct(g) + '%"></div></div>' +
        '<div class="sig-q-stage" style="padding:20px">' +
          (q && q.mediaType === 'image' && q.mediaUrl ? '<div class="sig-media-box"><img class="sig-media-img" style="max-height:220px" src="' + API.esc(q.mediaUrl) + '" alt="Медиа вопроса"></div>' : '') +
          (q && q.prompt ? '<div style="font-size:14px;color:#cbd5e1;max-width:720px">' + API.esc(q.prompt) + '</div>' : '') +
          '<div class="sig-reveal-ans">' +
            '<span class="p-label" style="margin-bottom:4px;color:#86efac">ПРАВИЛЬНЫЙ ОТВЕТ</span>' +
            '<div style="font-family:var(--display);font-size:clamp(18px,2.5vw,26px);font-weight:800;color:#fff">' + API.esc(primaryAns) + '</div>' +
            (altAnswers.length ? '<div style="font-size:12px;color:#bbf7d0;margin-top:6px">Также засчитывалось: ' + API.esc(altAnswers.join(' · ')) + '</div>' : '') +
          '</div>' +
          (q && q.comment ? '<div style="padding:11px 14px;border-radius:12px;background:rgba(56,189,248,0.12);border:1px solid rgba(56,189,248,0.38);font-size:13px;color:#e0f2fe;max-width:680px"><b>Комментарий:</b> ' + API.esc(q.comment) + '</div>' : '') +
        '</div>' +
        attemptsHtml +
        appealHtml +
        '<div class="p-between" style="padding-top:6px;border-top:1px solid var(--line)">' +
          '<span class="p-sub" style="margin:0">Автопереход к табло по таймеру</span>' +
          (isHost
            ? '<button type="button" class="p-btn p-btn-gold" id="sigNextBtn">К табло →</button>'
            : '<span class="p-badge">' + sigIcon('clock') + ' Ждём переход к табло</span>') +
        '</div>' +
      '</div>';

    var apBtn = root.querySelector('#sigAppealBtn');
    if (apBtn) {
      apBtn.addEventListener('click', function () {
        API.sfx.pop();
        API.act('appeal_vote', {});
      });
    }
    var nextBtn = root.querySelector('#sigNextBtn');
    if (nextBtn) {
      nextBtn.addEventListener('click', function () {
        API.sfx.click();
        API.act('next', {});
      });
    }
  }

  function renderFinished(root, g, isHost) {
    var board = g.podium || g.leaderboard || [];
    var top3 = board.slice(0, 3);
    var order = top3.length >= 2 ? [top3[1], top3[0], top3[2]].filter(Boolean) : top3;

    root.innerHTML =
      '<div class="p-card p-card-glow" style="display:flex;flex-direction:column;gap:14px">' +
        '<div style="display:flex;flex-direction:column;align-items:center;gap:8px;text-align:center">' +
          '<div class="sig-special-crest">' + sigIcon('trophy', 'sig-ico-xl') + '</div>' +
          '<h1 class="p-h1">Своя Игра завершена!</h1>' +
          (board[0]
            ? '<p class="p-sub">Чемпион игры: <b style="color:#fde047">' + API.esc(board[0].avatar + ' ' + board[0].name) + '</b> (' + board[0].score + ' очков) · Пак «' + API.esc(stripLeadingEmoji(g.packTitle || '')) + '»</p>'
            : '') +
        '</div>' +
        '<div class="sig-podium">' +
          order.map(function (p) {
            var r = Math.min(3, Math.max(1, p.rank || 1));
            return '<div class="sig-pod r' + r + '">' +
              '<span class="sig-rank-tag">#' + (p.rank || r) + '</span>' +
              '<div style="font-size:34px;margin:6px 0 4px">' + API.esc(p.avatar) + '</div>' +
              '<div style="font-weight:800;font-size:14px">' + API.esc(p.name) + '</div>' +
              '<div style="font-family:var(--mono);font-size:20px;font-weight:800;color:#fde047;margin-top:4px">' + p.score + '</div>' +
              '<div style="font-family:var(--mono);font-size:11px;color:#9eb2cf;margin-top:4px;display:inline-flex;align-items:center;gap:6px">' +
                '<span style="color:#34d399">' + sigIcon('check') + ' ' + (p.correctCount || 0) + '</span>' +
                '<span>·</span>' +
                '<span style="color:#fb7185">' + sigIcon('x') + ' ' + (p.wrongCount || 0) + '</span>' +
              '</div>' +
            '</div>';
          }).join('') +
        '</div>' +
        '<div style="display:flex;flex-direction:column;gap:6px">' +
          board.map(function (e) {
            return '<div class="pr-roster-item">' +
              '<span style="width:26px;font-family:var(--mono);font-weight:800;color:#9eb2cf">#' + e.rank + '</span>' +
              '<span class="pr-av" style="background:' + API.esc(e.color) + '">' + API.esc(e.avatar) + '</span>' +
              '<span style="flex:1">' + API.esc(e.name) + '</span>' +
              '<span class="p-badge">' + sigIcon('check') + ' ' + (e.correctCount || 0) + ' / ' + sigIcon('x') + ' ' + (e.wrongCount || 0) + '</span>' +
              '<b style="font-family:var(--mono);font-size:14px;color:#fde047">' + e.score + '</b>' +
            '</div>';
          }).join('') +
        '</div>' +
        (isHost
          ? '<div class="p-row" style="justify-content:center;padding-top:8px">' +
              '<button type="button" class="p-btn p-btn-gold p-btn-lg" id="sigRematchBtn">' + sigIcon('refresh') + ' Реванш</button>' +
              '<button type="button" class="p-btn p-btn-ghost p-btn-lg" id="sigLobbyBtn">В лобби</button>' +
            '</div>'
          : '<div style="text-align:center"><span class="p-badge">Ждём решение хоста</span></div>') +
      '</div>';

    var rBtn = root.querySelector('#sigRematchBtn');
    if (rBtn) rBtn.addEventListener('click', function () { API.sfx.pop(); API.act('rematch', {}); });
    var lBtn = root.querySelector('#sigLobbyBtn');
    if (lBtn) lBtn.addEventListener('click', function () { API.sfx.click(); API.act('to_lobby', {}); });
  }

  function renderSigame(root, snap) {
    var g = snap.game;
    if (!g) return;
    var me = API.me();
    var isHost = snap.hostId === me.playerId;

    if (g.phase !== lastPhase) {
      if (g.phase === 'board' && lastPhase && lastPhase !== 'lobby') {
        pauseExistingMedia(root);
        lastAutoplayedQId = '';
      } else if (g.phase === 'lobby' || g.phase === 'finished') {
        pauseExistingMedia(root);
        lastAutoplayedQId = '';
      }
      if (g.phase === 'cat_assign' || g.phase === 'stake') API.sfx.day();
      else if (g.phase === 'question') API.sfx.pop();
      else if (g.phase === 'answering') API.sfx.click();
      else if (g.phase === 'reveal') API.sfx.reveal();
      else if (g.phase === 'finished') {
        if (API.sfx.fanfare) API.sfx.fanfare();
        else API.sfx.win();
      }
      buzzInFlight = false;
      lastPhase = g.phase;
    }

    // Keep lobby search / community search / URL / music-pack query inputs focused during SSE updates
    if (g.phase === 'lobby' && document.activeElement) {
      var aeId = document.activeElement.id;
      if (aeId === 'sigPackSearch' || aeId === 'sigCommSearch' || aeId === 'sigUrlInput' || aeId === 'sigMusicQueryInput') {
        var curPacks = g.availablePacks || [];
        var curSel = (g.config && g.config.packId) || g.packId;
        var curActive = findActivePack(curPacks, curSel);
        var curInfo = packCategoryInfo(curActive);
        var epTagEl = root.querySelector('#sigEpisodeTag');
        if (epTagEl) {
          epTagEl.className = curInfo.cls;
          epTagEl.innerHTML = episodeTagHtml(curActive);
        }
        var epTitleEl = root.querySelector('#sigEpisodeTitle');
        if (epTitleEl) epTitleEl.textContent = stripLeadingEmoji((curActive && curActive.title) || g.packTitle || 'Выберите пак');
        var epMetaEl = root.querySelector('#sigEpisodeMeta');
        if (epMetaEl) {
          epMetaEl.textContent = formatPackEpisodeStats(curActive);
        }
        var epTagsEl = root.querySelector('#sigEpisodeTags');
        if (epTagsEl) {
          epTagsEl.innerHTML = formatPackEpisodeTagsHtml(curActive);
        }
        var metaEl = root.querySelector('#sigLobbyFooterMeta');
        if (metaEl) {
          metaEl.innerHTML = 'Игроков: <b>' + snap.players.length + '</b>';
        }
        var nextLobbySig = curSel + '|' + curPacks.map(function (x) { return x.id + ':' + x.questionCount; }).join(',');
        if (nextLobbySig !== lastLobbyPacksSig) {
          lastLobbyPacksSig = nextLobbySig;
          refreshPackGrid(root, curPacks, curSel, isHost);
          if (packTab === 'community') refreshCommPanel(root);
        }
        return;
      }
    }

    // Preserve active answer input while typing so chat/joins never wipe input
    if (g.phase === 'answering' && g.canAnswer && g.currentQuestion) {
      var ansKey = 'ans:' + g.currentQuestion.id + ':' + me.playerId;
      if (mountedKey === ansKey && root.querySelector('#sigAnswerInput')) {
        var qs = root.querySelector('#sigQScoreStrip');
        if (qs) qs.innerHTML = scoreStripHtml(snap, g, me.playerId);
        return;
      }
      mountedKey = ansKey;
      lastSig = ansKey;
      renderQuestionOrAnswering(root, snap, g, isHost, me.playerId);
      return;
    }

    // Preserve active stake slider/input for chooser/host
    if (g.phase === 'stake' && (g.chooserId === me.playerId || isHost) && g.currentQuestion) {
      var stKey = 'stake:' + g.currentQuestion.id + ':' + (g.stakeRange ? g.stakeRange.max : 0);
      if (mountedKey === stKey && root.querySelector('#sigStakeRange')) {
        var ss = root.querySelector('#sigStakeScores');
        if (ss) ss.innerHTML = scoreStripHtml(snap, g, me.playerId);
        return;
      }
      mountedKey = stKey;
      lastSig = stKey;
      renderStake(root, snap, g, isHost, me.playerId);
      return;
    }

    mountedKey = '';

    // Exclude snap.chat from signature so chat messages NEVER reset UI/media/hover
    var sig = JSON.stringify({
      p: g.phase,
      h: isHost,
      me: me.playerId,
      up: uploadingSiq,
      imp: importingUrl,
      gen: generatingMusicPack,
      pc: (snap.players || []).map(function (pl) { return pl.playerId + ':' + pl.name + ':' + pl.avatar + ':' + (pl.connected ? 1 : 0); }),
      cfg: g.config,
      pk: g.packId,
      ap: g.phase === 'lobby' ? (g.availablePacks || []).map(function (x) { return x.id + ':' + x.questionCount + ':' + (x.source || ''); }) : null,
      ri: g.roundIndex,
      rn: g.roundName,
      rem: g.remainingQuestions,
      ch: g.chooserId,
      bd: g.phase === 'board'
        ? (g.board || []).map(function (t) { return t.cells.map(function (c) { return c.used ? 1 : 0; }).join(''); })
        : null,
      q: g.currentQuestion
        ? {
            id: g.currentQuestion.id,
            ep: g.currentQuestion.effectivePrice,
            pr: g.currentQuestion.prompt,
            mt: g.currentQuestion.mediaType,
            mu: g.currentQuestion.mediaUrl,
            pa: g.currentQuestion.primaryAnswer,
          }
        : null,
      sr: g.stakeRange,
      bz: g.buzzedPlayerId,
      cb: g.canBuzz,
      ca: g.canAnswer,
      tr: g.triedPlayerIds,
      att: (g.attempts || []).length,
      la: g.lastAttempt ? (g.lastAttempt.playerId + ':' + g.lastAttempt.correct + ':' + g.lastAttempt.appealed) : null,
      apl: g.appeal
        ? {
            el: g.appeal.eligible,
            ap: g.appeal.approved,
            vc: g.appeal.otherVotesCount,
            rq: g.appeal.requiredVotes,
            cv: g.appeal.canVote,
            hv: g.appeal.hasVoted,
          }
        : null,
      sc: g.scores,
    });

    if (sig === lastSig) return;
    lastSig = sig;

    if (g.phase === 'lobby') renderLobby(root, snap, g, isHost);
    else if (g.phase === 'board') renderBoard(root, snap, g, isHost, me.playerId);
    else if (g.phase === 'cat_assign') renderCatAssign(root, snap, g, isHost, me.playerId);
    else if (g.phase === 'stake') renderStake(root, snap, g, isHost, me.playerId);
    else if (g.phase === 'question' || g.phase === 'answering') renderQuestionOrAnswering(root, snap, g, isHost, me.playerId);
    else if (g.phase === 'reveal') renderReveal(root, snap, g, isHost, me.playerId);
    else if (g.phase === 'finished') renderFinished(root, g, isHost);
  }

  API.registerRenderer('sigame', {
    render: renderSigame,
    onTick: function (root, snap) {
      if (!root || !snap || !snap.game) return;
      var bar = root.querySelector('#sigTimeBar');
      if (bar) {
        bar.style.width = computeProgressPct(snap.game) + '%';
      }
    },
  });
})();
`;

export const MUSIC_CLIENT_SCRIPT = String.raw`(function () {
  var API = window.PARTY_API;
  if (!API) return;

  API.injectStyle('musExtraCss',
    /* ── Hi-Fi Vinyl Lounge Component Styles (Obsidian Charcoal + Champagne Gold + Deep Ruby) ── */
    '.mus-ico{width:15px;height:15px;flex-shrink:0;display:inline-block;vertical-align:-2px}' +
    '.mus-ico-lg{width:22px;height:22px;flex-shrink:0;display:inline-block}' +
    '.mus-ico-xl{width:34px;height:34px;flex-shrink:0;display:inline-block}' +
    '.mus-special-crest{width:64px;height:64px;border-radius:18px;display:grid;place-items:center;background:rgba(226,184,102,0.12);border:1px solid rgba(226,184,102,0.42);color:#e2b866;box-shadow:0 8px 22px rgba(0,0,0,0.4)}' +
    '.mus-rank-tag{display:inline-flex;align-items:center;justify-content:center;padding:3px 10px;border-radius:999px;font-family:var(--mono);font-size:13px;font-weight:800;letter-spacing:0.06em;background:rgba(255,255,255,0.06);border:1px solid rgba(255,255,255,0.16);color:#e2e8f0}' +
    '.mus-pod.r1 .mus-rank-tag{background:rgba(226,184,102,0.2);border-color:#e6c27a;color:#f5deb0}' +
    '.mus-pod.r2 .mus-rank-tag{background:rgba(203,213,225,0.16);border-color:#cbd5e1;color:#f1f5f9}' +
    '.mus-pod.r3 .mus-rank-tag{background:rgba(194,120,72,0.18);border-color:#c27848;color:#fed7aa}' +
    '.mus-spin{display:inline-block;width:13px;height:13px;border:2px solid rgba(255,255,255,0.28);border-top-color:currentColor;border-radius:50%;animation:musSpin 0.72s linear infinite;flex-shrink:0}' +
    '.mus-preset-grid{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:10px}' +
    '.mus-preset-card{position:relative;overflow:hidden;display:flex;flex-direction:column;align-items:flex-start;gap:8px;padding:14px 15px;' +
    'border-radius:14px;border:1.5px solid rgba(212,162,76,0.24);color:#f7f1e8;cursor:pointer;text-align:left;' +
    'background:linear-gradient(155deg,#1d171c 0%,#120e12 100%);' +
    'box-shadow:inset 0 1px 0 rgba(245,222,176,0.1),0 8px 22px rgba(0,0,0,0.44);' +
    'transition:transform 0.13s,box-shadow 0.16s,border-color 0.16s,background 0.16s}' +
    '.mus-preset-card::before{content:"";position:absolute;top:0;left:0;right:0;height:3px;background:var(--mus-trim,#d4a24c);opacity:0.88}' +
    '.mus-preset-card::after{content:"";position:absolute;right:-26px;bottom:-26px;width:82px;height:82px;border-radius:50%;pointer-events:none;' +
    'background:repeating-radial-gradient(circle,rgba(245,222,176,0.06) 0 2px,transparent 2px 6px);opacity:0.75}' +
    '.mus-preset-card:hover:not(:disabled){transform:translateY(-2px);border-color:rgba(230,194,122,0.72);background:linear-gradient(155deg,#261d23 0%,#161116 100%);box-shadow:0 12px 26px rgba(0,0,0,0.55)}' +
    '.mus-preset-card.active{border-color:#e6c27a;background:linear-gradient(155deg,#2c161e 0%,#181115 68%,#130f12 100%);' +
    'box-shadow:0 0 0 2px rgba(230,194,122,0.42),0 14px 30px rgba(0,0,0,0.58),inset 0 1px 0 rgba(245,222,176,0.28)}' +
    '.mus-preset-card:disabled{cursor:default;opacity:0.86}' +
    '.mus-preset-icon{width:34px;height:34px;border-radius:10px;display:grid;place-items:center;' +
    'background:rgba(212,162,76,0.12);border:1px solid rgba(212,162,76,0.34);color:var(--mus-trim,#e6c27a)}' +
    '.mus-preset-card.active .mus-preset-icon{background:rgba(230,194,122,0.22);border-color:#e6c27a;color:#f5deb0}' +
    '.mus-preset-card.p0{--mus-trim:#e2b866}' +
    '.mus-preset-card.p1{--mus-trim:#c8324c}' +
    '.mus-preset-card.p2{--mus-trim:#d48c46}' +
    '.mus-preset-card.p3{--mus-trim:#b91c42}' +
    '.mus-preset-card.p4{--mus-trim:#c9a45c}' +
    '.mus-preset-card.p5{--mus-trim:#a84452}' +
    '.mus-stage-card{display:flex;flex-direction:column;align-items:center;gap:16px;padding:clamp(16px,2.6vw,26px);' +
    'border-radius:20px;background:radial-gradient(circle at 50% 0%,rgba(212,162,76,0.14),rgba(15,11,14,0.96) 66%);' +
    'border:1.5px solid rgba(212,162,76,0.34);box-shadow:0 16px 40px rgba(0,0,0,0.58),inset 0 1px 0 rgba(245,222,176,0.12)}' +
    '.mus-turntable{position:relative;width:244px;height:244px;display:grid;place-items:center;flex-shrink:0}' +
    '.mus-turntable-glow{position:absolute;inset:-6px;border-radius:50%;pointer-events:none;' +
    'background:radial-gradient(circle,rgba(226,184,102,0.22) 0%,rgba(159,18,57,0.14) 48%,transparent 74%);' +
    'filter:blur(10px);transition:opacity 0.35s ease,transform 0.35s ease}' +
    '.mus-turntable-glow.idle{opacity:0.28;transform:scale(0.94)}' +
    '.mus-vinyl-disc{position:relative;z-index:1;width:222px;height:222px;border-radius:50%;display:grid;place-items:center;' +
    'background:repeating-radial-gradient(circle at 50% 50%,#141115 0px,#141115 2px,#080608 3px,#0e0b0f 5px);' +
    'border:2.5px solid rgba(212,162,76,0.58);' +
    'box-shadow:0 18px 42px rgba(0,0,0,0.74),0 0 28px rgba(185,28,66,0.24),inset 0 0 24px rgba(212,162,76,0.14);' +
    'animation:musSpin 6.5s linear infinite;will-change:transform}' +
    '.mus-vinyl-disc::before{content:"";position:absolute;inset:2px;border-radius:50%;pointer-events:none;' +
    'background:conic-gradient(from 25deg,rgba(245,222,176,0.18) 0deg,transparent 42deg,transparent 145deg,rgba(212,162,76,0.14) 185deg,transparent 230deg,rgba(185,28,66,0.16) 315deg,rgba(245,222,176,0.18) 360deg)}' +
    '.mus-vinyl-disc.paused{animation-play-state:paused}' +
    '.mus-vinyl-label{position:relative;z-index:2;width:124px;height:124px;border-radius:50%;overflow:hidden;' +
    'border:3px solid rgba(230,194,122,0.8);box-shadow:0 0 0 4px rgba(10,8,10,0.94),0 0 22px rgba(185,28,66,0.36);background:#120d10}' +
    '.mus-vinyl-spindle{position:absolute;top:50%;left:50%;width:14px;height:14px;margin:-7px 0 0 -7px;border-radius:50%;' +
    'background:radial-gradient(circle at 35% 35%,#f5deb0,#b88c3e 56%,#2b1d0d 100%);border:2px solid #090708;z-index:5;' +
    'box-shadow:0 0 8px rgba(0,0,0,0.85);pointer-events:none}' +
    '.mus-tonearm{position:absolute;top:14px;right:8px;width:54px;height:126px;z-index:4;pointer-events:none;' +
    'transform-origin:38px 16px;transform:rotate(-8deg);transition:transform 0.55s cubic-bezier(0.22,1,0.36,1)}' +
    '.mus-tonearm.engaged{transform:rotate(19deg)}' +
    '.mus-tonearm-pivot{position:absolute;top:4px;right:4px;width:24px;height:24px;border-radius:50%;' +
    'background:radial-gradient(circle at 35% 35%,#f5deb0,#9c7b43 62%,#1e1510 100%);border:2px solid rgba(230,194,122,0.72);box-shadow:0 4px 12px rgba(0,0,0,0.65)}' +
    '.mus-tonearm-rod{position:absolute;top:20px;right:14px;width:4px;height:90px;border-radius:999px;' +
    'background:linear-gradient(180deg,#f5deb0,#bfa06a,#e5d0a3);transform:rotate(12deg);transform-origin:top center;box-shadow:0 2px 6px rgba(0,0,0,0.5)}' +
    '.mus-tonearm-head{position:absolute;bottom:6px;left:6px;width:14px;height:22px;border-radius:4px;' +
    'background:linear-gradient(135deg,#b91c42,#d4a24c);border:1px solid rgba(245,222,176,0.55);transform:rotate(24deg);box-shadow:0 0 12px rgba(185,28,66,0.55)}' +
    '.mus-cover-img{width:100%;height:100%;object-fit:cover;display:block;transition:filter 0.65s ease,transform 0.65s ease}' +
    '.mus-cover-img.blurred{filter:blur(16px);transform:scale(1.18)}' +
    '.mus-cover-img.unblurred{filter:blur(0px);transform:scale(1);animation:musUnblur 0.65s ease both}' +
    '@keyframes musUnblur{from{filter:blur(16px);transform:scale(1.18)}to{filter:blur(0px);transform:scale(1)}}' +
    '.mus-vinyl-fallback{width:100%;height:100%;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:4px;' +
    'background:radial-gradient(circle,#5c1026 10%,#250b13 56%,#0d090b 100%);color:#f5deb0;font-size:38px}' +
    '@keyframes musSpin{from{transform:rotate(0deg)}to{transform:rotate(360deg)}}' +
    '.mus-cover-badge{position:absolute;inset:0;display:grid;place-items:center;font-family:var(--display);font-size:34px;font-weight:800;' +
    'color:rgba(245,222,176,0.92);text-shadow:0 4px 18px rgba(0,0,0,0.85);pointer-events:none;z-index:3}' +
    '.mus-eq{display:flex;align-items:flex-end;justify-content:center;gap:5px;height:58px;padding:9px 15px;border-radius:14px;' +
    'background:rgba(11,9,12,0.88);border:1px solid rgba(212,162,76,0.3);box-shadow:inset 0 0 22px rgba(0,0,0,0.65),0 0 18px rgba(185,28,66,0.14)}' +
    '.mus-eq-bar{position:relative;width:8px;height:14px;border-radius:4px 4px 2px 2px;overflow:hidden;will-change:height}' +
    '.mus-eq-bar::after{content:"";position:absolute;inset:0;background:repeating-linear-gradient(to top,transparent 0 4px,rgba(11,9,12,0.74) 4px 6px);pointer-events:none}' +
    '.mus-eq-bar.v0{animation:musVuA 0.62s ease-in-out infinite alternate}' +
    '.mus-eq-bar.v1{animation:musVuB 0.74s ease-in-out infinite alternate}' +
    '.mus-eq-bar.v2{animation:musVuC 0.56s ease-in-out infinite alternate}' +
    '.mus-eq.paused .mus-eq-bar{animation-play-state:paused;height:7px !important;opacity:0.35;box-shadow:none !important}' +
    '@keyframes musVuA{0%{height:8px}35%{height:36px}68%{height:18px}100%{height:44px}}' +
    '@keyframes musVuB{0%{height:12px}40%{height:42px}72%{height:14px}100%{height:34px}}' +
    '@keyframes musVuC{0%{height:9px}30%{height:26px}65%{height:43px}100%{height:16px}}' +
    '.mus-player-bar{width:100%;max-width:560px;display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap;' +
    'padding:10px 14px;border-radius:14px;background:rgba(14,10,13,0.9);border:1px solid rgba(212,162,76,0.28)}' +
    '.mus-audio-warn{width:100%;max-width:560px;padding:8px 12px;border-radius:10px;background:rgba(185,28,66,0.16);border:1px solid rgba(225,29,72,0.48);color:#fecdd3;font-size:12px;font-weight:700;text-align:center}' +
    '.mus-vol-wrap{display:flex;align-items:center;gap:8px;font-size:12px;font-weight:700;color:#e6c27a}' +
    '.mus-vol-wrap input[type=range]{width:115px;accent-color:#d4a24c;cursor:pointer}' +
    '.mus-progress{width:100%;height:7px;border-radius:999px;background:rgba(245,222,176,0.1);overflow:hidden}' +
    '.mus-progress-fill{height:100%;border-radius:999px;background:linear-gradient(90deg,#9f1239 0%,#d4a24c 64%,#f5deb0 100%);transition:width 0.45s linear}' +
    '.mus-final-badge{display:inline-flex;align-items:center;gap:5px;padding:4px 11px;border-radius:999px;' +
    'background:linear-gradient(135deg,#ebd092,#c99742);color:#1a1004;border:1px solid rgba(245,222,176,0.5);font-family:var(--mono);font-size:11px;font-weight:800;' +
    'box-shadow:0 3px 10px rgba(0,0,0,0.34)}' +
    '.mus-type-form{display:flex;gap:8px;width:100%;max-width:560px;flex-wrap:wrap}' +
    '.mus-type-form input{flex:1;min-width:210px;font-size:15px;padding:12px 14px}' +
    '.mus-reveal-hero{display:flex;align-items:center;gap:18px;flex-wrap:wrap;justify-content:center;width:100%}' +
    '.mus-reveal-meta{display:flex;flex-direction:column;gap:6px;max-width:460px;text-align:left}' +
    '.mus-shape{width:30px;height:30px;border-radius:9px;background:rgba(0,0,0,0.34);display:grid;place-items:center;font-size:15px;flex-shrink:0;color:#f5deb0}' +
    '.mus-count-pill{padding:3px 9px;border-radius:999px;background:rgba(0,0,0,0.38);font-family:var(--mono);font-size:12px;font-weight:800;flex-shrink:0}' +
    '.mus-streak{display:inline-flex;align-items:center;gap:4px;padding:2px 8px;border-radius:999px;background:rgba(212,162,76,0.2);border:1px solid #d4a24c;color:#f5deb0;font-family:var(--mono);font-size:11px;font-weight:800}' +
    '#musStage .qz-opt{border-color:rgba(212,162,76,0.28)}' +
    '#musStage .qz-opt.c0{background:linear-gradient(145deg,#881337,#4c0a1e)}' +
    '#musStage .qz-opt.c1{background:linear-gradient(145deg,#2a2130,#17121b)}' +
    '#musStage .qz-opt.c2{background:linear-gradient(145deg,#784e18,#3d260b)}' +
    '#musStage .qz-opt.c3{background:linear-gradient(145deg,#193b32,#0e211c)}' +
    '#musStage .qz-opt.correct{box-shadow:0 0 0 2.5px #34d399,0 8px 20px rgba(16,185,129,0.26)}' +
    '#musStage .p-btn-gold{background:linear-gradient(180deg,#ebd092 0%,#c99742 100%);color:#160e05;border:1px solid rgba(247,232,198,0.42);box-shadow:0 3px 0 #6e4f1a,0 8px 20px rgba(0,0,0,0.36)}' +
    '#musStage .p-btn-gold:disabled{background:#251c20;color:#f7efe2;border:1.5px solid #c99742;box-shadow:none;opacity:0.62}' +
    '.mus-podium{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:10px;align-items:end;margin:14px 0}' +
    '.mus-pod{border-radius:16px;padding:14px 10px;text-align:center;border:1.5px solid rgba(212,162,76,0.22);background:linear-gradient(180deg,#1a1419,#110d10)}' +
    '.mus-pod.r1{border-color:#e6c27a;background:linear-gradient(180deg,rgba(212,162,76,0.22),rgba(17,13,16,0.96));padding-top:24px;box-shadow:0 0 28px rgba(212,162,76,0.2)}' +
    '.mus-pod.r2{border-color:#cbd5e1;background:linear-gradient(180deg,rgba(203,213,225,0.14),rgba(17,13,16,0.96))}' +
    '.mus-pod.r3{border-color:#c27848;background:linear-gradient(180deg,rgba(194,120,72,0.16),rgba(17,13,16,0.96))}' +
    '@media(max-width:720px){.mus-preset-grid{grid-template-columns:repeat(2,minmax(0,1fr))}.mus-podium{grid-template-columns:1fr}.mus-reveal-meta{text-align:center;align-items:center}}' +
    '@media(max-width:460px){.mus-preset-grid{grid-template-columns:1fr}}'
  );

  var MUS_ICON_PATHS = {
    play: '<polygon points="6 4 20 12 6 20 6 4" fill="currentColor"/>',
    pause: '<rect x="6" y="4" width="4" height="16" fill="currentColor"/><rect x="14" y="4" width="4" height="16" fill="currentColor"/>',
    refresh: '<polyline points="1 4 1 10 7 10"/><path d="M3.51 15a9 9 0 1 0 2.13-9.36L1 10"/>',
    volume: '<polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/><path d="M15.54 8.46a5 5 0 0 1 0 7.07"/><path d="M19.07 4.93a10 10 0 0 1 0 14.14"/>',
    disc: '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="2.5"/><path d="M12 7a5 5 0 0 1 5 5"/>',
    music: '<path d="M9 18V5l12-2v13"/><circle cx="6" cy="18" r="3"/><circle cx="18" cy="16" r="3"/>',
    trophy: '<path d="M6 9H4.5a2.5 2.5 0 0 1 0-5H6"/><path d="M18 9h1.5a2.5 2.5 0 0 0 0-5H18"/><path d="M4 22h16"/><path d="M10 14.66V17c0 .55-.47.98-.97 1.21C7.85 18.75 7 20.24 7 22"/><path d="M14 14.66V17c0 .55.47.98.97 1.21C16.15 18.75 17 20.24 17 22"/><path d="M18 2H6v7a6 6 0 0 0 12 0V2Z"/>',
    flame: '<path d="M12 2c.5 4-3 6-3 10a5 5 0 0 0 10 0c0-3-2-5.5-3.5-7.5-.3 1.8-1.5 2.5-2.5 2.5 0-2-.2-3.8-1-5z"/>',
    bolt: '<polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2"/>',
    mic: '<path d="M12 2a3 3 0 0 0-3 3v7a3 3 0 0 0 6 0V5a3 3 0 0 0-3-3z"/><path d="M19 10v2a7 7 0 0 1-14 0v-2"/><line x1="12" y1="19" x2="12" y2="22"/>',
    spark: '<path d="M12 2l2.4 7.2L22 12l-7.6 2.8L12 22l-2.4-7.2L2 12l7.6-2.8z"/>',
    gamepad: '<rect x="2" y="6" width="20" height="12" rx="4"/><line x1="6" y1="12" x2="10" y2="12"/><line x1="8" y1="10" x2="8" y2="14"/><circle cx="15.5" cy="11" r="1"/><circle cx="17.5" cy="13" r="1"/>',
    wave: '<path d="M2 12h2l2-5 3 10 3-13 3 11 2-3h5"/>',
    close: '<line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/>',
    arrowRight: '<line x1="5" y1="12" x2="19" y2="12"/><polyline points="12 5 19 12 12 19"/>',
    clock: '<circle cx="12" cy="12" r="9"/><polyline points="12 7 12 12 15 14"/>',
    check: '<polyline points="20 6 9 17 4 12"/>',
    users: '<path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/>',
    target: '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1.5"/>',
    vinyl: '<circle cx="12" cy="12" r="9.5"/><circle cx="12" cy="12" r="6" opacity="0.55"/><circle cx="12" cy="12" r="2.5"/><path d="M12 5.5a6.5 6.5 0 0 1 6.5 6.5" opacity="0.7"/>',
  };

  function musIcon(name, cls) {
    var path = MUS_ICON_PATHS[name] || MUS_ICON_PATHS.disc;
    return '<svg class="' + (cls || 'mus-ico') + '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + path + '</svg>';
  }

  function stripMusEmoji(str) {
    var raw = String(str || '');
    var cleaned = raw.replace(/^(?:[\u2300-\u27BF\uFE0E\uFE0F\u200D]|[\uD83C-\uDBFF][\uDC00-\uDFFF]|\s)+/, '').trim();
    return cleaned || raw.trim();
  }

  var PRESET_ICON_BY_ID = {
    pop_hits: 'flame',
    rock_classic: 'wave',
    ru_rock: 'bolt',
    ru_pop_rap: 'mic',
    anime_ost: 'spark',
    game_movie_ost: 'gamepad',
  };

  var SHAPES = ['▲', '◆', '●', '■'];
  var LS_VOL = 'giga_music_vol_v1';
  var savedVol = Number(localStorage.getItem(LS_VOL));
  if (!isFinite(savedVol) || savedVol < 0 || savedVol > 1) savedVol = 0.7;

  var lastSig = '';
  var lastPhase = '';
  var mountedPlayingKey = '';
  var activeTrackKey = '';
  var activePreviewUrl = '';
  var autoplayBlocked = false;
  var isPlayingAudio = false;
  var audioLoadError = '';
  var audioStallTimer = 0;
  var lastWarnedTrackKey = '';
  var isRevealPhase = false;
  var isPreparing = false;
  var localCustomQuery = null;

  // ── WebAudio Chiptune Synthesizer for offline synth:... fallback tracks ──
  var synthCtx = null;
  var synthGain = null;
  var synthTimer = 0;
  var synthStep = 0;
  var synthActiveName = '';

  // Each melody: { tempoMs, wave, notes: [midi or 0 for rest] }
  var SYNTH_SONGS = {
    tetris: { tempoMs: 175, wave: 'square', notes: [76, 71, 72, 74, 72, 71, 69, 69, 72, 76, 74, 72, 71, 71, 72, 74, 76, 72, 69, 69, 0, 74, 77, 81, 79, 77, 76, 72, 76, 74, 72, 71] },
    mario: { tempoMs: 155, wave: 'square', notes: [76, 76, 0, 76, 0, 72, 76, 0, 79, 0, 0, 0, 67, 0, 0, 0, 72, 0, 0, 67, 0, 0, 64, 0, 0, 69, 0, 71, 0, 70, 69, 0] },
    megalovania: { tempoMs: 125, wave: 'square', notes: [62, 62, 74, 0, 69, 0, 0, 68, 0, 67, 0, 65, 0, 62, 65, 67, 60, 60, 74, 0, 69, 0, 0, 68, 0, 67, 0, 65, 0, 62, 65, 67] },
    imperial: { tempoMs: 240, wave: 'sawtooth', notes: [67, 0, 67, 0, 67, 0, 63, 70, 67, 0, 63, 70, 67, 0, 0, 0, 74, 0, 74, 0, 74, 0, 75, 70, 66, 0, 63, 70, 67, 0, 0, 0] },
    pirates: { tempoMs: 150, wave: 'sawtooth', notes: [69, 72, 74, 74, 0, 74, 76, 77, 77, 0, 77, 79, 76, 76, 0, 74, 72, 74, 0, 69, 72, 74, 74, 0, 74, 77, 79, 79, 0, 79, 81, 82] },
    harry: { tempoMs: 220, wave: 'triangle', notes: [71, 76, 0, 79, 78, 76, 0, 83, 81, 0, 0, 78, 0, 0, 76, 0, 79, 78, 75, 0, 77, 71, 0, 0] },
    doom: { tempoMs: 115, wave: 'sawtooth', notes: [52, 52, 64, 52, 52, 62, 52, 52, 60, 52, 52, 58, 52, 52, 59, 60, 52, 52, 64, 52, 52, 62, 52, 52, 60, 52, 52, 58, 0, 0, 58, 58] },
    nokia: { tempoMs: 160, wave: 'triangle', notes: [88, 86, 78, 0, 80, 0, 85, 83, 74, 0, 76, 0, 83, 81, 73, 0, 76, 0, 81, 0, 0, 0, 0, 0] },
    zelda: { tempoMs: 195, wave: 'square', notes: [70, 0, 65, 0, 70, 70, 72, 74, 75, 77, 0, 0, 77, 78, 80, 82, 0, 0, 82, 80, 78, 80, 77, 0] },
    beethoven5: { tempoMs: 180, wave: 'sawtooth', notes: [67, 67, 67, 63, 63, 63, 0, 0, 65, 65, 65, 62, 62, 62, 0, 0, 67, 67, 67, 63, 68, 68, 68, 67, 75, 75, 75, 72, 0, 0] },
    elise: { tempoMs: 170, wave: 'triangle', notes: [76, 75, 76, 75, 76, 71, 74, 72, 69, 0, 60, 64, 69, 71, 0, 64, 68, 71, 72, 0, 64, 76, 75, 76, 75, 76, 71, 74, 72, 69, 0, 0] },
    gravity: { tempoMs: 165, wave: 'square', notes: [74, 76, 77, 0, 81, 79, 81, 72, 0, 74, 76, 77, 76, 79, 81, 79, 77, 0, 77, 77, 77, 81, 81, 79, 77, 0, 81, 81, 81, 79, 81, 79] },
    mortal_kombat: { tempoMs: 130, wave: 'sawtooth', notes: [69, 69, 72, 69, 74, 69, 76, 74, 72, 72, 76, 72, 79, 72, 76, 72, 67, 67, 71, 67, 72, 67, 74, 72, 65, 65, 69, 65, 72, 65, 72, 71] },
    seven_nation: { tempoMs: 220, wave: 'sawtooth', notes: [52, 0, 52, 55, 52, 50, 48, 0, 47, 0, 0, 0, 52, 0, 52, 55, 52, 50, 48, 50, 48, 47, 0, 0] },
    smoke: { tempoMs: 230, wave: 'sawtooth', notes: [55, 0, 58, 0, 60, 0, 0, 55, 0, 58, 0, 61, 60, 0, 0, 0, 55, 0, 58, 0, 60, 0, 58, 0, 55, 0, 0, 0] },
  };

  function midiToFreq(m) {
    return 440 * Math.pow(2, (m - 69) / 12);
  }

  function ensureSynthCtx() {
    if (!synthCtx) {
      var Ctx = window.AudioContext || window.webkitAudioContext;
      if (!Ctx) return null;
      synthCtx = new Ctx();
      synthGain = synthCtx.createGain();
      synthGain.gain.value = savedVol * 0.22;
      synthGain.connect(synthCtx.destination);
    }
    return synthCtx;
  }

  function stopSynth() {
    if (synthTimer) {
      clearInterval(synthTimer);
      synthTimer = 0;
    }
    synthActiveName = '';
  }

  function playSynthNote(ctx, midi, durSec, wave) {
    if (!ctx || !synthGain || !midi) return;
    var now = ctx.currentTime;
    var osc = ctx.createOscillator();
    var env = ctx.createGain();
    osc.type = wave || 'square';
    osc.frequency.setValueAtTime(midiToFreq(midi), now);
    env.gain.setValueAtTime(0.001, now);
    env.gain.linearRampToValueAtTime(0.9, now + 0.012);
    env.gain.exponentialRampToValueAtTime(0.001, now + durSec);
    osc.connect(env);
    env.connect(synthGain);
    osc.start(now);
    osc.stop(now + durSec + 0.02);
  }

  function startSynth(trackId, root) {
    stopSynth();
    var song = SYNTH_SONGS[trackId] || SYNTH_SONGS.tetris;
    var ctx = ensureSynthCtx();
    if (!ctx) return;
    synthActiveName = trackId;
    synthStep = 0;
    if (synthGain) synthGain.gain.value = savedVol * 0.22;

    function tickNote() {
      if (!synthCtx || synthCtx.state !== 'running') return;
      var note = song.notes[synthStep % song.notes.length];
      synthStep += 1;
      if (note) {
        playSynthNote(synthCtx, note, (song.tempoMs / 1000) * 0.88, song.wave);
      }
    }

    if (ctx.state === 'suspended') {
      ctx.resume().then(function () {
        if (synthActiveName !== trackId) return;
        autoplayBlocked = false;
        isPlayingAudio = true;
        tickNote();
        synthTimer = setInterval(tickNote, song.tempoMs);
        updateAudioUi(root);
      }).catch(function () {
        autoplayBlocked = true;
        isPlayingAudio = false;
        updateAudioUi(root);
      });
    } else {
      autoplayBlocked = false;
      isPlayingAudio = true;
      tickNote();
      synthTimer = setInterval(tickNote, song.tempoMs);
      updateAudioUi(root);
    }
  }

  function getAudioEl(root) {
    return (root && root.querySelector('#musAudio')) || document.getElementById('musAudio');
  }

  function clearAudioStallTimer() {
    if (audioStallTimer) {
      clearTimeout(audioStallTimer);
      audioStallTimer = 0;
    }
  }

  function ensureShellDom(root) {
    var stage = root.querySelector('#musStage');
    var audioEl = root.querySelector('#musAudio');
    if (!stage || !audioEl) {
      root.innerHTML =
        '<div id="musAudioHost" style="display:none"><audio id="musAudio" preload="auto"></audio></div>' +
        '<div id="musStage" style="display:flex;flex-direction:column;gap:14px"></div>';
      audioEl = root.querySelector('#musAudio');
      if (audioEl) {
        audioEl.volume = savedVol;
        audioEl.addEventListener('play', function () {
          isPlayingAudio = true;
          autoplayBlocked = false;
          updateAudioUi(root);
        });
        audioEl.addEventListener('playing', function () {
          clearAudioStallTimer();
          audioLoadError = '';
          isPlayingAudio = true;
          autoplayBlocked = false;
          updateAudioUi(root);
        });
        audioEl.addEventListener('canplay', function () {
          clearAudioStallTimer();
          if (audioLoadError) {
            audioLoadError = '';
            updateAudioUi(root);
          }
        });
        audioEl.addEventListener('pause', function () {
          clearAudioStallTimer();
          isPlayingAudio = false;
          updateAudioUi(root);
        });
        audioEl.addEventListener('ended', function () {
          clearAudioStallTimer();
          isPlayingAudio = false;
          updateAudioUi(root);
        });
        audioEl.addEventListener('error', function () {
          if (!activePreviewUrl || activePreviewUrl.indexOf('synth:') === 0 || !audioEl.getAttribute('src')) return;
          clearAudioStallTimer();
          isPlayingAudio = false;
          autoplayBlocked = false;
          audioLoadError = 'Не удалось загрузить аудио-превью трека — нажми «Повторить» или отвечай по вариантам.';
          updateAudioUi(root);
          if (lastWarnedTrackKey !== activeTrackKey) {
            lastWarnedTrackKey = activeTrackKey;
            API.toast('Превью трека не загрузилось (внешний источник недоступен) — нажми «Повторить» или отвечай по вариантам!');
          }
        });
        function onAudioStalled() {
          if (!activePreviewUrl || activePreviewUrl.indexOf('synth:') === 0 || !audioEl.getAttribute('src')) return;
          if (audioEl.paused || audioEl.ended || audioLoadError) return;
          clearAudioStallTimer();
          var trackKeyAtStall = activeTrackKey;
          audioStallTimer = setTimeout(function () {
            if (activeTrackKey !== trackKeyAtStall || !audioEl.getAttribute('src')) return;
            if (audioEl.paused || audioEl.ended || audioEl.readyState >= 3) return;
            isPlayingAudio = false;
            autoplayBlocked = true;
            audioLoadError = 'Аудио-превью буферизуется слишком долго — попробуй нажать «Повторить».';
            updateAudioUi(root);
            if (lastWarnedTrackKey !== activeTrackKey) {
              lastWarnedTrackKey = activeTrackKey;
              API.toast('Аудио-превью грузится медленно — нажми «Повторить» для перезапуска.');
            }
          }, 4500);
        }
        audioEl.addEventListener('stalled', onAudioStalled);
        audioEl.addEventListener('waiting', onAudioStalled);
      }
      stage = root.querySelector('#musStage');
    }
    return { stage: stage, audioEl: audioEl };
  }

  function stopAllPlayback(root) {
    clearAudioStallTimer();
    stopSynth();
    var audioEl = getAudioEl(root);
    if (audioEl) {
      try {
        audioEl.pause();
        audioEl.removeAttribute('src');
        audioEl.load();
      } catch (err) {}
    }
    activeTrackKey = '';
    activePreviewUrl = '';
    autoplayBlocked = false;
    isPlayingAudio = false;
    audioLoadError = '';
  }

  function syncTrackPlayback(root, g) {
    var preview = (g.currentTrack && g.currentTrack.previewUrl) || g.previewUrl || (g.reveal && g.reveal.track && g.reveal.track.previewUrl) || '';
    if ((g.phase !== 'playing' && g.phase !== 'reveal') || !preview) {
      if (activeTrackKey) stopAllPlayback(root);
      return;
    }

    var key = g.roundIndex + ':' + preview;
    if (key === activeTrackKey) return;

    clearAudioStallTimer();
    activeTrackKey = key;
    activePreviewUrl = preview;
    autoplayBlocked = false;
    audioLoadError = '';

    var audioEl = getAudioEl(root);
    if (preview.indexOf('synth:') === 0) {
      if (audioEl) {
        try { audioEl.pause(); } catch (err) {}
      }
      startSynth(preview.slice(6), root);
      return;
    }

    stopSynth();
    if (!audioEl) return;
    audioEl.volume = savedVol;
    audioEl.src = preview;
    audioEl.currentTime = 0;
    try {
      var pr = audioEl.play();
      if (pr && pr.then) {
        pr.then(function () {
          autoplayBlocked = false;
          audioLoadError = '';
          isPlayingAudio = true;
          updateAudioUi(root);
        }).catch(function () {
          autoplayBlocked = true;
          isPlayingAudio = false;
          updateAudioUi(root);
        });
      }
    } catch (err) {
      autoplayBlocked = true;
      isPlayingAudio = false;
      updateAudioUi(root);
    }
  }

  function manualPlayOrToggle(root, forcePlay) {
    if (!activePreviewUrl) return;
    if (activePreviewUrl.indexOf('synth:') === 0) {
      var sid = activePreviewUrl.slice(6);
      if (isPlayingAudio && !forcePlay) {
        stopSynth();
        isPlayingAudio = false;
        updateAudioUi(root);
      } else {
        startSynth(sid, root);
      }
      return;
    }
    var audioEl = getAudioEl(root);
    if (!audioEl) return;
    audioEl.volume = savedVol;
    if (!audioEl.paused && !forcePlay && !audioLoadError) {
      audioEl.pause();
      isPlayingAudio = false;
      updateAudioUi(root);
      return;
    }
    if (audioLoadError || audioEl.error) {
      audioLoadError = '';
      try {
        audioEl.src = activePreviewUrl;
        audioEl.load();
      } catch (err) {}
    } else if (audioEl.ended) {
      audioEl.currentTime = 0;
    }
    var pr = audioEl.play();
    if (pr && pr.then) {
      pr.then(function () {
        autoplayBlocked = false;
        audioLoadError = '';
        isPlayingAudio = true;
        updateAudioUi(root);
      }).catch(function () {
        API.toast('Браузер заблокировал автозвук или поток недоступен — попробуй ещё раз!');
      });
    }
  }

  function updateAudioUi(root) {
    if (!root) return;
    var shouldSpin = isPlayingAudio && !isRevealPhase;
    var eq = root.querySelector('#musEq');
    if (eq) eq.classList.toggle('paused', !isPlayingAudio);
    var unmuteBtn = root.querySelector('#musUnmuteBtn');
    if (unmuteBtn) unmuteBtn.classList.toggle('hidden', !autoplayBlocked || Boolean(audioLoadError));
    var toggleBtn = root.querySelector('#musTogglePlayBtn');
    if (toggleBtn) {
      toggleBtn.innerHTML = audioLoadError
        ? (musIcon('refresh') + ' Повторить')
        : (isPlayingAudio ? (musIcon('pause') + ' Пауза') : (musIcon('play') + ' Играть'));
    }
    var warnEl = root.querySelector('#musAudioWarn');
    if (warnEl) {
      warnEl.textContent = audioLoadError;
      warnEl.classList.toggle('hidden', !audioLoadError);
    }
    var disc = root.querySelector('#musVinylDisc');
    if (disc) disc.classList.toggle('paused', !shouldSpin);
    var arm = root.querySelector('#musTonearm');
    if (arm) arm.classList.toggle('engaged', shouldSpin);
    var glow = root.querySelector('#musTurntableGlow');
    if (glow) glow.classList.toggle('idle', !shouldSpin);
  }

  function eqBarsHtml() {
    var bars = [
      { dur: 0.44, grad: 'linear-gradient(180deg,#f5deb0,#d4a24c,#8a6220)', glow: 'rgba(212,162,76,0.48)' },
      { dur: 0.62, grad: 'linear-gradient(180deg,#f5deb0,#d4a24c,#8a6220)', glow: 'rgba(212,162,76,0.48)' },
      { dur: 0.50, grad: 'linear-gradient(180deg,#f3cf88,#c9943c,#7c5419)', glow: 'rgba(212,162,76,0.48)' },
      { dur: 0.72, grad: 'linear-gradient(180deg,#f3cf88,#c9943c,#7c5419)', glow: 'rgba(212,162,76,0.48)' },
      { dur: 0.48, grad: 'linear-gradient(180deg,#e8b45c,#be7f2d,#6d4414)', glow: 'rgba(212,162,76,0.48)' },
      { dur: 0.66, grad: 'linear-gradient(180deg,#f5deb0,#d4a24c,#9f1239)', glow: 'rgba(212,162,76,0.5)' },
      { dur: 0.54, grad: 'linear-gradient(180deg,#fda4af,#e11d48,#881337)', glow: 'rgba(185,28,66,0.55)' },
      { dur: 0.78, grad: 'linear-gradient(180deg,#fecdd3,#be123c,#7f1d2e)', glow: 'rgba(185,28,66,0.58)' },
      { dur: 0.46, grad: 'linear-gradient(180deg,#fecdd3,#be123c,#7f1d2e)', glow: 'rgba(185,28,66,0.58)' },
      { dur: 0.64, grad: 'linear-gradient(180deg,#fda4af,#e11d48,#881337)', glow: 'rgba(185,28,66,0.55)' },
      { dur: 0.52, grad: 'linear-gradient(180deg,#f5deb0,#d4a24c,#9f1239)', glow: 'rgba(212,162,76,0.5)' },
      { dur: 0.70, grad: 'linear-gradient(180deg,#e8b45c,#be7f2d,#6d4414)', glow: 'rgba(212,162,76,0.48)' },
      { dur: 0.56, grad: 'linear-gradient(180deg,#f3cf88,#c9943c,#7c5419)', glow: 'rgba(212,162,76,0.48)' },
      { dur: 0.68, grad: 'linear-gradient(180deg,#f3cf88,#c9943c,#7c5419)', glow: 'rgba(212,162,76,0.48)' },
      { dur: 0.49, grad: 'linear-gradient(180deg,#f5deb0,#d4a24c,#8a6220)', glow: 'rgba(212,162,76,0.48)' },
      { dur: 0.60, grad: 'linear-gradient(180deg,#f5deb0,#d4a24c,#8a6220)', glow: 'rgba(212,162,76,0.48)' },
    ];
    var html = '<div class="mus-eq' + (isPlayingAudio ? '' : ' paused') + '" id="musEq" aria-hidden="true">';
    for (var i = 0; i < bars.length; i++) {
      var b = bars[i];
      html += '<span class="mus-eq-bar v' + (i % 3) + '" style="background:' + b.grad + ';box-shadow:0 0 5px ' + b.glow + ';animation-duration:' + b.dur + 's;animation-delay:-' + (i * 0.07).toFixed(2) + 's"></span>';
    }
    html += '</div>';
    return html;
  }

  function audioBarHtml() {
    var volPct = Math.round(savedVol * 100);
    return '<div class="mus-player-bar">' +
      '<div class="p-row">' +
        '<button type="button" class="p-btn p-btn-gold p-btn-sm' + (autoplayBlocked && !audioLoadError ? '' : ' hidden') + '" id="musUnmuteBtn">' + musIcon('play') + ' Включить звук</button>' +
        '<button type="button" class="p-btn p-btn-ghost p-btn-sm" id="musTogglePlayBtn">' +
          (audioLoadError ? (musIcon('refresh') + ' Повторить') : (isPlayingAudio ? (musIcon('pause') + ' Пауза') : (musIcon('play') + ' Играть'))) +
        '</button>' +
      '</div>' +
      '<div class="mus-vol-wrap">' +
        musIcon('volume') +
        '<input type="range" id="musVolRange" min="0" max="100" value="' + volPct + '">' +
        '<span id="musVolVal" style="font-family:var(--mono);min-width:36px;text-align:right;color:#f5deb0">' + volPct + '%</span>' +
      '</div>' +
    '</div>' +
    '<div class="mus-audio-warn' + (audioLoadError ? '' : ' hidden') + '" id="musAudioWarn">' + API.esc(audioLoadError) + '</div>';
  }

  function bindAudioControls(stage, root) {
    var unmuteBtn = stage.querySelector('#musUnmuteBtn');
    if (unmuteBtn) {
      unmuteBtn.addEventListener('click', function () {
        manualPlayOrToggle(root, true);
      });
    }
    var toggleBtn = stage.querySelector('#musTogglePlayBtn');
    if (toggleBtn) {
      toggleBtn.addEventListener('click', function () {
        manualPlayOrToggle(root, false);
      });
    }
    var volRange = stage.querySelector('#musVolRange');
    var volVal = stage.querySelector('#musVolVal');
    if (volRange) {
      volRange.addEventListener('input', function () {
        var pct = Math.max(0, Math.min(100, Number(volRange.value) || 0));
        savedVol = pct / 100;
        localStorage.setItem(LS_VOL, String(savedVol));
        var audioEl = getAudioEl(root);
        if (audioEl) audioEl.volume = savedVol;
        if (synthGain) synthGain.gain.value = savedVol * 0.22;
        if (volVal) volVal.textContent = pct + '%';
      });
    }
  }

  function timerHtml(endsAtMs) {
    if (!endsAtMs) return '';
    var sec = API.timeLeftSec(endsAtMs);
    var cls = 'p-timer' + (sec <= 5 && sec > 0 ? ' danger' : sec <= 15 && sec > 5 ? ' warn' : '');
    return '<span class="' + cls + '" data-countdown-ms="' + endsAtMs + '">' + musIcon('clock') + ' ' + API.fmtTimer(sec) + '</span>';
  }

  function computeProgressPct(g) {
    if (!g || !g.phaseStartedAtMs || !g.phaseEndsAtMs) return 0;
    var total = Math.max(1000, g.phaseEndsAtMs - g.phaseStartedAtMs);
    var left = Math.max(0, API.timeLeftSec(g.phaseEndsAtMs) * 1000);
    return Math.max(0, Math.min(100, Math.round((left / total) * 100)));
  }

  function artworkHtml(url, blurred) {
    var shouldSpin = isPlayingAudio && blurred;
    var labelInner = url
      ? '<img class="mus-cover-img ' + (blurred ? 'blurred' : 'unblurred') + '" src="' + API.esc(url) + '" alt="Обложка трека">' +
        (blurred ? '<div class="mus-cover-badge">' + musIcon('music', 'mus-ico-xl') + '</div>' : '')
      : '<div class="mus-vinyl-fallback">' + musIcon(blurred ? 'vinyl' : 'music', 'mus-ico-xl') + '</div>';

    return '<div class="mus-turntable">' +
      '<div class="mus-turntable-glow' + (shouldSpin ? '' : ' idle') + '" id="musTurntableGlow" aria-hidden="true"></div>' +
      '<div class="mus-vinyl-disc' + (shouldSpin ? '' : ' paused') + '" id="musVinylDisc">' +
        '<div class="mus-vinyl-label">' +
          labelInner +
        '</div>' +
        '<div class="mus-vinyl-spindle" aria-hidden="true"></div>' +
      '</div>' +
      '<div class="mus-tonearm' + (shouldSpin ? ' engaged' : '') + '" id="musTonearm" aria-hidden="true">' +
        '<div class="mus-tonearm-pivot"></div>' +
        '<div class="mus-tonearm-rod"></div>' +
        '<div class="mus-tonearm-head"></div>' +
      '</div>' +
    '</div>';
  }

  // Keyboard shortcuts 1-4 in choice mode
  document.addEventListener('keydown', function (e) {
    var snap = API.getSnap();
    if (!snap || snap.gameId !== 'music' || !snap.game) return;
    var g = snap.game;
    if (g.phase !== 'playing' || !g.config || g.config.answerMode !== 'choice' || g.myAnswer) return;
    var modal = document.getElementById('prProfileModal');
    if (modal && modal.classList.contains('open')) return;
    var ae = document.activeElement;
    var tag = ae && ae.tagName;
    if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || (ae && ae.isContentEditable)) return;
    var idx = Number(e.key) - 1;
    if (idx >= 0 && idx <= 3) {
      API.sfx.pop();
      API.act('answer', { optionIndex: idx });
    }
  });

  function renderLobby(stage, root, snap, g, isHost) {
    var cfg = g.config || {};
    var presets = g.presets || [];
    var queryVal = localCustomQuery !== null ? localCustomQuery : (cfg.customQuery || '');
    var hasCustom = Boolean(queryVal.trim());

    stage.innerHTML =
      API.inviteBarHtml() +
      '<div class="p-card p-card-glow" style="display:flex;flex-direction:column;gap:16px">' +
        '<div>' +
          '<h1 class="p-h1">Угадай мелодию · Hi-Fi Винил-Клуб</h1>' +
          '<p class="p-sub">Реальные 30-секундные аудио-превью с обложками из iTunes (и чиптюн-резерв офлайн). Угадывай треки на скорость, копи стрики и забери ×2 в финале!</p>' +
        '</div>' +

        '<div>' +
          '<span class="p-label">Выбери виниловый плейлист-пресет</span>' +
          '<div class="mus-preset-grid">' +
            presets.map(function (pr, idx) {
              var active = !hasCustom && cfg.presetId === pr.id ? ' active' : '';
              var icName = PRESET_ICON_BY_ID[pr.id] || 'disc';
              return '<button type="button" class="mus-preset-card p' + (idx % 6) + active + '" data-mus-preset="' + API.esc(pr.id) + '"' + (isHost ? '' : ' disabled') + '>' +
                '<span class="mus-preset-icon">' + musIcon(icName, 'mus-ico-lg') + '</span>' +
                '<span style="font-family:var(--display);font-size:12.5px;font-weight:700;line-height:1.25">' + API.esc(stripMusEmoji(pr.label)) + '</span>' +
              '</button>';
            }).join('') +
          '</div>' +
        '</div>' +

        '<div>' +
          '<label class="p-label" for="musCustomQuery">Свой исполнитель, игра или жанр (необязательно)</label>' +
          '<div class="p-row">' +
            '<input class="p-input" id="musCustomQuery" maxlength="80" placeholder="Или введи любого артиста/жанр: Linkin Park, Цой, Genshin..." value="' + API.esc(queryVal) + '"' + (isHost ? '' : ' disabled') + ' style="flex:1;min-width:220px">' +
            (isHost && hasCustom ? '<button type="button" class="p-btn p-btn-ghost p-btn-sm" id="musClearQueryBtn">' + musIcon('close') + ' Очистить</button>' : '') +
          '</div>' +
        '</div>' +

        '<div class="p-grid-3">' +
          '<div>' +
            '<span class="p-label">Раундов</span>' +
            '<div class="p-seg">' +
              [8, 10, 15].map(function (r) {
                return '<button type="button" class="' + (cfg.rounds === r ? 'active' : '') + '" data-mus-rounds="' + r + '"' + (isHost ? '' : ' disabled') + '>' + r + '</button>';
              }).join('') +
            '</div>' +
          '</div>' +
          '<div>' +
            '<span class="p-label">Режим ответа</span>' +
            '<div class="p-seg">' +
              '<button type="button" class="' + (cfg.answerMode === 'choice' ? 'active' : '') + '" data-mus-mode="choice"' + (isHost ? '' : ' disabled') + '>4 варианта</button>' +
              '<button type="button" class="' + (cfg.answerMode === 'type' ? 'active' : '') + '" data-mus-mode="type"' + (isHost ? '' : ' disabled') + '>Ввод текста</button>' +
            '</div>' +
          '</div>' +
          '<div>' +
            '<span class="p-label">Длительность трека</span>' +
            '<div class="p-seg">' +
              [20, 25].map(function (s) {
                return '<button type="button" class="' + (cfg.listenSeconds === s ? 'active' : '') + '" data-mus-sec="' + s + '"' + (isHost ? '' : ' disabled') + '>' + s + 'с</button>';
              }).join('') +
            '</div>' +
          '</div>' +
        '</div>' +

        '<div class="p-between" style="padding-top:8px;border-top:1px solid var(--line)">' +
          '<span class="p-sub" style="margin:0" id="musPlayersCount">Участников: <b>' + snap.players.length + '</b> · Можно играть одному или с друзьями!</span>' +
          (isHost
            ? '<button type="button" class="p-btn p-btn-gold p-btn-lg" id="musStartBtn"' + (isPreparing ? ' disabled' : '') + '>' +
                (isPreparing ? '<span class="mus-spin"></span> Загружаем треки...' : (musIcon('disc') + ' Загрузить треки и начать!')) +
              '</button>'
            : '<span class="p-badge">Ждём запуск плейлиста от хоста</span>') +
        '</div>' +
      '</div>';

    if (isHost) {
      stage.querySelectorAll('[data-mus-preset]').forEach(function (b) {
        b.addEventListener('click', function () {
          API.sfx.click();
          localCustomQuery = '';
          API.act('config', { presetId: b.getAttribute('data-mus-preset'), customQuery: '' });
        });
      });

      var qInp = stage.querySelector('#musCustomQuery');
      if (qInp) {
        qInp.addEventListener('input', function () {
          localCustomQuery = qInp.value;
        });
        qInp.addEventListener('blur', function () {
          var clean = (qInp.value || '').trim();
          if (clean !== (cfg.customQuery || '')) {
            API.act('config', { customQuery: clean });
          }
        });
        qInp.addEventListener('keydown', function (e) {
          if (e.key === 'Enter') {
            e.preventDefault();
            var clean = (qInp.value || '').trim();
            if (clean !== (cfg.customQuery || '')) {
              API.act('config', { customQuery: clean });
            }
          }
        });
      }

      var clrBtn = stage.querySelector('#musClearQueryBtn');
      if (clrBtn) {
        clrBtn.addEventListener('click', function () {
          API.sfx.click();
          localCustomQuery = '';
          API.act('config', { customQuery: '' });
        });
      }

      stage.querySelectorAll('[data-mus-rounds]').forEach(function (b) {
        b.addEventListener('click', function () {
          API.sfx.click();
          API.act('config', { rounds: Number(b.getAttribute('data-mus-rounds')) });
        });
      });
      stage.querySelectorAll('[data-mus-mode]').forEach(function (b) {
        b.addEventListener('click', function () {
          API.sfx.click();
          API.act('config', { answerMode: b.getAttribute('data-mus-mode') });
        });
      });
      stage.querySelectorAll('[data-mus-sec]').forEach(function (b) {
        b.addEventListener('click', function () {
          API.sfx.click();
          API.act('config', { listenSeconds: Number(b.getAttribute('data-mus-sec')) });
        });
      });

      var startBtn = stage.querySelector('#musStartBtn');
      if (startBtn) {
        startBtn.addEventListener('click', function () {
          if (isPreparing) return;
          isPreparing = true;
          startBtn.disabled = true;
          startBtn.innerHTML = '<span class="mus-spin"></span> Загружаем 30с треки...';
          API.sfx.pop();

          // Warm up WebAudio inside user gesture so fallback synth works seamlessly
          var ctx = ensureSynthCtx();
          if (ctx && ctx.state === 'suspended') {
            ctx.resume().catch(function () {});
          }

          var me = API.me();
          var liveQ = qInp ? (qInp.value || '').trim() : (cfg.customQuery || '');
          var prepareUrl = '/api/games/music/rooms/' + encodeURIComponent(API.boot.roomId) + '/prepare';

          fetch(prepareUrl, {
            method: 'POST',
            headers: { 'content-type': 'application/json' },
            body: JSON.stringify({
              playerId: me.playerId,
              presetId: cfg.presetId,
              customQuery: liveQ,
              rounds: cfg.rounds,
            }),
          })
            .then(function (r) {
              return r.json().catch(function () { return {}; }).then(function (d) {
                if (!r.ok || (d && d.ok === false)) {
                  throw new Error((d && d.error) || ('Ошибка загрузки треков (' + r.status + ')'));
                }
                return d;
              });
            })
            .then(function (d) {
              isPreparing = false;
              localCustomQuery = null;
              if (d && d.usingFallback) {
                API.toast('Запущены встроенные чиптюн-мелодии!');
              } else if (d && d.loadedCount) {
                API.toast('Загружено треков: ' + d.loadedCount + '! Поехали!');
              }
              if (startBtn && startBtn.isConnected) {
                startBtn.disabled = false;
                startBtn.innerHTML = musIcon('disc') + ' Загрузить треки и начать!';
              }
            })
            .catch(function (err) {
              isPreparing = false;
              API.sfx.buzz();
              API.toast((err && err.message) || 'Не удалось подготовить плейлист.');
              startBtn.disabled = false;
              startBtn.innerHTML = musIcon('disc') + ' Загрузить треки и начать!';
            });
        });
      }
    }
  }

  function renderPlaying(stage, root, g) {
    var tr = g.currentTrack || { previewUrl: g.previewUrl || '', artworkUrl: g.artworkUrl || '', options: g.options || [] };
    var mode = (g.config && g.config.answerMode) || 'choice';
    var myIdx = g.myAnswer && g.myAnswer.optionIndex !== null ? g.myAnswer.optionIndex : -1;
    var pct = computeProgressPct(g);

    var inputArea = '';
    if (mode === 'choice') {
      var opts = tr.options || g.options || [];
      inputArea =
        '<div class="qz-grid" style="width:100%">' +
          opts.map(function (opt, i) {
            var picked = myIdx === i ? ' picked' : '';
            var dis = g.myAnswer ? ' disabled' : '';
            return '<button type="button" class="qz-opt c' + i + picked + '" data-mus-opt="' + i + '"' + dis + '>' +
              '<span style="display:flex;align-items:center;gap:10px">' +
                '<span class="mus-shape">' + SHAPES[i] + '</span>' +
                '<span>' + API.esc(opt) + '</span>' +
              '</span>' +
              (myIdx === i
                ? '<span class="mus-count-pill">✓</span>'
                : '<span style="font-size:11px;opacity:0.55;font-family:var(--mono)">' + (i + 1) + '</span>') +
            '</button>';
          }).join('') +
        '</div>';
    } else if (g.myAnswer) {
      inputArea =
        '<div class="p-badge" style="border-color:#34d399;color:#bbf7d0;padding:10px 16px;font-size:14px">' +
          musIcon('check') + ' Твой ответ: «<b>' + API.esc(g.myAnswer.text || '') + '</b>» (' + (g.myAnswer.answerTimeMs / 1000).toFixed(1) + 'с)' +
        '</div>';
    } else {
      inputArea =
        '<form class="mus-type-form" id="musTypeForm">' +
          '<input class="p-input" id="musTypeInput" placeholder="Введи название трека или исполнителя..." maxlength="120" autocomplete="off">' +
          '<button type="submit" class="p-btn p-btn-gold p-btn-lg">Ответить →</button>' +
        '</form>';
    }

    stage.innerHTML =
      '<div class="p-card p-card-glow" style="display:flex;flex-direction:column;gap:14px">' +
        '<div class="p-between">' +
          '<div class="p-row">' +
            '<span class="p-badge">Трек ' + g.roundNumber + ' / ' + g.totalRounds + '</span>' +
            (g.isFinal ? '<span class="mus-final-badge">' + musIcon('flame') + ' ФИНАЛ ×2</span>' : '') +
            (g.usingFallback ? '<span class="p-badge" style="border-color:rgba(226,184,102,0.48);color:#f5deb0">' + musIcon('wave') + ' Chiptune</span>' : '') +
          '</div>' +
          timerHtml(g.phaseEndsAtMs) +
        '</div>' +
        '<div class="mus-progress"><div class="mus-progress-fill" id="musTimeBar" style="width:' + pct + '%"></div></div>' +
        '<div class="mus-stage-card">' +
          artworkHtml(tr.artworkUrl, true) +
          eqBarsHtml() +
          audioBarHtml() +
          inputArea +
        '</div>' +
        '<div class="p-between">' +
          '<span class="p-badge" id="musAnsweredBadge">Ответили: <b>' + g.answeredCount + ' / ' + g.expectedCount + '</b></span>' +
          (g.myAnswer
            ? '<span class="p-badge" style="border-color:#34d399;color:#bbf7d0">' + musIcon('check') + ' Принято за ' + (g.myAnswer.answerTimeMs / 1000).toFixed(1) + 'с</span>'
            : (mode === 'choice'
                ? '<span class="p-sub" style="margin:0">Клавиши 1–4 для быстрого ответа</span>'
                : '<span class="p-sub" style="margin:0">Подойдёт название трека или имя артиста!</span>')) +
        '</div>' +
      '</div>';

    bindAudioControls(stage, root);

    if (mode === 'choice') {
      stage.querySelectorAll('[data-mus-opt]').forEach(function (btn) {
        btn.addEventListener('click', function () {
          API.sfx.pop();
          API.act('answer', { optionIndex: Number(btn.getAttribute('data-mus-opt')) });
        });
      });
    } else {
      var tf = stage.querySelector('#musTypeForm');
      var ti = stage.querySelector('#musTypeInput');
      if (ti) setTimeout(function () { try { ti.focus(); } catch (err) {} }, 25);
      if (tf && ti) {
        tf.addEventListener('submit', function (e) {
          e.preventDefault();
          var txt = (ti.value || '').trim();
          if (!txt) {
            API.toast('Введи название трека или исполнителя!');
            return;
          }
          ti.disabled = true;
          API.sfx.pop();
          API.act('answer', { text: txt }).catch(function () {
            ti.disabled = false;
            try { ti.focus(); } catch (err) {}
          });
        });
      }
    }
  }

  function renderReveal(stage, root, g, isHost) {
    var rev = g.reveal;
    if (!rev || !rev.track) return;
    var tr = rev.track;
    var mode = (g.config && g.config.answerMode) || 'choice';
    var myIdx = g.myAnswer && g.myAnswer.optionIndex !== null ? g.myAnswer.optionIndex : -1;
    var opts = g.options || (g.currentTrack && g.currentTrack.options) || [];
    var metaBits = [];
    if (tr.year) metaBits.push(tr.year);
    if (tr.genre) metaBits.push(tr.genre);

    var optionsRevealHtml = '';
    if (mode === 'choice' && opts.length) {
      optionsRevealHtml =
        '<div class="qz-grid" style="width:100%">' +
          opts.map(function (opt, i) {
            var isCorr = i === rev.correctIndex;
            var picked = myIdx === i ? ' picked' : '';
            var stateCls = isCorr ? ' correct' : ' wrong';
            var cnt = rev.optionCounts ? rev.optionCounts[i] : 0;
            return '<button type="button" class="qz-opt c' + i + stateCls + picked + '" disabled>' +
              '<span style="display:flex;align-items:center;gap:10px">' +
                '<span class="mus-shape">' + (isCorr ? '✓' : SHAPES[i]) + '</span>' +
                '<span>' + API.esc(opt) + '</span>' +
              '</span>' +
              '<span class="mus-count-pill">' + musIcon('users') + ' ' + cnt + '</span>' +
            '</button>';
          }).join('') +
        '</div>';
    }

    var meId = API.me().playerId;
    var myRes = null;
    for (var ri = 0; ri < (rev.playerResults || []).length; ri++) {
      if (rev.playerResults[ri].playerId === meId) {
        myRes = rev.playerResults[ri];
        break;
      }
    }
    var myBadgeHtml = myRes
      ? (myRes.correct
          ? '<span class="p-badge" style="border-color:#34d399;color:#bbf7d0">' + musIcon('check') + ' Верно! +' + myRes.delta + '</span>'
          : (myRes.answerTimeMs !== null
              ? '<span class="p-badge" style="border-color:#ff4d6d;color:#fecdd3">' + musIcon('close') + ' Мимо</span>'
              : '<span class="p-badge">' + musIcon('clock') + ' Без ответа</span>'))
      : '';

    var fastestHtml = rev.fastestPlayer
      ? '<span class="p-badge" style="border-color:#e2b866;color:#f5deb0">' + musIcon('bolt') + ' Быстрее всех: <b>' +
          API.esc(rev.fastestPlayer.avatar + ' ' + rev.fastestPlayer.name) +
        '</b> (' + (rev.fastestPlayer.answerTimeMs / 1000).toFixed(1) + 'с)</span>'
      : '';

    stage.innerHTML =
      '<div class="p-card p-card-glow" style="display:flex;flex-direction:column;gap:14px">' +
        '<div class="p-between">' +
          '<div class="p-row">' +
            '<span class="p-badge">Трек ' + g.roundNumber + ' / ' + g.totalRounds + '</span>' +
            (g.isFinal ? '<span class="mus-final-badge">' + musIcon('flame') + ' ФИНАЛ ×2</span>' : '') +
            myBadgeHtml +
            fastestHtml +
          '</div>' +
          timerHtml(g.phaseEndsAtMs) +
        '</div>' +
        '<div class="mus-progress"><div class="mus-progress-fill" id="musTimeBar" style="width:' + computeProgressPct(g) + '%"></div></div>' +
        '<div class="mus-stage-card">' +
          '<div class="mus-reveal-hero">' +
            artworkHtml(tr.artworkUrl, false) +
            '<div class="mus-reveal-meta">' +
              '<span class="p-label" style="margin:0;color:#86efac">ЭТО БЫЛ ТРЕК</span>' +
              '<h2 class="p-h1" style="font-size:clamp(18px,2.4vw,26px);color:#fff">' + API.esc(tr.artist) + ' — ' + API.esc(tr.title) + '</h2>' +
              (metaBits.length ? '<div style="font-size:13px;color:#cbd5e1;font-weight:700">' + API.esc(metaBits.join(' · ')) + '</div>' : '') +
              eqBarsHtml() +
            '</div>' +
          '</div>' +
          audioBarHtml() +
          optionsRevealHtml +
        '</div>' +
        '<div style="display:flex;flex-direction:column;gap:6px">' +
          '<span class="p-label">Таблица после трека</span>' +
          (rev.playerResults || []).map(function (r) {
            var streakTag = r.streak >= 2
              ? '<span class="mus-streak">' + musIcon('flame') + ' ' + r.streak + (r.streakMultiplier > 1 ? ' ×' + r.streakMultiplier : '') + '</span>'
              : '';
            var typedNote = (mode === 'type' && r.text)
              ? '<span style="font-size:11px;color:#9eb2cf">«' + API.esc(r.text) + '»</span>'
              : '';
            return '<div class="pr-roster-item">' +
              '<span class="pr-av" style="background:' + API.esc(r.color) + '">' + API.esc(r.avatar) + '</span>' +
              '<span style="flex:1;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">' +
                (r.isFastest ? (musIcon('bolt') + ' ') : '') + API.esc(r.name) + ' ' + typedNote +
              '</span>' +
              streakTag +
              '<span style="font-family:var(--mono);font-size:12px;font-weight:800;color:' + (r.correct ? '#34d399' : '#64748b') + '">' +
                (r.correct ? ('+' + r.delta) : '0') +
              '</span>' +
              '<b style="font-family:var(--mono);font-size:13px;min-width:56px;text-align:right;color:#fde047">' + r.totalScore + '</b>' +
            '</div>';
          }).join('') +
        '</div>' +
        '<div class="p-between" style="padding-top:6px;border-top:1px solid var(--line)">' +
          '<span class="p-sub" style="margin:0">Автопереход по таймеру</span>' +
          (isHost
            ? '<button type="button" class="p-btn p-btn-gold" id="musNextBtn">' + (g.isFinal ? (musIcon('trophy') + ' Итоги ' + musIcon('arrowRight')) : ('Следующий трек ' + musIcon('arrowRight'))) + '</button>'
            : '<span class="p-badge">Ждём следующий трек</span>') +
        '</div>' +
      '</div>';

    bindAudioControls(stage, root);
    var nBtn = stage.querySelector('#musNextBtn');
    if (nBtn) nBtn.addEventListener('click', function () { API.sfx.click(); API.act('next', {}); });
  }

  function renderFinished(stage, g, isHost) {
    var board = g.podium || g.leaderboard || [];
    var top3 = board.slice(0, 3);
    var order = top3.length >= 2 ? [top3[1], top3[0], top3[2]].filter(Boolean) : top3;

    stage.innerHTML =
      '<div class="p-card p-card-glow" style="display:flex;flex-direction:column;gap:14px">' +
        '<div style="display:flex;flex-direction:column;align-items:center;gap:8px;text-align:center">' +
          '<div class="mus-special-crest">' + musIcon('trophy', 'mus-ico-xl') + '</div>' +
          '<h1 class="p-h1">Итоги «Угадай мелодию»!</h1>' +
          (board[0]
            ? '<p class="p-sub">Главный меломан: <b style="color:#e6c27a">' + API.esc(board[0].avatar + ' ' + board[0].name) + '</b> (' + board[0].score + ' очк., точность ' + board[0].accuracyPct + '%)</p>'
            : '') +
        '</div>' +
        '<div class="mus-podium">' +
          order.map(function (p) {
            var r = Math.min(3, Math.max(1, p.rank || 1));
            return '<div class="mus-pod r' + r + '">' +
              '<span class="mus-rank-tag">#' + (p.rank || r) + '</span>' +
              '<div style="font-size:34px;margin:6px 0 4px">' + API.esc(p.avatar) + '</div>' +
              '<div style="font-weight:800;font-size:14px">' + API.esc(p.name) + '</div>' +
              '<div style="font-family:var(--mono);font-size:20px;font-weight:800;color:#e6c27a;margin-top:4px">' + p.score + '</div>' +
              '<div style="font-family:var(--mono);font-size:11px;color:#b8a89c;margin-top:4px;display:inline-flex;align-items:center;gap:6px">' +
                '<span>' + musIcon('target') + ' ' + p.accuracyPct + '%</span>' +
                '<span>·</span>' +
                '<span>' + musIcon('flame') + ' ' + (p.bestStreak || 0) + '</span>' +
              '</div>' +
            '</div>';
          }).join('') +
        '</div>' +
        '<div style="display:flex;flex-direction:column;gap:6px">' +
          board.map(function (e) {
            var avgTxt = e.avgAnswerMs != null ? ((e.avgAnswerMs / 1000).toFixed(1) + 'с') : '—';
            return '<div class="pr-roster-item">' +
              '<span style="width:26px;font-family:var(--mono);font-weight:800;color:#b8a89c">#' + e.rank + '</span>' +
              '<span class="pr-av" style="background:' + API.esc(e.color) + '">' + API.esc(e.avatar) + '</span>' +
              '<span style="flex:1">' + API.esc(e.name) + '</span>' +
              '<span class="p-badge">' + musIcon('target') + ' ' + e.correctCount + '/' + e.totalTracks + '</span>' +
              '<span class="p-badge">' + musIcon('bolt') + ' ' + avgTxt + '</span>' +
              '<b style="font-family:var(--mono);font-size:14px;color:#e6c27a">' + e.score + '</b>' +
            '</div>';
          }).join('') +
        '</div>' +
        (isHost
          ? '<div class="p-row" style="justify-content:center;padding-top:8px">' +
              '<button type="button" class="p-btn p-btn-gold p-btn-lg" id="musRematchBtn">' + musIcon('refresh') + ' Реванш</button>' +
              '<button type="button" class="p-btn p-btn-ghost p-btn-lg" id="musLobbyBtn">В лобби</button>' +
            '</div>'
          : '<div style="text-align:center"><span class="p-badge">Ждём решение хоста</span></div>') +
      '</div>';

    var rBtn = stage.querySelector('#musRematchBtn');
    if (rBtn) rBtn.addEventListener('click', function () { API.sfx.pop(); API.act('rematch', {}); });
    var lBtn = stage.querySelector('#musLobbyBtn');
    if (lBtn) lBtn.addEventListener('click', function () { API.sfx.click(); API.act('to_lobby', {}); });
  }

  API.registerRenderer('music', {
    render: function (root, snap) {
      var g = snap.game;
      if (!g) return;
      var me = API.me();
      var isHost = snap.hostId === me.playerId;
      var shell = ensureShellDom(root);
      var stage = shell.stage;

      if (g.phase !== lastPhase) {
        if (g.phase === 'reveal') API.sfx.reveal();
        else if (g.phase === 'finished') {
        if (API.sfx.fanfare) API.sfx.fanfare();
        else API.sfx.win();
      }
        if (g.phase !== 'lobby') {
          isPreparing = false;
          localCustomQuery = null;
        }
        lastPhase = g.phase;
      }

      isRevealPhase = g.phase === 'reveal';

      // Sync persistent audio/synth playback ONLY when roundIndex/previewUrl changes!
      syncTrackPlayback(root, g);

      // Keep custom search input focused when typing in lobby
      if (g.phase === 'lobby' && document.activeElement && document.activeElement.id === 'musCustomQuery') {
        var pcEl = stage.querySelector('#musPlayersCount');
        if (pcEl) pcEl.innerHTML = 'Участников: <b>' + snap.players.length + '</b> · Можно играть одному или с друзьями!';
        return;
      }

      // Preserve active typing input OR avoid flickering buttons when only answeredCount changes during playing
      if (g.phase === 'playing') {
        var mode = (g.config && g.config.answerMode) || 'choice';
        var pKey = 'play:' + g.roundIndex + ':' + mode + ':' + (g.myAnswer ? (g.myAnswer.optionIndex !== null ? g.myAnswer.optionIndex : 'typed') : 'open');
        if (mountedPlayingKey === pKey && stage.querySelector('#musAnsweredBadge')) {
          var badge = stage.querySelector('#musAnsweredBadge');
          if (badge) badge.innerHTML = 'Ответили: <b>' + g.answeredCount + ' / ' + g.expectedCount + '</b>';
          updateAudioUi(root);
          return;
        }
        mountedPlayingKey = pKey;
        lastSig = pKey;
        renderPlaying(stage, root, g);
        return;
      }

      mountedPlayingKey = '';

      // Exclude snap.chat from signature so chat messages NEVER reset UI/audio/hover
      var sig = JSON.stringify({
        p: g.phase,
        h: isHost,
        prep: isPreparing,
        pc: snap.players.length,
        cfg: g.config,
        ri: g.roundIndex,
        rn: g.roundNumber,
        tr: g.totalRounds,
        fin: g.isFinal,
        fb: g.usingFallback,
        ac: g.answeredCount,
        ec: g.expectedCount,
        ma: g.myAnswer ? (g.myAnswer.optionIndex + ':' + (g.myAnswer.text || '')) : null,
        rv: g.reveal ? (g.reveal.track.id + ':' + g.reveal.correctIndex + ':' + (g.reveal.optionCounts || []).join(',')) : null,
        lb: (g.leaderboard || []).map(function (x) { return x.playerId + ':' + x.score; }),
      });

      if (sig === lastSig) return;
      lastSig = sig;

      if (g.phase === 'lobby') renderLobby(stage, root, snap, g, isHost);
      else if (g.phase === 'reveal') renderReveal(stage, root, g, isHost);
      else if (g.phase === 'finished') renderFinished(stage, g, isHost);
    },
    onTick: function (root, snap) {
      if (!root || !snap || !snap.game) return;
      var bar = root.querySelector('#musTimeBar');
      if (bar) {
        bar.style.width = computeProgressPct(snap.game) + '%';
      }
    },
  });
})();
`;
