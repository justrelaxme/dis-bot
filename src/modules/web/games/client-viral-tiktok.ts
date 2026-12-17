/**
 * Клиентские скрипты для вирусного TikTok-трио вечериночных игр хаба `/games`:
 * 1. `MEME_CLIENT_SCRIPT` — Мем-Битва (Make It Meme: живой HTML5 Meme Canvas, рероллы, шоу-показ 1-на-1, Мем-Бадди)
 * 2. `IMPOSTER_CLIENT_SCRIPT` — Слово-Самозванец (Interrogation Dossier UI, тап-открытие секретной карты, лента подсказок, штамп ПОДОЗРЕВАЕМЫЙ, 15с последний шанс)
 * 3. `TIERLIST_CLIENT_SCRIPT` — Тир-Лист Споров (цветная S→F доска с кликом и drag-and-drop, кастомные колоды, награды Раздор / Родственные души / Инопланетянин)
 *
 * Все скрипты: vanilla ES2020, без внешних зависимостей, с `lastSig`-дедупликацией без `snap.chat`
 * и сохранением активных полей ввода/черновиков между SSE-снимками.
 */

export const MEME_CLIENT_SCRIPT = String.raw`(function () {
  var API = window.PARTY_API;
  if (!API) return;

  API.injectStyle(
    'memeExtraCss',
    '.mm-lobby-stage{display:flex;flex-direction:column;align-items:center;gap:14px;text-align:center;padding:24px 18px 20px;border-radius:16px;' +
    'background:linear-gradient(160deg,#1b1b28,#12121a);border:3px solid #09090b;box-shadow:7px 7px 0 #a3e635}' +
    '.mm-logo-sticker{display:inline-flex;align-items:center;gap:10px;padding:10px 24px;border-radius:12px;background:#a3e635;color:#09090b;' +
    'border:3px solid #09090b;box-shadow:5px 5px 0 #f43f5e;transform:rotate(-2.2deg);font-family:var(--display);font-size:clamp(20px,3.2vw,30px);font-weight:900;letter-spacing:0.03em}' +
    '.mm-pool-pill{display:inline-flex;align-items:center;gap:6px;padding:5px 12px;border-radius:999px;background:rgba(244,63,94,0.18);border:1.5px solid #f43f5e;color:#fda4af;font-family:var(--mono);font-size:11.5px;font-weight:800}' +
    '.mm-layout{display:grid;grid-template-columns:minmax(0,1.25fr) minmax(260px,0.95fr);gap:16px;align-items:start}' +
    '.mm-canvas-box{position:relative;border-radius:16px;overflow:hidden;background:#090d1a;border:2.5px solid rgba(163,230,53,0.52);' +
    'box-shadow:0 16px 38px rgba(0,0,0,0.5),0 0 24px rgba(163,230,53,0.14)}' +
    '.mm-canvas-box.shake{animation:mmCardShake 0.34s cubic-bezier(0.36,0.07,0.19,0.97) both}' +
    '@keyframes mmCardShake{0%,100%{transform:translate3d(0,0,0)}18%{transform:translate3d(-6px,-2px,0) rotate(-0.9deg)}42%{transform:translate3d(6px,2px,0) rotate(0.9deg)}68%{transform:translate3d(-3px,1px,0) rotate(-0.4deg)}86%{transform:translate3d(2px,-1px,0)}}' +
    '.mm-canvas-box canvas{display:block;width:100%;height:auto;max-height:520px;object-fit:contain;margin:0 auto;background:#090d1a}' +
    '.mm-stamp{position:absolute;top:14px;right:14px;z-index:6;pointer-events:none;padding:8px 16px;border-radius:10px;border:3px solid #09090b;' +
    'font-family:var(--display);font-size:clamp(15px,2.5vw,24px);font-weight:900;letter-spacing:0.04em;text-transform:uppercase;transform:rotate(var(--mm-rot,-10deg));user-select:none}' +
    '.mm-stamp.fresh{animation:mmStampSlam 0.34s cubic-bezier(0.22,1,0.36,1) both}' +
    '@keyframes mmStampSlam{0%{transform:scale(2.35) rotate(calc(var(--mm-rot,-10deg) - 18deg));opacity:0}62%{transform:scale(0.9) rotate(var(--mm-rot,-10deg));opacity:1}100%{transform:scale(1) rotate(var(--mm-rot,-10deg));opacity:1}}' +
    '.mm-stamp.upvote{background:#a3e635;color:#09090b;box-shadow:4px 4px 0 #f43f5e,0 12px 28px rgba(0,0,0,0.55);--mm-rot:-10deg}' +
    '.mm-stamp.meh{background:#facc15;color:#09090b;box-shadow:4px 4px 0 #09090b,0 12px 28px rgba(0,0,0,0.55);--mm-rot:7deg}' +
    '.mm-stamp.downvote{background:#f43f5e;color:#ffffff;box-shadow:4px 4px 0 #09090b,0 12px 28px rgba(0,0,0,0.55);--mm-rot:11deg}' +
    '.mm-buddy-bar{display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap;padding:10px 14px;border-radius:14px;' +
    'background:linear-gradient(135deg,rgba(250,204,21,0.16),rgba(163,230,53,0.14));border:1.5px solid rgba(250,204,21,0.5)}' +
    '.mm-stage{max-width:680px;margin:0 auto;width:100%;display:flex;flex-direction:column;gap:14px}' +
    '.mm-progress-track{height:8px;border-radius:999px;background:rgba(255,255,255,0.1);overflow:hidden}' +
    '.mm-progress-fill{height:100%;border-radius:999px;background:linear-gradient(90deg,#a3e635,#facc15,#f43f5e);transition:width 0.35s linear}' +
    '.mm-vote-row{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:10px}' +
    '.mm-vote-btn{padding:15px 10px;border-radius:14px;border:2.5px solid #09090b;box-shadow:0 5px 0 #09090b;cursor:pointer;' +
    'display:flex;flex-direction:column;align-items:center;gap:4px;font-weight:900;color:#fff;transition:transform 0.1s,box-shadow 0.1s,filter 0.14s}' +
    '.mm-vote-btn:hover:not(:disabled){transform:translateY(-2px);filter:brightness(1.08)}' +
    '.mm-vote-btn:active:not(:disabled){transform:translateY(3px);box-shadow:0 2px 0 #09090b}' +
    '.mm-vote-btn.up{background:linear-gradient(135deg,#a3e635,#65a30d);color:#09090b}' +
    '.mm-vote-btn.meh{background:linear-gradient(135deg,#facc15,#ca8a04);color:#09090b}' +
    '.mm-vote-btn.down{background:linear-gradient(135deg,#f43f5e,#be123c);color:#ffffff}' +
    '.mm-vote-btn.picked{box-shadow:0 0 0 3px #ffffff,0 5px 0 #09090b;transform:translateY(-2px) scale(1.03)}' +
    '.mm-vote-btn .mm-em{font-size:30px;line-height:1}' +
    '.mm-vote-btn .mm-pts{font-family:var(--mono);font-size:11px;opacity:0.9}' +
    '.mm-reveal-pop{padding:16px 18px;border-radius:16px;border:2px solid #a3e635;' +
    'background:linear-gradient(135deg,rgba(163,230,53,0.2),rgba(244,63,94,0.14),rgba(20,20,30,0.95));' +
    'animation:mmPop 0.36s cubic-bezier(0.22,1,0.36,1) both;display:flex;flex-direction:column;gap:10px}' +
    '@keyframes mmPop{0%{transform:scale(0.86) translateY(10px);opacity:0}100%{transform:scale(1) translateY(0);opacity:1}}' +
    '.mm-score-big{font-family:var(--mono);font-size:clamp(22px,3.2vw,34px);font-weight:900;padding:4px 14px;border-radius:12px}' +
    '.mm-score-big.pos{background:rgba(163,230,53,0.22);color:#bef264;border:1.5px solid #a3e635}' +
    '.mm-score-big.neg{background:rgba(244,63,94,0.22);color:#fda4af;border:1.5px solid #f43f5e}' +
    '.mm-score-big.zero{background:rgba(148,163,184,0.2);color:#e2e8f0;border:1.5px solid #94a3b8}' +
    '.mm-gallery{display:grid;grid-template-columns:repeat(auto-fill,minmax(240px,1fr));gap:12px}' +
    '.mm-gal-card{padding:10px;border-radius:14px;background:rgba(255,255,255,0.04);border:1.5px solid var(--line);display:flex;flex-direction:column;gap:8px}' +
    '.mm-gal-card.best{border-color:#facc15;box-shadow:0 0 24px rgba(250,204,21,0.2)}' +
    '.mm-gal-card canvas{width:100%;height:auto;border-radius:10px;display:block;background:#090d1a}' +
    '.mm-podium{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:10px;align-items:end;margin:10px 0}' +
    '.mm-pod{border-radius:16px;padding:14px 10px;text-align:center;border:1.5px solid var(--line);background:rgba(255,255,255,0.05)}' +
    '.mm-pod.r1{border-color:#facc15;background:linear-gradient(180deg,rgba(250,204,21,0.24),rgba(18,18,28,0.94));padding-top:22px}' +
    '.mm-pod.r2{border-color:#cbd5e1;background:linear-gradient(180deg,rgba(203,213,225,0.16),rgba(18,18,28,0.94))}' +
    '.mm-pod.r3{border-color:#fb923c;background:linear-gradient(180deg,rgba(251,146,60,0.16),rgba(18,18,28,0.94))}' +
    '@media(max-width:760px){.mm-layout,.mm-podium{grid-template-columns:1fr}.mm-vote-row{gap:7px}}'
  );

  var STAMP_META = {
    upvote: { label: '💀 ВЫНЕС', cls: 'upvote' },
    meh: { label: '🔥 БАЗА', cls: 'meh' },
    downvote: { label: '🤡 КРИНЖ', cls: 'downvote' },
  };

  var lastSig = '';
  var lastPhase = '';
  var lastShowcaseKey = '';
  var lastSlammedVoteKey = '';
  var mountedCreateKey = '';
  var draftMap = {};
  var imgCache = {};

  function timerHtml(endsAtMs) {
    if (!endsAtMs) return '';
    var sec = API.timeLeftSec(endsAtMs);
    var cls = 'p-timer' + (sec <= 5 && sec > 0 ? ' danger' : sec <= 15 && sec > 5 ? ' warn' : '');
    return '<span class="' + cls + '" data-countdown-ms="' + endsAtMs + '">⏱ ' + API.fmtTimer(sec) + '</span>';
  }

  function loadMemeImg(url, onReady) {
    if (!url) return null;
    var entry = imgCache[url];
    if (entry) {
      if (entry.status === 'ok') return entry.img;
      if (entry.status === 'loading' && onReady) entry.cbs.push(onReady);
      return null;
    }
    var img = new Image();
    img.crossOrigin = 'anonymous';
    var rec = { status: 'loading', img: img, cbs: onReady ? [onReady] : [] };
    imgCache[url] = rec;
    img.onload = function () {
      rec.status = 'ok';
      var list = rec.cbs.slice();
      rec.cbs = [];
      for (var i = 0; i < list.length; i++) list[i]();
    };
    img.onerror = function () {
      rec.status = 'err';
      rec.cbs = [];
    };
    img.src = url;
    return null;
  }

  function drawFallbackScene(ctx, w, h, tpl) {
    var fb = tpl.fallback || { bg: '#1e293b', bg2: '#0f172a', layout: 'classic', emojiTop: '😂', emojiBottom: '🔥', badge: 'MEME', accent: '#a3e635' };
    var grad = ctx.createLinearGradient(0, 0, w, h);
    grad.addColorStop(0, fb.bg || '#1e293b');
    grad.addColorStop(1, fb.bg2 || '#0f172a');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);

    // Subtle radial spotlight
    var rad = ctx.createRadialGradient(w * 0.5, h * 0.48, w * 0.05, w * 0.5, h * 0.5, w * 0.65);
    rad.addColorStop(0, 'rgba(255,255,255,0.16)');
    rad.addColorStop(1, 'rgba(0,0,0,0.34)');
    ctx.fillStyle = rad;
    ctx.fillRect(0, 0, w, h);

    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';

    if (fb.layout === 'drake') {
      ctx.fillStyle = 'rgba(255,255,255,0.92)';
      ctx.fillRect(w * 0.46, 0, w * 0.54, h);
      ctx.strokeStyle = '#0f172a';
      ctx.lineWidth = Math.max(4, w * 0.008);
      ctx.beginPath();
      ctx.moveTo(0, h * 0.5); ctx.lineTo(w, h * 0.5);
      ctx.moveTo(w * 0.46, 0); ctx.lineTo(w * 0.46, h);
      ctx.stroke();

      ctx.font = Math.round(w * 0.12) + 'px sans-serif';
      ctx.fillText(fb.emojiTop || '😒', w * 0.23, h * 0.27);
      ctx.fillText(fb.emojiBottom || '😎', w * 0.23, h * 0.77);

      ctx.font = '900 ' + Math.round(w * 0.035) + 'px Impact, Arial Black, sans-serif';
      ctx.fillStyle = '#fecdd3';
      ctx.fillText('✕ НЕТ', w * 0.23, h * 0.43);
      ctx.fillStyle = '#bbf7d0';
      ctx.fillText('✓ ДА', w * 0.23, h * 0.93);
    } else if (fb.layout === 'split_h') {
      ctx.fillStyle = fb.bg || '#dc2626';
      ctx.fillRect(0, 0, w * 0.5, h);
      ctx.fillStyle = fb.bg2 || '#1d4ed8';
      ctx.fillRect(w * 0.5, 0, w * 0.5, h);
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = Math.max(5, w * 0.009);
      ctx.beginPath();
      ctx.moveTo(w * 0.5, 0); ctx.lineTo(w * 0.5, h);
      ctx.stroke();
      ctx.font = Math.round(w * 0.13) + 'px sans-serif';
      ctx.fillText(fb.emojiTop || '🗣️', w * 0.25, h * 0.42);
      ctx.fillText(fb.emojiBottom || '😾', w * 0.75, h * 0.42);
    } else if (fb.layout === 'split_v') {
      ctx.fillStyle = fb.bg || '#312e81';
      ctx.fillRect(0, 0, w, h * 0.5);
      ctx.fillStyle = fb.bg2 || '#0f172a';
      ctx.fillRect(0, h * 0.5, w, h * 0.5);
      ctx.strokeStyle = 'rgba(255,255,255,0.65)';
      ctx.lineWidth = Math.max(4, w * 0.007);
      ctx.beginPath();
      ctx.moveTo(0, h * 0.5); ctx.lineTo(w, h * 0.5);
      ctx.stroke();
      ctx.font = Math.round(w * 0.12) + 'px sans-serif';
      ctx.fillText(fb.emojiTop || '🧠', w * 0.5, h * 0.36);
      ctx.fillText(fb.emojiBottom || '😳', w * 0.5, h * 0.64);
    } else if (fb.layout === 'expanding' || fb.layout === 'panel3') {
      var rows = [0, 1, 2];
      var shades = ['rgba(255,255,255,0.06)', 'rgba(255,255,255,0.12)', 'rgba(250,204,21,0.2)'];
      var ems = [fb.emojiTop || '🙂', fb.emojiBottom || '🤯', fb.emojiExtra || '🌌'];
      for (var r = 0; r < rows.length; r++) {
        var ry = (h / 3) * r;
        ctx.fillStyle = shades[r];
        ctx.fillRect(0, ry, w, h / 3);
        ctx.strokeStyle = 'rgba(255,255,255,0.35)';
        ctx.lineWidth = 3;
        ctx.strokeRect(0, ry, w, h / 3);
        ctx.font = Math.round(w * 0.095) + 'px sans-serif';
        ctx.fillText(ems[r], w * 0.14, ry + h / 6);
        ctx.fillText(ems[r], w * 0.86, ry + h / 6);
      }
    } else if (fb.layout === 'buttons') {
      ctx.fillStyle = 'rgba(15,23,42,0.75)';
      ctx.fillRect(0, 0, w, h * 0.52);
      // Two glowing red buttons
      [w * 0.27, w * 0.73].forEach(function (bx) {
        ctx.beginPath();
        ctx.ellipse(bx, h * 0.34, w * 0.15, h * 0.08, 0, 0, Math.PI * 2);
        ctx.fillStyle = '#ef4444';
        ctx.fill();
        ctx.lineWidth = 5;
        ctx.strokeStyle = '#fecaca';
        ctx.stroke();
      });
      ctx.font = Math.round(w * 0.15) + 'px sans-serif';
      ctx.fillText(fb.emojiBottom || '😰💦', w * 0.5, h * 0.67);
    } else if (fb.layout === 'distracted') {
      var cols = [0, 1, 2];
      var cems = [fb.emojiTop || '💃', fb.emojiBottom || '😳', fb.emojiExtra || '😠'];
      var cbg = ['rgba(236,72,153,0.3)', 'rgba(59,130,246,0.26)', 'rgba(239,68,68,0.26)'];
      for (var c = 0; c < cols.length; c++) {
        ctx.fillStyle = cbg[c];
        ctx.fillRect((w / 3) * c, 0, w / 3, h);
        ctx.font = Math.round(w * 0.12) + 'px sans-serif';
        ctx.fillText(cems[c], (w / 3) * c + w / 6, h * 0.48);
      }
    } else {
      ctx.font = Math.round(w * 0.16) + 'px sans-serif';
      ctx.fillText(fb.emojiTop || '😂', w * 0.5, h * 0.45);
      if (fb.emojiBottom && fb.emojiBottom.length <= 8) {
        ctx.font = Math.round(w * 0.09) + 'px sans-serif';
        ctx.fillText(fb.emojiBottom, w * 0.5, h * 0.64);
      }
    }

    // Subtle template watermark badge in center-bottom or top-left
    ctx.save();
    ctx.font = '800 ' + Math.round(w * 0.024) + 'px "JetBrains Mono", monospace';
    var tag = fb.badge || tpl.name || 'MEME';
    var tw = ctx.measureText(tag).width + 20;
    ctx.fillStyle = 'rgba(5,9,20,0.68)';
    ctx.fillRect(14, 12, tw, Math.round(w * 0.044));
    ctx.fillStyle = fb.accent || '#a3e635';
    ctx.textAlign = 'left';
    ctx.fillText(tag, 24, 12 + Math.round(w * 0.023));
    ctx.restore();
  }

  function wrapLines(ctx, text, maxW) {
    var words = String(text || '').trim().split(/\s+/).filter(Boolean);
    if (!words.length) return [];
    var lines = [];
    var line = words[0];
    for (var i = 1; i < words.length; i++) {
      var test = line + ' ' + words[i];
      if (ctx.measureText(test).width <= maxW) {
        line = test;
      } else {
        lines.push(line);
        line = words[i];
      }
    }
    lines.push(line);
    return lines.slice(0, 4);
  }

  function drawImpactCaption(ctx, w, h, box, rawText, isDrakePanel) {
    var clean = String(rawText || '').trim();
    if (!clean) return;
    var upper = clean.toUpperCase();
    var maxW = (w * (box.maxWidthPct || 88)) / 100;
    var cx = (w * box.xPct) / 100;
    var cy = (h * box.yPct) / 100;

    var fontSize = Math.round(Math.min(w, h) * (upper.length > 42 ? 0.058 : upper.length > 24 ? 0.072 : 0.088));
    fontSize = Math.max(20, Math.min(62, fontSize));

    var lines = [];
    while (fontSize >= 18) {
      ctx.font = '900 ' + fontSize + 'px Impact, "Arial Black", "Unbounded", sans-serif';
      lines = wrapLines(ctx, upper, maxW);
      var tooWide = false;
      for (var j = 0; j < lines.length; j++) {
        if (ctx.measureText(lines[j]).width > maxW * 1.05) { tooWide = true; break; }
      }
      if (!tooWide && lines.length <= 3) break;
      fontSize -= 3;
    }

    var lineH = Math.round(fontSize * 1.14);
    var startY = cy - ((lines.length - 1) * lineH) / 2;

    ctx.save();
    ctx.font = '900 ' + fontSize + 'px Impact, "Arial Black", "Unbounded", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.lineJoin = 'round';
    ctx.miterLimit = 2;

    for (var i = 0; i < lines.length; i++) {
      var ly = startY + i * lineH;
      if (isDrakePanel) {
        ctx.fillStyle = '#0f172a';
        ctx.fillText(lines[i], cx, ly);
      } else {
        ctx.lineWidth = Math.max(5, Math.round(fontSize * 0.18));
        ctx.strokeStyle = '#000000';
        ctx.shadowColor = 'rgba(0,0,0,0.65)';
        ctx.shadowBlur = 6;
        ctx.strokeText(lines[i], cx, ly);
        ctx.shadowBlur = 0;
        ctx.fillStyle = '#ffffff';
        ctx.fillText(lines[i], cx, ly);
      }
    }
    ctx.restore();
  }

  function drawMemeCanvas(canvas, tpl, texts) {
    if (!canvas || !tpl) return;
    var w = 800;
    var ratio = (tpl.height || 640) / Math.max(200, tpl.width || 800);
    ratio = Math.max(0.58, Math.min(1.18, ratio));
    var h = Math.round(w * ratio);
    if (canvas.width !== w) canvas.width = w;
    if (canvas.height !== h) canvas.height = h;
    var ctx = canvas.getContext('2d');
    if (!ctx) return;

    var img = tpl.imageUrl ? loadMemeImg(tpl.imageUrl, function () {
      if (canvas.isConnected) drawMemeCanvas(canvas, tpl, texts);
    }) : null;

    var drewImg = false;
    if (img) {
      try {
        ctx.fillStyle = '#090d1a';
        ctx.fillRect(0, 0, w, h);
        ctx.drawImage(img, 0, 0, w, h);
        drewImg = true;
      } catch (e) {
        drewImg = false;
      }
    }
    if (!drewImg) {
      drawFallbackScene(ctx, w, h, tpl);
    }

    var isDrake = !drewImg && tpl.fallback && tpl.fallback.layout === 'drake';
    var boxes = tpl.boxes || [];
    for (var i = 0; i < boxes.length; i++) {
      drawImpactCaption(ctx, w, h, boxes[i], (texts && texts[i]) || '', isDrake);
    }
  }

  function renderSubPills(snap, submittedIds) {
    return (snap.players || []).map(function (p) {
      var done = (submittedIds || []).indexOf(p.playerId) >= 0;
      return '<span class="p-badge" style="border-color:' + (done ? '#a3e635' : 'rgba(255,255,255,0.14)') + ';opacity:' + (done ? '1' : '0.55') + '">' +
        API.esc(p.avatar) + ' ' + API.esc(p.name) + (done ? ' ✓' : '') +
      '</span>';
    }).join('');
  }

  function renderLobby(root, snap, g, isHost) {
    mountedCreateKey = '';
    var canStart = snap.players.length >= 2;
    var rulesSummary = g.config.rounds + ' раунд. · ' + g.config.createSeconds + 'с · Бадди ' + (g.config.memeBuddy ? 'ВКЛ' : 'ВЫКЛ') + ' · ' + (g.config.templatePack === 'mixed' ? 'Микс' : 'Классика');
    root.innerHTML =
      API.inviteBarHtml() +
      '<section class="mm-lobby-stage">' +
        '<div class="mm-logo-sticker">😂 MEME BATTLE</div>' +
        '<p class="p-sub" style="margin:0;max-width:460px">Накинь угарную подпись на вирусный шаблон и влепи штамп мемам друзей на шоу-показе!</p>' +
        '<div class="p-row" style="justify-content:center">' +
          '<span class="mm-pool-pill">🔥 ' + (g.livePoolSize || 24) + '+ ШАБЛОНОВ ГОТОВЫ</span>' +
          '<span class="p-badge">👥 Игроков: ' + snap.players.length + '</span>' +
        '</div>' +
        '<div class="p-row" style="justify-content:center;margin-top:4px">' +
          (isHost
            ? '<button type="button" class="p-btn p-btn-primary p-btn-lg" id="mmStartBtn"' + (canStart ? '' : ' disabled') + '>😂 ВОРВАТЬСЯ В БАТТЛ!</button>'
            : '<span class="p-badge">👑 Ждём старт от хоста</span>') +
        '</div>' +
        (!canStart ? '<span style="font-size:12px;color:#fda4af;font-weight:700">⏳ Для «Мем-Битвы» нужно минимум 2 игрока!</span>' : '') +
      '</section>' +
      '<details class="p-rules-drawer">' +
        '<summary><span>🎬 ' + API.esc(rulesSummary) + '</span></summary>' +
        '<div class="p-rules-drawer-body">' +
          '<div class="p-grid-2">' +
            '<div>' +
              '<span class="p-label">Раундов</span>' +
              '<div class="p-seg">' +
                [3, 5, 7].map(function (r) {
                  return '<button type="button" class="' + (g.config.rounds === r ? 'active' : '') + '" data-mm-r="' + r + '"' + (isHost ? '' : ' disabled') + '>' + r + '</button>';
                }).join('') +
              '</div>' +
            '</div>' +
            '<div>' +
              '<span class="p-label">Время на создание</span>' +
              '<div class="p-seg">' +
                [60, 90].map(function (s) {
                  return '<button type="button" class="' + (g.config.createSeconds === s ? 'active' : '') + '" data-mm-cs="' + s + '"' + (isHost ? '' : ' disabled') + '>' + s + ' сек</button>';
                }).join('') +
              '</div>' +
            '</div>' +
            '<div>' +
              '<span class="p-label">👑 Мем-Бадди (+50% бонус)</span>' +
              '<div class="p-seg">' +
                '<button type="button" class="' + (g.config.memeBuddy ? 'active' : '') + '" data-mm-buddy="1"' + (isHost ? '' : ' disabled') + '>Вкл</button>' +
                '<button type="button" class="' + (!g.config.memeBuddy ? 'active' : '') + '" data-mm-buddy="0"' + (isHost ? '' : ' disabled') + '>Выкл</button>' +
              '</div>' +
            '</div>' +
            '<div>' +
              '<span class="p-label">Пак шаблонов</span>' +
              '<div class="p-seg">' +
                '<button type="button" class="' + (g.config.templatePack === 'mixed' ? 'active' : '') + '" data-mm-pack="mixed"' + (isHost ? '' : ' disabled') + '>🔥 Микс (Live + RU)</button>' +
                '<button type="button" class="' + (g.config.templatePack === 'classic' ? 'active' : '') + '" data-mm-pack="classic"' + (isHost ? '' : ' disabled') + '>🎭 24 Классики</button>' +
              '</div>' +
            '</div>' +
          '</div>' +
        '</div>' +
      '</details>';

    root.querySelectorAll('[data-mm-r]').forEach(function (b) {
      b.addEventListener('click', function () { API.sfx.click(); API.act('config', { rounds: Number(b.getAttribute('data-mm-r')) }); });
    });
    root.querySelectorAll('[data-mm-cs]').forEach(function (b) {
      b.addEventListener('click', function () { API.sfx.click(); API.act('config', { createSeconds: Number(b.getAttribute('data-mm-cs')) }); });
    });
    root.querySelectorAll('[data-mm-buddy]').forEach(function (b) {
      b.addEventListener('click', function () { API.sfx.click(); API.act('config', { memeBuddy: b.getAttribute('data-mm-buddy') === '1' }); });
    });
    root.querySelectorAll('[data-mm-pack]').forEach(function (b) {
      b.addEventListener('click', function () { API.sfx.click(); API.act('config', { templatePack: b.getAttribute('data-mm-pack') }); });
    });
    var sBtn = root.querySelector('#mmStartBtn');
    if (sBtn) sBtn.addEventListener('click', function () { API.sfx.pop(); API.act('start', {}); });
  }

  function renderCreating(root, snap, g, isHost) {
    var mc = g.myCreation;
    if (!mc) {
      root.innerHTML =
        '<div class="p-card" style="text-align:center;padding:34px 20px">' +
          '<div class="p-between" style="justify-content:center;margin-bottom:10px">' +
            '<span class="p-badge">Раунд ' + g.roundNumber + '/' + g.totalRounds + '</span>' +
            timerHtml(g.phaseEndsAtMs) +
          '</div>' +
          '<h2 class="p-h1">👀 Игроки делают мемы...</h2>' +
          '<p class="p-sub">Готово: ' + g.submittedCount + ' из ' + g.expectedCount + '</p>' +
        '</div>';
      return;
    }

    var createKey = g.roundIndex + ':' + mc.id + ':' + mc.template.id + ':' + (mc.submitted ? '1' : '0') + ':' + mc.rerollsLeft;
    if (mountedCreateKey === createKey && root.querySelector('#mmCreateCanvas')) {
      // Preserve live inputs and canvas — update ONLY readiness counter & pills!
      var statusWrap = root.querySelector('#mmReadyPills');
      if (statusWrap) statusWrap.innerHTML = renderSubPills(snap, g.submittedIds);
      var cntEl = root.querySelector('#mmReadyCnt');
      if (cntEl) cntEl.textContent = g.submittedCount + '/' + g.expectedCount;
      return;
    }
    mountedCreateKey = createKey;

    var draftKey = g.roundIndex + ':' + mc.id + ':' + mc.template.id;
    var texts = draftMap[draftKey];
    if (!texts || texts.length !== mc.template.boxes.length) {
      texts = mc.texts && mc.texts.length === mc.template.boxes.length
        ? mc.texts.slice()
        : mc.template.boxes.map(function () { return ''; });
      draftMap[draftKey] = texts;
    }

    var buddyHtml = g.myBuddy
      ? '<div class="mm-buddy-bar">' +
          '<div><b>👑 Твой тайный Мем-Бадди:</b> <span class="p-badge" style="border-color:' + API.esc(g.myBuddy.color) + '">' + API.esc(g.myBuddy.avatar) + ' ' + API.esc(g.myBuddy.name) + '</span></div>' +
          '<span style="font-size:12px;color:#fef08a">Если поставишь 👍 его мему на показе — оба получите <b>+50% бонус!</b></span>' +
        '</div>'
      : '';

    var boxesHtml = mc.template.boxes.map(function (b, idx) {
      return '<div>' +
        '<label class="p-label" for="mmBox' + idx + '">' + API.esc(b.label) + '</label>' +
        '<input class="p-input" id="mmBox' + idx + '" data-mm-idx="' + idx + '" maxlength="90" autocomplete="off"' +
          ' placeholder="' + API.esc(b.placeholder) + '" value="' + API.esc(texts[idx] || '') + '"' +
          (mc.submitted ? ' disabled' : '') + '>' +
      '</div>';
    }).join('');

    root.innerHTML =
      '<div class="p-card p-card-glow" style="display:flex;flex-direction:column;gap:14px">' +
        '<div class="p-between">' +
          '<div class="p-row">' +
            '<span class="p-badge">😂 Раунд ' + g.roundNumber + ' / ' + g.totalRounds + '</span>' +
            '<span class="p-badge">🎨 ' + API.esc(mc.template.name) + '</span>' +
            '<span class="p-badge">Готово: <b id="mmReadyCnt">' + g.submittedCount + '/' + g.expectedCount + '</b></span>' +
          '</div>' +
          '<div class="p-row">' +
            timerHtml(g.phaseEndsAtMs) +
            (isHost ? '<button type="button" class="p-btn p-btn-ghost p-btn-sm" id="mmForceShowBtn">⏭️ На показ</button>' : '') +
          '</div>' +
        '</div>' +
        buddyHtml +
        '<div class="mm-layout">' +
          '<div class="mm-canvas-box">' +
            '<canvas id="mmCreateCanvas" width="800" height="640"></canvas>' +
          '</div>' +
          '<div style="display:flex;flex-direction:column;gap:12px">' +
            boxesHtml +
            (mc.submitted
              ? '<div class="p-card" style="padding:12px;border-color:#a3e635;background:rgba(163,230,53,0.12);text-align:center">' +
                  '<div style="font-weight:800;color:#bef264;margin-bottom:8px">✅ Мем отправлен на шоу-показ!</div>' +
                  '<button type="button" class="p-btn p-btn-ghost p-btn-sm" id="mmEditBtn">✏️ Доработать подпись</button>' +
                '</div>'
              : '<div style="display:flex;flex-direction:column;gap:8px;padding-top:4px">' +
                  '<button type="button" class="p-btn p-btn-primary p-btn-lg" id="mmSubmitBtn">🚀 Отправить мем на сцену!</button>' +
                  '<button type="button" class="p-btn p-btn-ghost" id="mmRerollBtn"' + (mc.rerollsLeft <= 0 ? ' disabled' : '') + '>' +
                    '🎲 Реролл шаблона (осталось ' + mc.rerollsLeft + '/2)' +
                  '</button>' +
                '</div>') +
          '</div>' +
        '</div>' +
        '<div class="p-row" id="mmReadyPills">' + renderSubPills(snap, g.submittedIds) + '</div>' +
      '</div>';

    var canvas = root.querySelector('#mmCreateCanvas');
    drawMemeCanvas(canvas, mc.template, texts);

    root.querySelectorAll('[data-mm-idx]').forEach(function (inp) {
      inp.addEventListener('input', function () {
        var i = Number(inp.getAttribute('data-mm-idx'));
        texts[i] = inp.value;
        draftMap[draftKey] = texts;
        drawMemeCanvas(canvas, mc.template, texts);
      });
      inp.addEventListener('keydown', function (ev) {
        if (ev.key === 'Enter' && !mc.submitted) {
          ev.preventDefault();
          var nextInp = root.querySelector('#mmBox' + (Number(inp.getAttribute('data-mm-idx')) + 1));
          if (nextInp) nextInp.focus();
          else {
            var sub = root.querySelector('#mmSubmitBtn');
            if (sub) sub.click();
          }
        }
      });
    });

    var subBtn = root.querySelector('#mmSubmitBtn');
    if (subBtn) {
      subBtn.addEventListener('click', function () {
        API.sfx.pop();
        API.act('submit_meme', { texts: texts.slice() });
      });
    }
    var editBtn = root.querySelector('#mmEditBtn');
    if (editBtn) {
      editBtn.addEventListener('click', function () {
        API.sfx.click();
        API.act('unsubmit_meme', {});
      });
    }
    var rerollBtn = root.querySelector('#mmRerollBtn');
    if (rerollBtn) {
      rerollBtn.addEventListener('click', function () {
        API.sfx.click();
        API.act('reroll', {});
      });
    }
    var forceBtn = root.querySelector('#mmForceShowBtn');
    if (forceBtn) {
      forceBtn.addEventListener('click', function () {
        API.sfx.click();
        API.act('next', {});
      });
    }
  }

  function renderShowcase(root, g, isHost) {
    mountedCreateKey = '';
    var sc = g.showcase;
    if (!sc) return;

    var revealHtml = '';
    if (sc.revealed && sc.reveal) {
      var rv = sc.reveal;
      var scCls = rv.totalPoints > 0 ? 'pos' : rv.totalPoints < 0 ? 'neg' : 'zero';
      var sign = rv.totalPoints > 0 ? '+' : '';
      var votersHtml = rv.voters.length
        ? rv.voters.map(function (v) {
            var em = v.reaction === 'upvote' ? '👍' : v.reaction === 'downvote' ? '👎' : '😐';
            return '<span class="p-badge" style="border-color:' + (v.isBuddyBonus ? '#facc15' : API.esc(v.color)) + '">' +
              em + ' ' + API.esc(v.avatar) + ' ' + API.esc(v.name) + (v.isBuddyBonus ? ' 👑+50%' : '') +
            '</span>';
          }).join('')
        : '<span class="p-sub" style="margin:0">Никто не успел проголосовать</span>';

      revealHtml =
        '<div class="mm-reveal-pop">' +
          '<div class="p-between">' +
            '<div class="p-row">' +
              '<span class="pr-av" style="width:42px;height:42px;font-size:22px;background:' + API.esc(rv.authorColor) + '">' + API.esc(rv.authorAvatar) + '</span>' +
              '<div>' +
                '<div style="font-size:11px;color:#cbd5e1;font-weight:700;text-transform:uppercase">АВТОР ШЕДЕВРА</div>' +
                '<div class="p-h2" style="font-size:20px">' + API.esc(rv.authorName) + '</div>' +
              '</div>' +
            '</div>' +
            '<div class="mm-score-big ' + scCls + '">' + sign + rv.totalPoints + ' очк.</div>' +
          '</div>' +
          (rv.buddyBonusAuthor > 0
            ? '<div class="mm-buddy-bar"><b>👑 МЕМ-БАДДИ БОНУС!</b><span>' + API.esc(rv.buddyHitNames.join(', ')) + ' поддержал своего бадди: <b>+' + rv.buddyBonusAuthor + ' автору и +50 бадди!</b></span></div>'
            : '') +
          '<div class="p-row">' +
            '<span class="p-badge" style="border-color:#22c55e">👍 Ржу: ' + rv.upvotes + '</span>' +
            '<span class="p-badge">😐 Норм: ' + rv.mehs + '</span>' +
            '<span class="p-badge" style="border-color:#f43f5e">👎 Кринж: ' + rv.downvotes + '</span>' +
          '</div>' +
          '<div class="p-row">' + votersHtml + '</div>' +
        '</div>';
    } else if (sc.isMine) {
      revealHtml =
        '<div class="p-card" style="text-align:center;border-color:#facc15;background:rgba(250,204,21,0.12)">' +
          '<div style="font-size:16px;font-weight:800;color:#fef08a">⭐ Это твой мем на сцене!</div>' +
          '<p class="p-sub">Держи покерфейс в войсе, чтобы никто не догадался! Проголосовало: <b>' + sc.votedCount + '/' + sc.expectedVoterCount + '</b></p>' +
        '</div>';
    } else {
      revealHtml =
        '<div class="mm-vote-row">' +
          '<button type="button" class="mm-vote-btn up' + (sc.myVote === 'upvote' ? ' picked' : '') + '" data-mm-vote="upvote">' +
            '<span class="mm-em">💀</span><span>ВЫНЕС</span><span class="mm-pts">+100</span>' +
          '</button>' +
          '<button type="button" class="mm-vote-btn meh' + (sc.myVote === 'meh' ? ' picked' : '') + '" data-mm-vote="meh">' +
            '<span class="mm-em">🔥</span><span>БАЗА</span><span class="mm-pts">0</span>' +
          '</button>' +
          '<button type="button" class="mm-vote-btn down' + (sc.myVote === 'downvote' ? ' picked' : '') + '" data-mm-vote="downvote">' +
            '<span class="mm-em">🤡</span><span>КРИНЖ</span><span class="mm-pts">-50</span>' +
          '</button>' +
        '</div>' +
        '<div class="p-between">' +
          '<span class="p-badge">🕵️ Автор скрыт до конца голосования</span>' +
          '<span class="p-badge">Оценили: <b>' + sc.votedCount + '/' + sc.expectedVoterCount + '</b></span>' +
        '</div>';
    }

    var voteStampMeta = sc.myVote && STAMP_META[sc.myVote] ? STAMP_META[sc.myVote] : null;
    var curVoteKey = sc.myVote ? (sc.creationId + ':' + sc.myVote) : '';
    var isFreshSlam = Boolean(voteStampMeta && curVoteKey && curVoteKey !== lastSlammedVoteKey);
    if (isFreshSlam) lastSlammedVoteKey = curVoteKey;
    var stampOverlayHtml = voteStampMeta
      ? '<div class="mm-stamp ' + voteStampMeta.cls + (isFreshSlam ? ' fresh' : '') + '" id="mmVoteStamp">' + voteStampMeta.label + '</div>'
      : '';

    root.innerHTML =
      '<div class="p-card p-card-glow">' +
        '<div class="mm-stage">' +
          '<div class="p-between">' +
            '<div class="p-row">' +
              '<span class="p-badge">🎬 Шоу-показ · Мем ' + (sc.index + 1) + ' из ' + sc.total + '</span>' +
              '<span class="p-badge">Раунд ' + g.roundNumber + '/' + g.totalRounds + '</span>' +
            '</div>' +
            '<div class="p-row">' +
              timerHtml(g.phaseEndsAtMs) +
              '<button type="button" class="p-btn p-btn-ghost p-btn-sm" id="mmSavePngBtn">📥 PNG</button>' +
              (isHost ? '<button type="button" class="p-btn p-btn-ghost p-btn-sm" id="mmNextShowBtn">⏭️ Дальше</button>' : '') +
            '</div>' +
          '</div>' +
          '<div class="mm-progress-track"><div class="mm-progress-fill" id="mmShowBar" style="width:100%"></div></div>' +
          '<div class="mm-canvas-box' + (isFreshSlam ? ' shake' : '') + '" id="mmShowCanvasBox">' +
            '<canvas id="mmShowCanvas" width="800" height="640"></canvas>' +
            stampOverlayHtml +
          '</div>' +
          revealHtml +
        '</div>' +
      '</div>';

    var canvas = root.querySelector('#mmShowCanvas');
    drawMemeCanvas(canvas, sc.template, sc.texts);

    root.querySelectorAll('[data-mm-vote]').forEach(function (b) {
      b.addEventListener('click', function () {
        var r = b.getAttribute('data-mm-vote');
        API.sfx.stampSlam();
        var meta = r && STAMP_META[r] ? STAMP_META[r] : null;
        var box = root.querySelector('#mmShowCanvasBox');
        if (box && meta) {
          var prevSt = box.querySelector('#mmVoteStamp');
          if (prevSt) prevSt.parentNode.removeChild(prevSt);
          var stEl = document.createElement('div');
          stEl.id = 'mmVoteStamp';
          stEl.className = 'mm-stamp ' + meta.cls + ' fresh';
          stEl.textContent = meta.label;
          box.appendChild(stEl);
          box.classList.remove('shake');
          void box.offsetWidth;
          box.classList.add('shake');
          lastSlammedVoteKey = sc.creationId + ':' + r;
        }
        API.act('vote', { reaction: r });
      });
    });

    var pngBtn = root.querySelector('#mmSavePngBtn');
    if (pngBtn && canvas) {
      pngBtn.addEventListener('click', function () {
        try {
          var url = canvas.toDataURL('image/png');
          var a = document.createElement('a');
          a.href = url;
          a.download = 'meme-' + (sc.index + 1) + '.png';
          a.click();
          API.toast('Мем сохранён в PNG!');
        } catch (e) {
          API.toast('Внешнюю картинку браузер не дал экспортировать — сделай скрин!');
        }
      });
    }

    var nextBtn = root.querySelector('#mmNextShowBtn');
    if (nextBtn) nextBtn.addEventListener('click', function () { API.sfx.click(); API.act('next', {}); });
  }

  function renderLeaderboardHtml(list) {
    return (list || []).map(function (e) {
      var d = e.delta > 0 ? '<span style="color:#a3e635">+' + e.delta + '</span>' : e.delta < 0 ? '<span style="color:#fda4af">' + e.delta + '</span>' : '';
      return '<div class="pr-roster-item' + (e.rank === 1 ? ' me' : '') + '">' +
        '<b style="min-width:24px;font-family:var(--mono)">#' + e.rank + '</b>' +
        '<span class="pr-av" style="background:' + API.esc(e.color) + '">' + API.esc(e.avatar) + '</span>' +
        '<span style="flex:1">' + API.esc(e.name) + '</span>' +
        '<span class="p-badge">👍 ' + e.upvotesReceived + '</span>' +
        (e.buddyHits > 0 ? '<span class="p-badge" style="border-color:#facc15">👑 ' + e.buddyHits + '</span>' : '') +
        d +
        '<b style="font-family:var(--mono);min-width:56px;text-align:right;color:#fde047">' + e.score + '</b>' +
      '</div>';
    }).join('');
  }

  function renderRoundResults(root, g, isHost) {
    mountedCreateKey = '';
    var gal = g.roundGallery || [];
    root.innerHTML =
      '<div class="p-card p-card-glow" style="display:flex;flex-direction:column;gap:16px">' +
        '<div class="p-between">' +
          '<div>' +
            '<h2 class="p-h1">🏅 Итоги раунда ' + g.roundNumber + ' / ' + g.totalRounds + '</h2>' +
            '<p class="p-sub">Все шедевры раунда и таблица лидеров перед следующим раундом!</p>' +
          '</div>' +
          '<div class="p-row">' +
            timerHtml(g.phaseEndsAtMs) +
            (isHost ? '<button type="button" class="p-btn p-btn-primary" id="mmNextRoundBtn">▶️ Следующий раунд</button>' : '') +
          '</div>' +
        '</div>' +
        '<div class="mm-gallery">' +
          gal.map(function (card, idx) {
            var sign = card.totalPoints > 0 ? '+' : '';
            return '<div class="mm-gal-card' + (idx === 0 ? ' best' : '') + '">' +
              '<canvas data-mm-gal="' + idx + '" width="800" height="640"></canvas>' +
              '<div class="p-between">' +
                '<span class="p-row" style="gap:6px">' +
                  '<span class="pr-av" style="background:' + API.esc(card.authorColor) + '">' + API.esc(card.authorAvatar) + '</span>' +
                  '<b>' + (idx === 0 ? '🏆 ' : '') + API.esc(card.authorName) + '</b>' +
                '</span>' +
                '<span class="p-badge" style="border-color:#a3e635">' + sign + card.totalPoints + '</span>' +
              '</div>' +
            '</div>';
          }).join('') +
        '</div>' +
        '<div style="display:flex;flex-direction:column;gap:6px">' + renderLeaderboardHtml(g.leaderboard) + '</div>' +
      '</div>';

    gal.forEach(function (card, idx) {
      var c = root.querySelector('[data-mm-gal="' + idx + '"]');
      if (c) drawMemeCanvas(c, card.template, card.texts);
    });
    var nBtn = root.querySelector('#mmNextRoundBtn');
    if (nBtn) nBtn.addEventListener('click', function () { API.sfx.pop(); API.act('next', {}); });
  }

  function renderFinished(root, g, isHost) {
    mountedCreateKey = '';
    var pod = g.podium || [];
    var order = pod.length >= 3 ? [pod[1], pod[0], pod[2]] : pod;
    var medals = { 1: '🥇', 2: '🥈', 3: '🥉' };

    root.innerHTML =
      '<div class="p-card p-card-glow" style="display:flex;flex-direction:column;gap:16px">' +
        '<div style="text-align:center">' +
          '<h1 class="p-h1">🏆 Король Мемов определён!</h1>' +
          '<p class="p-sub">Финальные итоги Мем-Битвы</p>' +
        '</div>' +
        '<div class="mm-podium">' +
          order.map(function (e) {
            return '<div class="mm-pod r' + e.rank + '">' +
              '<div style="font-size:28px">' + (medals[e.rank] || '🏅') + '</div>' +
              '<div style="font-size:32px;margin:4px 0">' + API.esc(e.avatar) + '</div>' +
              '<div style="font-weight:800">' + API.esc(e.name) + '</div>' +
              '<div style="font-family:var(--mono);font-size:18px;font-weight:800;color:#fde047;margin-top:4px">' + e.score + '</div>' +
              '<div style="font-size:11px;color:#cbd5e1;margin-top:4px">👍 ' + e.upvotesReceived + ' · 👑 ' + e.buddyHits + '</div>' +
            '</div>';
          }).join('') +
        '</div>' +
        (g.bestMemeEver
          ? '<div class="p-card" style="border-color:#facc15;background:rgba(250,204,21,0.08)">' +
              '<div class="p-between" style="margin-bottom:10px">' +
                '<span class="p-h2">👑 Мем всей игры — ' + API.esc(g.bestMemeEver.authorAvatar) + ' ' + API.esc(g.bestMemeEver.authorName) + '</span>' +
                '<span class="p-badge" style="border-color:#facc15">' + (g.bestMemeEver.totalPoints > 0 ? '+' : '') + g.bestMemeEver.totalPoints + ' очк.</span>' +
              '</div>' +
              '<div class="mm-canvas-box" style="max-width:520px;margin:0 auto"><canvas id="mmBestEverCanvas" width="800" height="640"></canvas></div>' +
            '</div>'
          : '') +
        '<div style="display:flex;flex-direction:column;gap:6px">' + renderLeaderboardHtml(g.leaderboard) + '</div>' +
        (isHost
          ? '<div class="p-row" style="justify-content:center;padding-top:6px">' +
              '<button type="button" class="p-btn p-btn-gold p-btn-lg" id="mmRematchBtn">🔄 Реванш</button>' +
              '<button type="button" class="p-btn p-btn-ghost p-btn-lg" id="mmLobbyBtn">В лобби</button>' +
            '</div>'
          : '<div style="text-align:center"><span class="p-badge">👑 Ждём решение хоста</span></div>') +
      '</div>';

    if (g.bestMemeEver) {
      var bc = root.querySelector('#mmBestEverCanvas');
      if (bc) drawMemeCanvas(bc, g.bestMemeEver.template, g.bestMemeEver.texts);
    }
    var rBtn = root.querySelector('#mmRematchBtn');
    if (rBtn) rBtn.addEventListener('click', function () { API.sfx.pop(); API.act('rematch', {}); });
    var lBtn = root.querySelector('#mmLobbyBtn');
    if (lBtn) lBtn.addEventListener('click', function () { API.sfx.click(); API.act('to_lobby', {}); });
  }

  API.registerRenderer('meme', {
    render: function (root, snap) {
      var g = snap.game;
      if (!g) return;
      var me = API.me();
      var isHost = snap.hostId === me.playerId;

      if (g.phase !== lastPhase) {
        if (g.phase === 'creating') API.sfx.day();
        else if (g.phase === 'showcase') API.sfx.reveal();
        else if (g.phase === 'round_results') API.sfx.pop();
        else if (g.phase === 'finished') API.sfx.fanfare();
        lastPhase = g.phase;
      }

      if (g.phase === 'showcase' && g.showcase) {
        var sk = g.showcase.creationId + ':' + (g.showcase.revealed ? '1' : '0');
        if (sk !== lastShowcaseKey) {
          if (g.showcase.revealed) API.sfx.reveal();
          else if (lastShowcaseKey) API.sfx.pop();
          lastShowcaseKey = sk;
        }
      } else {
        lastShowcaseKey = '';
      }

      var sig = JSON.stringify({
        p: g.phase,
        h: isHost,
        pc: snap.players.length,
        cfg: g.config,
        lp: g.livePoolSize,
        ri: g.roundIndex,
        sub: g.submittedIds,
        mc: g.myCreation ? { id: g.myCreation.id, tid: g.myCreation.template.id, rr: g.myCreation.rerollsLeft, s: g.myCreation.submitted } : null,
        sc: g.showcase ? { idx: g.showcase.index, cid: g.showcase.creationId, rev: g.showcase.revealed, vc: g.showcase.votedCount, mv: g.showcase.myVote } : null,
        gl: (g.roundGallery || []).length,
        lb: (g.leaderboard || []).map(function (x) { return x.playerId + ':' + x.score; }),
      });
      if (sig === lastSig) return;
      lastSig = sig;

      if (g.phase === 'lobby') renderLobby(root, snap, g, isHost);
      else if (g.phase === 'creating') renderCreating(root, snap, g, isHost);
      else if (g.phase === 'showcase') renderShowcase(root, g, isHost);
      else if (g.phase === 'round_results') renderRoundResults(root, g, isHost);
      else if (g.phase === 'finished') renderFinished(root, g, isHost);
    },
    onTick: function (root, snap) {
      if (!root || !snap || !snap.game || snap.game.phase !== 'showcase') return;
      var bar = root.querySelector('#mmShowBar');
      var g = snap.game;
      if (!bar || !g.phaseEndsAtMs || !g.showcase) return;
      var totalSec = g.showcase.revealed ? 5 : 14;
      var left = API.timeLeftSec(g.phaseEndsAtMs);
      bar.style.width = Math.max(0, Math.min(100, Math.round((left / totalSec) * 100))) + '%';
    },
  });
})();
`;

export const IMPOSTER_CLIENT_SCRIPT = String.raw`(function () {
  var API = window.PARTY_API;
  if (!API) return;

  API.injectStyle(
    'impExtraCss',
    '.imp-dossier{position:relative;border-radius:18px;padding:18px;border:2px dashed rgba(244,63,94,0.52);cursor:pointer;user-select:none;' +
    'background:linear-gradient(135deg,rgba(45,9,20,0.92),rgba(10,25,47,0.94));transition:transform 0.14s,border-color 0.2s,box-shadow 0.2s;text-align:center}' +
    '.imp-dossier:hover{transform:translateY(-2px);border-color:#f43f5e;box-shadow:0 12px 30px rgba(244,63,94,0.22)}' +
    '.imp-dossier.open.word{border-style:solid;border-color:#38bdf8;background:linear-gradient(135deg,rgba(14,165,233,0.2),rgba(13,20,39,0.96))}' +
    '.imp-dossier.open.imposter{border-style:solid;border-color:#f43f5e;background:linear-gradient(135deg,rgba(244,63,94,0.28),rgba(24,9,18,0.96));box-shadow:0 0 32px rgba(244,63,94,0.28)}' +
    '.imp-secret-word{font-family:var(--display);font-size:clamp(22px,3.6vw,36px);font-weight:900;letter-spacing:0.03em;margin:8px 0;color:#fff;text-shadow:0 2px 18px rgba(56,189,248,0.4)}' +
    '.imp-stamp-red{display:inline-block;padding:4px 14px;border:3px solid #f43f5e;border-radius:8px;color:#fda4af;font-family:var(--mono);font-size:13px;font-weight:900;letter-spacing:0.14em;transform:rotate(-3deg);text-transform:uppercase}' +
    '.imp-turn-strip{display:flex;gap:8px;flex-wrap:wrap}' +
    '.imp-turn-pill{display:inline-flex;align-items:center;gap:6px;padding:6px 10px;border-radius:11px;border:1.5px solid var(--line);background:rgba(255,255,255,0.04);font-size:12px;font-weight:700}' +
    '.imp-turn-pill.active{border-color:#f43f5e;background:rgba(244,63,94,0.2);box-shadow:0 0 18px rgba(244,63,94,0.3);animation:impPulse 0.9s infinite alternate}' +
    '@keyframes impPulse{from{transform:scale(1)}to{transform:scale(1.04)}}' +
    '.imp-tape{display:grid;grid-template-columns:repeat(auto-fill,minmax(175px,1fr));gap:10px}' +
    '.imp-hint-card{padding:11px 13px;border-radius:14px;background:rgba(15,23,42,0.86);border:1.5px solid rgba(255,255,255,0.12);display:flex;flex-direction:column;gap:5px}' +
    '.imp-hint-card.skip{opacity:0.55;border-style:dashed}' +
    '.imp-hint-word{font-family:var(--display);font-size:17px;font-weight:800;color:#f8fafc;word-break:break-word}' +
    '.imp-suspect-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(168px,1fr));gap:12px}' +
    '.imp-suspect{position:relative;overflow:hidden;padding:16px 12px;border-radius:16px;border:2px solid rgba(255,255,255,0.15);background:rgba(15,23,42,0.9);' +
    'display:flex;flex-direction:column;align-items:center;gap:6px;cursor:pointer;transition:transform 0.12s,border-color 0.14s,box-shadow 0.14s;color:#fff}' +
    '.imp-suspect:hover:not(:disabled){transform:translateY(-3px);border-color:#f43f5e;box-shadow:0 12px 24px rgba(244,63,94,0.22)}' +
    '.imp-suspect:disabled{opacity:0.55;cursor:default}' +
    '.imp-suspect.picked{border-color:#f43f5e;background:linear-gradient(180deg,rgba(244,63,94,0.24),rgba(15,23,42,0.95));box-shadow:0 0 0 2px #f43f5e}' +
    '.imp-suspect-stamp{position:absolute;top:12px;right:-18px;transform:rotate(24deg);padding:3px 22px;background:#e11d48;color:#fff;font-family:var(--mono);font-size:9px;font-weight:900;letter-spacing:0.12em;box-shadow:0 3px 10px rgba(0,0,0,0.4)}' +
    '.imp-twist-box{padding:22px;border-radius:18px;border:2px solid #f43f5e;background:linear-gradient(135deg,rgba(244,63,94,0.24),rgba(250,204,21,0.12),rgba(13,20,39,0.96));text-align:center;display:flex;flex-direction:column;gap:12px}' +
    '.imp-bar-track{height:10px;border-radius:999px;background:rgba(255,255,255,0.12);overflow:hidden}' +
    '.imp-bar-fill{height:100%;background:linear-gradient(90deg,#facc15,#f43f5e);transition:width 0.35s linear}' +
    '.imp-podium{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:10px;align-items:end;margin:10px 0}' +
    '.imp-pod{border-radius:16px;padding:14px 10px;text-align:center;border:1.5px solid var(--line);background:rgba(255,255,255,0.05)}' +
    '.imp-pod.r1{border-color:#facc15;background:linear-gradient(180deg,rgba(250,204,21,0.22),rgba(15,23,42,0.92));padding-top:22px}' +
    '.imp-pod.r2{border-color:#cbd5e1;background:linear-gradient(180deg,rgba(203,213,225,0.16),rgba(15,23,42,0.92))}' +
    '.imp-pod.r3{border-color:#fb923c;background:linear-gradient(180deg,rgba(251,146,60,0.16),rgba(15,23,42,0.92))}' +
    '@media(max-width:680px){.imp-podium{grid-template-columns:1fr}}'
  );

  var lastSig = '';
  var lastPhase = '';
  var lastCaseNum = 0;
  var cardOpen = false;
  var hintDraft = '';
  var guessDraft = '';

  function timerHtml(endsAtMs) {
    if (!endsAtMs) return '';
    var sec = API.timeLeftSec(endsAtMs);
    var cls = 'p-timer' + (sec <= 5 && sec > 0 ? ' danger' : sec <= 15 && sec > 5 ? ' warn' : '');
    return '<span class="' + cls + '" data-countdown-ms="' + endsAtMs + '">⏱ ' + API.fmtTimer(sec) + '</span>';
  }

  function findPlayer(snap, pid) {
    var list = (snap && snap.players) || [];
    for (var i = 0; i < list.length; i++) {
      if (list[i].playerId === pid) return list[i];
    }
    return null;
  }

  function renderSecretDossierHtml(g) {
    var card = g.myCard;
    if (!card) return '';
    if (!cardOpen) {
      return '<div class="imp-dossier" id="impDossierToggle" role="button" tabindex="0">' +
        '<div class="imp-stamp-red">СОВЕРШЕННО СЕКРЕТНО · ДЕЛО #' + g.caseNumber + '</div>' +
        '<div style="font-size:20px;font-weight:800;margin-top:10px">🔒 Нажми, чтобы открыть свою карту</div>' +
        '<div class="p-sub">Убедись, что никто не смотрит в твой экран! Категория: <b>' + API.esc(card.category) + '</b></div>' +
      '</div>';
    }
    if (card.kind === 'imposter') {
      return '<div class="imp-dossier open imposter" id="impDossierToggle" role="button" tabindex="0">' +
        '<div class="imp-stamp-red">🚨 ТЫ САМОЗВАНЕЦ!</div>' +
        '<div class="imp-secret-word" style="color:#fda4af">НЕТ СЛОВА</div>' +
        '<div class="p-row" style="justify-content:center">' +
          '<span class="p-badge" style="border-color:#f43f5e">🏷️ Категория: ' + API.esc(card.category) + '</span>' +
          (card.word ? '<span class="p-badge" style="border-color:#facc15">Твоё слово-прикрытие было: ' + API.esc(card.word) + '</span>' : '') +
        '</div>' +
        '<p class="p-sub">Слушай подсказки остальных, вливайся в тему и не спались! (Нажми снова, чтобы скрыть)</p>' +
      '</div>';
    }
    if (card.kind === 'spectator') {
      return '<div class="imp-dossier open word" id="impDossierToggle">' +
        '<div class="p-badge">👀 Ты зритель в этом деле</div>' +
        '<div class="p-sub">Категория: <b>' + API.esc(card.category) + '</b>. Подключишься в следующем деле!</div>' +
      '</div>';
    }
    return '<div class="imp-dossier open word" id="impDossierToggle" role="button" tabindex="0">' +
      '<span class="p-badge" style="border-color:#38bdf8">🏷️ Категория: ' + API.esc(card.category) + '</span>' +
      '<div class="imp-secret-word">' + API.esc(card.word) + '</div>' +
      '<p class="p-sub">Запомни секретное слово и дай тонкую подсказку в 1 слово! (Нажми снова, чтобы скрыть)</p>' +
    '</div>';
  }

  function renderHintTapeHtml(g) {
    var hints = g.hints || [];
    if (!hints.length) {
      return '<div style="text-align:center;padding:18px;color:#94a3b8;border:1px dashed var(--line);border-radius:14px">Доска подсказок пока пуста — ждём первое слово!</div>';
    }
    var byRound = {};
    for (var i = 0; i < hints.length; i++) {
      var r = hints[i].roundNumber || 1;
      if (!byRound[r]) byRound[r] = [];
      byRound[r].push(hints[i]);
    }
    var keys = Object.keys(byRound).sort();
    return keys.map(function (rk) {
      return '<div style="display:flex;flex-direction:column;gap:8px">' +
        '<span class="p-label" style="margin:0">🔎 Круг подсказок #' + rk + '</span>' +
        '<div class="imp-tape">' +
          byRound[rk].map(function (h) {
            return '<div class="imp-hint-card' + (h.skipped ? ' skip' : '') + '">' +
              '<div class="p-row" style="gap:6px">' +
                '<span class="pr-av" style="width:22px;height:22px;font-size:12px;background:' + API.esc(h.color) + '">' + API.esc(h.avatar) + '</span>' +
                '<span style="font-size:12px;font-weight:700;color:#cbd5e1">' + API.esc(h.playerName) + '</span>' +
              '</div>' +
              '<div class="imp-hint-word">' + API.esc(h.text) + '</div>' +
            '</div>';
          }).join('') +
        '</div>' +
      '</div>';
    }).join('');
  }

  function renderLobby(root, snap, g, isHost) {
    var canStart = snap.players.length >= 3;
    var cats = ['all'].concat(g.categories || []);
    root.innerHTML =
      API.inviteBarHtml() +
      '<div class="p-card p-card-glow" style="display:flex;flex-direction:column;gap:16px">' +
        '<div>' +
          '<h1 class="p-h1">🤫 Слово-Самозванец · Word Imposter</h1>' +
          '<p class="p-sub">Все знают тайное слово — кроме Самозванца! По очереди дайте подсказку в 1 слово, не спалите тему и поймайте вруна. В банке <b>' + (g.wordBankSize || 192) + '</b> пар слов!</p>' +
        '</div>' +
        '<div class="p-grid-2">' +
          '<div>' +
            '<span class="p-label">Режим игры</span>' +
            '<div class="p-seg">' +
              '<button type="button" class="' + (g.config.mode === 'classic' ? 'active' : '') + '" data-imp-mode="classic"' + (isHost ? '' : ' disabled') + '>🚨 Классика (знает только тему)</button>' +
              '<button type="button" class="' + (g.config.mode === 'undercover' ? 'active' : '') + '" data-imp-mode="undercover"' + (isHost ? '' : ' disabled') + '>🕶️ Undercover (слово-обманка!)</button>' +
            '</div>' +
          '</div>' +
          '<div>' +
            '<span class="p-label">Самозванцев</span>' +
            '<div class="p-seg">' +
              '<button type="button" class="' + (g.config.imposterCount === 1 ? 'active' : '') + '" data-imp-cnt="1"' + (isHost ? '' : ' disabled') + '>1 Самозванец</button>' +
              '<button type="button" class="' + (g.config.imposterCount === 2 ? 'active' : '') + '" data-imp-cnt="2"' + (isHost ? '' : ' disabled') + '>2 (от 5 игр.)</button>' +
            '</div>' +
          '</div>' +
          '<div>' +
            '<span class="p-label">Кругов подсказок до голосования</span>' +
            '<div class="p-seg">' +
              '<button type="button" class="' + (g.config.rounds === 1 ? 'active' : '') + '" data-imp-rnd="1"' + (isHost ? '' : ' disabled') + '>1 круг (быстро)</button>' +
              '<button type="button" class="' + (g.config.rounds === 2 ? 'active' : '') + '" data-imp-rnd="2"' + (isHost ? '' : ' disabled') + '>2 круга (классика)</button>' +
            '</div>' +
          '</div>' +
          '<div>' +
            '<span class="p-label">Время на подсказку</span>' +
            '<div class="p-seg">' +
              '<button type="button" class="' + (g.config.hintSeconds === 30 ? 'active' : '') + '" data-imp-hs="30"' + (isHost ? '' : ' disabled') + '>30с</button>' +
              '<button type="button" class="' + (g.config.hintSeconds === 45 ? 'active' : '') + '" data-imp-hs="45"' + (isHost ? '' : ' disabled') + '>45с</button>' +
            '</div>' +
          '</div>' +
        '</div>' +
        '<div>' +
          '<span class="p-label">Категория слов</span>' +
          '<div class="p-seg">' +
            cats.map(function (c) {
              var lbl = c === 'all' ? '🎲 Все 8 тем' : c;
              return '<button type="button" class="' + (g.config.category === c ? 'active' : '') + '" data-imp-cat="' + API.esc(c) + '"' + (isHost ? '' : ' disabled') + '>' + API.esc(lbl) + '</button>';
            }).join('') +
          '</div>' +
        '</div>' +
        '<div class="p-between" style="padding-top:8px;border-top:1px solid var(--line)">' +
          '<span class="p-sub" style="margin:0">' + (canStart ? 'Агентов в комнате: <b>' + snap.players.length + '</b>' : '⏳ Для «Слова-Самозванца» нужно минимум <b>3 игрока</b>!') + '</span>' +
          (isHost
            ? '<button type="button" class="p-btn p-btn-red p-btn-lg" id="impStartBtn"' + (canStart ? '' : ' disabled') + '>🤫 Начать допрос!</button>'
            : '<span class="p-badge">👑 Ждём старт от хоста</span>') +
        '</div>' +
      '</div>';

    root.querySelectorAll('[data-imp-mode]').forEach(function (b) {
      b.addEventListener('click', function () { API.sfx.click(); API.act('config', { mode: b.getAttribute('data-imp-mode') }); });
    });
    root.querySelectorAll('[data-imp-cnt]').forEach(function (b) {
      b.addEventListener('click', function () { API.sfx.click(); API.act('config', { imposterCount: Number(b.getAttribute('data-imp-cnt')) }); });
    });
    root.querySelectorAll('[data-imp-rnd]').forEach(function (b) {
      b.addEventListener('click', function () { API.sfx.click(); API.act('config', { rounds: Number(b.getAttribute('data-imp-rnd')) }); });
    });
    root.querySelectorAll('[data-imp-hs]').forEach(function (b) {
      b.addEventListener('click', function () { API.sfx.click(); API.act('config', { hintSeconds: Number(b.getAttribute('data-imp-hs')) }); });
    });
    root.querySelectorAll('[data-imp-cat]').forEach(function (b) {
      b.addEventListener('click', function () { API.sfx.click(); API.act('config', { category: b.getAttribute('data-imp-cat') }); });
    });
    var sBtn = root.querySelector('#impStartBtn');
    if (sBtn) sBtn.addEventListener('click', function () { API.sfx.pop(); API.act('start', {}); });
  }

  function bindDossierToggle(root, snap, g, isHost) {
    var d = root.querySelector('#impDossierToggle');
    if (d) {
      d.addEventListener('click', function () {
        API.sfx.click();
        cardOpen = !cardOpen;
        lastSig = '';
        renderActiveView(root, snap, g, isHost);
      });
    }
  }

  function renderActiveView(root, snap, g, isHost) {
    var me = API.me();

    if (g.phase === 'hints') {
      var curP = findPlayer(snap, g.currentTurnPlayerId);
      var isMyTurn = g.currentTurnPlayerId === me.playerId;

      var turnStrip = (g.turnOrder || []).map(function (pid) {
        var pl = findPlayer(snap, pid);
        if (!pl) return '';
        var act = pid === g.currentTurnPlayerId;
        return '<span class="imp-turn-pill' + (act ? ' active' : '') + '">' +
          API.esc(pl.avatar) + ' ' + API.esc(pl.name) + (act ? ' ✍️' : '') +
        '</span>';
      }).join('');

      root.innerHTML =
        '<div class="p-card p-card-glow" style="display:flex;flex-direction:column;gap:14px">' +
          '<div class="p-between">' +
            '<div class="p-row">' +
              '<span class="p-badge">📁 Дело #' + g.caseNumber + '</span>' +
              '<span class="p-badge">Круг ' + g.currentHintRound + ' / ' + g.totalHintRounds + '</span>' +
              '<span class="p-badge">' + (g.config.mode === 'undercover' ? '🕶️ Undercover' : '🚨 Классика') + '</span>' +
            '</div>' +
            '<div class="p-row">' +
              timerHtml(g.phaseEndsAtMs) +
              (isHost ? '<button type="button" class="p-btn p-btn-ghost p-btn-sm" id="impSkipTurnBtn">⏭️ Пропустить ход</button>' : '') +
            '</div>' +
          '</div>' +
          renderSecretDossierHtml(g) +
          '<div>' +
            '<span class="p-label">Очередь допроса</span>' +
            '<div class="imp-turn-strip">' + turnStrip + '</div>' +
          '</div>' +
          (isMyTurn
            ? '<form id="impHintForm" class="p-card" style="padding:14px;border-color:#f43f5e;background:rgba(244,63,94,0.12);display:flex;flex-direction:column;gap:10px">' +
                '<div class="p-between"><b style="color:#fecdd3">✍️ ТВОЙ ХОД! Напиши 1 тонкую подсказку</b><span class="p-badge">Не пиши само слово!</span></div>' +
                '<div class="p-row">' +
                  '<input class="p-input" id="impHintInp" style="flex:1" maxlength="32" autocomplete="off" placeholder="Одно слово-ассоциация..." value="' + API.esc(hintDraft) + '">' +
                  '<button type="submit" class="p-btn p-btn-red">Отправить →</button>' +
                '</div>' +
              '</form>'
            : '<div class="p-card" style="padding:12px;text-align:center;background:rgba(255,255,255,0.04)">' +
                '⏳ Сейчас придумывает подсказку: <b>' + API.esc(curP ? curP.avatar + ' ' + curP.name : 'Игрок') + '</b>' +
              '</div>') +
          renderHintTapeHtml(g) +
        '</div>';

      bindDossierToggle(root, snap, g, isHost);
      var hintInp = root.querySelector('#impHintInp');
      if (hintInp) {
        hintInp.focus();
        hintInp.setSelectionRange(hintInp.value.length, hintInp.value.length);
        hintInp.addEventListener('input', function () { hintDraft = hintInp.value; });
      }
      var hintForm = root.querySelector('#impHintForm');
      if (hintForm) {
        hintForm.addEventListener('submit', function (ev) {
          ev.preventDefault();
          var val = (hintInp ? hintInp.value : '').trim();
          if (!val) return;
          API.sfx.pop();
          hintDraft = '';
          API.act('submit_hint', { hint: val });
        });
      }
      var skipBtn = root.querySelector('#impSkipTurnBtn');
      if (skipBtn) skipBtn.addEventListener('click', function () { API.sfx.click(); API.act('skip_turn', {}); });
      return;
    }

    if (g.phase === 'discussion') {
      var ready = (g.readyToVoteIds || []).indexOf(me.playerId) >= 0;
      root.innerHTML =
        '<div class="p-card p-card-glow" style="display:flex;flex-direction:column;gap:14px">' +
          '<div class="p-between">' +
            '<div>' +
              '<h2 class="p-h1">🗣️ Обсуждение подозреваемых</h2>' +
              '<p class="p-sub">Сравните подсказки в войсе или чате — чья ассоциация звучит подозрительно?</p>' +
            '</div>' +
            timerHtml(g.phaseEndsAtMs) +
          '</div>' +
          renderSecretDossierHtml(g) +
          renderHintTapeHtml(g) +
          '<div class="p-between" style="padding-top:8px;border-top:1px solid var(--line)">' +
            '<span class="p-badge">Готовы голосовать: ' + (g.readyToVoteIds || []).length + ' / ' + g.expectedVoterCount + '</span>' +
            '<div class="p-row">' +
              '<button type="button" class="p-btn p-btn-red" id="impReadyVoteBtn"' + (ready ? ' disabled' : '') + '>' +
                (ready ? '✓ Ждём остальных' : '🗳️ Готов голосовать!') +
              '</button>' +
              (isHost ? '<button type="button" class="p-btn p-btn-ghost" id="impForceVoteBtn">⚡ Голосовать сейчас</button>' : '') +
            '</div>' +
          '</div>' +
        '</div>';

      bindDossierToggle(root, snap, g, isHost);
      var rBtn = root.querySelector('#impReadyVoteBtn');
      if (rBtn) rBtn.addEventListener('click', function () { API.sfx.pop(); API.act('ready_vote', {}); });
      var fBtn = root.querySelector('#impForceVoteBtn');
      if (fBtn) fBtn.addEventListener('click', function () { API.sfx.click(); API.act('start_voting', {}); });
      return;
    }

    if (g.phase === 'voting') {
      root.innerHTML =
        '<div class="p-card p-card-glow" style="display:flex;flex-direction:column;gap:14px">' +
          '<div class="p-between">' +
            '<div>' +
              '<h2 class="p-h1">🗳️ Выбери Самозванца!</h2>' +
              '<p class="p-sub">Поставь штамп ПОДОЗРЕВАЕМЫЙ на того, кто блефует! Проголосовало: <b>' + (g.votedIds || []).length + '/' + g.expectedVoterCount + '</b></p>' +
            '</div>' +
            '<div class="p-row">' +
              timerHtml(g.phaseEndsAtMs) +
              (isHost ? '<button type="button" class="p-btn p-btn-ghost p-btn-sm" id="impFinishVoteBtn">⏭️ Подвести итог</button>' : '') +
            '</div>' +
          '</div>' +
          '<div class="imp-suspect-grid">' +
            (snap.players || []).map(function (p) {
              var isMe = p.playerId === me.playerId;
              var picked = g.myVoteTargetId === p.playerId;
              var pHints = (g.hints || []).filter(function (h) { return h.playerId === p.playerId; }).map(function (h) { return h.text; });
              return '<button type="button" class="imp-suspect' + (picked ? ' picked' : '') + '" data-imp-vote="' + API.esc(p.playerId) + '"' + (isMe ? ' disabled' : '') + '>' +
                (picked ? '<span class="imp-suspect-stamp">ПОДОЗРЕВАЕМЫЙ</span>' : '') +
                '<span class="pr-av" style="width:46px;height:46px;font-size:24px;background:' + API.esc(p.color) + '">' + API.esc(p.avatar) + '</span>' +
                '<div style="font-weight:800;font-size:14px">' + API.esc(p.name) + (isMe ? ' (ты)' : '') + '</div>' +
                '<div style="font-size:11px;color:#94a3b8">' + API.esc(pHints.join(' · ') || 'нет подсказок') + '</div>' +
              '</button>';
            }).join('') +
          '</div>' +
          renderHintTapeHtml(g) +
        '</div>';

      root.querySelectorAll('[data-imp-vote]').forEach(function (b) {
        b.addEventListener('click', function () {
          API.sfx.pop();
          API.act('vote', { targetId: b.getAttribute('data-imp-vote') });
        });
      });
      var fv = root.querySelector('#impFinishVoteBtn');
      if (fv) fv.addEventListener('click', function () { API.sfx.click(); API.act('skip_turn', {}); });
      return;
    }

    if (g.phase === 'imposter_guess') {
      var caught = g.caughtImposter;
      root.innerHTML =
        '<div class="p-card p-card-glow" style="display:flex;flex-direction:column;gap:14px">' +
          '<div class="imp-twist-box">' +
            '<div class="p-between" style="justify-content:center">' +
              '<span class="imp-stamp-red">🚨 САМОЗВАНЕЦ ПОЙМАН!</span>' +
              timerHtml(g.phaseEndsAtMs) +
            '</div>' +
            '<h1 class="p-h1">' + (caught ? API.esc(caught.avatar + ' ' + caught.name) : 'Самозванец') + ' разоблачён — но у него есть ПОСЛЕДНИЙ ШАНС!</h1>' +
            '<p class="p-sub" style="margin:0;color:#fecdd3">15 секунд и 1 попытка назвать точное тайное слово из категории <b>«' + API.esc(g.category || '') + '»</b> — если угадает, он УКРАДЁТ победу!</p>' +
            '<div class="imp-bar-track"><div class="imp-bar-fill" id="impGuessBar" style="width:100%"></div></div>' +
            (g.canSubmitImposterGuess
              ? '<form id="impGuessForm" class="p-row" style="max-width:480px;margin:6px auto 0;width:100%">' +
                  '<input class="p-input" id="impGuessInp" style="flex:1" maxlength="48" autocomplete="off" placeholder="Введи тайное слово..." value="' + API.esc(guessDraft) + '">' +
                  '<button type="submit" class="p-btn p-btn-gold">💥 УКРАСТЬ ПОБЕДУ!</button>' +
                '</form>'
              : '<div class="p-badge" style="margin:4px auto;border-color:#facc15;font-size:13px;padding:8px 14px">⏳ Затаили дыхание... Самозванец пишет ответ!</div>') +
          '</div>' +
          renderHintTapeHtml(g) +
        '</div>';

      var gInp = root.querySelector('#impGuessInp');
      if (gInp) {
        gInp.focus();
        gInp.setSelectionRange(gInp.value.length, gInp.value.length);
        gInp.addEventListener('input', function () { guessDraft = gInp.value; });
      }
      var gForm = root.querySelector('#impGuessForm');
      if (gForm) {
        gForm.addEventListener('submit', function (ev) {
          ev.preventDefault();
          var val = (gInp ? gInp.value : '').trim();
          if (!val) return;
          API.sfx.pop();
          guessDraft = '';
          API.act('imposter_guess', { guess: val });
        });
      }
      return;
    }

    if (g.phase === 'reveal' && g.reveal) {
      var rv = g.reveal;
      var borderCol = rv.outcome === 'civilians' ? '#34d399' : '#f43f5e';
      var impPlayers = (rv.imposterIds || []).map(function (id) { return findPlayer(snap, id); }).filter(Boolean);

      root.innerHTML =
        '<div class="p-card p-card-glow" style="display:flex;flex-direction:column;gap:16px">' +
          '<div class="p-card" style="text-align:center;border-color:' + borderCol + ';background:linear-gradient(135deg,' + (rv.outcome === 'civilians' ? 'rgba(16,185,129,0.22)' : 'rgba(244,63,94,0.24)') + ',rgba(13,20,39,0.95))">' +
            '<h1 class="p-h1">' + API.esc(rv.headline) + '</h1>' +
            '<p class="p-sub" style="color:#e2e8f0">' + API.esc(rv.subline) + '</p>' +
            '<div class="p-row" style="justify-content:center;margin-top:12px">' +
              '<div class="p-card" style="padding:10px 18px;border-color:#38bdf8">' +
                '<div class="p-label" style="margin-bottom:2px">Тайное слово</div>' +
                '<div style="font-family:var(--display);font-size:22px;font-weight:800;color:#7dd3fc">' + API.esc(rv.secretWord) + '</div>' +
              '</div>' +
              (rv.mode === 'undercover'
                ? '<div class="p-card" style="padding:10px 18px;border-color:#f43f5e">' +
                    '<div class="p-label" style="margin-bottom:2px">Слово-обманка</div>' +
                    '<div style="font-family:var(--display);font-size:22px;font-weight:800;color:#fda4af">' + API.esc(rv.decoyWord) + '</div>' +
                  '</div>'
                : '') +
            '</div>' +
            '<div class="p-row" style="justify-content:center;margin-top:12px">' +
              '<span class="p-badge" style="border-color:#f43f5e">🤫 Самозванец: ' +
                impPlayers.map(function (p) { return API.esc(p.avatar + ' ' + p.name); }).join(', ') +
              '</span>' +
              (rv.imposterGuessText
                ? '<span class="p-badge" style="border-color:#facc15">🎯 Последний шанс: «' + API.esc(rv.imposterGuessText) + '» ' + (rv.imposterGuessCorrect ? '✅' : '❌') + '</span>'
                : '') +
            '</div>' +
          '</div>' +
          '<div class="p-grid-2">' +
            '<div>' +
              '<span class="p-label">🗳️ Итоги голосования</span>' +
              '<div style="display:flex;flex-direction:column;gap:6px">' +
                (rv.votes.length
                  ? rv.votes.map(function (v) {
                      return '<div class="pr-roster-item' + (v.isImposter ? ' me' : '') + '" style="border-color:' + (v.isImposter ? '#f43f5e' : 'var(--line)') + '">' +
                        '<span class="pr-av" style="background:' + API.esc(v.targetColor) + '">' + API.esc(v.targetAvatar) + '</span>' +
                        '<div style="flex:1">' +
                          '<div><b>' + API.esc(v.targetName) + '</b>' + (v.isImposter ? ' <span style="color:#fda4af">🤫 САМОЗВАНЕЦ</span>' : '') + '</div>' +
                          '<div style="font-size:11px;color:#94a3b8">Голоса: ' + API.esc(v.voterNames.join(', ')) + '</div>' +
                        '</div>' +
                        '<span class="p-badge">' + v.count + '</span>' +
                      '</div>';
                    }).join('')
                  : '<div class="p-sub">Голосов не было</div>') +
              '</div>' +
            '</div>' +
            '<div>' +
              '<span class="p-label">🏆 Таблица очков</span>' +
              '<div style="display:flex;flex-direction:column;gap:6px">' +
                (g.leaderboard || []).map(function (e) {
                  return '<div class="pr-roster-item">' +
                    '<b style="min-width:22px;font-family:var(--mono)">#' + e.rank + '</b>' +
                    '<span class="pr-av" style="background:' + API.esc(e.color) + '">' + API.esc(e.avatar) + '</span>' +
                    '<span style="flex:1">' + API.esc(e.name) + '</span>' +
                    (e.delta > 0 ? '<span style="color:#34d399;font-weight:800">+' + e.delta + '</span>' : '') +
                    '<b style="font-family:var(--mono);color:#fde047;min-width:44px;text-align:right">' + e.score + '</b>' +
                  '</div>';
                }).join('') +
              '</div>' +
            '</div>' +
          '</div>' +
          (isHost
            ? '<div class="p-row" style="justify-content:center;padding-top:6px">' +
                '<button type="button" class="p-btn p-btn-red p-btn-lg" id="impNextCaseBtn">▶️ Новое слово (Дело #' + (g.caseNumber + 1) + ')</button>' +
                '<button type="button" class="p-btn p-btn-gold p-btn-lg" id="impFinishBtn">🏁 Итоги партии</button>' +
              '</div>'
            : '<div style="text-align:center"><span class="p-badge">👑 Ждём решение хоста</span></div>') +
        '</div>';

      var nc = root.querySelector('#impNextCaseBtn');
      if (nc) nc.addEventListener('click', function () { API.sfx.pop(); API.act('next_case', {}); });
      var fn = root.querySelector('#impFinishBtn');
      if (fn) fn.addEventListener('click', function () { API.sfx.win(); API.act('finish_game', {}); });
      return;
    }

    if (g.phase === 'finished') {
      var pod = g.podium || [];
      var order = pod.length >= 3 ? [pod[1], pod[0], pod[2]] : pod;
      var medals = { 1: '🥇', 2: '🥈', 3: '🥉' };
      root.innerHTML =
        '<div class="p-card p-card-glow" style="display:flex;flex-direction:column;gap:16px">' +
          '<div style="text-align:center">' +
            '<h1 class="p-h1">🏆 Итоги «Слова-Самозванца»</h1>' +
            '<p class="p-sub">Сыграно дел: <b>' + g.caseNumber + '</b></p>' +
          '</div>' +
          '<div class="imp-podium">' +
            order.map(function (e) {
              return '<div class="imp-pod r' + e.rank + '">' +
                '<div style="font-size:28px">' + (medals[e.rank] || '🏅') + '</div>' +
                '<div style="font-size:32px;margin:4px 0">' + API.esc(e.avatar) + '</div>' +
                '<div style="font-weight:800">' + API.esc(e.name) + '</div>' +
                '<div style="font-family:var(--mono);font-size:18px;font-weight:800;color:#fde047;margin-top:4px">' + e.score + '</div>' +
                '<div style="font-size:11px;color:#cbd5e1;margin-top:4px">🛡️ ' + e.civilianWins + ' · 🤫 ' + e.imposterWins + ' · 💥 ' + e.steals + '</div>' +
              '</div>';
            }).join('') +
          '</div>' +
          '<div style="display:flex;flex-direction:column;gap:6px">' +
            (g.leaderboard || []).map(function (e) {
              return '<div class="pr-roster-item">' +
                '<b style="min-width:22px;font-family:var(--mono)">#' + e.rank + '</b>' +
                '<span class="pr-av" style="background:' + API.esc(e.color) + '">' + API.esc(e.avatar) + '</span>' +
                '<span style="flex:1">' + API.esc(e.name) + '</span>' +
                '<span class="p-badge">🎯 ' + e.sniperVotes + '</span>' +
                '<span class="p-badge">💥 ' + e.steals + '</span>' +
                '<b style="font-family:var(--mono);color:#fde047;min-width:48px;text-align:right">' + e.score + '</b>' +
              '</div>';
            }).join('') +
          '</div>' +
          (isHost
            ? '<div class="p-row" style="justify-content:center;padding-top:6px">' +
                '<button type="button" class="p-btn p-btn-gold p-btn-lg" id="impRematchBtn">🔄 Новая серия</button>' +
                '<button type="button" class="p-btn p-btn-ghost p-btn-lg" id="impLobbyBtn">В лобби</button>' +
              '</div>'
            : '<div style="text-align:center"><span class="p-badge">👑 Ждём решение хоста</span></div>') +
        '</div>';

      var rBtn = root.querySelector('#impRematchBtn');
      if (rBtn) rBtn.addEventListener('click', function () { API.sfx.pop(); API.act('rematch', {}); });
      var lBtn = root.querySelector('#impLobbyBtn');
      if (lBtn) lBtn.addEventListener('click', function () { API.sfx.click(); API.act('to_lobby', {}); });
    }
  }

  API.registerRenderer('imposter', {
    render: function (root, snap) {
      var g = snap.game;
      if (!g) return;
      var me = API.me();
      var isHost = snap.hostId === me.playerId;

      if (g.caseNumber !== lastCaseNum) {
        cardOpen = false;
        hintDraft = '';
        guessDraft = '';
        lastCaseNum = g.caseNumber;
      }

      if (g.phase !== lastPhase) {
        if (g.phase === 'hints') API.sfx.day();
        else if (g.phase === 'discussion') API.sfx.pop();
        else if (g.phase === 'voting') API.sfx.night();
        else if (g.phase === 'imposter_guess') API.sfx.buzz();
        else if (g.phase === 'reveal') API.sfx.reveal();
        else if (g.phase === 'finished') API.sfx.win();
        lastPhase = g.phase;
      }

      var sig = JSON.stringify({
        p: g.phase,
        h: isHost,
        pc: snap.players.length,
        cfg: g.config,
        cn: g.caseNumber,
        turn: g.currentTurnPlayerId,
        hc: (g.hints || []).length,
        rv: (g.readyToVoteIds || []).length,
        vc: (g.votedIds || []).length,
        mv: g.myVoteTargetId,
        ci: g.caughtImposter ? g.caughtImposter.playerId : null,
        rev: g.reveal ? g.reveal.outcome : null,
        co: cardOpen,
        lb: (g.leaderboard || []).map(function (x) { return x.playerId + ':' + x.score; }),
      });
      if (sig === lastSig) return;
      lastSig = sig;

      if (g.phase === 'lobby') renderLobby(root, snap, g, isHost);
      else renderActiveView(root, snap, g, isHost);
    },
    onTick: function (root, snap) {
      if (!root || !snap || !snap.game || snap.game.phase !== 'imposter_guess') return;
      var bar = root.querySelector('#impGuessBar');
      if (!bar || !snap.game.phaseEndsAtMs) return;
      var left = API.timeLeftSec(snap.game.phaseEndsAtMs);
      bar.style.width = Math.max(0, Math.min(100, Math.round((left / 15) * 100))) + '%';
    },
  });
})();
`;

export const TIERLIST_CLIENT_SCRIPT = String.raw`(function () {
  var API = window.PARTY_API;
  if (!API) return;

  API.injectStyle(
    'tlExtraCss',
    '.tl-deck-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(175px,1fr));gap:8px}' +
    '.tl-deck-btn{padding:10px 11px;border-radius:12px;border:1.5px solid var(--line);background:rgba(255,255,255,0.04);' +
    'text-align:left;cursor:pointer;display:flex;flex-direction:column;gap:3px;transition:transform 0.1s,border-color 0.14s,background 0.14s;color:#fff}' +
    '.tl-deck-btn:hover:not(:disabled){transform:translateY(-2px);border-color:#f59e0b}' +
    '.tl-deck-btn.active{border-color:#f59e0b;background:linear-gradient(135deg,rgba(245,158,11,0.22),rgba(168,85,247,0.16))}' +
    '.tl-deck-btn:disabled{opacity:0.65;cursor:default}' +
    '.tl-board{display:flex;flex-direction:column;gap:6px}' +
    '.tl-row{display:grid;grid-template-columns:64px minmax(0,1fr);border-radius:13px;overflow:hidden;border:1.5px solid rgba(255,255,255,0.12);' +
    'background:rgba(10,16,32,0.92);min-height:66px;transition:border-color 0.14s,box-shadow 0.14s,transform 0.1s}' +
    '.tl-row.droppable{cursor:pointer}' +
    '.tl-row.drop-hi{border-color:#fde047;box-shadow:0 0 0 2px #fde047,0 0 20px rgba(250,204,21,0.3)}' +
    '.tl-tier-badge{display:grid;place-items:center;font-family:var(--display);font-size:26px;font-weight:900;color:#090d16;user-select:none}' +
    '.tl-tier-badge.t-S{background:linear-gradient(135deg,#ff4d6d,#fb7185)}' +
    '.tl-tier-badge.t-A{background:linear-gradient(135deg,#fb923c,#f97316)}' +
    '.tl-tier-badge.t-B{background:linear-gradient(135deg,#fde047,#facc15)}' +
    '.tl-tier-badge.t-C{background:linear-gradient(135deg,#4ade80,#22c55e)}' +
    '.tl-tier-badge.t-D{background:linear-gradient(135deg,#38bdf8,#0ea5e9)}' +
    '.tl-tier-badge.t-F{background:linear-gradient(135deg,#c084fc,#9333ea);color:#fff}' +
    '.tl-zone{display:flex;flex-wrap:wrap;align-items:center;gap:7px;padding:8px 10px;min-height:62px}' +
    '.tl-item{display:inline-flex;align-items:center;gap:6px;padding:7px 11px;border-radius:11px;border:1.5px solid rgba(255,255,255,0.2);' +
    'background:linear-gradient(135deg,rgba(30,41,72,0.95),rgba(15,23,42,0.98));font-size:13px;font-weight:800;color:#fff;cursor:grab;user-select:none;' +
    'transition:transform 0.1s,border-color 0.14s,box-shadow 0.14s}' +
    '.tl-item:hover{transform:translateY(-2px);border-color:#facc15}' +
    '.tl-item.selected{border-color:#fde047;background:linear-gradient(135deg,rgba(245,158,11,0.34),rgba(168,85,247,0.3));box-shadow:0 0 0 2px #fde047;transform:scale(1.04)}' +
    '.tl-item.static{cursor:default}' +
    '.tl-item.exact{border-color:#34d399;box-shadow:0 0 12px rgba(52,211,153,0.3)}' +
    '.tl-item.close{border-color:#facc15}' +
    '.tl-tray{padding:12px;border-radius:14px;border:1.5px dashed rgba(245,158,11,0.5);background:rgba(245,158,11,0.06);display:flex;flex-wrap:wrap;gap:8px;min-height:58px}' +
    '.tl-quick-bar{display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;padding:9px 12px;border-radius:12px;' +
    'background:rgba(250,204,21,0.14);border:1.5px solid #facc15}' +
    '.tl-qbtn{width:38px;height:34px;border-radius:9px;border:none;font-family:var(--display);font-weight:900;font-size:14px;cursor:pointer;color:#090d16}' +
    '.tl-awards{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:10px}' +
    '.tl-award{padding:14px;border-radius:16px;border:1.5px solid rgba(245,158,11,0.45);background:linear-gradient(180deg,rgba(245,158,11,0.14),rgba(15,23,42,0.92));display:flex;flex-direction:column;gap:5px}' +
    '.tl-award.fire{border-color:#f43f5e;background:linear-gradient(180deg,rgba(244,63,94,0.18),rgba(15,23,42,0.94))}' +
    '.tl-award.soul{border-color:#34d399;background:linear-gradient(180deg,rgba(52,211,153,0.16),rgba(15,23,42,0.94))}' +
    '.tl-award.alien{border-color:#a855f7;background:linear-gradient(180deg,rgba(168,85,247,0.18),rgba(15,23,42,0.94))}' +
    '.tl-podium{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:10px;align-items:end;margin:10px 0}' +
    '.tl-pod{border-radius:16px;padding:14px 10px;text-align:center;border:1.5px solid var(--line);background:rgba(255,255,255,0.05)}' +
    '.tl-pod.r1{border-color:#facc15;background:linear-gradient(180deg,rgba(250,204,21,0.22),rgba(15,23,42,0.92));padding-top:22px}' +
    '.tl-pod.r2{border-color:#cbd5e1;background:linear-gradient(180deg,rgba(203,213,225,0.16),rgba(15,23,42,0.92))}' +
    '.tl-pod.r3{border-color:#fb923c;background:linear-gradient(180deg,rgba(251,146,60,0.16),rgba(15,23,42,0.92))}' +
    '@media(max-width:720px){.tl-awards,.tl-podium{grid-template-columns:1fr}.tl-row{grid-template-columns:48px minmax(0,1fr)}.tl-tier-badge{font-size:20px}}'
  );

  var TIERS = ['S', 'A', 'B', 'C', 'D', 'F'];
  var TIER_COLORS = { S: '#ff4d6d', A: '#fb923c', B: '#facc15', C: '#4ade80', D: '#38bdf8', F: '#a855f7' };
  var TIER_NUM = { S: 5, A: 4, B: 3, C: 2, D: 1, F: 0 };

  var lastSig = '';
  var lastPhase = '';
  var mountedRankKey = '';
  var draftPlacementsByRound = {};
  var selectedItemId = null;
  var draggingItemId = null;
  var customTitleDraft = '';
  var customItemsDraft = '';
  var inspectPlayerId = null;

  function timerHtml(endsAtMs) {
    if (!endsAtMs) return '';
    var sec = API.timeLeftSec(endsAtMs);
    var cls = 'p-timer' + (sec <= 5 && sec > 0 ? ' danger' : sec <= 15 && sec > 5 ? ' warn' : '');
    return '<span class="' + cls + '" data-countdown-ms="' + endsAtMs + '">⏱ ' + API.fmtTimer(sec) + '</span>';
  }

  function renderSubPills(snap, submittedIds) {
    return (snap.players || []).map(function (p) {
      var done = (submittedIds || []).indexOf(p.playerId) >= 0;
      return '<span class="p-badge" style="border-color:' + (done ? '#34d399' : 'rgba(255,255,255,0.14)') + ';opacity:' + (done ? '1' : '0.55') + '">' +
        API.esc(p.avatar) + ' ' + API.esc(p.name) + (done ? ' ✓' : '') +
      '</span>';
    }).join('');
  }

  function renderLobby(root, snap, g, isHost) {
    mountedRankKey = '';
    var canStart = snap.players.length >= 2;
    var decks = g.builtinDecks || [];
    var cDeck = g.config.customDeck;
    if (cDeck && !customTitleDraft) {
      customTitleDraft = cDeck.title;
      customItemsDraft = (cDeck.items || []).map(function (i) { return i.emoji + ' ' + i.title; }).join(', ');
    }

    root.innerHTML =
      API.inviteBarHtml() +
      '<div class="p-card p-card-glow" style="display:flex;flex-direction:column;gap:16px">' +
        '<div>' +
          '<h1 class="p-h1">🏆 Тир-Лист Споров · S → F</h1>' +
          '<p class="p-sub">Расставьте игры, еду, аниме или свою тему по тирам S–F и узнайте, кто ваша родственная душа, а кто главный инопланетянин в компании!</p>' +
        '</div>' +
        '<div class="p-grid-3">' +
          '<div>' +
            '<span class="p-label">Режим</span>' +
            '<div class="p-seg">' +
              '<button type="button" class="' + (g.config.mode === 'debate' ? 'active' : '') + '" data-tl-mode="debate"' + (isHost ? '' : ' disabled') + '>🗣️ Общий спор</button>' +
              '<button type="button" class="' + (g.config.mode === 'judge' ? 'active' : '') + '" data-tl-mode="judge"' + (isHost ? '' : ' disabled') + '>👑 Угадай судью</button>' +
            '</div>' +
          '</div>' +
          '<div>' +
            '<span class="p-label">Раундов</span>' +
            '<div class="p-seg">' +
              [1, 3, 5].map(function (r) {
                return '<button type="button" class="' + (g.config.rounds === r ? 'active' : '') + '" data-tl-r="' + r + '"' + (isHost ? '' : ' disabled') + '>' + r + '</button>';
              }).join('') +
            '</div>' +
          '</div>' +
          '<div>' +
            '<span class="p-label">Таймер</span>' +
            '<div class="p-seg">' +
              [60, 90, 120].map(function (s) {
                return '<button type="button" class="' + (g.config.rankSeconds === s ? 'active' : '') + '" data-tl-s="' + s + '"' + (isHost ? '' : ' disabled') + '>' + s + 'с</button>';
              }).join('') +
            '</div>' +
          '</div>' +
        '</div>' +
        '<div>' +
          '<span class="p-label">Колода для 1-го раунда (10 встроенных + своя!)</span>' +
          '<div class="tl-deck-grid">' +
            '<button type="button" class="tl-deck-btn' + (g.config.deckId === 'random' ? ' active' : '') + '" data-tl-deck="random"' + (isHost ? '' : ' disabled') + '>' +
              '<b>🎲 Случайные темы</b><span style="font-size:11px;color:#94a3b8">Микс из 10 колод</span>' +
            '</button>' +
            (cDeck
              ? '<button type="button" class="tl-deck-btn' + (g.config.deckId === 'custom' ? ' active' : '') + '" data-tl-deck="custom"' + (isHost ? '' : ' disabled') + '>' +
                  '<b>✨ ' + API.esc(cDeck.title) + '</b><span style="font-size:11px;color:#fde047">Своя · ' + cDeck.items.length + ' шт.</span>' +
                '</button>'
              : '') +
            decks.map(function (d) {
              return '<button type="button" class="tl-deck-btn' + (g.config.deckId === d.id ? ' active' : '') + '" data-tl-deck="' + API.esc(d.id) + '"' + (isHost ? '' : ' disabled') + '>' +
                '<b>' + API.esc(d.emoji) + ' ' + API.esc(d.title) + '</b>' +
                '<span style="font-size:10px;color:#94a3b8;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">' + API.esc(d.preview) + '</span>' +
              '</button>';
            }).join('') +
          '</div>' +
        '</div>' +
        (isHost
          ? '<div class="p-card" style="padding:13px;background:rgba(168,85,247,0.08);border-color:rgba(168,85,247,0.4);display:flex;flex-direction:column;gap:10px">' +
              '<div class="p-between"><span class="p-label" style="margin:0">✨ Создать свой тир-лист (6–10 пунктов через запятую)</span>' +
                (cDeck ? '<button type="button" class="p-btn p-btn-ghost p-btn-sm" id="tlClearCustomBtn">🗑️ Удалить</button>' : '') +
              '</div>' +
              '<div class="p-grid-2">' +
                '<input class="p-input" id="tlCustomTitle" maxlength="48" placeholder="Тема, напр.: Персонажи нашего сервера" value="' + API.esc(customTitleDraft) + '">' +
                '<input class="p-input" id="tlCustomItems" maxlength="320" placeholder="Пункт 1, Пункт 2, Пункт 3, Пункт 4, Пункт 5, Пункт 6..." value="' + API.esc(customItemsDraft) + '">' +
              '</div>' +
              '<div class="p-row"><button type="button" class="p-btn p-btn-gold p-btn-sm" id="tlSaveCustomBtn">✨ Применить свою колоду</button></div>' +
            '</div>'
          : '') +
        '<div class="p-between" style="padding-top:8px;border-top:1px solid var(--line)">' +
          '<span class="p-sub" style="margin:0">' + (canStart ? 'Готово спорить: <b>' + snap.players.length + '</b> игр.' : '⏳ Для «Тир-Листа» нужно минимум <b>2 игрока</b>!') + '</span>' +
          (isHost
            ? '<button type="button" class="p-btn p-btn-gold p-btn-lg" id="tlStartBtn"' + (canStart ? '' : ' disabled') + '>🏆 Начать Тир-Баттл!</button>'
            : '<span class="p-badge">👑 Ждём старт от хоста</span>') +
        '</div>' +
      '</div>';

    root.querySelectorAll('[data-tl-mode]').forEach(function (b) {
      b.addEventListener('click', function () { API.sfx.click(); API.act('config', { mode: b.getAttribute('data-tl-mode') }); });
    });
    root.querySelectorAll('[data-tl-r]').forEach(function (b) {
      b.addEventListener('click', function () { API.sfx.click(); API.act('config', { rounds: Number(b.getAttribute('data-tl-r')) }); });
    });
    root.querySelectorAll('[data-tl-s]').forEach(function (b) {
      b.addEventListener('click', function () { API.sfx.click(); API.act('config', { rankSeconds: Number(b.getAttribute('data-tl-s')) }); });
    });
    root.querySelectorAll('[data-tl-deck]').forEach(function (b) {
      b.addEventListener('click', function () { API.sfx.click(); API.act('config', { deckId: b.getAttribute('data-tl-deck') }); });
    });
    var ct = root.querySelector('#tlCustomTitle');
    var ci = root.querySelector('#tlCustomItems');
    if (ct) ct.addEventListener('input', function () { customTitleDraft = ct.value; });
    if (ci) ci.addEventListener('input', function () { customItemsDraft = ci.value; });
    var saveCustom = root.querySelector('#tlSaveCustomBtn');
    if (saveCustom) {
      saveCustom.addEventListener('click', function () {
        API.sfx.pop();
        API.act('set_custom_deck', { title: ct ? ct.value : customTitleDraft, itemsText: ci ? ci.value : customItemsDraft });
      });
    }
    var clearCustom = root.querySelector('#tlClearCustomBtn');
    if (clearCustom) {
      clearCustom.addEventListener('click', function () {
        API.sfx.click();
        customTitleDraft = '';
        customItemsDraft = '';
        API.act('clear_custom_deck', {});
      });
    }
    var sBtn = root.querySelector('#tlStartBtn');
    if (sBtn) sBtn.addEventListener('click', function () { API.sfx.pop(); API.act('start', {}); });
  }

  function renderRanking(root, snap, g, isHost) {
    var deck = g.activeDeck;
    if (!deck) return;
    var submitted = g.myPlacements !== null;
    var roundKey = g.roundIndex + ':' + deck.id;
    var rankMount = roundKey + ':' + (submitted ? '1' : '0');

    if (mountedRankKey === rankMount && root.querySelector('#tlBoardMount')) {
      // Preserve live tier board & drag state — update only readiness pills & count!
      var pills = root.querySelector('#tlSubPills');
      if (pills) pills.innerHTML = renderSubPills(snap, g.submittedIds);
      var cnt = root.querySelector('#tlSubCnt');
      if (cnt) cnt.textContent = g.submittedCount + '/' + g.expectedCount;
      return;
    }
    mountedRankKey = rankMount;

    if (!draftPlacementsByRound[roundKey]) {
      draftPlacementsByRound[roundKey] = g.myPlacements ? Object.assign({}, g.myPlacements) : {};
    } else if (g.myPlacements) {
      draftPlacementsByRound[roundKey] = Object.assign({}, g.myPlacements);
    }
    var placements = draftPlacementsByRound[roundKey];

    var bannerHtml = '';
    if (g.config.mode === 'judge' && g.judge) {
      bannerHtml = g.isMeJudge
        ? '<div class="p-card" style="padding:12px 15px;border-color:#facc15;background:rgba(250,204,21,0.16)">' +
            '<b>👑 ТЫ СУДЬЯ ЭТОГО РАУНДА!</b> Расставь пункты по своему реальному вкусу — остальные пытаются угадать твои тиры!' +
          '</div>'
        : '<div class="p-card" style="padding:12px 15px;border-color:#a855f7;background:rgba(168,85,247,0.16)">' +
            '<b>🔮 Угадай вкус Судьи:</b> ' + API.esc(g.judge.avatar + ' ' + g.judge.name) + ' · Точный тир <b>+100</b>, соседний тир (±1) <b>+50</b>!' +
          '</div>';
    }

    function paintInteractiveBoard() {
      var placedCount = 0;
      for (var k = 0; k < deck.items.length; k++) {
        if (placements[deck.items[k].id]) placedCount += 1;
      }
      var remaining = deck.items.length - placedCount;
      var selectedItem = null;
      if (selectedItemId) {
        for (var s = 0; s < deck.items.length; s++) {
          if (deck.items[s].id === selectedItemId) { selectedItem = deck.items[s]; break; }
        }
      }

      var rowsHtml = TIERS.map(function (t) {
        var inTier = deck.items.filter(function (it) { return placements[it.id] === t; });
        return '<div class="tl-row' + (submitted ? '' : ' droppable') + '" data-tl-tier="' + t + '">' +
          '<div class="tl-tier-badge t-' + t + '">' + t + '</div>' +
          '<div class="tl-zone" data-tl-zone="' + t + '">' +
            (inTier.length
              ? inTier.map(function (it) {
                  var sel = !submitted && selectedItemId === it.id;
                  return '<span class="tl-item' + (sel ? ' selected' : '') + (submitted ? ' static' : '') + '"' +
                    (submitted ? '' : ' draggable="true"') + ' data-tl-item="' + API.esc(it.id) + '">' +
                    '<span>' + API.esc(it.emoji) + '</span><span>' + API.esc(it.title) + '</span>' +
                  '</span>';
                }).join('')
              : '<span style="font-size:11px;color:#475569;pointer-events:none">' + (submitted ? '—' : 'Кликни или перетащи сюда') + '</span>') +
          '</div>' +
        '</div>';
      }).join('');

      var unplaced = deck.items.filter(function (it) { return !placements[it.id]; });

      var quickHtml = (!submitted && selectedItem)
        ? '<div class="tl-quick-bar">' +
            '<span>Выбрано: <b>' + API.esc(selectedItem.emoji + ' ' + selectedItem.title) + '</b> → выбери тир:</span>' +
            '<div class="p-row" style="gap:5px">' +
              TIERS.map(function (t) {
                return '<button type="button" class="tl-qbtn" data-tl-quick="' + t + '" style="background:' + TIER_COLORS[t] + (t === 'F' ? ';color:#fff' : '') + '">' + t + '</button>';
              }).join('') +
              (placements[selectedItem.id] ? '<button type="button" class="p-btn p-btn-ghost p-btn-sm" data-tl-quick="unplace">↩️</button>' : '') +
            '</div>' +
          '</div>'
        : '';

      var mount = root.querySelector('#tlBoardMount');
      if (!mount) return;
      mount.innerHTML =
        '<div class="tl-board">' + rowsHtml + '</div>' +
        quickHtml +
        (!submitted
          ? '<div>' +
              '<div class="p-between" style="margin-bottom:6px">' +
                '<span class="p-label" style="margin:0">📦 Нераспределённые пункты (' + remaining + ' осталось) · Кликни элемент → кликни строку тира (или перетащи!)</span>' +
                '<button type="button" class="p-btn p-btn-ghost p-btn-sm" id="tlRandomFillBtn">🎲 Раскидать случайно</button>' +
              '</div>' +
              '<div class="tl-tray" id="tlTray">' +
                (unplaced.length
                  ? unplaced.map(function (it) {
                      var sel = selectedItemId === it.id;
                      return '<span class="tl-item' + (sel ? ' selected' : '') + '" draggable="true" data-tl-item="' + API.esc(it.id) + '">' +
                        '<span>' + API.esc(it.emoji) + '</span><span>' + API.esc(it.title) + '</span>' +
                      '</span>';
                    }).join('')
                  : '<span style="color:#34d399;font-weight:700">✅ Все пункты расставлены! Жми «Зафиксировать тир-лист» ниже.</span>') +
              '</div>' +
            '</div>' +
            '<div class="p-between">' +
              '<span class="p-badge">Расставлено: <b>' + placedCount + ' / ' + deck.items.length + '</b></span>' +
              '<button type="button" class="p-btn p-btn-gold p-btn-lg" id="tlSubmitRankBtn"' + (remaining > 0 ? ' disabled' : '') + '>✅ Зафиксировать тир-лист!</button>' +
            '</div>'
          : '<div class="p-between" style="padding:10px 14px;border-radius:12px;border:1.5px solid #34d399;background:rgba(52,211,153,0.12)">' +
              '<b style="color:#6ee7b7">✅ Твой тир-лист принят! Ждём остальных игроков...</b>' +
              '<button type="button" class="p-btn p-btn-ghost p-btn-sm" id="tlUnsubmitBtn">✏️ Изменить</button>' +
            '</div>');

      if (submitted) {
        var unBtn = mount.querySelector('#tlUnsubmitBtn');
        if (unBtn) unBtn.addEventListener('click', function () { API.sfx.click(); API.act('unsubmit_ranking', {}); });
        return;
      }

      // Bind item click + dragstart
      mount.querySelectorAll('[data-tl-item]').forEach(function (el) {
        var iid = el.getAttribute('data-tl-item');
        el.addEventListener('click', function (ev) {
          ev.stopPropagation();
          API.sfx.click();
          selectedItemId = selectedItemId === iid ? null : iid;
          paintInteractiveBoard();
        });
        el.addEventListener('dragstart', function (ev) {
          draggingItemId = iid;
          selectedItemId = iid;
          if (ev.dataTransfer) {
            ev.dataTransfer.setData('text/plain', iid);
            ev.dataTransfer.effectAllowed = 'move';
          }
        });
        el.addEventListener('dragend', function () {
          draggingItemId = null;
          mount.querySelectorAll('.drop-hi').forEach(function (x) { x.classList.remove('drop-hi'); });
        });
      });

      // Bind tier row click + dragover/drop
      mount.querySelectorAll('[data-tl-tier]').forEach(function (row) {
        var tier = row.getAttribute('data-tl-tier');
        row.addEventListener('click', function () {
          if (!selectedItemId) return;
          API.sfx.pop();
          placements[selectedItemId] = tier;
          // Auto-select next unplaced item for super-fast flow!
          var nextUn = null;
          for (var j = 0; j < deck.items.length; j++) {
            if (!placements[deck.items[j].id]) { nextUn = deck.items[j].id; break; }
          }
          selectedItemId = nextUn;
          paintInteractiveBoard();
        });
        row.addEventListener('dragover', function (ev) {
          ev.preventDefault();
          row.classList.add('drop-hi');
        });
        row.addEventListener('dragleave', function () {
          row.classList.remove('drop-hi');
        });
        row.addEventListener('drop', function (ev) {
          ev.preventDefault();
          row.classList.remove('drop-hi');
          var iid = draggingItemId || (ev.dataTransfer && ev.dataTransfer.getData('text/plain'));
          if (!iid) return;
          API.sfx.pop();
          placements[iid] = tier;
          draggingItemId = null;
          selectedItemId = null;
          paintInteractiveBoard();
        });
      });

      // Quick tier buttons
      mount.querySelectorAll('[data-tl-quick]').forEach(function (qb) {
        qb.addEventListener('click', function () {
          if (!selectedItemId) return;
          var qt = qb.getAttribute('data-tl-quick');
          API.sfx.pop();
          if (qt === 'unplace') {
            delete placements[selectedItemId];
          } else {
            placements[selectedItemId] = qt;
          }
          var nextUn = null;
          for (var j = 0; j < deck.items.length; j++) {
            if (!placements[deck.items[j].id]) { nextUn = deck.items[j].id; break; }
          }
          selectedItemId = nextUn;
          paintInteractiveBoard();
        });
      });

      // Tray drop to unplace
      var tray = mount.querySelector('#tlTray');
      if (tray) {
        tray.addEventListener('dragover', function (ev) { ev.preventDefault(); });
        tray.addEventListener('drop', function (ev) {
          ev.preventDefault();
          var iid = draggingItemId || (ev.dataTransfer && ev.dataTransfer.getData('text/plain'));
          if (iid && placements[iid]) {
            API.sfx.click();
            delete placements[iid];
            draggingItemId = null;
            selectedItemId = null;
            paintInteractiveBoard();
          }
        });
      }

      var randBtn = mount.querySelector('#tlRandomFillBtn');
      if (randBtn) {
        randBtn.addEventListener('click', function () {
          API.sfx.click();
          for (var j = 0; j < deck.items.length; j++) {
            if (!placements[deck.items[j].id]) {
              placements[deck.items[j].id] = TIERS[Math.floor(Math.random() * TIERS.length)];
            }
          }
          selectedItemId = null;
          paintInteractiveBoard();
        });
      }

      var subBtn = mount.querySelector('#tlSubmitRankBtn');
      if (subBtn) {
        subBtn.addEventListener('click', function () {
          API.sfx.pop();
          API.act('submit_ranking', { placements: Object.assign({}, placements) });
        });
      }
    }

    root.innerHTML =
      '<div class="p-card p-card-glow" style="display:flex;flex-direction:column;gap:14px">' +
        '<div class="p-between">' +
          '<div class="p-row">' +
            '<span class="p-badge">Раунд ' + g.roundNumber + '/' + g.totalRounds + '</span>' +
            '<h2 class="p-h2">' + API.esc(deck.emoji) + ' ' + API.esc(deck.title) + '</h2>' +
            '<span class="p-badge">Готово: <b id="tlSubCnt">' + g.submittedCount + '/' + g.expectedCount + '</b></span>' +
          '</div>' +
          '<div class="p-row">' +
            timerHtml(g.phaseEndsAtMs) +
            (isHost ? '<button type="button" class="p-btn p-btn-ghost p-btn-sm" id="tlForceRevealBtn">⏭️ Показать итог</button>' : '') +
          '</div>' +
        '</div>' +
        bannerHtml +
        '<div id="tlBoardMount" style="display:flex;flex-direction:column;gap:12px"></div>' +
        '<div class="p-row" id="tlSubPills">' + renderSubPills(snap, g.submittedIds) + '</div>' +
      '</div>';

    // Pre-select first unplaced item for instant 1-tap play
    if (!submitted && !selectedItemId && deck.items.length) {
      for (var i = 0; i < deck.items.length; i++) {
        if (!placements[deck.items[i].id]) { selectedItemId = deck.items[i].id; break; }
      }
    }
    paintInteractiveBoard();

    var frBtn = root.querySelector('#tlForceRevealBtn');
    if (frBtn) frBtn.addEventListener('click', function () { API.sfx.click(); API.act('next', {}); });
  }

  function renderStaticTierBoardHtml(tiersMap, refMap, avgByItem) {
    return '<div class="tl-board">' +
      TIERS.map(function (t) {
        var list = tiersMap[t] || [];
        return '<div class="tl-row">' +
          '<div class="tl-tier-badge t-' + t + '">' + t + '</div>' +
          '<div class="tl-zone">' +
            (list.length
              ? list.map(function (it) {
                  var cls = 'tl-item static';
                  var extra = '';
                  if (refMap && refMap[it.id]) {
                    var dist = Math.abs(TIER_NUM[t] - TIER_NUM[refMap[it.id]]);
                    if (dist === 0) { cls += ' exact'; extra = ' <span style="color:#6ee7b7;font-size:11px">🎯</span>'; }
                    else if (dist === 1) { cls += ' close'; extra = ' <span style="color:#fde047;font-size:11px">±1</span>'; }
                  } else if (avgByItem && avgByItem[it.id] !== undefined) {
                    extra = ' <span style="font-family:var(--mono);font-size:10px;color:#cbd5e1">' + avgByItem[it.id].toFixed(1) + '</span>';
                  }
                  return '<span class="' + cls + '"><span>' + API.esc(it.emoji) + '</span><span>' + API.esc(it.title) + '</span>' + extra + '</span>';
                }).join('')
              : '<span style="font-size:11px;color:#475569">—</span>') +
          '</div>' +
        '</div>';
      }).join('') +
    '</div>';
  }

  function renderReveal(root, g, isHost) {
    mountedRankKey = '';
    var rv = g.reveal;
    if (!rv) return;
    var me = API.me();

    var avgByItem = {};
    var refMap = {};
    for (var i = 0; i < (rv.itemSummaries || []).length; i++) {
      var s = rv.itemSummaries[i];
      avgByItem[s.item.id] = s.avgScore;
      refMap[s.item.id] = s.consensusTier;
    }
    if (rv.mode === 'judge') {
      TIERS.forEach(function (t) {
        (rv.officialTiers[t] || []).forEach(function (it) { refMap[it.id] = t; });
      });
    }

    var players = rv.players || [];
    if (!inspectPlayerId || !players.some(function (p) { return p.playerId === inspectPlayerId; })) {
      var meRow = players.find(function (p) { return p.playerId === me.playerId && !p.isJudge; });
      var firstOther = players.find(function (p) { return !p.isJudge; });
      inspectPlayerId = (meRow || firstOther || players[0] || {}).playerId || null;
    }
    var inspected = players.find(function (p) { return p.playerId === inspectPlayerId; }) || null;
    var inspectedBuckets = { S: [], A: [], B: [], C: [], D: [], F: [] };
    if (inspected) {
      (rv.deck.items || []).forEach(function (it) {
        var t = inspected.placements[it.id] || 'C';
        inspectedBuckets[t].push(it);
      });
    }

    var awardsHtml =
      '<div class="tl-awards">' +
        (rv.controversy
          ? '<div class="tl-award fire">' +
              '<span class="p-label" style="margin:0;color:#fda4af">🔥 Главный раздор</span>' +
              '<div style="font-size:18px;font-weight:800">' + API.esc(rv.controversy.item.emoji + ' ' + rv.controversy.item.title) + '</div>' +
              '<div style="font-size:12px;color:#e2e8f0">Разброс от <b>' + rv.controversy.maxTier + '</b> (' + API.esc(rv.controversy.highPlayers.join(', ')) + ') до <b>' + rv.controversy.minTier + '</b> (' + API.esc(rv.controversy.lowPlayers.join(', ')) + ')</div>' +
            '</div>'
          : '') +
        (rv.soulmates
          ? '<div class="tl-award soul">' +
              '<span class="p-label" style="margin:0;color:#6ee7b7">🤝 Родственные души</span>' +
              '<div style="font-size:16px;font-weight:800">' +
                API.esc(rv.soulmates.p1.avatar + ' ' + rv.soulmates.p1.name) + ' + ' + API.esc(rv.soulmates.p2.avatar + ' ' + rv.soulmates.p2.name) +
              '</div>' +
              '<div style="font-size:12px;color:#a7f3d0">Совпадение вкусов: <b>' + rv.soulmates.similarityPct + '%</b>' + (rv.mode === 'debate' ? ' (+100)' : '') + '</div>' +
            '</div>'
          : '') +
        (rv.alien
          ? '<div class="tl-award alien">' +
              '<span class="p-label" style="margin:0;color:#d8b4fe">👽 Инопланетянин</span>' +
              '<div style="font-size:17px;font-weight:800">' + API.esc(rv.alien.avatar + ' ' + rv.alien.name) + '</div>' +
              '<div style="font-size:12px;color:#e9d5ff">' + API.esc(rv.alien.hottestTake) + (rv.mode === 'debate' ? ' (+100)' : '') + '</div>' +
            '</div>'
          : '') +
      '</div>';

    var boardTitle = rv.mode === 'judge'
      ? '👑 Тир-лист Судьи: ' + API.esc((rv.judgeAvatar || '') + ' ' + (rv.judgeName || ''))
      : '📊 Общий средний тир-лист компании';

    root.innerHTML =
      '<div class="p-card p-card-glow" style="display:flex;flex-direction:column;gap:16px">' +
        '<div class="p-between">' +
          '<div>' +
            '<h2 class="p-h1">' + API.esc(rv.deck.emoji + ' ' + rv.deck.title) + ' — Итоги спора!</h2>' +
            '<p class="p-sub">Раунд ' + g.roundNumber + ' из ' + g.totalRounds + ' · Сравните тир-листы и обсудите горячие тейки!</p>' +
          '</div>' +
          (isHost
            ? '<button type="button" class="p-btn p-btn-gold p-btn-lg" id="tlNextRoundBtn">' +
                (g.roundNumber >= g.totalRounds ? '🏆 Финальные итоги' : '▶️ Следующий раунд') +
              '</button>'
            : '<span class="p-badge">👑 Ждём хоста</span>') +
        '</div>' +
        awardsHtml +
        '<div class="p-grid-2">' +
          '<div style="display:flex;flex-direction:column;gap:8px">' +
            '<span class="p-label" style="margin:0">' + boardTitle + '</span>' +
            renderStaticTierBoardHtml(rv.officialTiers, null, rv.mode === 'debate' ? avgByItem : null) +
          '</div>' +
          '<div style="display:flex;flex-direction:column;gap:8px">' +
            '<div class="p-between">' +
              '<span class="p-label" style="margin:0">🔍 Тир-лист игрока (сравнение)</span>' +
              (inspected ? '<span class="p-badge" style="border-color:#34d399">+' + inspected.roundPoints + ' очк. · ' + inspected.accuracyPct + '%</span>' : '') +
            '</div>' +
            '<div class="p-seg">' +
              players.map(function (p) {
                return '<button type="button" class="' + (p.playerId === inspectPlayerId ? 'active' : '') + '" data-tl-inspect="' + API.esc(p.playerId) + '">' +
                  API.esc(p.avatar + ' ' + p.name) + (p.isJudge ? ' 👑' : '') + ' (+' + p.roundPoints + ')' +
                '</button>';
              }).join('') +
            '</div>' +
            (inspected ? renderStaticTierBoardHtml(inspectedBuckets, inspected.isJudge ? null : refMap, null) : '') +
          '</div>' +
        '</div>' +
        '<div style="display:flex;flex-direction:column;gap:6px">' +
          '<span class="p-label" style="margin:0">🏆 Общий счёт</span>' +
          (g.leaderboard || []).map(function (e) {
            return '<div class="pr-roster-item' + (e.rank === 1 ? ' me' : '') + '">' +
              '<b style="min-width:22px;font-family:var(--mono)">#' + e.rank + '</b>' +
              '<span class="pr-av" style="background:' + API.esc(e.color) + '">' + API.esc(e.avatar) + '</span>' +
              '<span style="flex:1">' + API.esc(e.name) + '</span>' +
              '<span class="p-badge">🎯 ' + e.exactMatches + '</span>' +
              (e.delta > 0 ? '<span style="color:#34d399;font-weight:800">+' + e.delta + '</span>' : '') +
              '<b style="font-family:var(--mono);color:#fde047;min-width:52px;text-align:right">' + e.score + '</b>' +
            '</div>';
          }).join('') +
        '</div>' +
      '</div>';

    root.querySelectorAll('[data-tl-inspect]').forEach(function (b) {
      b.addEventListener('click', function () {
        API.sfx.click();
        inspectPlayerId = b.getAttribute('data-tl-inspect');
        renderReveal(root, g, isHost);
      });
    });
    var nextBtn = root.querySelector('#tlNextRoundBtn');
    if (nextBtn) nextBtn.addEventListener('click', function () { API.sfx.pop(); API.act('next', {}); });
  }

  function renderFinished(root, g, isHost) {
    mountedRankKey = '';
    var pod = g.podium || [];
    var order = pod.length >= 3 ? [pod[1], pod[0], pod[2]] : pod;
    var medals = { 1: '🥇', 2: '🥈', 3: '🥉' };

    root.innerHTML =
      '<div class="p-card p-card-glow" style="display:flex;flex-direction:column;gap:16px">' +
        '<div style="text-align:center">' +
          '<h1 class="p-h1">🏆 Главный критик компании!</h1>' +
          '<p class="p-sub">Итоги Тир-Листа Споров</p>' +
        '</div>' +
        '<div class="tl-podium">' +
          order.map(function (e) {
            return '<div class="tl-pod r' + e.rank + '">' +
              '<div style="font-size:28px">' + (medals[e.rank] || '🏅') + '</div>' +
              '<div style="font-size:32px;margin:4px 0">' + API.esc(e.avatar) + '</div>' +
              '<div style="font-weight:800">' + API.esc(e.name) + '</div>' +
              '<div style="font-family:var(--mono);font-size:18px;font-weight:800;color:#fde047;margin-top:4px">' + e.score + '</div>' +
              '<div style="font-size:11px;color:#cbd5e1;margin-top:4px">🎯 ' + e.exactMatches + ' · 🤝 ' + e.soulmateCount + ' · 👽 ' + e.alienCount + '</div>' +
            '</div>';
          }).join('') +
        '</div>' +
        '<div style="display:flex;flex-direction:column;gap:6px">' +
          (g.leaderboard || []).map(function (e) {
            return '<div class="pr-roster-item">' +
              '<b style="min-width:22px;font-family:var(--mono)">#' + e.rank + '</b>' +
              '<span class="pr-av" style="background:' + API.esc(e.color) + '">' + API.esc(e.avatar) + '</span>' +
              '<span style="flex:1">' + API.esc(e.name) + '</span>' +
              '<span class="p-badge">🎯 ' + e.exactMatches + '</span>' +
              '<span class="p-badge">🤝 ' + e.soulmateCount + '</span>' +
              '<span class="p-badge">👽 ' + e.alienCount + '</span>' +
              '<b style="font-family:var(--mono);color:#fde047;min-width:52px;text-align:right">' + e.score + '</b>' +
            '</div>';
          }).join('') +
        '</div>' +
        (isHost
          ? '<div class="p-row" style="justify-content:center;padding-top:6px">' +
              '<button type="button" class="p-btn p-btn-gold p-btn-lg" id="tlRematchBtn">🔄 Реванш</button>' +
              '<button type="button" class="p-btn p-btn-ghost p-btn-lg" id="tlLobbyBtn">В лобби</button>' +
            '</div>'
          : '<div style="text-align:center"><span class="p-badge">👑 Ждём решение хоста</span></div>') +
      '</div>';

    var rBtn = root.querySelector('#tlRematchBtn');
    if (rBtn) rBtn.addEventListener('click', function () { API.sfx.pop(); API.act('rematch', {}); });
    var lBtn = root.querySelector('#tlLobbyBtn');
    if (lBtn) lBtn.addEventListener('click', function () { API.sfx.click(); API.act('to_lobby', {}); });
  }

  API.registerRenderer('tierlist', {
    render: function (root, snap) {
      var g = snap.game;
      if (!g) return;
      var me = API.me();
      var isHost = snap.hostId === me.playerId;

      if (g.phase !== lastPhase) {
        if (g.phase === 'ranking') API.sfx.day();
        else if (g.phase === 'reveal') API.sfx.reveal();
        else if (g.phase === 'finished') API.sfx.win();
        lastPhase = g.phase;
      }

      var sig = JSON.stringify({
        p: g.phase,
        h: isHost,
        pc: snap.players.length,
        cfg: g.config,
        ri: g.roundIndex,
        ad: g.activeDeck ? g.activeDeck.id : null,
        jg: g.judge ? g.judge.playerId : null,
        mp: g.myPlacements !== null,
        sub: g.submittedIds,
        rev: g.reveal ? g.reveal.deck.id : null,
        lb: (g.leaderboard || []).map(function (x) { return x.playerId + ':' + x.score; }),
      });
      if (sig === lastSig) return;
      lastSig = sig;

      if (g.phase === 'lobby') renderLobby(root, snap, g, isHost);
      else if (g.phase === 'ranking') renderRanking(root, snap, g, isHost);
      else if (g.phase === 'reveal') renderReveal(root, g, isHost);
      else if (g.phase === 'finished') renderFinished(root, g, isHost);
    },
  });
})();
`;
