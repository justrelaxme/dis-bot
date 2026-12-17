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

  // ── 1. Inject Bespoke «● ON AIR» Cinema Studio CSS ──
  if (!document.getElementById('dubExtraCss')) {
    var st = document.createElement('style');
    st.id = 'dubExtraCss';
    st.textContent =
      '.dub-studio-head{display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap;' +
      'padding:12px 16px;border-radius:16px;background:linear-gradient(135deg,rgba(46,10,18,0.92),rgba(20,14,34,0.94));' +
      'border:1.5px solid rgba(239,68,68,0.48);box-shadow:0 12px 30px rgba(0,0,0,0.42)}' +
      '.dub-onair-pill{display:inline-flex;align-items:center;gap:8px;padding:6px 13px;border-radius:999px;' +
      'background:rgba(239,68,68,0.2);border:1.5px solid #ef4444;color:#fecaca;font-family:var(--mono);' +
      'font-size:12px;font-weight:800;letter-spacing:0.08em;box-shadow:0 0 22px rgba(239,68,68,0.38)}' +
      '.dub-onair-dot{width:10px;height:10px;border-radius:50%;background:#ef4444;box-shadow:0 0 12px #ef4444;' +
      'animation:dubPulseRed 1s ease-in-out infinite alternate}' +
      '.dub-onair-pill.premiere{background:rgba(245,158,11,0.22);border-color:#facc15;color:#fef08a;' +
      'box-shadow:0 0 24px rgba(250,204,21,0.38)}' +
      '.dub-onair-pill.premiere .dub-onair-dot{background:#facc15;box-shadow:0 0 12px #facc15}' +
      '@keyframes dubPulseRed{from{opacity:0.4;transform:scale(0.85)}to{opacity:1;transform:scale(1.18)}}' +

      '.dub-tabs{display:flex;gap:6px;flex-wrap:wrap}' +
      '.dub-tab{padding:8px 14px;border-radius:11px;border:1.5px solid rgba(255,255,255,0.14);' +
      'background:rgba(255,255,255,0.05);color:#cbd5e1;font-size:12px;font-weight:800;cursor:pointer;' +
      'transition:transform 0.1s,border-color 0.14s,background 0.14s}' +
      '.dub-tab:hover{border-color:#f59e0b;transform:translateY(-1px)}' +
      '.dub-tab.active{background:linear-gradient(135deg,#ef4444,#f59e0b);color:#140905;border-color:transparent;' +
      'box-shadow:0 6px 18px rgba(239,68,68,0.32)}' +

      '.dub-scene-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(220px,1fr));gap:10px}' +
      '.dub-scene-card{position:relative;display:flex;flex-direction:column;gap:6px;padding:12px 13px;' +
      'border-radius:14px;border:1.5px solid rgba(255,255,255,0.12);' +
      'background:linear-gradient(155deg,rgba(24,16,38,0.88),rgba(10,14,28,0.94));' +
      'text-align:left;cursor:pointer;transition:transform 0.12s,border-color 0.16s,box-shadow 0.16s}' +
      '.dub-scene-card:hover:not(:disabled){transform:translateY(-2px);border-color:#f59e0b;box-shadow:0 10px 24px rgba(0,0,0,0.4)}' +
      '.dub-scene-card.active{border-color:#ef4444;background:linear-gradient(155deg,rgba(69,14,24,0.92),rgba(28,16,38,0.96));' +
      'box-shadow:0 0 0 2px rgba(239,68,68,0.4),0 12px 28px rgba(239,68,68,0.22)}' +
      '.dub-scene-card:disabled{cursor:default;opacity:0.86}' +
      '.dub-cat-pill{font-family:var(--mono);font-size:10px;font-weight:800;padding:2px 7px;border-radius:999px;' +
      'background:rgba(245,158,11,0.18);border:1px solid rgba(245,158,11,0.45);color:#fde68a}' +
      '.dub-role-chip{display:inline-flex;align-items:center;gap:4px;padding:2px 7px;border-radius:999px;' +
      'font-size:10px;font-weight:800;background:rgba(255,255,255,0.08);border:1px solid rgba(255,255,255,0.16)}' +

      '.dub-search-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(230px,1fr));gap:10px;max-height:360px;overflow-y:auto;padding-right:4px}' +
      '.dub-clip-card{display:flex;flex-direction:column;gap:7px;padding:10px;border-radius:14px;' +
      'background:rgba(8,13,28,0.92);border:1.5px solid rgba(255,255,255,0.14);transition:border-color 0.14s,transform 0.12s}' +
      '.dub-clip-card:hover{border-color:#f59e0b;transform:translateY(-2px)}' +
      '.dub-clip-thumb{width:100%;aspect-ratio:16/9;border-radius:9px;object-fit:cover;background:#020617;border:1px solid rgba(255,255,255,0.1)}' +
      '.dub-clip-thumb-ph{width:100%;aspect-ratio:16/9;border-radius:9px;display:grid;place-items:center;' +
      'background:linear-gradient(135deg,#1e1b4b,#3b0764);font-size:30px;border:1px solid rgba(255,255,255,0.1)}' +

      '.dub-dropzone{position:relative;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:6px;' +
      'padding:18px 14px;border-radius:15px;text-align:center;cursor:pointer;' +
      'border:2px dashed rgba(245,158,11,0.55);background:linear-gradient(135deg,rgba(239,68,68,0.1),rgba(245,158,11,0.08));' +
      'transition:border-color 0.15s,background 0.15s}' +
      '.dub-dropzone:hover,.dub-dropzone.drag-over{border-color:#fde047;background:linear-gradient(135deg,rgba(239,68,68,0.2),rgba(245,158,11,0.16))}' +
      '.dub-dropzone input[type=file]{position:absolute;inset:0;opacity:0;cursor:pointer;width:100%;height:100%}' +

      '.dub-role-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(190px,1fr));gap:10px}' +
      '.dub-role-card{display:flex;flex-direction:column;gap:8px;padding:12px;border-radius:14px;cursor:pointer;' +
      'text-align:left;background:rgba(10,16,34,0.88);border:2px solid rgba(255,255,255,0.14);' +
      'transition:transform 0.12s,border-color 0.16s,box-shadow 0.16s}' +
      '.dub-role-card:hover{transform:translateY(-2px);border-color:rgba(255,255,255,0.4)}' +
      '.dub-role-card.mine{box-shadow:0 0 24px rgba(239,68,68,0.28);background:rgba(32,14,24,0.92)}' +

      '.dub-film-frame{position:relative;border-radius:18px;overflow:hidden;background:#03050a;' +
      'border:2px solid rgba(255,255,255,0.18);box-shadow:0 20px 48px rgba(0,0,0,0.65);padding:16px 0}' +
      '.dub-film-frame::before,.dub-film-frame::after{content:"";position:absolute;left:0;right:0;height:14px;z-index:4;' +
      'background:repeating-linear-gradient(90deg,#080a10 0px,#080a10 10px,rgba(255,255,255,0.22) 10px,rgba(255,255,255,0.22) 22px,#080a10 22px,#080a10 34px);' +
      'border-top:1px solid rgba(255,255,255,0.08);border-bottom:1px solid rgba(255,255,255,0.08)}' +
      '.dub-film-frame::before{top:0}.dub-film-frame::after{bottom:0}' +
      '.dub-stage-inner{position:relative;width:100%;aspect-ratio:16/9;background:#02040a;overflow:hidden}' +
      '.dub-stage-inner canvas,.dub-stage-inner video,.dub-yt-host{position:absolute;inset:0;width:100%;height:100%;display:block;object-fit:contain;background:#000}' +
      '.dub-stage-hud{position:absolute;top:10px;left:12px;right:12px;z-index:8;display:flex;justify-content:space-between;align-items:center;pointer-events:none}' +
      '.dub-tc{font-family:var(--mono);font-size:11px;font-weight:800;padding:4px 9px;border-radius:8px;' +
      'background:rgba(0,0,0,0.68);border:1px solid rgba(255,255,255,0.18);color:#f8fafc}' +
      '.dub-countdown-ov{position:absolute;inset:0;z-index:12;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:8px;' +
      'background:rgba(4,7,16,0.72);backdrop-filter:blur(4px);text-align:center;padding:16px}' +
      '.dub-countdown-num{font-family:var(--display);font-size:clamp(42px,8vw,78px);font-weight:800;color:#fde047;' +
      'text-shadow:0 0 34px rgba(250,204,21,0.75)}' +
      '.dub-sfx-pop{position:absolute;top:48px;right:14px;z-index:11;padding:6px 12px;border-radius:999px;' +
      'background:linear-gradient(135deg,#ef4444,#f59e0b);color:#fff;font-family:var(--display);font-size:13px;font-weight:800;' +
      'box-shadow:0 8px 22px rgba(0,0,0,0.55);pointer-events:none;opacity:0;transform:scale(0.8);transition:opacity 0.15s,transform 0.15s}' +
      '.dub-sfx-pop.on{opacity:1;transform:scale(1)}' +
      '.dub-sub-overlay{position:absolute;left:14px;right:14px;bottom:14px;z-index:10;pointer-events:none;' +
      'display:flex;flex-direction:column;align-items:center;text-align:center;gap:5px}' +
      '.dub-sub-pill{display:inline-flex;align-items:center;gap:7px;padding:4px 11px;border-radius:999px;' +
      'background:rgba(5,9,20,0.86);border:1.5px solid rgba(255,255,255,0.28);font-size:11px;font-weight:800;color:#fff}' +
      '.dub-sub-line{max-width:92%;padding:8px 15px;border-radius:12px;background:rgba(3,6,14,0.86);' +
      'border:1.5px solid rgba(255,255,255,0.16);font-family:var(--display);font-size:clamp(13px,1.9vw,19px);' +
      'font-weight:700;color:#fff;line-height:1.35;text-shadow:0 2px 10px rgba(0,0,0,0.85)}' +

      '.dub-prompter{position:relative;padding:16px 18px;border-radius:16px;' +
      'background:linear-gradient(160deg,rgba(14,19,38,0.96),rgba(8,10,22,0.98));' +
      'border:2px solid rgba(255,255,255,0.14);display:flex;flex-direction:column;gap:8px;transition:border-color 0.16s,box-shadow 0.16s}' +
      '.dub-prompter.my-turn{border-color:#ef4444;box-shadow:0 0 32px rgba(239,68,68,0.32)}' +
      '.dub-prompter-main{font-family:var(--display);font-size:clamp(17px,2.4vw,25px);font-weight:800;line-height:1.35;color:#fff;min-height:42px}' +
      '.dub-prompter-next{font-size:12px;color:#94a3b8;display:flex;align-items:center;gap:8px;flex-wrap:wrap}' +
      '.dub-cue-bar{width:100%;height:6px;border-radius:999px;background:rgba(255,255,255,0.1);overflow:hidden}' +
      '.dub-cue-bar-fill{height:100%;width:0%;border-radius:999px;background:linear-gradient(90deg,#ef4444,#facc15)}' +

      '.dub-timeline{position:relative;padding:10px 12px;border-radius:14px;background:rgba(5,9,20,0.86);' +
      'border:1px solid rgba(255,255,255,0.12);display:flex;flex-direction:column;gap:6px;overflow:hidden}' +
      '.dub-tl-lane{position:relative;height:24px;border-radius:7px;background:rgba(255,255,255,0.04);overflow:hidden}' +
      '.dub-tl-cue{position:absolute;top:2px;bottom:2px;border-radius:5px;padding:0 5px;font-size:10px;font-weight:800;' +
      'color:#08101c;display:flex;align-items:center;overflow:hidden;white-space:nowrap;text-overflow:ellipsis;opacity:0.88}' +
      '.dub-tl-cue.active{opacity:1;box-shadow:0 0 0 2px #fff;z-index:2}' +
      '.dub-tl-sfx-lane{position:relative;height:20px;border-radius:6px;background:rgba(245,158,11,0.06)}' +
      '.dub-tl-sfx-dot{position:absolute;top:1px;transform:translateX(-50%);font-size:13px;line-height:18px;pointer-events:none}' +
      '.dub-playhead{position:absolute;top:0;bottom:0;left:0%;width:2px;background:#ef4444;box-shadow:0 0 10px #ef4444;z-index:6;pointer-events:none}' +

      '.dub-console{display:flex;flex-direction:column;gap:12px;padding:14px;border-radius:16px;' +
      'background:linear-gradient(160deg,rgba(17,24,46,0.92),rgba(9,13,28,0.96));border:1.5px solid rgba(255,255,255,0.12)}' +
      '.dub-vu-wrap{display:flex;align-items:center;gap:10px;padding:8px 12px;border-radius:12px;' +
      'background:rgba(3,7,18,0.82);border:1px solid rgba(255,255,255,0.1)}' +
      '.dub-vu-canvas{flex:1;height:24px;border-radius:6px;background:#020617;display:block}' +
      '.dub-fx-grid{display:flex;gap:6px;flex-wrap:wrap}' +
      '.dub-fx-btn{padding:7px 11px;border-radius:10px;border:1.5px solid rgba(255,255,255,0.14);' +
      'background:rgba(255,255,255,0.05);color:#e2e8f0;font-size:12px;font-weight:800;cursor:pointer;transition:transform 0.1s,border-color 0.14s,background 0.14s}' +
      '.dub-fx-btn:hover{border-color:#f59e0b;transform:translateY(-1px)}' +
      '.dub-fx-btn.active{background:linear-gradient(135deg,#ef4444,#f59e0b);color:#140804;border-color:transparent}' +
      '.dub-sfx-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(130px,1fr));gap:7px}' +
      '.dub-sfx-pad{padding:9px 10px;border-radius:11px;border:1.5px solid rgba(245,158,11,0.34);' +
      'background:linear-gradient(155deg,rgba(46,24,10,0.72),rgba(22,12,24,0.88));color:#fef3c7;' +
      'font-size:12px;font-weight:800;cursor:pointer;transition:transform 0.08s,box-shadow 0.12s,border-color 0.12s}' +
      '.dub-sfx-pad:hover{border-color:#fde047;transform:translateY(-1px)}' +
      '.dub-sfx-pad:active,.dub-sfx-pad.hit{transform:scale(0.95);border-color:#fff;box-shadow:0 0 20px rgba(250,204,21,0.6)}' +

      '.dub-cast-strip{display:flex;gap:8px;flex-wrap:wrap}' +
      '.dub-cast-pill{display:inline-flex;align-items:center;gap:7px;padding:7px 11px;border-radius:12px;' +
      'background:rgba(10,16,34,0.88);border:1.5px solid rgba(255,255,255,0.12);font-size:12px;font-weight:700;transition:border-color 0.14s,box-shadow 0.14s,transform 0.14s}' +
      '.dub-cast-pill.ready{border-color:rgba(52,211,153,0.58);background:rgba(16,185,129,0.12)}' +
      '.dub-cast-pill.speaking{border-color:#fde047;box-shadow:0 0 20px rgba(250,204,21,0.45);transform:translateY(-2px)}' +

      '.dub-oscar-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(220px,1fr));gap:12px}' +
      '.dub-oscar-card{position:relative;display:flex;flex-direction:column;gap:8px;padding:16px;border-radius:16px;' +
      'background:linear-gradient(155deg,rgba(45,28,7,0.75),rgba(14,17,34,0.95));' +
      'border:2px solid rgba(250,204,21,0.34);transition:transform 0.12s,border-color 0.16s,box-shadow 0.16s}' +
      '.dub-oscar-card.clickable{cursor:pointer}' +
      '.dub-oscar-card.clickable:hover{transform:translateY(-3px);border-color:#fde047;box-shadow:0 12px 28px rgba(250,204,21,0.22)}' +
      '.dub-oscar-card.picked,.dub-oscar-card.winner{border-color:#fde047;' +
      'background:linear-gradient(155deg,rgba(120,70,8,0.68),rgba(28,16,36,0.95));' +
      'box-shadow:0 0 28px rgba(250,204,21,0.34)}' +
      '.dub-podium{display:grid;grid-template-columns:repeat(auto-fit,minmax(175px,1fr));gap:12px}' +
      '.dub-pod-card{padding:16px;border-radius:16px;text-align:center;background:rgba(12,18,36,0.9);border:2px solid rgba(255,255,255,0.14)}' +
      '.dub-pod-card.r1{border-color:#fde047;background:linear-gradient(160deg,rgba(161,98,7,0.42),rgba(18,16,34,0.95));box-shadow:0 0 32px rgba(250,204,21,0.26)}' +
      '.dub-pod-card.r2{border-color:#cbd5e1}' +
      '.dub-pod-card.r3{border-color:#f97316}' +
      '.dub-react-row{display:flex;gap:8px;flex-wrap:wrap;justify-content:center}' +
      '.dub-react-pill{padding:8px 14px;border-radius:999px;border:1.5px solid rgba(255,255,255,0.18);' +
      'background:rgba(255,255,255,0.06);font-size:17px;cursor:pointer;transition:transform 0.1s,border-color 0.14s}' +
      '.dub-react-pill:hover{transform:scale(1.14);border-color:#facc15}';
    document.head.appendChild(st);
  }

  // ── 2. Constants & Client State ──
  var VOICE_FX_LIST = [
    { id: 'none', label: '🎙️ Обычный' },
    { id: 'villain', label: '👹 Бас злодея' },
    { id: 'chipmunk', label: '🐿️ Бурундук' },
    { id: 'radio', label: '📻 Рация' },
    { id: 'cave', label: '🏰 Эхо' },
  ];

  var SFX_LIST = [
    { id: 'boom', emoji: '💥', label: 'Взрыв' },
    { id: 'laugh', emoji: '👏', label: 'Смех' },
    { id: 'slap', emoji: '🖐️', label: 'Пощёчина' },
    { id: 'dun', emoji: '🎻', label: 'Дун-дун-дун' },
    { id: 'scream', emoji: '😱', label: 'Крик' },
    { id: 'fail', emoji: '🎺', label: 'Фейл' },
  ];

  var SFX_MAP = {};
  SFX_LIST.forEach(function (item) { SFX_MAP[item.id] = item; });

  var FX_LABEL_MAP = {};
  VOICE_FX_LIST.forEach(function (item) { FX_LABEL_MAP[item.id] = item.label; });

  var lastSig = '';
  var lastPhase = '';
  var mountedPhaseKey = '';
  var serverClockOffsetMs = 0;

  // Lobby local UI state (preserved across snapshots/chat)
  var lobbyTab = 'builtin'; // 'builtin' | 'search' | 'custom'
  var searchQuery = '';
  var searchLoading = false;
  var searchResults = [];
  var searchError = '';
  var customUrlVal = '';
  var customTitleVal = '';
  var customStartVal = '0';
  var customDurVal = '25';
  var uploadingVideo = false;
  var uploadVideoStatus = '';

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
    sfxPopTimer: 0,
  };

  // Shared WebAudio & AudioBuffer cache
  var dubAudioCtx = null;
  var audioBufferCache = {};
  var ytApiLoaded = false;
  var ytApiLoading = false;
  var ytApiCallbacks = [];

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

  function loadYoutubeApi(cb) {
    if (window.YT && window.YT.Player) {
      ytApiLoaded = true;
      cb();
      return;
    }
    ytApiCallbacks.push(cb);
    if (ytApiLoading) return;
    ytApiLoading = true;
    var prev = window.onYouTubeIframeAPIReady;
    window.onYouTubeIframeAPIReady = function () {
      ytApiLoaded = true;
      if (typeof prev === 'function') {
        try { prev(); } catch (e) {}
      }
      var list = ytApiCallbacks.slice();
      ytApiCallbacks = [];
      list.forEach(function (fn) {
        try { fn(); } catch (e) {}
      });
    };
    var tag = document.createElement('script');
    tag.src = 'https://www.youtube.com/iframe_api';
    tag.async = true;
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

  function playDubSfx(sfxId) {
    var ctx = getDubAudioCtx();
    if (!ctx) return;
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
      osc.connect(gOsc); gOsc.connect(ctx.destination);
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
      ns.connect(lp); lp.connect(gNs); gNs.connect(ctx.destination);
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
        n.connect(bp); bp.connect(gn); gn.connect(ctx.destination);
        n.start(t0 + dt); n.stop(t0 + dt + 0.09);

        var o = ctx.createOscillator();
        var go = ctx.createGain();
        o.type = 'triangle';
        o.frequency.setValueAtTime(340 + (idx % 2) * 90, t0 + dt);
        o.frequency.exponentialRampToValueAtTime(220, t0 + dt + 0.07);
        go.gain.setValueAtTime(0.09, t0 + dt);
        go.gain.exponentialRampToValueAtTime(0.001, t0 + dt + 0.08);
        o.connect(go); go.connect(ctx.destination);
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
      crack.connect(hp); hp.connect(gc); gc.connect(ctx.destination);
      crack.start(t0); crack.stop(t0 + 0.14);

      var thud = ctx.createOscillator();
      var gt = ctx.createGain();
      thud.type = 'sine';
      thud.frequency.setValueAtTime(260, t0);
      thud.frequency.exponentialRampToValueAtTime(70, t0 + 0.12);
      gt.gain.setValueAtTime(0.32, t0);
      gt.gain.exponentialRampToValueAtTime(0.001, t0 + 0.13);
      thud.connect(gt); gt.connect(ctx.destination);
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
          o.connect(f); f.connect(g); g.connect(ctx.destination);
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
      o1.connect(bp2); bp2.connect(g1); g1.connect(ctx.destination);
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
        o.connect(lp3); lp3.connect(g); g.connect(ctx.destination);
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

  function playBufferWithVoiceFx(ctx, buffer, fxType, offsetSec, trackNodesOut) {
    var src = ctx.createBufferSource();
    src.buffer = buffer;
    var cleanupOscs = [];
    var dest = ctx.destination;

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

      // Role Emoji crest
      ctx.font = '22px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(role.emoji || '🎭', 0, 56);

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
        ctx.fillText('🎭 ' + activeCue.emotion.slice(0, 18), 0, -67);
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

  function timelineHtml(scene, myRoleIndex, sfxCues, playheadId) {
    var dur = Math.max(1, scene.durationSec || 25);
    var roles = scene.roles || [];
    var cues = scene.cues || [];
    var lanes = roles.map(function (r) {
      var mineTag = r.index === myRoleIndex ? ' (ТЫ)' : '';
      var blocks = cues
        .filter(function (c) { return c.roleIndex === r.index; })
        .map(function (c) {
          var leftPct = ((c.startSec / dur) * 100).toFixed(2);
          var widthPct = (Math.max(2, ((c.endSec - c.startSec) / dur) * 100)).toFixed(2);
          return '<div class="dub-tl-cue" data-tl-cue="' + API.esc(c.id) + '" style="left:' + leftPct + '%;width:' + widthPct + '%;background:' + API.esc(r.color) + '">' +
            API.esc(r.emoji + ' ' + c.emotion) +
          '</div>';
        }).join('');
      return '<div style="display:grid;grid-template-columns:125px minmax(0,1fr);gap:8px;align-items:center">' +
        '<div style="font-size:11px;font-weight:800;color:' + API.esc(r.color) + ';overflow:hidden;text-overflow:ellipsis;white-space:nowrap">' +
          API.esc(r.emoji + ' ' + r.name + mineTag) +
        '</div>' +
        '<div class="dub-tl-lane">' + blocks + '</div>' +
      '</div>';
    }).join('');

    var sfxDots = (sfxCues || []).map(function (st) {
      var info = SFX_MAP[st.sfx];
      var leftPct = Math.min(98, Math.max(2, (st.t / dur) * 100)).toFixed(2);
      return '<span class="dub-tl-sfx-dot" style="left:' + leftPct + '%" title="' + API.esc((info ? info.label : st.sfx) + ' @ ' + st.t + 'с') + '">' +
        (info ? info.emoji : '🔊') +
      '</span>';
    }).join('');

    return '<div class="dub-timeline">' +
      lanes +
      '<div style="display:grid;grid-template-columns:125px minmax(0,1fr);gap:8px;align-items:center">' +
        '<div style="font-size:10px;font-family:var(--mono);font-weight:800;color:#fde68a">🔊 SFX-дорожка</div>' +
        '<div class="dub-tl-sfx-lane" id="' + API.esc(playheadId) + 'SfxLane">' + sfxDots + '</div>' +
      '</div>' +
      '<div style="position:absolute;top:0;bottom:0;left:145px;right:12px;pointer-events:none">' +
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
      if (premState.ytPlayer && premState.ytPlayer.destroy) {
        try { premState.ytPlayer.destroy(); } catch (e) {}
      }
      premState.ytPlayer = null;
      premState.ytReady = false;
      premState.seq = -1;
    }
  }

  // ── 8. LOBBY RENDERER (Preserves search & URL inputs across SSE updates) ──
  function renderSelectedBannerHtml(g) {
    var sc = g.scene;
    var modeTxt = g.config.mode === 'improv' ? '🎭 Импровизация' : '📖 По сценарию';
    return '<div style="display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap;' +
      'padding:12px 14px;border-radius:14px;background:linear-gradient(135deg,rgba(239,68,68,0.16),rgba(245,158,11,0.12));' +
      'border:1.5px solid rgba(245,158,11,0.45)">' +
        '<div style="display:flex;align-items:center;gap:11px">' +
          '<div style="font-size:30px">' + API.esc(sc.thumbnailEmoji || '🎬') + '</div>' +
          '<div>' +
            '<div style="font-family:var(--display);font-size:14px;font-weight:800;color:#fff">' + API.esc(sc.title) + '</div>' +
            '<div style="font-size:12px;color:#cbd5e1">' + API.esc(sc.description) + '</div>' +
          '</div>' +
        '</div>' +
        '<div class="p-row">' +
          '<span class="dub-cat-pill">' + API.esc(sc.category) + '</span>' +
          '<span class="p-badge">⏱ ' + sc.durationSec + 'с</span>' +
          '<span class="p-badge">' + modeTxt + '</span>' +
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
      return '<button type="button" class="dub-role-card' + (isMine ? ' mine' : '') + '" data-dub-role="' + r.index + '" style="border-color:' + (isMine ? API.esc(r.color) : 'rgba(255,255,255,0.14)') + '">' +
        '<div class="p-between">' +
          '<span style="font-size:22px">' + API.esc(r.emoji) + '</span>' +
          '<span class="p-badge" style="border-color:' + API.esc(r.color) + ';color:' + API.esc(r.color) + '">' + cueCount + ' репл.</span>' +
        '</div>' +
        '<div style="font-family:var(--display);font-size:13px;font-weight:800;color:#fff">' + API.esc(r.name) + '</div>' +
        '<div style="display:flex;gap:5px;flex-wrap:wrap;min-height:24px">' +
          (occupants.length
            ? occupants.map(function (p) {
                return '<span class="dub-role-chip" style="border-color:' + API.esc(p.color) + '">' +
                  API.esc(p.avatar + ' ' + p.name) + (p.playerId === meId ? ' ★' : '') +
                '</span>';
              }).join('')
            : '<span style="font-size:11px;color:#64748b">Свободна — нажми чтобы занять</span>') +
        '</div>' +
      '</button>';
    }).join('');
  }

  function renderSearchResultsHtml(isHost) {
    if (searchLoading) {
      return '<div class="p-badge" style="justify-content:center;padding:18px;width:100%">⏳ Ищем бесплатные видеоклипы в Internet Archive и Wikimedia Commons...</div>';
    }
    if (searchError) {
      return '<div class="p-badge" style="justify-content:center;padding:14px;width:100%;border-color:#ef4444;color:#fecaca">' + API.esc(searchError) + '</div>';
    }
    if (!searchResults.length) {
      return '<div style="font-size:12px;color:#94a3b8;padding:10px 4px">Введи запрос на английском или русском (например: <b>cartoon</b>, <b>sci-fi</b>, <b>comedy</b>, <b>cat</b>, <b>retro</b>) — найдём реальные открытые видеоклипы!</div>';
    }
    return '<div class="dub-search-grid">' +
      searchResults.map(function (item, idx) {
        var srcBadge = item.source === 'archive' ? 'Archive.org' : 'Wikimedia';
        var thumb = item.thumbUrl
          ? '<img class="dub-clip-thumb" src="' + API.esc(item.thumbUrl) + '" alt="" loading="lazy">'
          : '<div class="dub-clip-thumb-ph">🎞️</div>';
        return '<div class="dub-clip-card">' +
          thumb +
          '<div class="p-between">' +
            '<span class="dub-cat-pill">' + srcBadge + '</span>' +
            '<span style="font-family:var(--mono);font-size:11px;color:#94a3b8">' + item.durationSec + 'с</span>' +
          '</div>' +
          '<div style="font-size:12px;font-weight:800;color:#fff;line-height:1.3">' + API.esc(item.title) + '</div>' +
          (item.description ? '<div style="font-size:11px;color:#94a3b8;line-height:1.3">' + API.esc(item.description.slice(0, 72)) + '</div>' : '') +
          '<button type="button" class="p-btn p-btn-gold p-btn-sm" data-dub-pick-search="' + idx + '"' + (isHost ? '' : ' disabled') + '>🎬 Выбрать клип</button>' +
        '</div>';
      }).join('') +
    '</div>';
  }

  function renderBuiltinShelfHtml(g, isHost) {
    var list = g.builtinScenes || [];
    return '<div class="dub-scene-grid">' +
      list.map(function (sc) {
        var active = g.scene && g.scene.id === sc.id ? ' active' : '';
        return '<button type="button" class="dub-scene-card' + active + '" data-dub-builtin="' + API.esc(sc.id) + '"' + (isHost ? '' : ' disabled') + '>' +
          '<div class="p-between">' +
            '<span style="font-size:24px">' + API.esc(sc.thumbnailEmoji) + '</span>' +
            '<span class="dub-cat-pill">' + API.esc(sc.category) + ' · ' + sc.durationSec + 'с</span>' +
          '</div>' +
          '<div style="font-family:var(--display);font-size:13px;font-weight:800;color:#fff">' + API.esc(sc.title) + '</div>' +
          '<div style="font-size:11px;color:#9eb2cf;line-height:1.35">' + API.esc(sc.description) + '</div>' +
          '<div style="display:flex;gap:4px;flex-wrap:wrap;margin-top:2px">' +
            (sc.roles || []).map(function (r) {
              return '<span class="dub-role-chip" style="border-color:' + API.esc(r.color) + '">' + API.esc(r.emoji + ' ' + r.name) + '</span>';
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
          '<button type="button" class="' + (cfg.mode === 'scripted' ? 'active' : '') + '" data-dub-mode="scripted"' + (isHost ? '' : ' disabled') + '>📖 По сценарию</button>' +
          '<button type="button" class="' + (cfg.mode === 'improv' ? 'active' : '') + '" data-dub-mode="improv"' + (isHost ? '' : ' disabled') + '>🎭 Импровизация</button>' +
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
            return '<button type="button" class="' + (cfg.origVolume === vol ? 'active' : '') + '" data-dub-vol="' + vol + '"' + (isHost ? '' : ' disabled') + '>' + (vol === 0 ? '🔇 0%' : (vol + '%')) + '</button>';
          }).join('') +
        '</div>' +
      '</div>' +
    '</div>';
  }

  function triggerInternetSearch(root, isHost) {
    if (searchLoading) return;
    var inp = root.querySelector('#dubSearchInput');
    if (inp) searchQuery = inp.value.trim();
    var q = searchQuery || 'comedy cartoon';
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
        searchLoading = false;
        searchResults = (d && Array.isArray(d.results)) ? d.results : [];
        if (!searchResults.length) {
          searchError = 'По этому запросу ничего не нашлось. Попробуй английский запрос вроде «cartoon», «cat» или «sci-fi»!';
        }
        var b = document.getElementById('dubSearchResultsBox');
        if (b) {
          b.innerHTML = renderSearchResultsHtml(isHost);
          bindSearchPickButtons(b);
        }
      })
      .catch(function (err) {
        searchLoading = false;
        searchError = (err && err.message) || 'Не удалось выполнить поиск клипов.';
        var b = document.getElementById('dubSearchResultsBox');
        if (b) b.innerHTML = renderSearchResultsHtml(isHost);
      });
  }

  function bindSearchPickButtons(container) {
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
          API.toast('🎬 Клип «' + item.title + '» выбран!');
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
    uploadVideoStatus = '⏳ Загружаем «' + file.name + '»...';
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
        uploadVideoStatus = '✅ Видео загружено!';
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
        API.toast('📁 Видео готово к дубляжу!');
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

  function bindLobbyDynamicParts(root, isHost) {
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
    root.innerHTML =
      API.inviteBarHtml() +
      '<div class="dub-studio-head">' +
        '<div>' +
          '<div class="p-row">' +
            '<span class="dub-onair-pill"><span class="dub-onair-dot"></span> СТУДИЯ ДУБЛЯЖА · РАУНД ' + g.roundNumber + '</span>' +
            (g.isBattleMode ? '<span class="p-badge" style="border-color:#facc15;color:#fde047">⚔️ Баттл-роли (несколько актёров на роль)</span>' : '') +
          '</div>' +
          '<h1 class="p-h1" style="margin-top:8px">🎬 Выбери сцену и разбери роли</h1>' +
          '<p class="p-sub">Ищи реальные ролики в сети, вставляй YouTube/MP4, загружай свой файл или хватай готовый хит — озвучивай микрофоном с фильтрами и смотри общую премьеру!</p>' +
        '</div>' +
      '</div>' +

      '<div class="p-card p-card-glow" style="display:flex;flex-direction:column;gap:14px">' +
        '<div id="dubSelectedSummary">' + renderSelectedBannerHtml(g) + '</div>' +

        '<div class="dub-tabs">' +
          '<button type="button" class="dub-tab' + (lobbyTab === 'builtin' ? ' active' : '') + '" data-dub-tab="builtin">🎞️ Готовые сцены (10 хитов)</button>' +
          '<button type="button" class="dub-tab' + (lobbyTab === 'search' ? ' active' : '') + '" data-dub-tab="search">🔍 Поиск видео в интернете</button>' +
          '<button type="button" class="dub-tab' + (lobbyTab === 'custom' ? ' active' : '') + '" data-dub-tab="custom">🔗 YouTube / MP4 / Свой файл</button>' +
        '</div>' +

        // Panel 1: Builtin 10 scenes
        '<div id="dubTabBuiltin" class="' + (lobbyTab === 'builtin' ? '' : 'hidden') + '">' +
          renderBuiltinShelfHtml(g, isHost) +
        '</div>' +

        // Panel 2: Internet clip search
        '<div id="dubTabSearch" class="' + (lobbyTab === 'search' ? '' : 'hidden') + '" style="display:flex;flex-direction:column;gap:10px">' +
          '<form id="dubSearchForm" class="p-row" style="flex-wrap:nowrap">' +
            '<input class="p-input" id="dubSearchInput" placeholder="Поиск видео в Internet Archive & Wikimedia (cartoon, sci-fi, cat, comedy...)" value="' + API.esc(searchQuery) + '" maxlength="80">' +
            '<button type="submit" class="p-btn p-btn-gold">🔍 Найти</button>' +
          '</form>' +
          '<div class="p-row">' +
            ['cartoon', 'sci-fi', 'comedy', 'cat', 'noir', 'retro'].map(function (kw) {
              return '<button type="button" class="p-btn p-btn-ghost p-btn-sm" data-dub-quick-q="' + kw + '">#' + kw + '</button>';
            }).join('') +
          '</div>' +
          '<div id="dubSearchResultsBox">' + renderSearchResultsHtml(isHost) + '</div>' +
        '</div>' +

        // Panel 3: YouTube / MP4 URL + Drag & Drop
        '<div id="dubTabCustom" class="' + (lobbyTab === 'custom' ? '' : 'hidden') + '" style="display:flex;flex-direction:column;gap:12px">' +
          (isHost
            ? '<div style="display:flex;flex-direction:column;gap:9px;padding:13px;border-radius:14px;background:rgba(5,9,20,0.72);border:1px solid var(--line)">' +
                '<span class="p-label" style="margin:0">🔗 Вставить ссылку на YouTube / Shorts / прямой MP4</span>' +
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
                '<div><button type="button" class="p-btn p-btn-primary" id="dubApplyUrlBtn">🎬 Зарядить ссылку в студию</button></div>' +
              '</div>' +
              '<div class="dub-dropzone" id="dubDropZone">' +
                '<input type="file" id="dubFileInput" accept="video/mp4,video/webm,.mp4,.webm">' +
                '<div style="font-size:28px">📁</div>' +
                '<div id="dubUploadVidStatus" style="font-family:var(--display);font-size:13px;font-weight:700;color:#fde68a">' +
                  API.esc(uploadVideoStatus || 'Перетащи .mp4 / .webm сюда или кликни для загрузки (до 20 МБ)') +
                '</div>' +
                '<div style="font-size:11px;color:#9eb2cf">Тайминги реплик подстроятся автоматически под выбранную длительность!</div>' +
              '</div>'
            : '<div class="p-badge" style="justify-content:center;padding:12px">👑 Только хост комнаты может вставить ссылку YouTube/MP4 или загрузить видеофайл</div>') +
        '</div>' +

        '<div style="border-top:1px solid var(--line);padding-top:12px">' +
          '<div class="p-between" style="margin-bottom:8px">' +
            '<span class="p-label" style="margin:0">🎭 Разбирайте роли (можно делить роль или выбрать случайно)</span>' +
            (isHost ? '<button type="button" class="p-btn p-btn-ghost p-btn-sm" id="dubRandRolesBtn">🎲 Перемешать роли</button>' : '') +
          '</div>' +
          '<div class="dub-role-grid" id="dubRoleGrid">' + renderRolesGridHtml(snap, g, meId) + '</div>' +
        '</div>' +

        '<div id="dubConfigWrap" style="border-top:1px solid var(--line);padding-top:12px">' +
          renderConfigStripHtml(g, isHost) +
        '</div>' +

        '<div class="p-between" style="border-top:1px solid var(--line);padding-top:12px" id="dubLobbyFooter">' +
          '<span class="p-sub" style="margin:0">Игроков в студии: <b id="dubLobbyPlayerCount">' + (snap.players || []).length + '</b> (можно играть даже в соло!)</span>' +
          (isHost
            ? '<div class="p-row">' +
                '<button type="button" class="p-btn p-btn-ghost" id="dubAssignBtn">🎭 Открыть кастинг</button>' +
                '<button type="button" class="p-btn p-btn-red p-btn-lg" id="dubStartBtn">🔴 МОТОР! В ЗАПИСЬ</button>' +
              '</div>'
            : '<span class="p-badge">⏳ Ждём команду «Мотор!» от хоста</span>') +
        '</div>' +
      '</div>';

    // Tab switching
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
      });
    });

    // Search form
    var sForm = root.querySelector('#dubSearchForm');
    var sInp = root.querySelector('#dubSearchInput');
    if (sInp) {
      sInp.addEventListener('input', function () { searchQuery = sInp.value; });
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
        API.sfx.click();
        triggerInternetSearch(root, isHost);
      });
    });
    var srBox = root.querySelector('#dubSearchResultsBox');
    if (srBox) bindSearchPickButtons(srBox);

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
          API.toast('🎬 Ссылка заряжена в студию!');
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
    var assignBtn = root.querySelector('#dubAssignBtn');
    if (assignBtn) assignBtn.addEventListener('click', function () { API.sfx.click(); API.act('open_assign', {}); });
    var startBtn = root.querySelector('#dubStartBtn');
    if (startBtn) startBtn.addEventListener('click', function () { API.sfx.day(); API.act('start_game', {}); });
  }

  function patchLobbyInPlace(root, snap, g, isHost, meId) {
    var sum = root.querySelector('#dubSelectedSummary');
    if (sum) sum.innerHTML = renderSelectedBannerHtml(g);
    var bShelf = root.querySelector('#dubTabBuiltin');
    if (bShelf) bShelf.innerHTML = renderBuiltinShelfHtml(g, isHost);
    var rGrid = root.querySelector('#dubRoleGrid');
    if (rGrid) rGrid.innerHTML = renderRolesGridHtml(snap, g, meId);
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
          '<h1 class="p-h1" style="margin-top:8px">🎭 Выберите своих персонажей</h1>' +
          '<p class="p-sub">Сцена: <b>' + API.esc(g.scene.thumbnailEmoji + ' ' + g.scene.title) + '</b> (' + g.scene.durationSec + 'с)</p>' +
        '</div>' +
        (isHost ? '<button type="button" class="p-btn p-btn-ghost p-btn-sm" id="dubBackLobBtn">← Назад в лобби</button>' : '') +
      '</div>' +
      '<div class="p-card p-card-glow" style="display:flex;flex-direction:column;gap:14px">' +
        '<div class="dub-role-grid">' + renderRolesGridHtml(snap, g, meId) + '</div>' +
        '<div class="p-between" style="border-top:1px solid var(--line);padding-top:12px">' +
          (isHost
            ? '<button type="button" class="p-btn p-btn-ghost" id="dubCastRandBtn">🎲 Перемешать случайно</button>' +
              '<button type="button" class="p-btn p-btn-red p-btn-lg" id="dubCastStartBtn">🔴 МОТОР! В СТУДИЮ</button>'
            : '<span class="p-badge">⏳ Хост скоро начнёт запись дубля</span>') +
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
    if (sB) sB.addEventListener('click', function () { API.sfx.day(); API.act('start_game', {}); });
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
      var r = roles[rIdx] || roles[0] || { emoji: '🎭', name: 'Роль', color: '#ef4444' };
      var ready = Boolean(tk && tk.ready);
      return '<div class="dub-cast-pill' + (ready ? ' ready' : '') + '">' +
        '<span class="pr-av" style="background:' + API.esc(p.color) + '">' + API.esc(p.avatar) + '</span>' +
        '<span>' + API.esc(p.name) + '</span>' +
        '<span style="color:' + API.esc(r.color) + ';font-size:11px">' + API.esc(r.emoji + ' ' + r.name) + '</span>' +
        '<span>' + (ready ? '✅' : '🎙️') + '</span>' +
      '</div>';
    }).join('');
  }

  function showStageSfxPop(prefix, sfxId) {
    var pop = document.getElementById(prefix + 'SfxPop');
    var info = SFX_MAP[sfxId];
    if (!pop || !info) return;
    pop.textContent = info.emoji + ' ' + info.label.toUpperCase() + '!';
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
      return '<span class="dub-tl-sfx-dot" style="left:' + leftPct + '%">' + (info ? info.emoji : '🔊') + '</span>';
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
            API.esc(r.emoji + ' ' + r.name) + (isMine ? ' — ТВОЯ РЕПЛИКА! 🎙️' : ' (другая роль)') +
          '</span>' +
          '<span class="dub-cat-pill">🎭 ' + API.esc(activeCue.emotion) + '</span>';
      }
      var customTxt = recState.textLines[activeCue.id];
      var displayTxt = customTxt
        ? customTxt
        : (config.mode === 'improv'
            ? (isMine ? ('🎭 ИМПРОВИЗИРУЙ! Эмоция: «' + activeCue.emotion + '»') : ('(Говорит ' + r.name + ' · ' + activeCue.emotion + ')'))
            : activeCue.text);
      prMain.textContent = displayTxt;
      prMain.style.color = isMine ? '#ffffff' : '#94a3b8';
      var pct = Math.min(100, Math.max(0, ((tSec - activeCue.startSec) / Math.max(0.2, activeCue.endSec - activeCue.startSec)) * 100));
      if (prBar) prBar.style.width = pct.toFixed(1) + '%';
    } else {
      pr.classList.remove('my-turn');
      if (prTag) {
        prTag.innerHTML = '<span class="p-badge">🎬 Пауза между репликами</span>';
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
            (nextMine ? '⚡ ДАЛЕЕ ТЫ (' : 'Далее ') + API.esc(nr.emoji + ' ' + nr.name) + (nextMine ? ')' : '') +
            ' @ ' + nextCue.startSec.toFixed(1) + 'с:</span> ' +
          '<span>' + API.esc(nextTxt) + '</span>';
      } else {
        prNext.innerHTML = '<span>🏁 Последняя реплика в этой сцене!</span>';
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

    if (recBtn) {
      if (recState.isRecording) {
        recBtn.textContent = '⏹ Стоп запись';
        recBtn.className = 'p-btn p-btn-gold p-btn-lg';
      } else if (recState.isCountingDown) {
        recBtn.textContent = '⏳ Отсчёт...';
        recBtn.className = 'p-btn p-btn-ghost p-btn-lg';
      } else {
        recBtn.textContent = recState.recordedBlob ? '🔁 Перезаписать дубль' : '🔴 НАЧАТЬ ЗАПИСЬ';
        recBtn.className = 'p-btn p-btn-red p-btn-lg';
      }
      recBtn.disabled = recState.isCountingDown || recState.uploadingTake;
    }
    if (prevBtn) {
      prevBtn.textContent = recState.isPreviewing ? '⏹ Стоп превью' : '🎧 Прослушать дубль';
      prevBtn.disabled = recState.isRecording || recState.isCountingDown || (!recState.recordedBlob && recState.mode === 'mic' && recState.sfxCues.length === 0);
    }
    if (subBtn) {
      subBtn.disabled = recState.isRecording || recState.isCountingDown || recState.uploadingTake;
      subBtn.textContent = recState.uploadingTake
        ? '⏳ Загрузка дубля...'
        : (recState.submitted ? '✅ Обновить дубль в премьере' : '✅ Отправить в премьеру');
    }
    if (stText) {
      if (recState.submitted) {
        stText.textContent = '✅ Твой дубль принят! Ждём остальных актёров (или можешь перезаписать).';
      } else if (recState.recordedBlob) {
        stText.textContent = '🎙️ Дубль записан (' + recState.recordedDuration.toFixed(1) + 'с, SFX: ' + recState.sfxCues.length + '). Прослушай с фильтром и отправляй!';
      } else if (recState.mode === 'text') {
        stText.textContent = '⌨️ Режим без микрофона: впиши свои реплики ниже — на премьере их озвучит голосовой синтезатор + SFX!';
      } else {
        stText.textContent = 'Нажми «🔴 НАЧАТЬ ЗАПИСЬ» — после 3-2-1 читай подсвеченные реплики и жми SFX-кнопки!';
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
      var steps = ['3', '2', '1', '🎙️ ГОВОРИ!'];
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
        API.toast('🎙️ Дубль записан! Нажми «Прослушать» или «Отправить в премьеру»!');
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
      API.toast('✅ Дубль отправлен в премьеру!');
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
      toggleBtn.textContent = openText ? '🎙️ Вернуться к микрофону' : '⌨️ Без микрофона (Текст/TTS)';
      toggleBtn.classList.toggle('p-btn-gold', openText);
      toggleBtn.classList.toggle('p-btn-ghost', !openText);
    }
    updateRecControlsUI();
  }

  function mountRecordingBooth(root, snap, g, isHost) {
    stopRecordingSession(false);
    var scene = g.scene;
    var myRoleIdx = g.myRoleIndex != null ? g.myRoleIndex : 0;
    var myRole = (scene.roles && scene.roles[myRoleIdx]) || (scene.roles && scene.roles[0]) || { emoji: '🎭', name: 'Актёр', color: '#ef4444' };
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
          '<span><b>' + c.startSec.toFixed(1) + 'с – ' + c.endSec.toFixed(1) + 'с</b> · 🎭 ' + API.esc(c.emotion) + '</span>' +
        '</div>' +
        '<input class="p-input" data-dub-text-cue="' + API.esc(c.id) + '" maxlength="160" placeholder="Впиши свою смешную реплику..." value="' + API.esc(val) + '">' +
      '</div>';
    }).join('');

    root.innerHTML =
      '<div class="dub-studio-head">' +
        '<div class="p-row">' +
          '<span class="dub-onair-pill"><span class="dub-onair-dot"></span> ON AIR · ЗАПИСЬ ДУБЛЯ</span>' +
          '<span class="p-badge" style="border-color:' + API.esc(myRole.color) + ';color:' + API.esc(myRole.color) + '">Твоя роль: ' + API.esc(myRole.emoji + ' ' + myRole.name) + '</span>' +
          '<span class="p-badge">' + (g.config.mode === 'improv' ? '🎭 Импровизация' : '📖 По сценарию') + '</span>' +
        '</div>' +
        '<div class="p-row">' +
          timerPillHtml(g.phaseEndsAtMs) +
          (isHost ? '<button type="button" class="p-btn p-btn-gold p-btn-sm" id="dubForcePremBtn">🎬 На премьеру →</button>' : '') +
        '</div>' +
      '</div>' +

      stageHtml(scene, 'dubRec', '● STUDIO BOOTH') +

      '<div class="dub-prompter" id="dubPrompterBox">' +
        '<div class="p-row" id="dubPrompterTag"><span class="p-badge">🎬 Суфлёр готов</span></div>' +
        '<div class="dub-prompter-main" id="dubPrompterMain">Нажми «🔴 НАЧАТЬ ЗАПИСЬ», чтобы запустить сцену и суфлёр!</div>' +
        '<div class="dub-cue-bar"><div class="dub-cue-bar-fill" id="dubPrompterBar"></div></div>' +
        '<div class="dub-prompter-next" id="dubPrompterNext">Твоих реплик в сцене: ' + myCues.length + '</div>' +
      '</div>' +

      timelineHtml(scene, myRoleIdx, recState.sfxCues, 'dubRecPlayhead') +

      '<div class="dub-console">' +
        '<div class="p-between">' +
          '<div class="p-row">' +
            '<button type="button" class="p-btn p-btn-red p-btn-lg" id="dubRecToggleBtn">🔴 НАЧАТЬ ЗАПИСЬ</button>' +
            '<button type="button" class="p-btn p-btn-ghost" id="dubPreviewBtn" disabled>🎧 Прослушать дубль</button>' +
            '<button type="button" class="p-btn p-btn-green p-btn-lg" id="dubSubmitTakeBtn">✅ Отправить в премьеру</button>' +
          '</div>' +
          '<button type="button" class="p-btn p-btn-ghost p-btn-sm" id="dubNoMicBtn">⌨️ Без микрофона (Текст/TTS)</button>' +
        '</div>' +

        '<div id="dubTakeStatusText" style="font-size:12px;color:#cbd5e1"></div>' +

        '<div class="dub-vu-wrap">' +
          '<span style="font-family:var(--mono);font-size:11px;font-weight:800;color:#94a3b8">🎙️ MIC VU</span>' +
          '<canvas class="dub-vu-canvas" id="dubVuCanvas"></canvas>' +
        '</div>' +

        '<div id="dubTextFallbackBox" class="hidden" style="display:flex;flex-direction:column;gap:8px;padding:12px;border-radius:12px;background:rgba(5,9,20,0.78);border:1.5px solid rgba(250,204,21,0.45)">' +
          '<span class="p-label" style="margin:0;color:#fde047">⌨️ Твои реплики (будут озвучены TTS прямо по таймингам на премьере!)</span>' +
          (textInputsHtml || '<div style="font-size:12px;color:#94a3b8">У этой роли нет текстовых реплик — используй SFX-саундборд ниже!</div>') +
        '</div>' +

        '<div>' +
          '<span class="p-label">🎛️ Фильтр голоса (WebAudio FX)</span>' +
          '<div class="dub-fx-grid">' +
            VOICE_FX_LIST.map(function (fx) {
              return '<button type="button" class="dub-fx-btn' + (recState.voiceFx === fx.id ? ' active' : '') + '" data-dub-fx="' + fx.id + '">' + fx.label + '</button>';
            }).join('') +
          '</div>' +
        '</div>' +

        '<div>' +
          '<div class="p-between" style="margin-bottom:6px">' +
            '<span class="p-label" style="margin:0">🔊 SFX-саундборд (нажимай во время записи — штампы попадут в премьеру!)</span>' +
            '<button type="button" class="p-btn p-btn-ghost p-btn-sm" id="dubClearSfxBtn">Очистить SFX</button>' +
          '</div>' +
          '<div class="dub-sfx-grid">' +
            SFX_LIST.map(function (s) {
              return '<button type="button" class="dub-sfx-pad" data-dub-sfx="' + s.id + '">' + s.emoji + ' ' + s.label + '</button>';
            }).join('') +
          '</div>' +
        '</div>' +
      '</div>' +

      '<div class="p-card" style="padding:12px 14px">' +
        '<div class="p-between" style="margin-bottom:8px">' +
          '<span class="p-label" style="margin:0">🎬 Готовность актёров (<span id="dubReadyCountVal">' + g.readyCount + '</span>/' + (snap.players || []).length + ')</span>' +
          '<span style="font-size:11px;color:#94a3b8">Премьера начнётся автоматически, когда все сдадут дубли</span>' +
        '</div>' +
        '<div class="dub-cast-strip" id="dubActorsReadyStrip">' + actorsReadyHtml(snap, g) + '</div>' +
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

    // Initialize YouTube iframe if needed
    if (scene.sourceType === 'youtube' && scene.youtubeId) {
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
            onReady: function () { recState.ytReady = true; },
          },
        });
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
        playDubSfx(sfxId);
        showStageSfxPop('dubRec', sfxId);
        btn.classList.add('hit');
        setTimeout(function () { btn.classList.remove('hit'); }, 160);
        // Record stamp when actively recording OR in text-mode (at current cue/midpoint)
        if (recState.isRecording) {
          if (recState.sfxCues.length < 40) {
            recState.sfxCues.push({ t: Number(recState.currentT.toFixed(2)), sfx: sfxId });
            updateRecTimelineSfx(scene);
          }
        } else if (recState.mode === 'text' && recState.sfxCues.length < 40) {
          var stampT = Number(Math.min(scene.durationSec - 0.5, 1.5 + recState.sfxCues.length * 2.8).toFixed(2));
          recState.sfxCues.push({ t: stampT, sfx: sfxId });
          updateRecTimelineSfx(scene);
          API.toast('🔊 SFX добавлен на ' + stampT + 'с!');
        }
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
      var r = roles[rIdx] || roles[0] || { emoji: '🎭', name: 'Актёр', color: '#f59e0b' };
      var isSpk = Boolean(speakingPlayerIds && speakingPlayerIds[p.playerId]);
      var fxTxt = tk && tk.voiceFx && tk.voiceFx !== 'none' ? (' · ' + (FX_LABEL_MAP[tk.voiceFx] || tk.voiceFx)) : '';
      return '<div class="dub-cast-pill' + (isSpk ? ' speaking' : '') + '" data-prem-actor="' + API.esc(p.playerId) + '">' +
        '<span class="pr-av" style="background:' + API.esc(p.color) + '">' + API.esc(p.avatar) + '</span>' +
        '<span>' + API.esc(p.name) + '</span>' +
        '<span style="color:' + API.esc(r.color) + ';font-size:11px">' + API.esc(r.emoji + ' ' + r.name + fxTxt) + '</span>' +
        (tk && tk.hasAudio ? '<span title="Голосовая дорожка">🎙️</span>' : '<span title="Текст/TTS">⌨️</span>') +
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
        '<div style="font-size:34px">🎬</div>' +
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
              '<div style="font-size:40px">🔊</div>' +
              '<div style="font-family:var(--display);font-size:17px;font-weight:800;color:#fff">Нажми, чтобы включить звук премьеры!</div>' +
              '<button type="button" class="p-btn p-btn-gold p-btn-lg" id="dubUnlockPremBtn">▶️ СМОТРЕТЬ СО ЗВУКОМ</button>';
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
            var role = roles[activeCue.roleIndex] || roles[0] || { emoji: '🎭', name: 'Роль', color: '#facc15' };
            var roleTakes = actorsByRole[activeCue.roleIndex] || [];
            roleTakes.forEach(function (rt) { speakingMap[rt.playerId] = true; });

            var speakerNames = roleTakes.map(function (rt) {
              var pl = findPlayer(snap, rt.playerId);
              return pl ? (pl.avatar + ' ' + pl.name) : '';
            }).filter(Boolean).join(', ');

            // Pick custom text line if any actor typed one
            var displayLine = g.config.mode === 'improv' ? ('🎭 ' + activeCue.emotion) : activeCue.text;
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
                  '<span style="color:' + API.esc(role.color) + '">' + API.esc(role.emoji + ' ' + role.name) + '</span>' +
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
                '<div style="font-size:46px">🎬🏆</div>' +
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
            '<div class="dub-countdown-num">🎬</div>' +
            '<div style="font-family:var(--display);font-size:16px;font-weight:800;color:#fef08a">Свет гаснет... синхронизация премьеры!</div>';
        }
        premState.leadTimer = setTimeout(function () { launchNow(0); }, Math.min(2000, delayMs));
      }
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
          '<span class="p-badge">' + API.esc(scene.thumbnailEmoji + ' ' + scene.title) + '</span>' +
        '</div>' +
        '<div class="p-row">' +
          (isHost
            ? '<button type="button" class="p-btn p-btn-ghost p-btn-sm" id="dubPremReplayBtn">🔄 Пересмотреть</button>' +
              '<button type="button" class="p-btn p-btn-gold" id="dubPremVoteBtn">🏆 К голосованию за Оскар →</button>'
            : '<span class="p-badge">🍿 Смотрим общий дубляж!</span>') +
        '</div>' +
      '</div>' +

      stageHtml(scene, 'dubPrem', '★ PREMIERE') +

      timelineHtml(scene, -1, allSfx, 'dubPremPlayhead') +

      '<div class="p-card" style="display:flex;flex-direction:column;gap:12px;padding:14px">' +
        '<div class="p-between">' +
          '<span class="p-label" style="margin:0">🎭 В ролях (подсвечиваются во время своей реплики)</span>' +
          '<button type="button" class="p-btn p-btn-ghost p-btn-sm" id="dubLocalPlayBtn">🔊 Запустить у себя</button>' +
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
            onReady: function () { premState.ytReady = true; },
          },
        });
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
          '<h1 class="p-h1" style="margin-top:8px">🏆 Кто озвучил смешнее всех?</h1>' +
          '<p class="p-sub">Проголосовали: <b>' + votedCount + ' / ' + totalPlayers + '</b> · Выбери лучшего актёра этого раунда!</p>' +
        '</div>' +
        '<div class="p-row">' +
          timerPillHtml(g.phaseEndsAtMs) +
          (isHost ? '<button type="button" class="p-btn p-btn-ghost p-btn-sm" id="dubVoteReplayBtn">🔁 Пересмотреть</button>' : '') +
        '</div>' +
      '</div>' +

      '<div class="dub-oscar-grid">' +
        candidates.map(function (c) {
          var picked = g.myVote === c.playerId;
          var fxBadge = c.voiceFx && c.voiceFx !== 'none' ? (FX_LABEL_MAP[c.voiceFx] || c.voiceFx) : '🎙️ Чистый голос';
          return '<button type="button" class="dub-oscar-card' + (c.canPick ? ' clickable' : '') + (picked ? ' picked' : '') + '" data-dub-vote="' + API.esc(c.playerId) + '"' + (c.canPick ? '' : ' disabled') + '>' +
            '<div class="p-between">' +
              '<span style="font-size:32px">' + API.esc(c.avatar) + '</span>' +
              '<span class="p-badge" style="border-color:' + API.esc(c.roleColor) + ';color:' + API.esc(c.roleColor) + '">' + API.esc(c.roleEmoji + ' ' + c.roleName) + '</span>' +
            '</div>' +
            '<div style="font-family:var(--display);font-size:15px;font-weight:800;color:#fff;text-align:left">' + API.esc(c.name) + '</div>' +
            '<div style="font-size:11px;color:#fde68a;text-align:left">' +
              (c.hasAudio ? fxBadge : '⌨️ Текст/TTS') + (c.sfxCount ? (' · 💥 ' + c.sfxCount + ' SFX') : '') +
            '</div>' +
            '<div style="margin-top:4px;font-size:12px;font-weight:800;color:' + (picked ? '#fde047' : '#cbd5e1') + ';text-align:left">' +
              (picked ? '🏆 Твой голос отдан!' : (c.canPick ? '✨ Вручить Оскар' : '🚫 Своя роль')) +
            '</div>' +
          '</button>';
        }).join('') +
      '</div>' +

      (isHost
        ? '<div style="display:flex;justify-content:center;gap:10px">' +
            '<button type="button" class="p-btn p-btn-gold p-btn-lg" id="dubFinishVoteBtn">🏆 Подвести итоги Оскара</button>' +
          '</div>'
        : '');

    root.querySelectorAll('[data-dub-vote]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        API.sfx.pop();
        API.act('cast_vote', { targetPlayerId: btn.getAttribute('data-dub-vote') });
      });
    });
    var rB = root.querySelector('#dubVoteReplayBtn');
    if (rB) rB.addEventListener('click', function () { API.sfx.click(); API.act('replay_premiere', {}); });
    var fB = root.querySelector('#dubFinishVoteBtn');
    if (fB) fB.addEventListener('click', function () { API.sfx.win(); API.act('finish_voting', {}); });
  }

  function renderResults(root, g, isHost) {
    var results = g.roundResults || [];
    var board = g.leaderboard || [];
    var winners = results.filter(function (r) { return r.isOscarWinner; });
    var medals = ['🥇', '🥈', '🥉'];

    root.innerHTML =
      '<div class="p-card p-card-glow" style="display:flex;flex-direction:column;gap:16px">' +
        '<div style="text-align:center">' +
          '<div style="font-size:48px">🏆🎬✨</div>' +
          '<h1 class="p-h1">Премия «Оскар» · Раунд ' + g.roundNumber + '</h1>' +
          (winners.length
            ? '<p class="p-sub">Золотую статуэтку за «' + API.esc(g.scene.title) + '» забирает <b style="color:#fde047">' +
                API.esc(winners.map(function (w) { return w.avatar + ' ' + w.name; }).join(', ')) +
              '</b>!</p>'
            : '<p class="p-sub">Сцена «' + API.esc(g.scene.title) + '» отгремела! Всем актёрам по аплодисментам!</p>') +
        '</div>' +

        '<div class="dub-oscar-grid">' +
          results.map(function (r) {
            return '<div class="dub-oscar-card' + (r.isOscarWinner ? ' winner' : '') + '">' +
              '<div class="p-between">' +
                '<span style="font-size:32px">' + API.esc(r.avatar) + '</span>' +
                '<span class="dub-cat-pill">' + API.esc(r.badge) + '</span>' +
              '</div>' +
              '<div style="font-family:var(--display);font-size:15px;font-weight:800;color:#fff">' + API.esc(r.name) + '</div>' +
              '<div style="font-size:12px;color:' + API.esc(r.roleColor) + ';font-weight:700">' + API.esc(r.roleEmoji + ' ' + r.roleName) + '</div>' +
              '<div class="p-between" style="margin-top:4px;font-family:var(--mono);font-size:12px">' +
                '<span style="color:#fde047">🗳 ' + r.votes + ' голос.</span>' +
                '<span style="color:#34d399;font-weight:800">+' + r.pointsEarned + ' очк.</span>' +
              '</div>' +
            '</div>';
          }).join('') +
        '</div>' +

        '<div style="border-top:1px solid var(--line);padding-top:12px">' +
          '<span class="p-label">🌟 Общий рейтинг студии</span>' +
          '<div class="dub-podium">' +
            board.slice(0, 3).map(function (p) {
              return '<div class="dub-pod-card r' + Math.min(3, p.rank) + '">' +
                '<div style="font-size:26px">' + (medals[p.rank - 1] || ('#' + p.rank)) + '</div>' +
                '<div style="font-size:32px;margin:4px 0">' + API.esc(p.avatar) + '</div>' +
                '<div style="font-weight:800;font-size:14px">' + API.esc(p.name) + '</div>' +
                '<div style="font-family:var(--mono);font-size:18px;font-weight:800;color:#fde047;margin-top:4px">' + p.score + ' очк.</div>' +
                '<div style="font-size:11px;color:#fde68a">🏆 Оскаров: ' + p.oscars + '</div>' +
              '</div>';
            }).join('') +
          '</div>' +
        '</div>' +

        (isHost
          ? '<div class="p-row" style="justify-content:center;padding-top:6px">' +
              '<button type="button" class="p-btn p-btn-ghost p-btn-lg" id="dubResReplayBtn">🔁 Пересмотреть дубль</button>' +
              '<button type="button" class="p-btn p-btn-red p-btn-lg" id="dubNextRoundBtn">🎬 Следующая сцена →</button>' +
              '<button type="button" class="p-btn p-btn-ghost" id="dubResLobbyBtn">🏠 В лобби</button>' +
            '</div>'
          : '<div style="text-align:center"><span class="p-badge">👑 Ждём следующую сцену от хоста</span></div>') +
      '</div>';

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
      if (lastPhase === 'recording') stopRecordingSession(false);
      if (lastPhase === 'premiere') stopPremiereSession(true);
      if (g.phase === 'recording') API.sfx.day();
      else if (g.phase === 'premiere') API.sfx.reveal();
      else if (g.phase === 'voting') API.sfx.pop();
      else if (g.phase === 'results') API.sfx.win();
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
        sc: g.scene ? (g.scene.id + ':' + g.scene.title + ':' + g.scene.durationSec) : '',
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
    else if (g.phase === 'results') renderResults(root, g, isHost);
  }

  API.registerRenderer('dub', {
    render: renderDub,
  });
})();
`;
