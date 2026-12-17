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

  if (!document.getElementById('sigExtraCss')) {
    var st = document.createElement('style');
    st.id = 'sigExtraCss';
    st.textContent =
      '.sig-pack-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(220px,1fr));gap:10px}' +
      '.sig-pack-card{position:relative;display:flex;flex-direction:column;gap:5px;padding:12px 14px;border-radius:14px;' +
      'border:1.5px solid rgba(255,255,255,0.14);background:linear-gradient(160deg,rgba(15,32,78,0.86),rgba(9,16,38,0.92));' +
      'text-align:left;cursor:pointer;transition:transform 0.12s,border-color 0.16s,box-shadow 0.16s}' +
      '.sig-pack-card:hover:not(:disabled){transform:translateY(-2px);border-color:#60a5fa;box-shadow:0 10px 24px rgba(0,0,0,0.36)}' +
      '.sig-pack-card.active{border-color:#facc15;background:linear-gradient(155deg,rgba(30,58,138,0.92),rgba(23,37,84,0.96));' +
      'box-shadow:0 0 0 2px rgba(250,204,21,0.35),0 12px 28px rgba(250,204,21,0.16)}' +
      '.sig-pack-card:disabled{cursor:default;opacity:0.86}' +
      '.sig-pack-title{font-family:var(--display);font-size:13px;font-weight:700;color:#fff;line-height:1.3}' +
      '.sig-pack-meta{font-size:11px;color:#9eb2cf;display:flex;align-items:center;gap:6px;flex-wrap:wrap}' +
      '.sig-pack-tag{font-family:var(--mono);font-size:10px;font-weight:800;padding:2px 7px;border-radius:999px;' +
      'background:rgba(56,189,248,0.16);border:1px solid rgba(56,189,248,0.42);color:#bae6fd}' +
      '.sig-pack-tag.siq{background:rgba(250,204,21,0.18);border-color:rgba(250,204,21,0.55);color:#fef08a}' +
      '.sig-pack-tag.music{background:rgba(236,72,153,0.2);border-color:rgba(244,114,182,0.62);color:#fbcfe8}' +
      '.sig-pack-pills{display:flex;gap:4px;flex-wrap:wrap;margin-top:2px}' +
      '.sig-pack-pill{font-size:10px;font-weight:700;padding:1px 6px;border-radius:999px;background:rgba(255,255,255,0.07);color:#cbd5e1}' +
      '.sig-toolbar{display:flex;flex-direction:column;gap:9px;margin-bottom:10px}' +
      '.sig-search-row{display:flex;gap:8px;align-items:center;flex-wrap:wrap}' +
      '.sig-search-box{position:relative;flex:1;min-width:220px}' +
      '.sig-search-box input{width:100%;padding-left:34px;padding-right:32px}' +
      '.sig-search-ico{position:absolute;left:11px;top:50%;transform:translateY(-50%);font-size:14px;opacity:0.75;pointer-events:none}' +
      '.sig-search-clr{position:absolute;right:7px;top:50%;transform:translateY(-50%);border:0;background:rgba(255,255,255,0.1);' +
      'color:#e2e8f0;width:22px;height:22px;border-radius:50%;cursor:pointer;font-size:11px;display:grid;place-items:center}' +
      '.sig-search-clr:hover{background:rgba(255,255,255,0.22)}' +
      '.sig-chips{display:flex;gap:6px;flex-wrap:wrap}' +
      '.sig-chip{padding:6px 12px;border-radius:999px;border:1.5px solid rgba(255,255,255,0.15);background:rgba(12,24,58,0.82);' +
      'color:#cbd5e1;font-size:12px;font-weight:700;cursor:pointer;transition:transform 0.1s,border-color 0.14s,background 0.14s,color 0.14s}' +
      '.sig-chip:hover{border-color:#60a5fa;color:#fff;transform:translateY(-1px)}' +
      '.sig-chip.active{border-color:#facc15;background:linear-gradient(135deg,rgba(250,204,21,0.24),rgba(56,189,248,0.18));color:#fef08a;box-shadow:0 0 14px rgba(250,204,21,0.2)}' +
      '.sig-url-bar{display:flex;flex-direction:column;gap:8px;padding:13px 15px;border-radius:15px;' +
      'background:linear-gradient(135deg,rgba(12,28,70,0.88),rgba(8,16,40,0.94));border:1.5px solid rgba(56,189,248,0.38)}' +
      '.sig-url-form{display:flex;gap:8px;flex-wrap:wrap;align-items:center}' +
      '.sig-url-form input{flex:1;min-width:220px}' +
      '.sig-music-gen{position:relative;display:flex;flex-direction:column;gap:10px;padding:15px 16px;border-radius:16px;' +
      'border:1.5px solid rgba(244,114,182,0.58);' +
      'background:radial-gradient(circle at 8% 0%,rgba(236,72,153,0.22),transparent 54%),radial-gradient(circle at 92% 100%,rgba(56,189,248,0.2),transparent 52%),linear-gradient(135deg,rgba(49,17,84,0.88),rgba(13,20,52,0.95));' +
      'box-shadow:0 0 28px rgba(236,72,153,0.18),inset 0 1px 0 rgba(255,255,255,0.12)}' +
      '.sig-music-form{display:flex;gap:8px;flex-wrap:wrap;align-items:center}' +
      '.sig-music-form input{flex:1;min-width:220px}' +
      '.sig-spin{display:inline-block;width:14px;height:14px;border:2px solid rgba(255,255,255,0.3);border-top-color:#fff;border-radius:50%;animation:sigSpin 0.7s linear infinite;vertical-align:-2px;margin-right:6px}' +
      '@keyframes sigSpin{to{transform:rotate(360deg)}}' +
      '.sig-studio-banner{position:relative;overflow:hidden;padding:14px 18px;border-radius:16px;' +
      'border:1.5px solid rgba(250,204,21,0.56);' +
      'background:radial-gradient(circle at 18% 0%,rgba(56,189,248,0.3),transparent 52%),radial-gradient(circle at 86% 100%,rgba(250,204,21,0.24),transparent 52%),linear-gradient(135deg,#0b1c52 0%,#071133 65%,#0d1b4a 100%);' +
      'box-shadow:0 12px 30px rgba(0,0,0,0.44),inset 0 1px 0 rgba(255,255,255,0.14);display:flex;flex-direction:column;gap:10px}' +
      '.sig-live-badge{display:inline-flex;align-items:center;gap:7px;padding:4px 11px;border-radius:999px;' +
      'background:rgba(239,68,68,0.2);border:1px solid rgba(248,113,113,0.68);color:#fecaca;' +
      'font-family:var(--mono);font-size:10px;font-weight:800;letter-spacing:0.08em;text-transform:uppercase}' +
      '.sig-live-dot{width:7px;height:7px;border-radius:50%;background:#ef4444;box-shadow:0 0 10px #ef4444;animation:sigLivePulse 1.05s ease-in-out infinite alternate}' +
      '@keyframes sigLivePulse{from{opacity:0.42;transform:scale(0.85)}to{opacity:1;transform:scale(1.18)}}' +
      '.sig-studio-title{margin:0;font-family:var(--display);font-size:clamp(18px,2.4vw,25px);font-weight:800;letter-spacing:0.01em;color:#fff;text-shadow:0 2px 14px rgba(56,189,248,0.42)}' +
      '.sig-dropzone{position:relative;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:6px;' +
      'padding:18px 14px;border-radius:16px;text-align:center;cursor:pointer;' +
      'border:2px dashed rgba(250,204,21,0.52);background:linear-gradient(135deg,rgba(29,78,216,0.14),rgba(250,204,21,0.08));' +
      'transition:border-color 0.16s,background 0.16s,transform 0.14s}' +
      '.sig-dropzone:hover,.sig-dropzone.drag-over{border-color:#fde047;background:linear-gradient(135deg,rgba(37,99,235,0.28),rgba(250,204,21,0.18));transform:translateY(-1px)}' +
      '.sig-dropzone.uploading{pointer-events:none;opacity:0.78}' +
      '.sig-dropzone input[type=file]{position:absolute;inset:0;opacity:0;cursor:pointer;width:100%;height:100%}' +
      '.sig-score-strip{display:flex;gap:8px;flex-wrap:wrap}' +
      '.sig-score-pill{display:inline-flex;align-items:center;gap:7px;padding:7px 11px;border-radius:12px;' +
      'background:rgba(10,20,48,0.86);border:1.5px solid rgba(255,255,255,0.12);font-size:12px;font-weight:700}' +
      '.sig-score-pill.chooser{border-color:#facc15;background:rgba(250,204,21,0.14);box-shadow:0 0 16px rgba(250,204,21,0.2)}' +
      '.sig-score-pill.buzzed{border-color:#38bdf8;background:rgba(56,189,248,0.2);box-shadow:0 0 18px rgba(56,189,248,0.32)}' +
      '.sig-score-pill.me{box-shadow:inset 0 0 0 1px rgba(255,255,255,0.3)}' +
      '.sig-score-val{font-family:var(--mono);font-size:13px;font-weight:800;color:#fde047}' +
      '.sig-score-val.neg{color:#fb7185}' +
      '.sig-board-wrap{overflow-x:auto;border-radius:18px;padding:10px;' +
      'background:linear-gradient(180deg,#081748 0%,#050d2e 100%);' +
      'border:2px solid rgba(250,204,21,0.55);box-shadow:0 18px 42px rgba(0,0,0,0.52),inset 0 0 36px rgba(37,99,235,0.28)}' +
      '.sig-board{display:flex;flex-direction:column;gap:8px;min-width:560px}' +
      '.sig-row{display:grid;gap:8px;align-items:stretch}' +
      '.sig-theme{display:flex;align-items:center;padding:10px 13px;border-radius:12px;' +
      'background:linear-gradient(135deg,#132c75 0%,#0c1d52 100%);border:1.5px solid rgba(96,165,250,0.45);' +
      'font-family:var(--display);font-size:clamp(11px,1.25vw,13px);font-weight:700;color:#eef6ff;line-height:1.25;' +
      'text-shadow:0 2px 8px rgba(0,0,0,0.55)}' +
      '.sig-cell{min-height:58px;border-radius:12px;border:2px solid rgba(250,204,21,0.62);' +
      'background:linear-gradient(165deg,#1d4ed8 0%,#1e3a8a 58%,#172554 100%);' +
      'font-family:var(--display);font-size:clamp(15px,2vw,22px);font-weight:800;color:#fde047;' +
      'text-shadow:0 2px 10px rgba(0,0,0,0.65);cursor:pointer;display:grid;place-items:center;' +
      'transition:transform 0.13s,box-shadow 0.16s,border-color 0.16s,filter 0.14s}' +
      '.sig-cell:hover:not(:disabled){transform:translateY(-2px) scale(1.03);border-color:#fef08a;filter:brightness(1.14);' +
      'box-shadow:0 0 22px rgba(250,204,21,0.45),0 8px 18px rgba(0,0,0,0.45)}' +
      '.sig-cell:disabled:not(.used){cursor:default;opacity:0.88}' +
      '.sig-cell.used{background:rgba(7,15,42,0.48);border-color:rgba(255,255,255,0.07);color:transparent;cursor:default;pointer-events:none;opacity:0.3}' +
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
      '.sig-q-stage{padding:clamp(20px,3vw,32px);border-radius:20px;text-align:center;' +
      'background:linear-gradient(160deg,#0f2768 0%,#08143b 65%,#060d28 100%);' +
      'border:2px solid rgba(250,204,21,0.58);box-shadow:0 16px 40px rgba(0,0,0,0.48),inset 0 0 42px rgba(37,99,235,0.22);' +
      'display:flex;flex-direction:column;align-items:center;gap:16px}' +
      '.sig-q-text{margin:0;font-family:var(--display);font-size:clamp(17px,2.5vw,26px);font-weight:700;line-height:1.4;color:#fff;max-width:780px}' +
      '.sig-price-pill{display:inline-flex;align-items:center;gap:6px;padding:6px 14px;border-radius:999px;' +
      'background:linear-gradient(135deg,#fde047,#f59e0b);color:#1f1202;font-family:var(--display);font-size:13px;font-weight:800;' +
      'box-shadow:0 0 20px rgba(250,204,21,0.4)}' +
      '.sig-progress{width:100%;height:7px;border-radius:999px;background:rgba(255,255,255,0.1);overflow:hidden}' +
      '.sig-progress-fill{height:100%;border-radius:999px;background:linear-gradient(90deg,#38bdf8,#facc15);transition:width 0.45s linear}' +
      '.sig-media-box{width:100%;max-width:640px;display:flex;flex-direction:column;align-items:center;gap:10px}' +
      '.sig-media-img{max-width:100%;max-height:360px;border-radius:14px;border:2px solid rgba(255,255,255,0.2);object-fit:contain;background:#030712;box-shadow:0 12px 30px rgba(0,0,0,0.5)}' +
      '.sig-media-video{width:100%;max-height:360px;border-radius:14px;border:2px solid rgba(255,255,255,0.2);background:#000}' +
      '.sig-media-audio{width:100%;max-width:480px}' +
      '.sig-vol-bar{display:flex;align-items:center;gap:10px;padding:7px 13px;border-radius:12px;background:rgba(4,9,24,0.76);border:1px solid rgba(255,255,255,0.14);font-size:12px;font-weight:700}' +
      '.sig-vol-bar input[type=range]{width:120px;accent-color:#facc15;cursor:pointer}' +
      '.sig-buzz-btn{width:min(440px,100%);padding:20px 26px;border-radius:18px;border:3px solid #fef08a;cursor:pointer;' +
      'background:linear-gradient(135deg,#ef4444 0%,#dc2626 52%,#f59e0b 100%);color:#fff;' +
      'font-family:var(--display);font-size:clamp(16px,2.3vw,22px);font-weight:800;letter-spacing:0.02em;' +
      'box-shadow:0 0 34px rgba(239,68,68,0.55),0 10px 26px rgba(0,0,0,0.5);' +
      'animation:sigBuzzGlow 1.2s ease-in-out infinite alternate;transition:transform 0.08s,filter 0.12s}' +
      '.sig-buzz-btn:hover:not(:disabled){transform:scale(1.03);filter:brightness(1.1)}' +
      '.sig-buzz-btn:active:not(:disabled){transform:scale(0.97)}' +
      '.sig-buzz-btn:disabled{opacity:0.45;cursor:not-allowed;animation:none}' +
      '@keyframes sigBuzzGlow{from{box-shadow:0 0 22px rgba(239,68,68,0.48),0 10px 24px rgba(0,0,0,0.45)}to{box-shadow:0 0 44px rgba(250,204,21,0.75),0 12px 30px rgba(0,0,0,0.5)}}' +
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
      '@media(max-width:680px){.sig-podium{grid-template-columns:1fr}.sig-board{min-width:460px}}';
    document.head.appendChild(st);
  }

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

  var PACK_FILTERS = [
    { id: 'all', label: 'Все' },
    { id: 'games', label: 'Игры' },
    { id: 'cinema', label: 'Кино/Аниме' },
    { id: 'music', label: 'Музыка' },
    { id: 'memes', label: 'Мемы/IT' },
    { id: 'siq', label: 'Загруженные .siq' },
  ];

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
      var src = pk.source || (pk.builtin ? 'builtin' : 'siq');
      var tagCls = src === 'music' ? 'sig-pack-tag music' : (pk.builtin ? 'sig-pack-tag' : 'sig-pack-tag siq');
      var tagTxt = src === 'music' ? '🎵 Аудио-пак' : (pk.builtin ? 'Встроенный' : '.SIQ пак');
      var pills = (pk.tags && pk.tags.length)
        ? '<div class="sig-pack-pills">' + pk.tags.slice(0, 3).map(function (tg) {
            return '<span class="sig-pack-pill">#' + API.esc(tg) + '</span>';
          }).join('') + '</div>'
        : '';
      return '<button type="button" class="sig-pack-card' + active + '" data-sig-pack="' + API.esc(pk.id) + '"' + (isHost ? '' : ' disabled') + '>' +
        '<div class="p-between" style="gap:6px">' +
          '<span class="' + tagCls + '">' + tagTxt + '</span>' +
          (selectedPackId === pk.id ? '<span style="color:#fde047;font-size:12px;font-weight:800">✓ Выбран</span>' : '') +
        '</div>' +
        '<div class="sig-pack-title">' + API.esc(pk.title) + '</div>' +
        '<div class="sig-pack-meta">' +
          '<span>' + pk.rounds + ' раунд.</span>' +
          '<span>·</span>' +
          '<span>' + pk.questionCount + ' вопр.</span>' +
          (pk.author ? '<span>· ' + API.esc(pk.author) + '</span>' : '') +
        '</div>' +
        pills +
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
    return '<span class="' + cls + '" data-countdown-ms="' + endsAtMs + '">⏱ ' + API.fmtTimer(sec) + '</span>';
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
        var cls = 'sig-score-pill' + (isBuzzed ? ' buzzed' : isChooser ? ' chooser' : '') + (isMe ? ' me' : '');
        var valCls = 'sig-score-val' + (p.score < 0 ? ' neg' : '');
        var deltaHtml = p.delta
          ? '<span style="font-family:var(--mono);font-size:11px;color:' + (p.delta > 0 ? '#34d399' : '#fb7185') + '">' +
              (p.delta > 0 ? '+' : '') + p.delta +
            '</span>'
          : '';
        return '<div class="' + cls + '">' +
          '<span class="pr-av" style="width:22px;height:22px;font-size:12px;background:' + API.esc(p.color) + '">' + API.esc(p.avatar) + '</span>' +
          '<span>' + (isBuzzed ? '🎤 ' : isChooser ? '🎯 ' : '') + API.esc(p.name) + '</span>' +
          '<span class="' + valCls + '">' + p.score + '</span>' +
          deltaHtml +
        '</div>';
      }).join('') +
    '</div>';
  }

  function mediaBlockHtml(q, shouldAutoplay) {
    if (!q || !q.mediaUrl || !q.mediaType || q.mediaType === 'none') return '';
    var url = API.esc(q.mediaUrl);
    var volPct = Math.round(savedVol * 100);
    if (q.mediaType === 'image') {
      return '<div class="sig-media-box"><img class="sig-media-img" src="' + url + '" alt="Медиа вопроса"></div>';
    }
    var autoAttr = shouldAutoplay ? ' autoplay' : '';
    var volControl =
      '<div class="sig-vol-bar">' +
        '<span>🔊 Громкость</span>' +
        '<input type="range" id="sigVolRange" min="0" max="100" value="' + volPct + '">' +
        '<span id="sigVolLabel" style="font-family:var(--mono);min-width:34px;text-align:right">' + volPct + '%</span>' +
        '<button type="button" class="p-btn p-btn-gold p-btn-sm hidden" id="sigMediaPlayBtn">▶️ Включить</button>' +
      '</div>';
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
    var mediaEl = root.querySelector('#sigMediaEl');
    var volRange = root.querySelector('#sigVolRange');
    var volLabel = root.querySelector('#sigVolLabel');
    var playBtn = root.querySelector('#sigMediaPlayBtn');
    if (!mediaEl) return;

    mediaEl.volume = savedVol;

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
        var pr = mediaEl.play();
        if (pr && pr.then) {
          pr.then(function () { playBtn.classList.add('hidden'); }).catch(function () {});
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
            if (playBtn) playBtn.classList.remove('hidden');
          });
        }
      } catch (err) {
        if (playBtn) playBtn.classList.remove('hidden');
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
    uploadStatusText = '⏳ Загружаем и разбираем «' + file.name + '»...';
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
        API.toast('🔗 Пак «' + (pack.title || 'SIGame') + '» загружен по ссылке!');
        return API.act('select_pack', { packId: pack.id });
      })
      .catch(function (err) {
        importingUrl = false;
        API.sfx.buzz();
        API.toast((err && err.message) || 'Не удалось загрузить .siq по ссылке.');
        if (btn && btn.isConnected) {
          btn.disabled = false;
          btn.textContent = '🔗 Импортировать';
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
        API.toast('🎵 Пак «' + (pack.title || 'Музыкальный SIGame') + '» готов (' + (pack.questionCount || 25) + ' треков)!');
        return API.act('select_pack', { packId: pack.id });
      })
      .catch(function (err) {
        generatingMusicPack = false;
        API.sfx.buzz();
        API.toast((err && err.message) || 'Не удалось сгенерировать музыкальный пак.');
        if (btn && btn.isConnected) {
          btn.disabled = false;
          btn.textContent = '✨ Сгенерировать пак (25 треков)';
        }
      });
  }

  function triggerBuzz() {
    var snap = API.getSnap();
    if (!snap || snap.gameId !== 'sigame' || !snap.game) return;
    var g = snap.game;
    if (g.phase !== 'question' || !g.canBuzz || buzzInFlight) return;
    buzzInFlight = true;
    API.sfx.pop();
    API.act('buzz', {}).then(function () {
      buzzInFlight = false;
    }, function () {
      buzzInFlight = false;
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

  function renderLobby(root, snap, g, isHost) {
    var packs = g.availablePacks || [];
    var cfg = g.config || {};
    var selectedId = cfg.packId || g.packId;
    lastLobbyPacksSig = selectedId + '|' + packs.map(function (x) { return x.id + ':' + x.questionCount; }).join(',');

    var filteredCount = packs.filter(function (pk) {
      return packMatchesFilter(pk, packFilter, packSearch);
    }).length;
    var countText = filteredCount === packs.length ? String(packs.length) : (filteredCount + ' из ' + packs.length);

    root.innerHTML =
      API.inviteBarHtml() +
      '<div class="p-card p-card-glow" style="display:flex;flex-direction:column;gap:16px">' +
        '<div>' +
          '<h1 class="p-h1">🎯 Своя Игра · Табло и Баззер</h1>' +
          '<p class="p-sub">10 встроенных паков (250+ вопросов), авто-генератор музыкальных паков с живыми 30с треками и загрузка любых настоящих .siq-паков файлом или по ссылке!</p>' +
        '</div>' +

        '<div>' +
          '<span class="p-label">📦 Выбор пака вопросов (<span id="sigPackCount">' + countText + '</span>)</span>' +
          '<div class="sig-toolbar">' +
            '<div class="sig-search-row">' +
              '<div class="sig-search-box">' +
                '<span class="sig-search-ico">🔍</span>' +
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

        (isHost
          ? '<div style="display:flex;flex-direction:column;gap:10px">' +
              '<div class="sig-dropzone' + (uploadingSiq ? ' uploading' : '') + '" id="sigDropZone">' +
                '<input type="file" id="sigSiqInput" accept=".siq,.zip">' +
                '<div style="font-size:26px">📂</div>' +
                '<div style="font-family:var(--display);font-size:13px;font-weight:700;color:#fef08a" id="sigUploadStatus">' +
                  API.esc(uploadStatusText || 'Перетащи сюда свой .siq пак или нажми для выбора файла') +
                '</div>' +
                '<div style="font-size:11px;color:#9eb2cf">Поддерживаются SIGame .siq / .zip до 30 МБ (текст, картинки, MP3, MP4)</div>' +
              '</div>' +

              '<div class="sig-url-bar">' +
                '<span class="p-label" style="margin:0;color:#bae6fd">🔗 Загрузить .siq по ссылке (URL)</span>' +
                '<form class="sig-url-form" id="sigUrlForm">' +
                  '<input class="p-input" id="sigUrlInput" type="url" maxlength="512" placeholder="https://example.com/pack.siq — прямая ссылка на .siq архив" value="' + API.esc(siqUrlDraft) + '" autocomplete="off">' +
                  '<button type="submit" class="p-btn p-btn-primary" id="sigImportUrlBtn"' + (importingUrl ? ' disabled' : '') + '>' +
                    (importingUrl ? '<span class="sig-spin"></span>Скачиваем...' : '🔗 Импортировать') +
                  '</button>' +
                '</form>' +
              '</div>' +

              '<div class="sig-music-gen">' +
                '<div class="p-between" style="gap:8px;flex-wrap:wrap">' +
                  '<div>' +
                    '<div style="font-family:var(--display);font-size:14px;font-weight:800;color:#fff">🎵 Сгенерировать музыкальный SIGame-пак (25 живых треков)</div>' +
                    '<div style="font-size:11px;color:#e9d5ff;margin-top:2px">5 тем × 5 вопросов (100–500) с настоящими 30-секундными аудио-превью iTunes!</div>' +
                  '</div>' +
                  '<span class="sig-pack-tag music">LIVE AUDIO</span>' +
                '</div>' +
                '<form class="sig-music-form" id="sigMusicGenForm">' +
                  '<input class="p-input" id="sigMusicQueryInput" maxlength="80" placeholder="Пусто = Микс 5 жанров, или впиши артиста: Король и Шут / Аниме / Рок" value="' + API.esc(musicQueryDraft) + '" autocomplete="off">' +
                  '<button type="submit" class="p-btn p-btn-gold" id="sigGenMusicBtn"' + (generatingMusicPack ? ' disabled' : '') + '>' +
                    (generatingMusicPack ? '<span class="sig-spin"></span>Подбираем 25 треков...' : '✨ Сгенерировать пак (25 треков)') +
                  '</button>' +
                '</form>' +
              '</div>' +
            '</div>'
          : '<div class="p-badge" style="justify-content:center;padding:9px 12px">📂 Хост комнаты может выбрать любой из 10 паков, сгенерировать музыкальный пак или загрузить .siq</div>') +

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

        '<div class="p-between" style="padding-top:8px;border-top:1px solid var(--line)">' +
          '<span class="p-sub" style="margin:0" id="sigLobbyFooterMeta">Игроков: <b>' + snap.players.length + '</b> · Пак: <b style="color:#fde047">' + API.esc(g.packTitle || '—') + '</b></span>' +
          (isHost
            ? '<button type="button" class="p-btn p-btn-gold p-btn-lg" id="sigStartBtn">🎯 Начать Свою Игру!</button>'
            : '<span class="p-badge">👑 Ждём старт от хоста</span>') +
        '</div>' +
      '</div>';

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
          API.sfx.pop();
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
              '<span class="sig-live-badge"><span class="sig-live-dot"></span>● В ЭФИРЕ · СВОЯ ИГРА</span>' +
              '<span class="p-badge" style="border-color:#facc15;color:#fef08a">Раунд ' + g.roundNumber + ' / ' + g.totalRounds + '</span>' +
              '<span class="p-badge">Осталось: ' + g.remainingQuestions + '</span>' +
            '</div>' +
            '<div class="p-row" style="gap:8px;flex-wrap:wrap">' +
              '<span class="p-badge" style="border-color:#38bdf8;color:#bae6fd">🎯 Выбирает: <b>' + API.esc(chooserLabel) + '</b></span>' +
              (isHost ? '<button type="button" class="p-btn p-btn-ghost p-btn-sm" id="sigLobbyBtn">В лобби</button>' : '') +
            '</div>' +
          '</div>' +
          '<div style="display:flex;flex-direction:column;gap:2px">' +
            '<h2 class="sig-studio-title">' + API.esc(g.roundName || g.packTitle || 'Табло Своей Игры') + '</h2>' +
            (g.packTitle && g.roundName && g.packTitle !== g.roundName
              ? '<div style="font-size:12px;color:#93c5fd;font-weight:700">' + API.esc(g.packTitle) + '</div>'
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
          ? '<div style="text-align:center;font-size:12px;color:#fde047;font-weight:700">✨ Твоя очередь! Выбери любой золотой номинал на табло.</div>'
          : '<div style="text-align:center;font-size:12px;color:#9eb2cf">Ждём, пока ' + API.esc(chooserLabel) + ' откроет следующий вопрос...</div>') +
      '</div>';

    if (canPick) {
      root.querySelectorAll('[data-sig-t]').forEach(function (btn) {
        btn.addEventListener('click', function () {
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
            (q ? '<span class="sig-price-pill">🐱 ' + q.effectivePrice + '</span>' : '') +
          '</div>' +
          '<div class="p-row">' +
            timerHtml(g.phaseEndsAtMs) +
            (isHost ? '<button type="button" class="p-btn p-btn-ghost p-btn-sm" id="sigSkipBtn">⏭️ Пропустить</button>' : '') +
          '</div>' +
        '</div>' +
        '<div class="sig-progress"><div class="sig-progress-fill" id="sigTimeBar" style="width:' + computeProgressPct(g) + '%"></div></div>' +
        '<div class="sig-special-card cat">' +
          '<div style="font-size:52px;line-height:1">🐱🎒</div>' +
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
            : '<span class="p-badge" style="padding:8px 14px;font-size:13px">⏳ ' + API.esc(chooserLabel) + ' решает, кому отдать Кота...</span>') +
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
            (isHost ? '<button type="button" class="p-btn p-btn-ghost p-btn-sm" id="sigSkipBtn">⏭️ Пропустить</button>' : '') +
          '</div>' +
        '</div>' +
        '<div class="sig-progress"><div class="sig-progress-fill" id="sigTimeBar" style="width:' + computeProgressPct(g) + '%"></div></div>' +
        '<div class="sig-special-card stake">' +
          '<div style="font-size:52px;line-height:1">💰🔥</div>' +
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
                  '<button type="button" class="p-btn p-btn-red p-btn-sm" data-sig-quick="' + range.max + '">🔥 Ва-банк (' + range.max + ')</button>' +
                '</div>' +
                '<button type="button" class="p-btn p-btn-gold p-btn-lg" id="sigPlaceStakeBtn">💰 Сделать ставку!</button>' +
              '</div>'
            : '<span class="p-badge" style="padding:8px 14px;font-size:13px">⏳ ' + API.esc(chooserLabel) + ' выбирает размер ставки...</span>') +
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
    var typeTag = q.type === 'cat' ? '🐱 Кот в мешке' : q.type === 'stake' ? '💰 Ставка' : '';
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
          '<button type="button" class="sig-buzz-btn" id="sigBuzzBtn">⚡ ОТВЕТИТЬ (ПРОБЕЛ)</button>' +
          '<div style="font-size:12px;color:#9eb2cf">Жми кнопку или клавишу <b>Пробел</b> быстрее всех!</div>';
      } else if (alreadyTried) {
        actionBlock = '<span class="p-badge" style="border-color:#fb7185;color:#fecdd3;padding:8px 14px;font-size:13px">❌ Ты уже пробовал ответить на этот вопрос — ждём остальных</span>';
      } else {
        actionBlock = '<span class="p-badge" style="padding:8px 14px">⏳ Ожидание ответа...</span>';
      }
    } else if (g.canAnswer) {
      actionBlock =
        '<div class="sig-ans-box">' +
          '<div style="font-family:var(--display);font-size:14px;font-weight:700;color:#bae6fd">🎤 Твой ход! Вводи ответ:</div>' +
          '<form class="sig-ans-form" id="sigAnswerForm">' +
            '<input class="p-input" id="sigAnswerInput" placeholder="Напиши ответ и жми Enter..." maxlength="160" autocomplete="off">' +
            '<button type="submit" class="p-btn p-btn-gold p-btn-lg">Отправить ответ →</button>' +
          '</form>' +
        '</div>';
    } else {
      actionBlock =
        '<div class="p-badge" style="border-color:#38bdf8;color:#bae6fd;padding:10px 18px;font-size:15px">' +
          '🎤 Отвечает <b>' + API.esc(buzzedLabel) + '</b>...' +
        '</div>';
    }

    var wrongAttempts = (g.attempts || []).filter(function (a) { return !a.correct; });
    var triedHtml = wrongAttempts.length
      ? '<div class="p-row" style="justify-content:center">' +
          wrongAttempts.map(function (a) {
            return '<span class="p-badge" style="border-color:rgba(251,113,133,0.5);color:#fecdd3">' +
              API.esc(a.avatar + ' ' + a.playerName) + ': «' + API.esc(a.text) + '» ✕' +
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
            '<span class="sig-price-pill">💎 ' + q.effectivePrice + '</span>' +
            (typeTag ? '<span class="p-badge" style="border-color:#facc15;color:#fef08a">' + typeTag + '</span>' : '') +
          '</div>' +
          '<div class="p-row">' +
            timerHtml(g.phaseEndsAtMs) +
            (isHost ? '<button type="button" class="p-btn p-btn-ghost p-btn-sm" id="sigSkipBtn">⏭️ Пропустить</button>' : '') +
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
            '<span style="font-weight:800;color:#bbf7d0">⚖️ Апелляция одобрена! Ответ «' + API.esc(appeal.answerText) + '» засчитан игроку ' + API.esc(appeal.targetPlayerName) + '!</span>' +
          '</div>';
      } else if (appeal.eligible) {
        appealHtml =
          '<div class="sig-appeal-box">' +
            '<div style="font-size:13px;line-height:1.4">' +
              '<b style="color:#fef08a">⚖️ Спорный ответ?</b> Игрок <b>' + API.esc(appeal.targetPlayerName) + '</b> ответил «<b>' + API.esc(appeal.answerText) + '</b>».' +
            '</div>' +
            (appeal.canVote
              ? '<button type="button" class="p-btn p-btn-gold p-btn-sm" id="sigAppealBtn">⚖️ Засчитать спорный ответ (' + votesCount + '/' + needed + ')</button>'
              : '<span class="p-badge" style="border-color:#34d399;color:#bbf7d0">✅ Голос учтён (' + votesCount + '/' + needed + ')</span>') +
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
              '<span style="flex:1;color:#cbd5e1">«' + API.esc(a.text) + '»' + (a.appealed ? ' ⚖️' : '') + '</span>' +
              '<span style="font-family:var(--mono);font-weight:800;color:' + (a.correct ? '#34d399' : '#fb7185') + '">' +
                (a.correct ? '✅ ' : '❌ ') + deltaTxt +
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
      attemptsHtml = '<div class="p-badge" style="align-self:center;padding:7px 14px">⏱️ Никто не ответил на этот вопрос</div>';
    }

    root.innerHTML =
      '<div class="p-card p-card-glow" style="display:flex;flex-direction:column;gap:14px">' +
        scoreStripHtml(snap, g, meId) +
        '<div class="p-between">' +
          '<div class="p-row">' +
            '<span class="p-badge">Раунд ' + g.roundNumber + ' / ' + g.totalRounds + '</span>' +
            (q ? '<span class="p-badge" style="border-color:#60a5fa;color:#dbeafe">' + API.esc(q.themeName) + '</span>' : '') +
            (q ? '<span class="sig-price-pill">💎 ' + q.effectivePrice + '</span>' : '') +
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
          (q && q.comment ? '<div style="padding:11px 14px;border-radius:12px;background:rgba(56,189,248,0.12);border:1px solid rgba(56,189,248,0.38);font-size:13px;color:#e0f2fe;max-width:680px"><b>💡 Комментарий:</b> ' + API.esc(q.comment) + '</div>' : '') +
        '</div>' +
        attemptsHtml +
        appealHtml +
        '<div class="p-between" style="padding-top:6px;border-top:1px solid var(--line)">' +
          '<span class="p-sub" style="margin:0">Автопереход к табло по таймеру</span>' +
          (isHost
            ? '<button type="button" class="p-btn p-btn-gold" id="sigNextBtn">К табло →</button>'
            : '<span class="p-badge">⏳ Ждём переход к табло</span>') +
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
    var medals = ['🥇', '🥈', '🥉'];
    var top3 = board.slice(0, 3);
    var order = top3.length >= 2 ? [top3[1], top3[0], top3[2]].filter(Boolean) : top3;

    root.innerHTML =
      '<div class="p-card p-card-glow" style="display:flex;flex-direction:column;gap:14px">' +
        '<div style="text-align:center">' +
          '<div style="font-size:44px">🎯🏆</div>' +
          '<h1 class="p-h1">Своя Игра завершена!</h1>' +
          (board[0]
            ? '<p class="p-sub">Чемпион игры: <b style="color:#fde047">' + API.esc(board[0].avatar + ' ' + board[0].name) + '</b> (' + board[0].score + ' очков) · Пак «' + API.esc(g.packTitle || '') + '»</p>'
            : '') +
        '</div>' +
        '<div class="sig-podium">' +
          order.map(function (p) {
            var r = Math.min(3, Math.max(1, p.rank || 1));
            return '<div class="sig-pod r' + r + '">' +
              '<div style="font-size:28px">' + (medals[r - 1] || ('#' + p.rank)) + '</div>' +
              '<div style="font-size:34px;margin:4px 0">' + API.esc(p.avatar) + '</div>' +
              '<div style="font-weight:800;font-size:14px">' + API.esc(p.name) + '</div>' +
              '<div style="font-family:var(--mono);font-size:20px;font-weight:800;color:#fde047;margin-top:4px">' + p.score + '</div>' +
              '<div style="font-size:11px;color:#9eb2cf;margin-top:3px">✅ ' + (p.correctCount || 0) + ' · ❌ ' + (p.wrongCount || 0) + '</div>' +
            '</div>';
          }).join('') +
        '</div>' +
        '<div style="display:flex;flex-direction:column;gap:6px">' +
          board.map(function (e) {
            return '<div class="pr-roster-item">' +
              '<span style="width:26px;font-family:var(--mono);font-weight:800;color:#9eb2cf">#' + e.rank + '</span>' +
              '<span class="pr-av" style="background:' + API.esc(e.color) + '">' + API.esc(e.avatar) + '</span>' +
              '<span style="flex:1">' + API.esc(e.name) + '</span>' +
              '<span class="p-badge">✅ ' + (e.correctCount || 0) + ' / ❌ ' + (e.wrongCount || 0) + '</span>' +
              '<b style="font-family:var(--mono);font-size:14px;color:#fde047">' + e.score + '</b>' +
            '</div>';
          }).join('') +
        '</div>' +
        (isHost
          ? '<div class="p-row" style="justify-content:center;padding-top:8px">' +
              '<button type="button" class="p-btn p-btn-gold p-btn-lg" id="sigRematchBtn">🔄 Реванш</button>' +
              '<button type="button" class="p-btn p-btn-ghost p-btn-lg" id="sigLobbyBtn">В лобби</button>' +
            '</div>'
          : '<div style="text-align:center"><span class="p-badge">👑 Ждём решение хоста</span></div>') +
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
      else if (g.phase === 'finished') API.sfx.win();
      buzzInFlight = false;
      lastPhase = g.phase;
    }

    // Keep lobby search / URL / music-pack query inputs focused during SSE updates
    if (g.phase === 'lobby' && document.activeElement) {
      var aeId = document.activeElement.id;
      if (aeId === 'sigPackSearch' || aeId === 'sigUrlInput' || aeId === 'sigMusicQueryInput') {
        var metaEl = root.querySelector('#sigLobbyFooterMeta');
        if (metaEl) {
          metaEl.innerHTML = 'Игроков: <b>' + snap.players.length + '</b> · Пак: <b style="color:#fde047">' + API.esc(g.packTitle || '—') + '</b>';
        }
        var curPacks = g.availablePacks || [];
        var curSel = (g.config && g.config.packId) || g.packId;
        var nextLobbySig = curSel + '|' + curPacks.map(function (x) { return x.id + ':' + x.questionCount; }).join(',');
        if (nextLobbySig !== lastLobbyPacksSig) {
          lastLobbyPacksSig = nextLobbySig;
          refreshPackGrid(root, curPacks, curSel, isHost);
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

  if (!document.getElementById('musExtraCss')) {
    var st = document.createElement('style');
    st.id = 'musExtraCss';
    st.textContent =
      '.mus-preset-grid{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:10px}' +
      '.mus-preset-card{position:relative;display:flex;flex-direction:column;align-items:flex-start;gap:6px;padding:14px;' +
      'border-radius:15px;border:2px solid rgba(255,255,255,0.16);color:#fff;cursor:pointer;text-align:left;' +
      'transition:transform 0.13s,box-shadow 0.16s,border-color 0.16s,filter 0.14s}' +
      '.mus-preset-card:hover:not(:disabled){transform:translateY(-2px);filter:brightness(1.08);box-shadow:0 12px 26px rgba(0,0,0,0.4)}' +
      '.mus-preset-card.active{border-color:#fde047;box-shadow:0 0 0 2px rgba(250,204,21,0.42),0 14px 30px rgba(0,0,0,0.42)}' +
      '.mus-preset-card:disabled{cursor:default;opacity:0.86}' +
      '.mus-preset-card.p0{background:linear-gradient(135deg,#ec4899,#8b5cf6)}' +
      '.mus-preset-card.p1{background:linear-gradient(135deg,#ef4444,#b45309)}' +
      '.mus-preset-card.p2{background:linear-gradient(135deg,#2563eb,#0e7490)}' +
      '.mus-preset-card.p3{background:linear-gradient(135deg,#7c3aed,#db2777)}' +
      '.mus-preset-card.p4{background:linear-gradient(135deg,#f43f5e,#f59e0b)}' +
      '.mus-preset-card.p5{background:linear-gradient(135deg,#10b981,#0284c7)}' +
      '.mus-stage-card{display:flex;flex-direction:column;align-items:center;gap:16px;padding:clamp(16px,2.6vw,26px);' +
      'border-radius:20px;background:radial-gradient(circle at 50% 0%,rgba(168,85,247,0.22),rgba(10,16,38,0.92) 68%);' +
      'border:1.5px solid rgba(168,85,247,0.45)}' +
      '.mus-turntable{position:relative;width:244px;height:244px;display:grid;place-items:center;flex-shrink:0}' +
      '.mus-turntable-glow{position:absolute;inset:-8px;border-radius:50%;pointer-events:none;' +
      'background:radial-gradient(circle,rgba(236,72,153,0.38) 0%,rgba(168,85,247,0.24) 46%,rgba(56,189,248,0.14) 68%,transparent 76%);' +
      'filter:blur(8px);transition:opacity 0.35s ease,transform 0.35s ease}' +
      '.mus-turntable-glow.idle{opacity:0.35;transform:scale(0.92)}' +
      '.mus-vinyl-disc{position:relative;z-index:1;width:222px;height:222px;border-radius:50%;display:grid;place-items:center;' +
      'background:repeating-radial-gradient(circle at 50% 50%,#111827 0px,#111827 2px,#050814 3px,#0a1020 5px);' +
      'border:2.5px solid rgba(244,114,182,0.62);' +
      'box-shadow:0 18px 42px rgba(0,0,0,0.68),0 0 28px rgba(168,85,247,0.34),inset 0 0 24px rgba(56,189,248,0.2);' +
      'animation:musSpin 6.5s linear infinite;will-change:transform}' +
      '.mus-vinyl-disc::before{content:"";position:absolute;inset:2px;border-radius:50%;pointer-events:none;' +
      'background:conic-gradient(from 25deg,rgba(255,255,255,0.16) 0deg,transparent 42deg,transparent 145deg,rgba(56,189,248,0.14) 185deg,transparent 230deg,rgba(236,72,153,0.14) 315deg,rgba(255,255,255,0.16) 360deg)}' +
      '.mus-vinyl-disc.paused{animation-play-state:paused}' +
      '.mus-vinyl-label{position:relative;z-index:2;width:124px;height:124px;border-radius:50%;overflow:hidden;' +
      'border:3px solid rgba(250,204,21,0.74);box-shadow:0 0 0 4px rgba(4,9,24,0.92),0 0 22px rgba(236,72,153,0.44);background:#0c142a}' +
      '.mus-vinyl-spindle{position:absolute;top:50%;left:50%;width:14px;height:14px;margin:-7px 0 0 -7px;border-radius:50%;' +
      'background:radial-gradient(circle at 35% 35%,#f8fafc,#94a3b8 56%,#1e293b 100%);border:2px solid #020617;z-index:5;' +
      'box-shadow:0 0 8px rgba(0,0,0,0.85);pointer-events:none}' +
      '.mus-tonearm{position:absolute;top:14px;right:8px;width:54px;height:126px;z-index:4;pointer-events:none;' +
      'transform-origin:38px 16px;transform:rotate(-8deg);transition:transform 0.55s cubic-bezier(0.22,1,0.36,1)}' +
      '.mus-tonearm.engaged{transform:rotate(19deg)}' +
      '.mus-tonearm-pivot{position:absolute;top:4px;right:4px;width:24px;height:24px;border-radius:50%;' +
      'background:radial-gradient(circle at 35% 35%,#e2e8f0,#64748b 62%,#0f172a 100%);border:2px solid rgba(250,204,21,0.65);box-shadow:0 4px 12px rgba(0,0,0,0.6)}' +
      '.mus-tonearm-rod{position:absolute;top:20px;right:14px;width:4px;height:90px;border-radius:999px;' +
      'background:linear-gradient(180deg,#e2e8f0,#94a3b8,#cbd5e1);transform:rotate(12deg);transform-origin:top center;box-shadow:0 2px 6px rgba(0,0,0,0.5)}' +
      '.mus-tonearm-head{position:absolute;bottom:6px;left:6px;width:14px;height:22px;border-radius:4px;' +
      'background:linear-gradient(135deg,#f43f5e,#f59e0b);border:1px solid rgba(255,255,255,0.45);transform:rotate(24deg);box-shadow:0 0 12px rgba(244,63,94,0.65)}' +
      '.mus-cover-img{width:100%;height:100%;object-fit:cover;display:block;transition:filter 0.65s ease,transform 0.65s ease}' +
      '.mus-cover-img.blurred{filter:blur(16px);transform:scale(1.18)}' +
      '.mus-cover-img.unblurred{filter:blur(0px);transform:scale(1);animation:musUnblur 0.65s ease both}' +
      '@keyframes musUnblur{from{filter:blur(16px);transform:scale(1.18)}to{filter:blur(0px);transform:scale(1)}}' +
      '.mus-vinyl-fallback{width:100%;height:100%;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:4px;' +
      'background:radial-gradient(circle,#3b0764 10%,#1e1b4b 54%,#020617 100%);color:#e2ecff;font-size:40px}' +
      '@keyframes musSpin{from{transform:rotate(0deg)}to{transform:rotate(360deg)}}' +
      '.mus-cover-badge{position:absolute;inset:0;display:grid;place-items:center;font-family:var(--display);font-size:34px;font-weight:800;' +
      'color:rgba(255,255,255,0.92);text-shadow:0 4px 18px rgba(0,0,0,0.85);pointer-events:none;z-index:3}' +
      '.mus-eq{display:flex;align-items:flex-end;justify-content:center;gap:5px;height:58px;padding:9px 15px;border-radius:14px;' +
      'background:rgba(4,9,24,0.8);border:1px solid rgba(168,85,247,0.36);box-shadow:inset 0 0 22px rgba(0,0,0,0.58),0 0 20px rgba(236,72,153,0.16)}' +
      '.mus-eq-bar{position:relative;width:8px;height:14px;border-radius:4px 4px 2px 2px;overflow:hidden;will-change:height}' +
      '.mus-eq-bar::after{content:"";position:absolute;inset:0;background:repeating-linear-gradient(to top,transparent 0 4px,rgba(4,9,24,0.72) 4px 6px);pointer-events:none}' +
      '.mus-eq-bar.v0{animation:musVuA 0.62s ease-in-out infinite alternate}' +
      '.mus-eq-bar.v1{animation:musVuB 0.74s ease-in-out infinite alternate}' +
      '.mus-eq-bar.v2{animation:musVuC 0.56s ease-in-out infinite alternate}' +
      '.mus-eq.paused .mus-eq-bar{animation-play-state:paused;height:7px !important;opacity:0.35;box-shadow:none !important}' +
      '@keyframes musVuA{0%{height:8px}35%{height:36px}68%{height:18px}100%{height:44px}}' +
      '@keyframes musVuB{0%{height:12px}40%{height:42px}72%{height:14px}100%{height:34px}}' +
      '@keyframes musVuC{0%{height:9px}30%{height:26px}65%{height:43px}100%{height:16px}}' +
      '.mus-player-bar{width:100%;max-width:560px;display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap;' +
      'padding:10px 14px;border-radius:14px;background:rgba(5,10,24,0.82);border:1px solid rgba(255,255,255,0.14)}' +
      '.mus-vol-wrap{display:flex;align-items:center;gap:8px;font-size:12px;font-weight:700}' +
      '.mus-vol-wrap input[type=range]{width:115px;accent-color:#ec4899;cursor:pointer}' +
      '.mus-progress{width:100%;height:7px;border-radius:999px;background:rgba(255,255,255,0.09);overflow:hidden}' +
      '.mus-progress-fill{height:100%;border-radius:999px;background:linear-gradient(90deg,#ec4899,#a855f7,#38bdf8);transition:width 0.45s linear}' +
      '.mus-final-badge{display:inline-flex;align-items:center;gap:5px;padding:4px 11px;border-radius:999px;' +
      'background:linear-gradient(135deg,#fde047,#f97316);color:#1f1202;font-family:var(--mono);font-size:11px;font-weight:800;' +
      'box-shadow:0 0 18px rgba(250,204,21,0.55);animation:pPulse 0.6s infinite alternate}' +
      '.mus-type-form{display:flex;gap:8px;width:100%;max-width:560px;flex-wrap:wrap}' +
      '.mus-type-form input{flex:1;min-width:210px;font-size:15px;padding:12px 14px}' +
      '.mus-reveal-hero{display:flex;align-items:center;gap:18px;flex-wrap:wrap;justify-content:center;width:100%}' +
      '.mus-reveal-meta{display:flex;flex-direction:column;gap:6px;max-width:460px;text-align:left}' +
      '.mus-shape{width:30px;height:30px;border-radius:9px;background:rgba(0,0,0,0.28);display:grid;place-items:center;font-size:15px;flex-shrink:0}' +
      '.mus-count-pill{padding:3px 9px;border-radius:999px;background:rgba(0,0,0,0.34);font-family:var(--mono);font-size:12px;font-weight:800;flex-shrink:0}' +
      '.mus-streak{display:inline-flex;align-items:center;gap:4px;padding:2px 8px;border-radius:999px;background:rgba(251,146,60,0.22);border:1px solid #fb923c;color:#fed7aa;font-family:var(--mono);font-size:11px;font-weight:800}' +
      '.mus-podium{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:10px;align-items:end;margin:14px 0}' +
      '.mus-pod{border-radius:16px;padding:14px 10px;text-align:center;border:1.5px solid var(--line);background:rgba(255,255,255,0.05)}' +
      '.mus-pod.r1{border-color:#facc15;background:linear-gradient(180deg,rgba(250,204,21,0.24),rgba(15,23,42,0.92));padding-top:24px}' +
      '.mus-pod.r2{border-color:#cbd5e1;background:linear-gradient(180deg,rgba(203,213,225,0.16),rgba(15,23,42,0.92))}' +
      '.mus-pod.r3{border-color:#fb923c;background:linear-gradient(180deg,rgba(251,146,60,0.16),rgba(15,23,42,0.92))}' +
      '@media(max-width:720px){.mus-preset-grid{grid-template-columns:repeat(2,minmax(0,1fr))}.mus-podium{grid-template-columns:1fr}.mus-reveal-meta{text-align:center;align-items:center}}' +
      '@media(max-width:460px){.mus-preset-grid{grid-template-columns:1fr}}';
    document.head.appendChild(st);
  }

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
        audioEl.addEventListener('pause', function () {
          isPlayingAudio = false;
          updateAudioUi(root);
        });
        audioEl.addEventListener('ended', function () {
          isPlayingAudio = false;
          updateAudioUi(root);
        });
      }
      stage = root.querySelector('#musStage');
    }
    return { stage: stage, audioEl: audioEl };
  }

  function stopAllPlayback(root) {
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
  }

  function syncTrackPlayback(root, g) {
    var preview = (g.currentTrack && g.currentTrack.previewUrl) || g.previewUrl || (g.reveal && g.reveal.track && g.reveal.track.previewUrl) || '';
    if ((g.phase !== 'playing' && g.phase !== 'reveal') || !preview) {
      if (activeTrackKey) stopAllPlayback(root);
      return;
    }

    var key = g.roundIndex + ':' + preview;
    if (key === activeTrackKey) return;

    activeTrackKey = key;
    activePreviewUrl = preview;
    autoplayBlocked = false;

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
    if (!audioEl.paused && !forcePlay) {
      audioEl.pause();
      isPlayingAudio = false;
      updateAudioUi(root);
      return;
    }
    if (audioEl.ended) audioEl.currentTime = 0;
    var pr = audioEl.play();
    if (pr && pr.then) {
      pr.then(function () {
        autoplayBlocked = false;
        isPlayingAudio = true;
        updateAudioUi(root);
      }).catch(function () {
        API.toast('Браузер заблокировал автозвук — нажми ещё раз!');
      });
    }
  }

  function updateAudioUi(root) {
    if (!root) return;
    var shouldSpin = isPlayingAudio && !isRevealPhase;
    var eq = root.querySelector('#musEq');
    if (eq) eq.classList.toggle('paused', !isPlayingAudio);
    var unmuteBtn = root.querySelector('#musUnmuteBtn');
    if (unmuteBtn) unmuteBtn.classList.toggle('hidden', !autoplayBlocked);
    var toggleBtn = root.querySelector('#musTogglePlayBtn');
    if (toggleBtn) toggleBtn.textContent = isPlayingAudio ? '⏸ Пауза' : '▶️ Играть';
    var disc = root.querySelector('#musVinylDisc');
    if (disc) disc.classList.toggle('paused', !shouldSpin);
    var arm = root.querySelector('#musTonearm');
    if (arm) arm.classList.toggle('engaged', shouldSpin);
    var glow = root.querySelector('#musTurntableGlow');
    if (glow) glow.classList.toggle('idle', !shouldSpin);
  }

  function eqBarsHtml() {
    var bars = [
      { dur: 0.44, grad: 'linear-gradient(180deg,#67e8f9,#06b6d4,#0284c7)', glow: 'rgba(34,211,238,0.55)' },
      { dur: 0.62, grad: 'linear-gradient(180deg,#38bdf8,#3b82f6,#1d4ed8)', glow: 'rgba(56,189,248,0.55)' },
      { dur: 0.50, grad: 'linear-gradient(180deg,#818cf8,#6366f1,#4338ca)', glow: 'rgba(129,140,248,0.55)' },
      { dur: 0.72, grad: 'linear-gradient(180deg,#c084fc,#a855f7,#7e22ce)', glow: 'rgba(192,132,252,0.55)' },
      { dur: 0.48, grad: 'linear-gradient(180deg,#e879f9,#d946ef,#a21caf)', glow: 'rgba(232,121,249,0.55)' },
      { dur: 0.66, grad: 'linear-gradient(180deg,#f472b6,#ec4899,#be185d)', glow: 'rgba(244,114,182,0.6)' },
      { dur: 0.54, grad: 'linear-gradient(180deg,#fb7185,#f43f5e,#be123c)', glow: 'rgba(251,113,133,0.6)' },
      { dur: 0.78, grad: 'linear-gradient(180deg,#fde047,#f97316,#ea580c)', glow: 'rgba(250,204,21,0.6)' },
      { dur: 0.46, grad: 'linear-gradient(180deg,#fde047,#f59e0b,#d97706)', glow: 'rgba(250,204,21,0.6)' },
      { dur: 0.64, grad: 'linear-gradient(180deg,#fb7185,#ec4899,#be185d)', glow: 'rgba(244,114,182,0.6)' },
      { dur: 0.52, grad: 'linear-gradient(180deg,#e879f9,#c026d3,#86198f)', glow: 'rgba(232,121,249,0.55)' },
      { dur: 0.70, grad: 'linear-gradient(180deg,#c084fc,#9333ea,#6b21a8)', glow: 'rgba(192,132,252,0.55)' },
      { dur: 0.56, grad: 'linear-gradient(180deg,#818cf8,#4f46e5,#3730a3)', glow: 'rgba(129,140,248,0.55)' },
      { dur: 0.68, grad: 'linear-gradient(180deg,#38bdf8,#0284c7,#0369a1)', glow: 'rgba(56,189,248,0.55)' },
      { dur: 0.49, grad: 'linear-gradient(180deg,#34d399,#10b981,#047857)', glow: 'rgba(52,211,153,0.55)' },
      { dur: 0.60, grad: 'linear-gradient(180deg,#67e8f9,#22d3ee,#0891b2)', glow: 'rgba(34,211,238,0.55)' },
    ];
    var html = '<div class="mus-eq' + (isPlayingAudio ? '' : ' paused') + '" id="musEq" aria-hidden="true">';
    for (var i = 0; i < bars.length; i++) {
      var b = bars[i];
      html += '<span class="mus-eq-bar v' + (i % 3) + '" style="background:' + b.grad + ';box-shadow:0 0 10px ' + b.glow + ';animation-duration:' + b.dur + 's;animation-delay:-' + (i * 0.07).toFixed(2) + 's"></span>';
    }
    html += '</div>';
    return html;
  }

  function audioBarHtml() {
    var volPct = Math.round(savedVol * 100);
    return '<div class="mus-player-bar">' +
      '<div class="p-row">' +
        '<button type="button" class="p-btn p-btn-gold p-btn-sm' + (autoplayBlocked ? '' : ' hidden') + '" id="musUnmuteBtn">▶️ Включить звук</button>' +
        '<button type="button" class="p-btn p-btn-ghost p-btn-sm" id="musTogglePlayBtn">' + (isPlayingAudio ? '⏸ Пауза' : '▶️ Играть') + '</button>' +
      '</div>' +
      '<div class="mus-vol-wrap">' +
        '<span>🔊</span>' +
        '<input type="range" id="musVolRange" min="0" max="100" value="' + volPct + '">' +
        '<span id="musVolVal" style="font-family:var(--mono);min-width:36px;text-align:right">' + volPct + '%</span>' +
      '</div>' +
    '</div>';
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
    return '<span class="' + cls + '" data-countdown-ms="' + endsAtMs + '">⏱ ' + API.fmtTimer(sec) + '</span>';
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
        (blurred ? '<div class="mus-cover-badge">🎵</div>' : '')
      : '<div class="mus-vinyl-fallback">' + (blurred ? '💿' : '🎹') + '</div>' +
        (blurred ? '<div class="mus-cover-badge">?</div>' : '');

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
          '<h1 class="p-h1">🎵 Угадай мелодию · 30с Баттл</h1>' +
          '<p class="p-sub">Реальные 30-секундные аудио-превью с обложками из iTunes (и чиптюн-резерв офлайн). Угадывай треки на скорость, копи стрики и забери ×2 в финале!</p>' +
        '</div>' +

        '<div>' +
          '<span class="p-label">🎧 Выбери плейлист-пресет</span>' +
          '<div class="mus-preset-grid">' +
            presets.map(function (pr, idx) {
              var active = !hasCustom && cfg.presetId === pr.id ? ' active' : '';
              return '<button type="button" class="mus-preset-card p' + (idx % 6) + active + '" data-mus-preset="' + API.esc(pr.id) + '"' + (isHost ? '' : ' disabled') + '>' +
                '<span style="font-size:24px;line-height:1">' + API.esc(pr.emoji) + '</span>' +
                '<span style="font-family:var(--display);font-size:12px;font-weight:700;line-height:1.25">' + API.esc(pr.label) + '</span>' +
              '</button>';
            }).join('') +
          '</div>' +
        '</div>' +

        '<div>' +
          '<label class="p-label" for="musCustomQuery">🔎 Свой исполнитель, игра или жанр (необязательно)</label>' +
          '<div class="p-row">' +
            '<input class="p-input" id="musCustomQuery" maxlength="80" placeholder="Или введи любого артиста/жанр: Linkin Park, Цой, Genshin..." value="' + API.esc(queryVal) + '"' + (isHost ? '' : ' disabled') + ' style="flex:1;min-width:220px">' +
            (isHost && hasCustom ? '<button type="button" class="p-btn p-btn-ghost p-btn-sm" id="musClearQueryBtn">✕ Очистить</button>' : '') +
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
            ? '<button type="button" class="p-btn p-btn-primary p-btn-lg" id="musStartBtn"' + (isPreparing ? ' disabled' : '') + '>' +
                (isPreparing ? '⏳ Загружаем треки...' : '🎵 Загрузить треки и начать!') +
              '</button>'
            : '<span class="p-badge">👑 Ждём запуск плейлиста от хоста</span>') +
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
          startBtn.textContent = '⏳ Загружаем 30с треки...';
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
                API.toast('🎹 Запущены встроенные чиптюн-мелодии!');
              } else if (d && d.loadedCount) {
                API.toast('🎵 Загружено треков: ' + d.loadedCount + '! Поехали!');
              }
              if (startBtn && startBtn.isConnected) {
                startBtn.disabled = false;
                startBtn.textContent = '🎵 Загрузить треки и начать!';
              }
            })
            .catch(function (err) {
              isPreparing = false;
              API.sfx.buzz();
              API.toast((err && err.message) || 'Не удалось подготовить плейлист.');
              startBtn.disabled = false;
              startBtn.textContent = '🎵 Загрузить треки и начать!';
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
          '✅ Твой ответ: «<b>' + API.esc(g.myAnswer.text || '') + '</b>» (' + (g.myAnswer.answerTimeMs / 1000).toFixed(1) + 'с)' +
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
            (g.isFinal ? '<span class="mus-final-badge">🔥 ФИНАЛ ×2</span>' : '') +
            (g.usingFallback ? '<span class="p-badge" style="border-color:#a855f7;color:#e9d5ff">🎹 Chiptune</span>' : '') +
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
            ? '<span class="p-badge" style="border-color:#34d399;color:#bbf7d0">✅ Принято за ' + (g.myAnswer.answerTimeMs / 1000).toFixed(1) + 'с</span>'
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
              '<span class="mus-count-pill">👥 ' + cnt + '</span>' +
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
          ? '<span class="p-badge" style="border-color:#34d399;color:#bbf7d0">✅ Верно! +' + myRes.delta + '</span>'
          : (myRes.answerTimeMs !== null
              ? '<span class="p-badge" style="border-color:#ff4d6d;color:#fecdd3">❌ Мимо</span>'
              : '<span class="p-badge">⏱️ Без ответа</span>'))
      : '';

    var fastestHtml = rev.fastestPlayer
      ? '<span class="p-badge" style="border-color:#facc15;color:#fef08a">⚡ Быстрее всех: <b>' +
          API.esc(rev.fastestPlayer.avatar + ' ' + rev.fastestPlayer.name) +
        '</b> (' + (rev.fastestPlayer.answerTimeMs / 1000).toFixed(1) + 'с)</span>'
      : '';

    stage.innerHTML =
      '<div class="p-card p-card-glow" style="display:flex;flex-direction:column;gap:14px">' +
        '<div class="p-between">' +
          '<div class="p-row">' +
            '<span class="p-badge">Трек ' + g.roundNumber + ' / ' + g.totalRounds + '</span>' +
            (g.isFinal ? '<span class="mus-final-badge">🔥 ФИНАЛ ×2</span>' : '') +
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
              ? '<span class="mus-streak">🔥 ' + r.streak + (r.streakMultiplier > 1 ? ' ×' + r.streakMultiplier : '') + '</span>'
              : '';
            var typedNote = (mode === 'type' && r.text)
              ? '<span style="font-size:11px;color:#9eb2cf">«' + API.esc(r.text) + '»</span>'
              : '';
            return '<div class="pr-roster-item">' +
              '<span class="pr-av" style="background:' + API.esc(r.color) + '">' + API.esc(r.avatar) + '</span>' +
              '<span style="flex:1;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">' +
                (r.isFastest ? '⚡ ' : '') + API.esc(r.name) + ' ' + typedNote +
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
            ? '<button type="button" class="p-btn p-btn-primary" id="musNextBtn">' + (g.isFinal ? '🏆 Итоги →' : 'Следующий трек →') + '</button>'
            : '<span class="p-badge">⏳ Ждём следующий трек</span>') +
        '</div>' +
      '</div>';

    bindAudioControls(stage, root);
    var nBtn = stage.querySelector('#musNextBtn');
    if (nBtn) nBtn.addEventListener('click', function () { API.sfx.click(); API.act('next', {}); });
  }

  function renderFinished(stage, g, isHost) {
    var board = g.podium || g.leaderboard || [];
    var medals = ['🥇', '🥈', '🥉'];
    var top3 = board.slice(0, 3);
    var order = top3.length >= 2 ? [top3[1], top3[0], top3[2]].filter(Boolean) : top3;

    stage.innerHTML =
      '<div class="p-card p-card-glow" style="display:flex;flex-direction:column;gap:14px">' +
        '<div style="text-align:center">' +
          '<div style="font-size:44px">🎵🏆</div>' +
          '<h1 class="p-h1">Итоги «Угадай мелодию»!</h1>' +
          (board[0]
            ? '<p class="p-sub">Главный меломан: <b style="color:#fde047">' + API.esc(board[0].avatar + ' ' + board[0].name) + '</b> (' + board[0].score + ' очк., точность ' + board[0].accuracyPct + '%)</p>'
            : '') +
        '</div>' +
        '<div class="mus-podium">' +
          order.map(function (p) {
            var r = Math.min(3, Math.max(1, p.rank || 1));
            return '<div class="mus-pod r' + r + '">' +
              '<div style="font-size:28px">' + (medals[r - 1] || ('#' + p.rank)) + '</div>' +
              '<div style="font-size:34px;margin:4px 0">' + API.esc(p.avatar) + '</div>' +
              '<div style="font-weight:800;font-size:14px">' + API.esc(p.name) + '</div>' +
              '<div style="font-family:var(--mono);font-size:20px;font-weight:800;color:#fde047;margin-top:4px">' + p.score + '</div>' +
              '<div style="font-size:11px;color:#9eb2cf;margin-top:3px">🎯 ' + p.accuracyPct + '% · 🔥 ' + (p.bestStreak || 0) + '</div>' +
            '</div>';
          }).join('') +
        '</div>' +
        '<div style="display:flex;flex-direction:column;gap:6px">' +
          board.map(function (e) {
            var avgTxt = e.avgAnswerMs != null ? ((e.avgAnswerMs / 1000).toFixed(1) + 'с') : '—';
            return '<div class="pr-roster-item">' +
              '<span style="width:26px;font-family:var(--mono);font-weight:800;color:#9eb2cf">#' + e.rank + '</span>' +
              '<span class="pr-av" style="background:' + API.esc(e.color) + '">' + API.esc(e.avatar) + '</span>' +
              '<span style="flex:1">' + API.esc(e.name) + '</span>' +
              '<span class="p-badge">🎯 ' + e.correctCount + '/' + e.totalTracks + '</span>' +
              '<span class="p-badge">⚡ ' + avgTxt + '</span>' +
              '<b style="font-family:var(--mono);font-size:14px;color:#fde047">' + e.score + '</b>' +
            '</div>';
          }).join('') +
        '</div>' +
        (isHost
          ? '<div class="p-row" style="justify-content:center;padding-top:8px">' +
              '<button type="button" class="p-btn p-btn-primary p-btn-lg" id="musRematchBtn">🔄 Реванш</button>' +
              '<button type="button" class="p-btn p-btn-ghost p-btn-lg" id="musLobbyBtn">В лобби</button>' +
            '</div>'
          : '<div style="text-align:center"><span class="p-badge">👑 Ждём решение хоста</span></div>') +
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
        else if (g.phase === 'finished') API.sfx.win();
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
