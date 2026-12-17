/**
 * Клиентские скрипты для 4 аркадных/вечериночных игр хаба `/games`:
 * 1. `DRAW_CLIENT_SCRIPT` — Крокодил (живой HTML5-холст + SSE штрихи)
 * 2. `WAVELENGTH_CLIENT_SCRIPT` — Длина Волны (интерактивный SVG-циферблат)
 * 3. `QUIZ_CLIENT_SCRIPT` — Квиз-Баттл (Kahoot-style с прогресс-баром и стриками)
 * 4. `BLUFF_CLIENT_SCRIPT` — Блеф-Шоу (Fibbage: выдумывание лжи, лайки и награды)
 *
 * Все скрипты: vanilla ES2020, без внешних зависимостей, с `lastSig`-защитой от
 * перерисовки при сообщениях чата и сохранением фокуса/холста.
 */

export const DRAW_CLIENT_SCRIPT = String.raw`(function () {
  var API = window.PARTY_API;
  if (!API) return;

  API.injectStyle(
    'drwExtraCss',
    '.drw-lobby-cover{display:flex;flex-direction:column;align-items:center;gap:14px;text-align:center;padding:24px 18px 20px;border-radius:14px;' +
    'background:linear-gradient(180deg,#ffffff 0%,#fffdf5 100%);border:2.5px solid #1e293b;box-shadow:6px 6px 0 #1e293b;color:#1e293b}' +
    '.drw-lobby-svg{width:min(310px,92%);height:auto}' +
    '.drw-lobby-pills{display:flex;flex-wrap:wrap;justify-content:center;gap:8px}' +
    '.drw-doodle-pill{display:inline-flex;align-items:center;gap:6px;padding:5px 11px;border-radius:10px;border:2px solid #1e293b;background:#fef08a;' +
    'color:#1e293b;font-size:12px;font-weight:800;box-shadow:2px 2px 0 #1e293b;transform:rotate(-1.2deg)}' +
    '.drw-doodle-pill.b{background:#e0f2fe;transform:rotate(1.1deg)}' +
    '.drw-doodle-pill.c{background:#ffe4e6;transform:rotate(-0.6deg)}' +
    '.drw-word-banner,body[data-game="draw"] .drw-word-banner.drw-sticky-note{position:relative;display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center;' +
    'padding:16px 20px 13px;margin:4px auto 2px;width:min(100%,640px);border-radius:6px;background:linear-gradient(180deg,#fef08a 0%,#fde047 100%);' +
    'border:2.5px solid #1e293b;box-shadow:4px 5px 0 #1e293b;transform:rotate(-0.8deg);gap:4px;color:#1e293b}' +
    '.drw-word-banner.drw-sticky-note::before{content:"";position:absolute;top:-10px;left:50%;transform:translateX(-50%) rotate(1.6deg);' +
    'width:74px;height:18px;border-radius:2px;background:rgba(255,255,255,0.72);border:1.5px solid rgba(30,41,59,0.28);pointer-events:none}' +
    'body[data-game="draw"] .drw-word-banner.drw-sticky-note.guessed{background:linear-gradient(180deg,#dcfce7 0%,#bbf7d0 100%);border-color:#15803d}' +
    '.drw-word-text,body[data-game="draw"] .drw-word-banner.drw-sticky-note .drw-word-text{font-family:var(--mono);font-size:clamp(20px,3.2vw,32px);font-weight:900;letter-spacing:0.12em;white-space:pre-wrap;color:#1e293b;text-shadow:none}' +
    '.drw-word-sub,body[data-game="draw"] .drw-word-banner.drw-sticky-note .drw-word-sub{font-size:12px;color:#334155;font-weight:800}' +
    '.drw-word-banner.guessed .drw-word-text{color:#14532d}' +
    '.drw-word-banner.guessed .drw-word-sub{color:#15803d}' +
    '.drw-sketch-pad{position:relative;padding-top:15px}' +
    '.drw-spiral-rings{position:absolute;top:0;left:18px;right:18px;height:26px;z-index:4;pointer-events:none;' +
    'background:repeating-linear-gradient(90deg,transparent 0 11px,#475569 11px 15px,#e2e8f0 15px 17px,#1e293b 17px 20px,transparent 20px 36px);' +
    'mask-image:linear-gradient(to bottom,#000 0 18px,transparent 18px);-webkit-mask-image:linear-gradient(to bottom,#000 0 18px,transparent 18px)}' +
    '.drw-spiral-rings::after{content:"";position:absolute;left:0;right:0;top:16px;height:9px;' +
    'background:repeating-linear-gradient(90deg,transparent 0 10px,rgba(30,41,59,0.22) 10px 21px,transparent 21px 36px);border-radius:999px}' +
    '.drw-pick-grid{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:12px;margin-top:14px}' +
    '.drw-pick-card{padding:22px 14px;border-radius:14px;border:2.5px solid #1e293b;box-shadow:4px 4px 0 #1e293b;cursor:pointer;' +
    'display:flex;flex-direction:column;align-items:center;gap:6px;color:#ffffff;font-weight:800;transition:transform 0.14s,box-shadow 0.14s,filter 0.14s}' +
    '.drw-pick-card:hover{transform:translateY(-3px) scale(1.02);filter:brightness(1.06);box-shadow:6px 6px 0 #1e293b}' +
    '.drw-pick-card.p0{background:linear-gradient(135deg,#f43f5e,#be123c)}' +
    '.drw-pick-card.p1{background:linear-gradient(135deg,#0284c7,#1d4ed8)}' +
    '.drw-pick-card.p2{background:linear-gradient(135deg,#f59e0b,#b45309)}' +
    '.drw-toolbar,body[data-game="draw"] .drw-toolbar.drw-tray{display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap;padding:12px 14px 10px;' +
    'border-radius:14px;background:#fef9ef;border:2px solid #1e293b;box-shadow:4px 4px 0 #1e293b;color:#1e293b}' +
    '.drw-toolbar.drw-tray .drw-tools{gap:7px;align-items:flex-end;padding-top:4px}' +
    '.drw-toolbar.drw-tray .drw-col{width:28px;height:28px;border-radius:50%;border:2px solid #1e293b;box-shadow:0 3px 0 rgba(30,41,59,0.34),inset 0 2px 3px rgba(255,255,255,0.45);' +
    'transition:transform 0.14s cubic-bezier(0.22,1,0.36,1),box-shadow 0.14s}' +
    '.drw-toolbar.drw-tray .drw-col:hover{transform:translateY(-3px)}' +
    '.drw-toolbar.drw-tray .drw-col.active{transform:translateY(-6px) scale(1.1);border-color:#1e293b;box-shadow:0 7px 0 #1e293b,0 0 0 2px #ffffff}' +
    '.drw-toolbar.drw-tray .drw-col.drw-eraser{width:46px;height:28px;border-radius:7px;background:linear-gradient(125deg,#f9a8d4 0 58%,#60a5fa 58% 100%) !important;' +
    'display:inline-grid;place-items:center;font-size:12px;line-height:1;color:#1e293b;font-weight:800}' +
    '.drw-size-btn{width:34px;height:34px;border-radius:10px;border:2px solid #1e293b;background:#ffffff;' +
    'display:grid;place-items:center;cursor:pointer;box-shadow:2px 2px 0 rgba(30,41,59,0.22);transition:transform 0.1s,border-color 0.12s,background 0.12s}' +
    '.drw-size-btn.active{border-color:#0284c7;background:#bae6fd;transform:translateY(-3px) scale(1.06);box-shadow:2px 4px 0 #1e293b}' +
    '.drw-size-dot{border-radius:50%;background:#1e293b;display:block}' +
    '.drw-guess-bar{display:flex;gap:8px;align-items:center}' +
    '.drw-guess-bar input{flex:1}' +
    '.drw-guess-feedback{font-size:12px;font-weight:800;min-height:18px;margin-top:4px;color:#b45309}' +
    '.drw-guessed-ok{padding:12px 16px;border-radius:12px;border:2px solid #15803d;background:#dcfce7;text-align:center;font-weight:800;color:#14532d;box-shadow:3px 3px 0 #15803d}' +
    '.drw-score-strip{display:flex;gap:8px;flex-wrap:wrap}' +
    '.drw-score-chip{display:inline-flex;align-items:center;gap:6px;padding:6px 10px;border-radius:10px;' +
    'background:#fffdf7;border:2px solid #1e293b;color:#1e293b;font-size:12px;font-weight:800}' +
    '.drw-score-chip.guessed{border-color:#15803d;background:#dcfce7;color:#14532d}' +
    '.drw-score-chip.drawer{border-color:#e11d48;background:#ffe4e6;color:#9f1239}' +
    '.drw-score-pts{font-family:var(--mono);color:#0369a1;font-weight:900}' +
    '.drw-score-delta{font-family:var(--mono);color:#15803d;font-weight:900}' +
    '.drw-podium{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:10px;align-items:end;margin:14px 0}' +
    '.drw-pod-col{border-radius:14px;padding:14px 10px;text-align:center;border:2.5px solid #1e293b;background:#fffdf7;color:#1e293b;box-shadow:4px 4px 0 #1e293b}' +
    '.drw-pod-col.r1{background:#fef08a;padding-top:22px}' +
    '.drw-pod-col.r2{background:#e0f2fe}' +
    '.drw-pod-col.r3{background:#ffedd5}' +
    '@media(max-width:640px){.drw-pick-grid,.drw-podium{grid-template-columns:1fr}}'
  );

  var PALETTE = [
    { hex: '#111827', name: 'Чёрный' },
    { hex: '#ffffff', name: 'Ластик (белый)', eraser: true },
    { hex: '#ef4444', name: 'Красный' },
    { hex: '#f97316', name: 'Оранжевый' },
    { hex: '#facc15', name: 'Жёлтый' },
    { hex: '#22c55e', name: 'Зелёный' },
    { hex: '#06b6d4', name: 'Бирюзовый' },
    { hex: '#3b82f6', name: 'Синий' },
    { hex: '#a855f7', name: 'Фиолетовый' },
    { hex: '#ec4899', name: 'Розовый' },
    { hex: '#92400e', name: 'Коричневый' },
    { hex: '#64748b', name: 'Серый' },
  ];
  var SIZES = [3, 7, 14, 24];
  var CANVAS_W = 1280;
  var CANVAS_H = 800;
  var WIDTH_SCALE = CANVAS_W / 960;

  var lastSig = '';
  var lastPhase = '';
  var prevHasGuessed = false;
  var mountedDrawKey = '';

  var canvasEl = null;
  var ctx = null;
  var currentColor = '#111827';
  var currentSize = 7;
  var isDrawingNow = false;
  var activePointerId = null;
  var activePts = [];
  var strokeSeq = 0;
  var renderedStrokeIds = {};
  var cachedStrokes = [];
  var latestSnap = null;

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

  function clearCanvasSurface(c, context) {
    if (!c || !context) return;
    context.save();
    context.fillStyle = '#ffffff';
    context.fillRect(0, 0, c.width, c.height);
    context.restore();
  }

  function paintStrokeOn(context, w, h, stroke) {
    if (!context || !stroke || !stroke.pts || !stroke.pts.length) return;
    var pts = stroke.pts;
    var lw = Math.max(1.5, (Number(stroke.size) || 6) * (w / 960));
    context.save();
    context.strokeStyle = stroke.color || '#111827';
    context.fillStyle = stroke.color || '#111827';
    context.lineWidth = lw;
    context.lineCap = 'round';
    context.lineJoin = 'round';

    if (pts.length === 1) {
      context.beginPath();
      context.arc(pts[0][0] * w, pts[0][1] * h, lw / 2, 0, Math.PI * 2);
      context.fill();
      context.restore();
      return;
    }

    context.beginPath();
    context.moveTo(pts[0][0] * w, pts[0][1] * h);
    if (pts.length === 2) {
      context.lineTo(pts[1][0] * w, pts[1][1] * h);
    } else {
      for (var i = 1; i < pts.length - 1; i++) {
        var mx = ((pts[i][0] + pts[i + 1][0]) * 0.5) * w;
        var my = ((pts[i][1] + pts[i + 1][1]) * 0.5) * h;
        context.quadraticCurveTo(pts[i][0] * w, pts[i][1] * h, mx, my);
      }
      var last = pts[pts.length - 1];
      context.lineTo(last[0] * w, last[1] * h);
    }
    context.stroke();
    context.restore();
  }

  function fullRepaintStrokes(strokes) {
    if (!canvasEl || !ctx) return;
    clearCanvasSurface(canvasEl, ctx);
    renderedStrokeIds = {};
    cachedStrokes = [];
    var list = Array.isArray(strokes) ? strokes : [];
    for (var i = 0; i < list.length; i++) {
      var s = list[i];
      if (!s) continue;
      paintStrokeOn(ctx, canvasEl.width, canvasEl.height, s);
      if (s.id) renderedStrokeIds[s.id] = true;
      cachedStrokes.push(s);
    }
  }

  function appendLiveStroke(stroke) {
    if (!stroke || !stroke.pts || !stroke.pts.length) return;
    if (stroke.id && renderedStrokeIds[stroke.id]) return;
    if (stroke.id) renderedStrokeIds[stroke.id] = true;
    cachedStrokes.push(stroke);
    if (canvasEl && ctx) {
      paintStrokeOn(ctx, canvasEl.width, canvasEl.height, stroke);
    }
  }

  API.onCustomEvent('draw_stroke', function (stroke) {
    appendLiveStroke(stroke);
  });

  API.onCustomEvent('draw_clear_reload', function (d) {
    var list = d && Array.isArray(d.strokes) ? d.strokes : [];
    fullRepaintStrokes(list);
  });

  function sendStrokeChunk(pts) {
    if (!pts || !pts.length) return;
    var localId = 'c' + (++strokeSeq) + '_' + Math.random().toString(36).slice(2, 7);
    var payload = {
      id: localId,
      color: currentColor,
      size: currentSize,
      pts: pts.map(function (p) {
        return [Math.round(p[0] * 10000) / 10000, Math.round(p[1] * 10000) / 10000];
      }),
    };
    renderedStrokeIds[localId] = true;
    cachedStrokes.push(payload);
    API.act('stroke', payload).catch(function () {});
  }

  function normCoords(e, el) {
    var r = el.getBoundingClientRect();
    var x = r.width > 0 ? (e.clientX - r.left) / r.width : 0;
    var y = r.height > 0 ? (e.clientY - r.top) / r.height : 0;
    if (x < 0) x = 0; else if (x > 1) x = 1;
    if (y < 0) y = 0; else if (y > 1) y = 1;
    return [x, y];
  }

  function bindCanvasDrawing(el) {
    el.addEventListener('pointerdown', function (e) {
      if (!latestSnap || !latestSnap.game || !latestSnap.game.isDrawer || latestSnap.game.phase !== 'drawing') return;
      if (e.button !== undefined && e.button !== 0 && e.pointerType === 'mouse') return;
      e.preventDefault();
      isDrawingNow = true;
      activePointerId = e.pointerId;
      try { el.setPointerCapture(e.pointerId); } catch (err) {}
      var pt = normCoords(e, el);
      activePts = [pt];
      paintStrokeOn(ctx, el.width, el.height, { color: currentColor, size: currentSize, pts: [pt] });
    });

    el.addEventListener('pointermove', function (e) {
      if (!isDrawingNow || e.pointerId !== activePointerId) return;
      e.preventDefault();
      var pt = normCoords(e, el);
      var prev = activePts[activePts.length - 1];
      if (prev) {
        var dx = pt[0] - prev[0];
        var dy = pt[1] - prev[1];
        if (dx * dx + dy * dy < 0.000006) return;
      }
      activePts.push(pt);
      if (ctx && prev) {
        ctx.save();
        ctx.strokeStyle = currentColor;
        ctx.lineWidth = Math.max(1.5, currentSize * WIDTH_SCALE);
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';
        ctx.beginPath();
        ctx.moveTo(prev[0] * el.width, prev[1] * el.height);
        ctx.lineTo(pt[0] * el.width, pt[1] * el.height);
        ctx.stroke();
        ctx.restore();
      }
      if (activePts.length >= 45) {
        var chunk = activePts.slice();
        activePts = [chunk[chunk.length - 1]];
        sendStrokeChunk(chunk);
      }
    });

    function finishStroke(e) {
      if (!isDrawingNow || e.pointerId !== activePointerId) return;
      isDrawingNow = false;
      activePointerId = null;
      try { el.releasePointerCapture(e.pointerId); } catch (err) {}
      if (activePts.length > 0) {
        var chunk = activePts.slice();
        activePts = [];
        sendStrokeChunk(chunk);
      }
    }

    el.addEventListener('pointerup', finishStroke);
    el.addEventListener('pointercancel', finishStroke);
  }

  function renderWordBannerInner(g) {
    if (g.isDrawer) {
      return '<span class="drw-word-sub">🎨 ТЫ РИСУЕШЬ СЛОВО</span>' +
        '<div class="drw-word-text">' + API.esc((g.word || '').toUpperCase()) + '</div>' +
        '<span class="drw-word-sub">Не пиши слово в чат и не рисуй буквы!</span>';
    }
    if (g.hasGuessed) {
      return '<span class="drw-word-sub">✅ ТЫ УГАДАЛ СЛОВО!</span>' +
        '<div class="drw-word-text">' + API.esc((g.word || '').toUpperCase()) + '</div>' +
        '<span class="drw-word-sub">Ждём остальных игроков — без спойлеров в чат!</span>';
    }
    var lenInfo = g.wordPartLengths && g.wordPartLengths.length > 1
      ? g.wordPartLengths.join(' + ') + ' · ' + g.wordLength + ' букв'
      : g.wordLength + ' букв';
    return '<span class="drw-word-sub">🔍 УГАДАЙ СЛОВО' + (g.hintStage > 0 ? ' · 💡 Подсказка открыта!' : '') + '</span>' +
      '<div class="drw-word-text">' + API.esc(g.wordMask || '_ _ _') + '</div>' +
      '<span class="drw-word-sub">(' + API.esc(lenInfo) + ')</span>';
  }

  function renderMiniScoresHtml(snap, g) {
    return (g.leaderboard || []).map(function (entry) {
      var isDr = entry.playerId === g.drawerId;
      var guessed = (g.guessedIds || []).indexOf(entry.playerId) >= 0;
      var cls = 'drw-score-chip' + (isDr ? ' drawer' : guessed ? ' guessed' : '');
      var badge = isDr ? '🎨' : guessed ? '✅' : '';
      return '<div class="' + cls + '">' +
        '<span>' + API.esc(entry.avatar) + '</span>' +
        '<span>' + API.esc(entry.name) + '</span>' +
        (badge ? '<span>' + badge + '</span>' : '') +
        '<b class="drw-score-pts">' + entry.score + '</b>' +
        (entry.roundPoints > 0 ? '<span class="drw-score-delta">+' + entry.roundPoints + '</span>' : '') +
      '</div>';
    }).join('');
  }

  function patchDrawingDom(root, snap, g) {
    var drawer = findPlayer(snap, g.drawerId);
    var drawerName = drawer ? (drawer.avatar + ' ' + drawer.name) : 'Художник';
    var nonDrawers = Math.max(0, (snap.players || []).length - 1);

    var hdr = root.querySelector('#drwHeaderInfo');
    if (hdr) {
      hdr.innerHTML =
        '<div class="p-row">' +
          '<span class="p-badge">Раунд ' + g.roundNumber + ' / ' + g.totalRounds + '</span>' +
          '<span class="p-badge">Ход ' + g.turnNumber + ' / ' + g.totalTurns + '</span>' +
          '<span class="p-badge" style="border-color:#e11d48;background:#ffe4e6;color:#9f1239">🎨 ' + API.esc(drawerName) + '</span>' +
          '<span class="p-badge" style="border-color:#15803d;background:#dcfce7;color:#14532d">✅ ' + (g.guessedIds ? g.guessedIds.length : 0) + ' / ' + nonDrawers + '</span>' +
        '</div>' +
        '<div class="p-row">' + timerHtml(g.phaseEndsAtMs) + '</div>';
    }

    var wb = root.querySelector('#drwWordBanner');
    if (wb) {
      wb.classList.toggle('guessed', !g.isDrawer && !!g.hasGuessed);
      wb.innerHTML = renderWordBannerInner(g);
    }

    var sc = root.querySelector('#drwStrokeCount');
    if (sc) sc.textContent = (g.strokes ? g.strokes.length : 0) + ' / ' + (g.maxStrokes || 350);

    var mb = root.querySelector('#drwMiniBoard');
    if (mb) mb.innerHTML = renderMiniScoresHtml(snap, g);

    var gw = root.querySelector('#drwGuessWrap');
    if (gw && !g.isDrawer) {
      var hasForm = !!gw.querySelector('#drwGuessForm');
      if (g.hasGuessed && hasForm) {
        gw.innerHTML = '<div class="drw-guessed-ok">🎉 Отлично! Ты угадал слово — болеем за остальных!</div>';
      }
    }

    // Sync any strokes missed on reconnect/network hiccup
    if (g.strokes && canvasEl && ctx) {
      if (!g.isDrawer) {
        var srvIds = {};
        for (var i = 0; i < g.strokes.length; i++) {
          if (g.strokes[i] && g.strokes[i].id) srvIds[g.strokes[i].id] = true;
        }
        var needReload = false;
        for (var j = 0; j < cachedStrokes.length; j++) {
          if (cachedStrokes[j] && cachedStrokes[j].id && !srvIds[cachedStrokes[j].id]) {
            needReload = true;
            break;
          }
        }
        if (needReload) {
          fullRepaintStrokes(g.strokes);
        } else {
          for (var k = 0; k < g.strokes.length; k++) {
            appendLiveStroke(g.strokes[k]);
          }
        }
      }
    }
  }

  function mountDrawingDom(root, snap, g) {
    isDrawingNow = false;
    activePointerId = null;
    activePts = [];

    var toolsHtml = '';
    if (g.isDrawer) {
      var colsHtml = PALETTE.map(function (c) {
        var active = c.hex === currentColor ? ' active' : '';
        if (c.eraser) {
          return '<button type="button" class="drw-col drw-eraser' + active + '" data-drw-col="' + c.hex + '" title="' + API.esc(c.name) + '">🧽</button>';
        }
        return '<button type="button" class="drw-col' + active + '" data-drw-col="' + c.hex + '" title="' + API.esc(c.name) + '" style="background:' + c.hex + '"></button>';
      }).join('');
      var sizesHtml = SIZES.map(function (sz) {
        var active = sz === currentSize ? ' active' : '';
        var dot = Math.max(4, Math.min(22, sz));
        return '<button type="button" class="drw-size-btn' + active + '" data-drw-sz="' + sz + '" title="Кисть ' + sz + 'px">' +
          '<span class="drw-size-dot" style="width:' + dot + 'px;height:' + dot + 'px"></span></button>';
      }).join('');
      toolsHtml =
        '<div class="drw-toolbar drw-tray">' +
          '<div class="drw-tools">' + colsHtml + '</div>' +
          '<div class="p-row" style="gap:6px">' + sizesHtml + '</div>' +
          '<div class="p-row" style="gap:6px">' +
            '<span class="p-badge" id="drwStrokeCount">0 / ' + (g.maxStrokes || 350) + '</span>' +
            '<button type="button" class="p-btn p-btn-ghost p-btn-sm" id="drwUndoBtn">↩️ Отменить</button>' +
            '<button type="button" class="p-btn p-btn-red p-btn-sm" id="drwClearBtn">🗑️ Очистить</button>' +
          '</div>' +
        '</div>';
    }

    var guessHtml = '';
    if (!g.isDrawer) {
      guessHtml = '<div id="drwGuessWrap">' + (g.hasGuessed
        ? '<div class="drw-guessed-ok">🎉 Отлично! Ты угадал слово — болеем за остальных!</div>'
        : '<form class="drw-guess-bar" id="drwGuessForm">' +
            '<input class="p-input" id="drwGuessInput" placeholder="Введи догадку сюда или прямо в чат справа..." maxlength="120" autocomplete="off">' +
            '<button type="submit" class="p-btn p-btn-gold">💡 Угадать слово</button>' +
          '</form><div class="drw-guess-feedback" id="drwGuessFeedback"></div>') + '</div>';
    }

    root.innerHTML =
      '<div class="p-card p-card-glow" style="display:flex;flex-direction:column;gap:12px">' +
        '<div class="p-between" id="drwHeaderInfo"></div>' +
        '<div class="drw-word-banner drw-sticky-note' + (!g.isDrawer && g.hasGuessed ? ' guessed' : '') + '" id="drwWordBanner"></div>' +
        '<div class="drw-sketch-pad">' +
          '<div class="drw-spiral-rings" aria-hidden="true"></div>' +
          '<div class="drw-canvas-wrap">' +
            '<canvas id="drwCanvas" width="' + CANVAS_W + '" height="' + CANVAS_H + '"' + (g.isDrawer ? '' : ' style="cursor:default"') + '></canvas>' +
          '</div>' +
        '</div>' +
        toolsHtml +
        guessHtml +
        '<div class="drw-score-strip" id="drwMiniBoard"></div>' +
      '</div>';

    canvasEl = root.querySelector('#drwCanvas');
    ctx = canvasEl ? canvasEl.getContext('2d') : null;
    fullRepaintStrokes(g.strokes || []);
    if (canvasEl && g.isDrawer) {
      bindCanvasDrawing(canvasEl);
    }

    root.querySelectorAll('[data-drw-col]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        API.sfx.click();
        currentColor = btn.getAttribute('data-drw-col') || '#111827';
        root.querySelectorAll('[data-drw-col]').forEach(function (b) {
          b.classList.toggle('active', b === btn);
        });
      });
    });

    root.querySelectorAll('[data-drw-sz]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        API.sfx.click();
        currentSize = Number(btn.getAttribute('data-drw-sz')) || 7;
        root.querySelectorAll('[data-drw-sz]').forEach(function (b) {
          b.classList.toggle('active', b === btn);
        });
      });
    });

    var undoBtn = root.querySelector('#drwUndoBtn');
    if (undoBtn) {
      undoBtn.addEventListener('click', function () {
        API.sfx.click();
        API.act('undo', {}).catch(function () {});
      });
    }
    var clearBtn = root.querySelector('#drwClearBtn');
    if (clearBtn) {
      clearBtn.addEventListener('click', function () {
        API.sfx.buzz();
        API.act('clear', {}).catch(function () {});
      });
    }

    var gForm = root.querySelector('#drwGuessForm');
    if (gForm) {
      gForm.addEventListener('submit', function (e) {
        e.preventDefault();
        var inp = root.querySelector('#drwGuessInput');
        var fb = root.querySelector('#drwGuessFeedback');
        var val = (inp && inp.value || '').trim();
        if (!val) return;
        inp.value = '';
        API.act('guess', { text: val }).then(function (d) {
          var ng = d && d.snapshot && d.snapshot.game;
          if (ng && !ng.hasGuessed && fb) {
            fb.textContent = '🤔 «' + val + '» — мимо, попробуй ещё!';
            setTimeout(function () { if (fb) fb.textContent = ''; }, 2400);
          }
        }).catch(function () {});
      });
    }

    patchDrawingDom(root, snap, g);
  }

  function renderLobby(root, snap, g, isHost) {
    var packs = [
      { id: 'all', label: 'Все' },
      { id: 'easy', label: 'Лёгкие' },
      { id: 'medium', label: 'Средние' },
      { id: 'gamer', label: 'Геймерский' },
    ];
    var roundsOpts = [1, 2];
    var secOpts = [60, 80, 100];
    var canStart = snap.players.length >= 2;
    var packLabel = 'Все';
    for (var pi = 0; pi < packs.length; pi++) {
      if (packs[pi].id === g.config.pack) { packLabel = packs[pi].label; break; }
    }
    var rulesSummary = 'Пак: ' + packLabel + ' · ' + g.config.roundsPerPlayer + (g.config.roundsPerPlayer === 1 ? ' круг' : ' круга') + ' · ' + g.config.drawSeconds + 'с';

    root.innerHTML =
      API.inviteBarHtml() +
      '<section class="drw-lobby-cover">' +
        '<svg class="drw-lobby-svg" viewBox="0 0 320 74" fill="none" aria-hidden="true">' +
          '<text x="160" y="42" text-anchor="middle" fill="#1e293b" font-size="34" font-weight="700" font-family="Balsamiq Sans,Caveat,cursive">КРОКОДИЛ</text>' +
          '<path d="M44 54 Q160 44 276 55" stroke="#f43f5e" stroke-width="6" stroke-linecap="round"/>' +
          '<path d="M62 63 Q160 56 258 63" stroke="#fde047" stroke-width="4" stroke-linecap="round"/>' +
        '</svg>' +
        '<p class="p-sub" style="margin:0;max-width:460px">Рисуй загаданное слово на листе альбома — друзья угадывают наперегонки!</p>' +
        '<div class="drw-lobby-pills">' +
          '<span class="drw-doodle-pill">🖍️ 12 маркеров + ластик</span>' +
          '<span class="drw-doodle-pill b">⚡ Бонус +100 первому</span>' +
          '<span class="drw-doodle-pill c">👥 Игроков: ' + snap.players.length + '</span>' +
        '</div>' +
        '<div class="p-row" style="justify-content:center;margin-top:4px">' +
          (isHost
            ? '<button type="button" class="p-btn p-btn-primary p-btn-lg" id="drwStartBtn"' + (canStart ? '' : ' disabled') + '>✏️ ОТКРЫТЬ АЛЬБОМ</button>'
            : '<span class="p-badge">👑 Ждём старт от хоста</span>') +
        '</div>' +
        (!canStart ? '<span style="font-size:12px;font-weight:800;color:#be123c">⏳ Для старта нужно минимум 2 игрока — отправь ссылку друзьям!</span>' : '') +
      '</section>' +
      '<details class="p-rules-drawer">' +
        '<summary><span>🎨 ' + API.esc(rulesSummary) + '</span></summary>' +
        '<div class="p-rules-drawer-body">' +
          '<div class="p-grid-3">' +
            '<div>' +
              '<span class="p-label">Пак слов</span>' +
              '<div class="p-seg">' +
                packs.map(function (pk) {
                  return '<button type="button" class="' + (g.config.pack === pk.id ? 'active' : '') + '" data-cfg-pack="' + pk.id + '"' + (isHost ? '' : ' disabled') + '>' + pk.label + '</button>';
                }).join('') +
              '</div>' +
            '</div>' +
            '<div>' +
              '<span class="p-label">Кругов</span>' +
              '<div class="p-seg">' +
                roundsOpts.map(function (r) {
                  return '<button type="button" class="' + (g.config.roundsPerPlayer === r ? 'active' : '') + '" data-cfg-rounds="' + r + '"' + (isHost ? '' : ' disabled') + '>' + r + '</button>';
                }).join('') +
              '</div>' +
            '</div>' +
            '<div>' +
              '<span class="p-label">Время на рисунок</span>' +
              '<div class="p-seg">' +
                secOpts.map(function (s) {
                  return '<button type="button" class="' + (g.config.drawSeconds === s ? 'active' : '') + '" data-cfg-sec="' + s + '"' + (isHost ? '' : ' disabled') + '>' + s + 'с</button>';
                }).join('') +
              '</div>' +
            '</div>' +
          '</div>' +
        '</div>' +
      '</details>';

    root.querySelectorAll('[data-cfg-pack]').forEach(function (b) {
      b.addEventListener('click', function () {
        API.sfx.click();
        API.act('set_config', { pack: b.getAttribute('data-cfg-pack') });
      });
    });
    root.querySelectorAll('[data-cfg-rounds]').forEach(function (b) {
      b.addEventListener('click', function () {
        API.sfx.click();
        API.act('set_config', { roundsPerPlayer: Number(b.getAttribute('data-cfg-rounds')) });
      });
    });
    root.querySelectorAll('[data-cfg-sec]').forEach(function (b) {
      b.addEventListener('click', function () {
        API.sfx.click();
        API.act('set_config', { drawSeconds: Number(b.getAttribute('data-cfg-sec')) });
      });
    });
    var sBtn = root.querySelector('#drwStartBtn');
    if (sBtn) {
      sBtn.addEventListener('click', function () {
        API.sfx.pop();
        API.act('start', {});
      });
    }
  }

  function renderPickWord(root, snap, g) {
    var drawer = findPlayer(snap, g.drawerId);
    var drawerLabel = drawer ? (drawer.avatar + ' ' + drawer.name) : 'Художник';

    if (g.isDrawer && g.wordChoices) {
      root.innerHTML =
        '<div class="p-card p-card-glow" style="text-align:center;padding:28px 20px">' +
          '<div class="p-between" style="margin-bottom:14px">' +
            '<span class="p-badge">Раунд ' + g.roundNumber + ' / ' + g.totalRounds + ' · Ход ' + g.turnNumber + '/' + g.totalTurns + '</span>' +
            timerHtml(g.phaseEndsAtMs) +
          '</div>' +
          '<h2 class="p-h1">🎨 Выбери слово для рисунка!</h2>' +
          '<p class="p-sub">Нажми на карточку — и сразу откроется холст</p>' +
          '<div class="drw-pick-grid">' +
            g.wordChoices.map(function (w, idx) {
              return '<button type="button" class="drw-pick-card p' + idx + '" data-pick-idx="' + idx + '">' +
                '<span style="font-size:11px;opacity:0.85;text-transform:uppercase;letter-spacing:0.1em">Вариант ' + (idx + 1) + '</span>' +
                '<span style="font-size:clamp(18px,2.4vw,24px)">' + API.esc(w) + '</span>' +
                '<span style="font-size:11px;opacity:0.8">' + w.replace(/\s+/g, '').length + ' букв</span>' +
              '</button>';
            }).join('') +
          '</div>' +
        '</div>';

      root.querySelectorAll('[data-pick-idx]').forEach(function (b) {
        b.addEventListener('click', function () {
          API.sfx.pop();
          API.act('pick_word', { wordIndex: Number(b.getAttribute('data-pick-idx')) });
        });
      });
    } else {
      root.innerHTML =
        '<div class="p-card p-card-glow" style="text-align:center;padding:34px 20px;display:flex;flex-direction:column;gap:14px;align-items:center">' +
          '<div class="p-row">' +
            '<span class="p-badge">Раунд ' + g.roundNumber + ' / ' + g.totalRounds + '</span>' +
            timerHtml(g.phaseEndsAtMs) +
          '</div>' +
          '<div style="font-size:48px">🎨</div>' +
          '<h2 class="p-h1">' + API.esc(drawerLabel) + ' выбирает слово...</h2>' +
          '<p class="p-sub">Приготовься угадывать первым — за первый правильный ответ бонус +100!</p>' +
          '<div class="drw-score-strip" style="justify-content:center">' + renderMiniScoresHtml(snap, g) + '</div>' +
        '</div>';
    }
  }

  function renderRoundEnd(root, snap, g, isHost) {
    var reasonTitle = g.roundEndReason === 'all_guessed'
      ? '🏆 Все угадали слово!'
      : '⏱️ Время вышло!';

    root.innerHTML =
      '<div class="p-card p-card-glow" style="display:flex;flex-direction:column;gap:14px">' +
        '<div class="p-between">' +
          '<span class="p-badge">' + reasonTitle + '</span>' +
          timerHtml(g.phaseEndsAtMs) +
        '</div>' +
        '<div class="drw-word-banner drw-sticky-note">' +
          '<span class="drw-word-sub">ЗАГАДАННОЕ СЛОВО</span>' +
          '<div class="drw-word-text">' + API.esc((g.word || '—').toUpperCase()) + '</div>' +
        '</div>' +
        '<div class="p-grid-2">' +
          '<div class="drw-sketch-pad">' +
            '<div class="drw-spiral-rings" aria-hidden="true"></div>' +
            '<div class="drw-canvas-wrap" style="pointer-events:none">' +
              '<canvas id="drwSnapCanvas" width="' + CANVAS_W + '" height="' + CANVAS_H + '"></canvas>' +
            '</div>' +
          '</div>' +
          '<div style="display:flex;flex-direction:column;gap:8px">' +
            '<span class="p-label">Очки за раунд и общий счёт</span>' +
            (g.leaderboard || []).map(function (e) {
              return '<div class="pr-roster-item">' +
                '<span class="pr-av" style="background:' + API.esc(e.color) + '">' + API.esc(e.avatar) + '</span>' +
                '<span style="flex:1">' + API.esc(e.name) + '</span>' +
                (e.roundPoints > 0 ? '<span class="p-badge" style="border-color:#15803d;background:#dcfce7;color:#14532d">+' + e.roundPoints + '</span>' : '<span style="color:#64748b;font-size:11px">+0</span>') +
                '<b class="drw-score-pts" style="min-width:46px;text-align:right">' + e.score + '</b>' +
              '</div>';
            }).join('') +
          '</div>' +
        '</div>' +
        '<div class="p-between" style="padding-top:6px;border-top:1px solid var(--line)">' +
          '<span class="p-sub" style="margin:0">Автопереход по таймеру</span>' +
          (isHost ? '<button type="button" class="p-btn p-btn-primary" id="drwNextBtn">Дальше →</button>' : '') +
        '</div>' +
      '</div>';

    var sc = root.querySelector('#drwSnapCanvas');
    if (sc) {
      var sctx = sc.getContext('2d');
      clearCanvasSurface(sc, sctx);
      var strokes = g.strokes || [];
      for (var i = 0; i < strokes.length; i++) {
        paintStrokeOn(sctx, sc.width, sc.height, strokes[i]);
      }
    }
    var nBtn = root.querySelector('#drwNextBtn');
    if (nBtn) {
      nBtn.addEventListener('click', function () {
        API.sfx.click();
        API.act('next', {});
      });
    }
  }

  function renderFinished(root, g, isHost) {
    var board = g.leaderboard || [];
    var medals = ['🥇', '🥈', '🥉'];
    var top3 = board.slice(0, 3);
    var order = top3.length >= 2 ? [top3[1], top3[0], top3[2]].filter(Boolean) : top3;

    root.innerHTML =
      '<div class="p-card p-card-glow" style="display:flex;flex-direction:column;gap:14px">' +
        '<div style="text-align:center">' +
          '<div style="font-size:42px">🏆</div>' +
          '<h1 class="p-h1">Итоги Крокодила!</h1>' +
          (board[0] ? '<p class="p-sub">Чемпион кисти: <b style="color:#be123c">' + API.esc(board[0].avatar + ' ' + board[0].name) + '</b> (' + board[0].score + ' очк.)</p>' : '') +
        '</div>' +
        '<div class="drw-podium">' +
          order.map(function (p) {
            var r = Math.min(3, Math.max(1, p.rank));
            return '<div class="drw-pod-col r' + r + '">' +
              '<div style="font-size:26px">' + (medals[r - 1] || ('#' + p.rank)) + '</div>' +
              '<div style="font-size:32px;margin:4px 0">' + API.esc(p.avatar) + '</div>' +
              '<div style="font-weight:800;font-size:14px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">' + API.esc(p.name) + '</div>' +
              '<div style="font-family:var(--mono);font-size:18px;font-weight:900;color:#b45309;margin-top:4px">' + p.score + '</div>' +
            '</div>';
          }).join('') +
        '</div>' +
        '<div style="display:flex;flex-direction:column;gap:6px">' +
          board.map(function (e) {
            return '<div class="pr-roster-item">' +
              '<span style="width:24px;font-family:var(--mono);font-weight:800;color:#475569">#' + e.rank + '</span>' +
              '<span class="pr-av" style="background:' + API.esc(e.color) + '">' + API.esc(e.avatar) + '</span>' +
              '<span style="flex:1">' + API.esc(e.name) + '</span>' +
              '<b class="drw-score-pts">' + e.score + ' очк.</b>' +
            '</div>';
          }).join('') +
        '</div>' +
        (isHost
          ? '<div class="p-row" style="justify-content:center;padding-top:8px">' +
              '<button type="button" class="p-btn p-btn-primary p-btn-lg" id="drwRematchBtn">🔄 Новая игра</button>' +
              '<button type="button" class="p-btn p-btn-ghost p-btn-lg" id="drwLobbyBtn">В лобби</button>' +
            '</div>'
          : '<div style="text-align:center"><span class="p-badge">👑 Ждём решение хоста</span></div>') +
      '</div>';

    var rBtn = root.querySelector('#drwRematchBtn');
    if (rBtn) rBtn.addEventListener('click', function () { API.sfx.pop(); API.act('rematch', {}); });
    var lBtn = root.querySelector('#drwLobbyBtn');
    if (lBtn) lBtn.addEventListener('click', function () { API.sfx.click(); API.act('to_lobby', {}); });
  }

  API.registerRenderer('draw', {
    render: function (root, snap) {
      latestSnap = snap;
      var g = snap.game;
      if (!g) return;
      var me = API.me();
      var isHost = snap.hostId === me.playerId;

      if (g.phase !== lastPhase) {
        if (g.phase === 'drawing') API.sfx.day();
        else if (g.phase === 'round_end') API.sfx.reveal();
        else if (g.phase === 'finished') API.sfx.win();
        lastPhase = g.phase;
        prevHasGuessed = !!g.hasGuessed;
      } else if (g.phase === 'drawing' && !prevHasGuessed && g.hasGuessed) {
        API.sfx.win();
        prevHasGuessed = true;
      }

      if (g.phase === 'drawing') {
        var drawKey = 'drawing:' + g.turnIndex + ':' + (g.drawerId || '') + ':' + (g.isDrawer ? '1' : '0');
        if (mountedDrawKey !== drawKey || !root.querySelector('#drwCanvas')) {
          mountedDrawKey = drawKey;
          lastSig = drawKey;
          mountDrawingDom(root, snap, g);
        } else {
          patchDrawingDom(root, snap, g);
        }
        return;
      }

      mountedDrawKey = '';
      canvasEl = null;
      ctx = null;

      var sig = JSON.stringify({
        p: g.phase,
        h: isHost,
        pc: snap.players.length,
        cfg: g.config,
        ti: g.turnIndex,
        dr: g.drawerId,
        wc: g.wordChoices,
        w: g.word,
        rr: g.roundEndReason,
        sc: g.strokes ? g.strokes.length : 0,
        lb: (g.leaderboard || []).map(function (x) { return x.playerId + ':' + x.score + ':' + x.roundPoints; }),
      });
      if (sig === lastSig) return;
      lastSig = sig;

      if (g.phase === 'lobby') renderLobby(root, snap, g, isHost);
      else if (g.phase === 'pick_word') renderPickWord(root, snap, g);
      else if (g.phase === 'round_end') renderRoundEnd(root, snap, g, isHost);
      else if (g.phase === 'finished') renderFinished(root, g, isHost);
    },
  });
})();
`;

export const WAVELENGTH_CLIENT_SCRIPT = String.raw`(function () {
  var API = window.PARTY_API;
  if (!API) return;

  API.injectStyle(
    'wlExtraCss',
    '.wl-spectrum{display:grid;grid-template-columns:1fr auto 1fr;align-items:center;gap:10px;padding:16px 18px;border-radius:16px;' +
    'background:linear-gradient(90deg,rgba(217,83,47,0.22) 0%,#fcf7ea 45%,#fcf7ea 55%,rgba(60,122,87,0.24) 100%);' +
    'border:2px solid #4a2c18}' +
    '.wl-side-l{font-family:var(--display);font-size:clamp(14px,2.1vw,20px);font-weight:800;color:#b93818;text-align:left}' +
    '.wl-side-r{font-family:var(--display);font-size:clamp(14px,2.1vw,20px);font-weight:800;color:#245c3e;text-align:right}' +
    '.wl-arrow{font-family:var(--mono);font-size:13px;font-weight:800;color:#664c38;white-space:nowrap}' +
    '.wl-dial-wrap{display:flex;flex-direction:column;align-items:center;gap:10px;padding:6px 0}' +
    '.wl-svg{width:min(460px,100%);height:auto;display:block;overflow:visible}' +
    '.wl-clue-hero{text-align:center;padding:14px 18px;border-radius:15px;' +
    'background:linear-gradient(135deg,#fff5e1,#fae6c3);' +
    'border:2px solid #d9532f;box-shadow:0 6px 18px rgba(217,83,47,0.14)}' +
    '.wl-clue-word{font-family:var(--display);font-size:clamp(20px,3vw,30px);font-weight:800;color:#2c1a0e;margin-top:4px}' +
    '.wl-range{width:min(420px,100%);height:10px;-webkit-appearance:none;appearance:none;border-radius:999px;outline:none;cursor:pointer;' +
    'background:linear-gradient(90deg,#d9532f,#d4a24c,#3c7a57)}' +
    '.wl-range::-webkit-slider-thumb{-webkit-appearance:none;appearance:none;width:24px;height:24px;border-radius:50%;' +
    'background:#fae5b2;border:3px solid #4a2c18;box-shadow:0 2px 8px rgba(44,26,14,0.45);cursor:pointer}' +
    '.wl-range::-moz-range-thumb{width:24px;height:24px;border-radius:50%;background:#fae5b2;border:3px solid #4a2c18;cursor:pointer}' +
    '.wl-res-row{display:flex;align-items:center;gap:10px;padding:9px 12px;border-radius:12px;' +
    'background:#fffaf0;border:1.5px solid #c9ae85;color:#2c1a0e;font-size:13px}' +
    '.wl-res-row.bullseye{border-color:#d9532f;background:#fde8e2}' +
    '.wl-res-row.close{border-color:#d97706;background:#fef3c7}' +
    '.wl-res-row.near{border-color:#3c7a57;background:#dcfce7}' +
    '.wl-podium{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:10px;align-items:end;margin:12px 0}' +
    '.wl-pod{border-radius:16px;padding:14px 10px;text-align:center;border:2px solid #5c3a21;background:#fffaf0;color:#2c1a0e}' +
    '.wl-pod.r1{border-color:#d4a24c;background:#fef3c7;padding-top:22px}' +
    '.wl-pod.r2{border-color:#94a3b8;background:#f1f5f9}' +
    '.wl-pod.r3{border-color:#d9532f;background:#ffedd5}' +
    '@media(max-width:640px){.wl-spectrum{grid-template-columns:1fr;text-align:center}.wl-side-l,.wl-side-r{text-align:center}.wl-podium{grid-template-columns:1fr}}'
  );

  var CX = 180;
  var CY = 180;
  var R = 148;

  var lastSig = '';
  var lastPhase = '';
  var mountedKey = '';
  var localDial = 50;
  var dialRoundKey = '';
  var dialSendTimer = 0;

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

  function polar(val, radius) {
    var clamped = Math.max(0, Math.min(100, val));
    var rad = Math.PI * (1 - clamped / 100);
    return {
      x: CX + radius * Math.cos(rad),
      y: CY - radius * Math.sin(rad),
    };
  }

  function wedgePath(v1, v2, radius) {
    var a = Math.max(0, Math.min(100, v1));
    var b = Math.max(0, Math.min(100, v2));
    if (b <= a) return '';
    var p1 = polar(a, radius);
    var p2 = polar(b, radius);
    return 'M ' + CX + ' ' + CY +
      ' L ' + p1.x.toFixed(2) + ' ' + p1.y.toFixed(2) +
      ' A ' + radius + ' ' + radius + ' 0 0 1 ' + p2.x.toFixed(2) + ' ' + p2.y.toFixed(2) + ' Z';
  }

  function buildDialSvg(g, snap, options) {
    var interactive = !!(options && options.interactive);
    var myVal = options && typeof options.myVal === 'number' ? options.myVal : 50;
    var zones = g.zones || { bullseye: 4, close: 10, near: 16 };

    var bgArc = wedgePath(0, 100, R);
    var ticks = '';
    for (var t = 0; t <= 100; t += 10) {
      var pOut = polar(t, R);
      var pIn = polar(t, t % 50 === 0 ? R - 14 : R - 8);
      ticks += '<line x1="' + pIn.x.toFixed(1) + '" y1="' + pIn.y.toFixed(1) +
        '" x2="' + pOut.x.toFixed(1) + '" y2="' + pOut.y.toFixed(1) +
        '" stroke="rgba(255,255,255,' + (t % 50 === 0 ? '0.42' : '0.18') + ')" stroke-width="' + (t % 50 === 0 ? '2' : '1.2') + '"/>';
    }

    var wedgesHtml = '';
    if (g.target !== null && g.target !== undefined) {
      var tgt = Number(g.target);
      var pNear = wedgePath(tgt - zones.near, tgt + zones.near, R - 2);
      var pClose = wedgePath(tgt - zones.close, tgt + zones.close, R - 2);
      var pBull = wedgePath(tgt - zones.bullseye, tgt + zones.bullseye, R - 2);
      var lblBull = polar(tgt, R - 24);
      var lblL2 = tgt - (zones.close + zones.near) * 0.5;
      var lblR2 = tgt + (zones.close + zones.near) * 0.5;
      var lblL3 = tgt - (zones.bullseye + zones.close) * 0.5;
      var lblR3 = tgt + (zones.bullseye + zones.close) * 0.5;

      wedgesHtml +=
        (pNear ? '<path d="' + pNear + '" fill="rgba(34,211,238,0.42)" stroke="#22d3ee" stroke-width="1"/>' : '') +
        (pClose ? '<path d="' + pClose + '" fill="rgba(250,204,21,0.58)" stroke="#facc15" stroke-width="1"/>' : '') +
        (pBull ? '<path d="' + pBull + '" fill="rgba(236,72,153,0.88)" stroke="#fda4af" stroke-width="1.2"/>' : '') +
        '<text x="' + lblBull.x.toFixed(1) + '" y="' + lblBull.y.toFixed(1) + '" text-anchor="middle" dominant-baseline="middle" fill="#fff" font-size="11" font-weight="800" font-family="JetBrains Mono,monospace">+4</text>';

      if (lblL3 >= 2) {
        var pl3 = polar(lblL3, R - 34);
        wedgesHtml += '<text x="' + pl3.x.toFixed(1) + '" y="' + pl3.y.toFixed(1) + '" text-anchor="middle" dominant-baseline="middle" fill="#1e1b05" font-size="9" font-weight="800">+3</text>';
      }
      if (lblR3 <= 98) {
        var pr3 = polar(lblR3, R - 34);
        wedgesHtml += '<text x="' + pr3.x.toFixed(1) + '" y="' + pr3.y.toFixed(1) + '" text-anchor="middle" dominant-baseline="middle" fill="#1e1b05" font-size="9" font-weight="800">+3</text>';
      }
      if (lblL2 >= 2) {
        var pl2 = polar(lblL2, R - 46);
        wedgesHtml += '<text x="' + pl2.x.toFixed(1) + '" y="' + pl2.y.toFixed(1) + '" text-anchor="middle" dominant-baseline="middle" fill="#083344" font-size="9" font-weight="800">+2</text>';
      }
      if (lblR2 <= 98) {
        var pr2 = polar(lblR2, R - 46);
        wedgesHtml += '<text x="' + pr2.x.toFixed(1) + '" y="' + pr2.y.toFixed(1) + '" text-anchor="middle" dominant-baseline="middle" fill="#083344" font-size="9" font-weight="800">+2</text>';
      }

      if (g.phase === 'reveal' || g.phase === 'finished') {
        var ptgt = polar(tgt, R + 6);
        wedgesHtml += '<line x1="' + CX + '" y1="' + CY + '" x2="' + ptgt.x.toFixed(1) + '" y2="' + ptgt.y.toFixed(1) +
          '" stroke="#fff" stroke-width="2" stroke-dasharray="4 3" opacity="0.85"/>';
      }
    } else {
      wedgesHtml =
        '<text x="' + CX + '" y="' + (CY - 68) + '" text-anchor="middle" fill="rgba(148,163,184,0.55)" font-size="12" font-weight="700" font-family="JetBrains Mono,monospace">📡 ЦЕЛЬ СКРЫТА</text>';
    }

    var needlesHtml = '';
    if (g.phase === 'reveal' && g.roundResults && g.roundResults.length) {
      for (var i = 0; i < g.roundResults.length; i++) {
        var r = g.roundResults[i];
        if (r.guess === null || r.guess === undefined) continue;
        var tipR = R - 6 - (i % 3) * 14;
        var tip = polar(r.guess, tipR);
        var badgePos = polar(r.guess, R + 12 - (i % 2) * 16);
        needlesHtml +=
          '<line x1="' + CX + '" y1="' + CY + '" x2="' + tip.x.toFixed(1) + '" y2="' + tip.y.toFixed(1) +
            '" stroke="' + API.esc(r.color || '#38bdf8') + '" stroke-width="3.2" stroke-linecap="round" opacity="0.95"/>' +
          '<circle cx="' + tip.x.toFixed(1) + '" cy="' + tip.y.toFixed(1) + '" r="5" fill="' + API.esc(r.color || '#38bdf8') + '" stroke="#fff" stroke-width="1.5"/>' +
          '<g transform="translate(' + badgePos.x.toFixed(1) + ',' + badgePos.y.toFixed(1) + ')">' +
            '<circle r="11" fill="#0b1328" stroke="' + API.esc(r.color || '#38bdf8') + '" stroke-width="2"/>' +
            '<text text-anchor="middle" dominant-baseline="central" font-size="11">' + API.esc(r.avatar) + '</text>' +
          '</g>';
      }
    } else if (g.phase === 'guess' && g.isPsychic && g.dials) {
      var pIds = Object.keys(g.dials);
      for (var j = 0; j < pIds.length; j++) {
        var pid = pIds[j];
        var pl = findPlayer(snap, pid);
        var dVal = g.dials[pid];
        if (typeof dVal !== 'number') continue;
        var locked = (g.lockedIds || []).indexOf(pid) >= 0;
        var pTip = polar(dVal, R - 8);
        var col = pl ? pl.color : '#38bdf8';
        needlesHtml +=
          '<line x1="' + CX + '" y1="' + CY + '" x2="' + pTip.x.toFixed(1) + '" y2="' + pTip.y.toFixed(1) +
            '" stroke="' + API.esc(col) + '" stroke-width="' + (locked ? '3' : '2') + '" stroke-linecap="round" opacity="' + (locked ? '0.95' : '0.45') + '"/>' +
          '<circle cx="' + pTip.x.toFixed(1) + '" cy="' + pTip.y.toFixed(1) + '" r="9" fill="#0b1328" stroke="' + API.esc(col) + '" stroke-width="1.8"/>' +
          '<text x="' + pTip.x.toFixed(1) + '" y="' + pTip.y.toFixed(1) + '" text-anchor="middle" dominant-baseline="central" font-size="10">' + API.esc(pl ? pl.avatar : '•') + '</text>';
      }
    } else if (g.phase === 'guess' && !g.isPsychic) {
      var np = polar(myVal, R - 4);
      var meCol = g.hasLocked ? '#34d399' : '#ff4d6d';
      needlesHtml +=
        '<line id="wlMyNeedleGlow" x1="' + CX + '" y1="' + CY + '" x2="' + np.x.toFixed(1) + '" y2="' + np.y.toFixed(1) +
          '" stroke="' + meCol + '" stroke-width="8" stroke-linecap="round" opacity="0.28"/>' +
        '<line id="wlMyNeedle" x1="' + CX + '" y1="' + CY + '" x2="' + np.x.toFixed(1) + '" y2="' + np.y.toFixed(1) +
          '" stroke="' + meCol + '" stroke-width="4" stroke-linecap="round"/>' +
        '<circle id="wlMyNeedleTip" cx="' + np.x.toFixed(1) + '" cy="' + np.y.toFixed(1) + '" r="7" fill="#fff" stroke="' + meCol + '" stroke-width="3"/>';
    }

    var cursorStyle = interactive ? 'cursor:pointer;touch-action:none;user-select:none' : 'user-select:none';
    return '<svg id="wlDialSvg" class="wl-svg" viewBox="0 0 360 205" style="' + cursorStyle + '">' +
      '<defs>' +
        '<radialGradient id="wlDialBg" cx="50%" cy="92%" r="85%">' +
          '<stop offset="0%" stop-color="#1e293b"/>' +
          '<stop offset="100%" stop-color="#070d1e"/>' +
        '</radialGradient>' +
      '</defs>' +
      '<path d="' + bgArc + '" fill="url(#wlDialBg)" stroke="rgba(56,189,248,0.42)" stroke-width="2.5"/>' +
      wedgesHtml +
      ticks +
      needlesHtml +
      '<line x1="' + (CX - R - 8) + '" y1="' + CY + '" x2="' + (CX + R + 8) + '" y2="' + CY + '" stroke="rgba(255,255,255,0.22)" stroke-width="2"/>' +
      '<circle cx="' + CX + '" cy="' + CY + '" r="18" fill="#0b1328" stroke="#38bdf8" stroke-width="2.5"/>' +
      '<circle cx="' + CX + '" cy="' + CY + '" r="6" fill="#22d3ee"/>' +
      '<text x="' + (CX - R) + '" y="' + (CY + 16) + '" text-anchor="middle" fill="#67e8f9" font-size="11" font-weight="800" font-family="JetBrains Mono,monospace">0</text>' +
      '<text x="' + CX + '" y="' + (CY - R - 8) + '" text-anchor="middle" fill="#94a3b8" font-size="10" font-weight="700" font-family="JetBrains Mono,monospace">50</text>' +
      '<text x="' + (CX + R) + '" y="' + (CY + 16) + '" text-anchor="middle" fill="#d8b4fe" font-size="11" font-weight="800" font-family="JetBrains Mono,monospace">100</text>' +
    '</svg>';
  }

  function updateNeedleDom(root, val) {
    var clamped = Math.max(0, Math.min(100, Math.round(val)));
    localDial = clamped;
    var np = polar(clamped, R - 4);
    var n1 = root.querySelector('#wlMyNeedle');
    var n2 = root.querySelector('#wlMyNeedleGlow');
    var tip = root.querySelector('#wlMyNeedleTip');
    if (n1) { n1.setAttribute('x2', np.x.toFixed(1)); n1.setAttribute('y2', np.y.toFixed(1)); }
    if (n2) { n2.setAttribute('x2', np.x.toFixed(1)); n2.setAttribute('y2', np.y.toFixed(1)); }
    if (tip) { tip.setAttribute('cx', np.x.toFixed(1)); tip.setAttribute('cy', np.y.toFixed(1)); }
    var rng = root.querySelector('#wlRange');
    if (rng && Number(rng.value) !== clamped) rng.value = String(clamped);
    var lbl = root.querySelector('#wlDialVal');
    if (lbl) lbl.textContent = String(clamped);
  }

  function scheduleSendDial(val) {
    clearTimeout(dialSendTimer);
    dialSendTimer = setTimeout(function () {
      API.act('set_dial', { value: val }).catch(function () {});
    }, 220);
  }

  function spectrumHtml(g) {
    if (!g.spectrum) return '';
    return '<div class="wl-spectrum">' +
      '<div class="wl-side-l">◀ ' + API.esc(g.spectrum.left) + '</div>' +
      '<div class="wl-arrow">━━━━━━</div>' +
      '<div class="wl-side-r">' + API.esc(g.spectrum.right) + ' ▶</div>' +
    '</div>';
  }

  function miniBoardHtml(g) {
    return '<div class="p-row" style="gap:6px;flex-wrap:wrap">' +
      (g.leaderboard || []).map(function (e) {
        var isPsy = e.playerId === g.psychicId;
        var locked = (g.lockedIds || []).indexOf(e.playerId) >= 0;
        return '<div class="p-badge" style="border-color:' + (isPsy ? '#22d3ee' : locked ? '#34d399' : 'rgba(255,255,255,0.16)') + '">' +
          API.esc(e.avatar) + ' ' + API.esc(e.name) +
          (isPsy ? ' 📡' : locked ? ' 🔒' : '') +
          ' <b style="color:#fde047">' + e.score + '</b>' +
        '</div>';
      }).join('') +
    '</div>';
  }

  function renderLobby(root, snap, g, isHost) {
    var canStart = snap.players.length >= 2;
    root.innerHTML =
      API.inviteBarHtml() +
      '<div class="p-card p-card-glow" style="display:flex;flex-direction:column;gap:16px">' +
        '<div>' +
          '<h1 class="p-h1">📡 Длина Волны · Телепатия</h1>' +
          '<p class="p-sub">Телепат видит секретный сектор на шкале и даёт одну ассоциацию. Друзья крутят стрелку в поисках яблочка (+4 очка)!</p>' +
        '</div>' +
        '<div class="p-grid-3">' +
          '<div>' +
            '<span class="p-label">Раундов</span>' +
            '<div class="p-seg">' +
              [6, 8, 12].map(function (r) {
                return '<button type="button" class="' + (g.config.rounds === r ? 'active' : '') + '" data-wl-r="' + r + '"' + (isHost ? '' : ' disabled') + '>' + r + '</button>';
              }).join('') +
            '</div>' +
          '</div>' +
          '<div>' +
            '<span class="p-label">Подсказка</span>' +
            '<div class="p-seg">' +
              [45, 60].map(function (s) {
                return '<button type="button" class="' + (g.config.clueSeconds === s ? 'active' : '') + '" data-wl-cs="' + s + '"' + (isHost ? '' : ' disabled') + '>' + s + 'с</button>';
              }).join('') +
            '</div>' +
          '</div>' +
          '<div>' +
            '<span class="p-label">Угадывание</span>' +
            '<div class="p-seg">' +
              [30, 45].map(function (s) {
                return '<button type="button" class="' + (g.config.guessSeconds === s ? 'active' : '') + '" data-wl-gs="' + s + '"' + (isHost ? '' : ' disabled') + '>' + s + 'с</button>';
              }).join('') +
            '</div>' +
          '</div>' +
        '</div>' +
        '<div class="p-between" style="padding-top:6px;border-top:1px solid var(--line)">' +
          '<span class="p-sub" style="margin:0">' + (canStart ? 'Игроков в эфире: <b>' + snap.players.length + '</b>' : '⏳ Нужно минимум <b>2 игрока</b> для телепатии!') + '</span>' +
          (isHost
            ? '<button type="button" class="p-btn p-btn-primary p-btn-lg" id="wlStartBtn"' + (canStart ? '' : ' disabled') + '>📡 Запустить телепатию!</button>'
            : '<span class="p-badge">👑 Ждём старт от хоста</span>') +
        '</div>' +
      '</div>';

    root.querySelectorAll('[data-wl-r]').forEach(function (b) {
      b.addEventListener('click', function () { API.sfx.click(); API.act('set_config', { rounds: Number(b.getAttribute('data-wl-r')) }); });
    });
    root.querySelectorAll('[data-wl-cs]').forEach(function (b) {
      b.addEventListener('click', function () { API.sfx.click(); API.act('set_config', { clueSeconds: Number(b.getAttribute('data-wl-cs')) }); });
    });
    root.querySelectorAll('[data-wl-gs]').forEach(function (b) {
      b.addEventListener('click', function () { API.sfx.click(); API.act('set_config', { guessSeconds: Number(b.getAttribute('data-wl-gs')) }); });
    });
    var sBtn = root.querySelector('#wlStartBtn');
    if (sBtn) sBtn.addEventListener('click', function () { API.sfx.pop(); API.act('start', {}); });
  }

  function renderClue(root, snap, g) {
    var psy = findPlayer(snap, g.psychicId);
    var psyLabel = psy ? (psy.avatar + ' ' + psy.name) : 'Телепат';

    root.innerHTML =
      '<div class="p-card p-card-glow" style="display:flex;flex-direction:column;gap:14px">' +
        '<div class="p-between">' +
          '<div class="p-row">' +
            '<span class="p-badge">Раунд ' + g.roundNumber + ' / ' + g.totalRounds + '</span>' +
            '<span class="p-badge" style="border-color:#22d3ee;color:#a5f3fc">📡 Телепат: ' + API.esc(psyLabel) + '</span>' +
          '</div>' +
          timerHtml(g.phaseEndsAtMs) +
        '</div>' +
        spectrumHtml(g) +
        '<div class="wl-dial-wrap">' + buildDialSvg(g, snap, { interactive: false }) + '</div>' +
        (g.isPsychic
          ? '<form id="wlClueForm" style="display:flex;flex-direction:column;gap:8px">' +
              '<span class="p-label">🎯 Твоя цель: ' + g.target + ' из 100 · Придумай 1 ассоциацию (без чисел!)</span>' +
              '<div class="p-row">' +
                '<input class="p-input" id="wlClueInput" style="flex:1" maxlength="50" placeholder="Например: Кофе со льдом, Дарт Вейдер..." autocomplete="off">' +
                '<button type="submit" class="p-btn p-btn-primary">📡 Дать подсказку</button>' +
              '</div>' +
            '</form>'
          : '<div class="wl-clue-hero">' +
              '<span class="p-label" style="margin:0">НАСТРАИВАЕМ ВОЛНУ...</span>' +
              '<div class="wl-clue-word" style="font-size:18px;color:#cbd5e1">🔮 ' + API.esc(psyLabel) + ' придумывает ассоциацию...</div>' +
            '</div>') +
        miniBoardHtml(g) +
      '</div>';

    var form = root.querySelector('#wlClueForm');
    if (form) {
      form.addEventListener('submit', function (e) {
        e.preventDefault();
        var inp = root.querySelector('#wlClueInput');
        var clue = (inp && inp.value || '').trim();
        if (!clue) return;
        API.sfx.pop();
        API.act('give_clue', { clue: clue });
      });
    }
  }

  function renderGuess(root, snap, g) {
    var psy = findPlayer(snap, g.psychicId);
    var psyLabel = psy ? (psy.avatar + ' ' + psy.name) : 'Телепат';
    var nonPsychics = Math.max(0, snap.players.length - 1);
    var rKey = g.roundNumber + ':' + (g.clue || '');
    if (dialRoundKey !== rKey) {
      dialRoundKey = rKey;
      localDial = typeof g.myDial === 'number' ? g.myDial : 50;
    }

    var canDrag = !g.isPsychic && !g.hasLocked;

    root.innerHTML =
      '<div class="p-card p-card-glow" style="display:flex;flex-direction:column;gap:14px">' +
        '<div class="p-between">' +
          '<div class="p-row">' +
            '<span class="p-badge">Раунд ' + g.roundNumber + ' / ' + g.totalRounds + '</span>' +
            '<span class="p-badge" style="border-color:#22d3ee;color:#a5f3fc">📡 ' + API.esc(psyLabel) + '</span>' +
            '<span class="p-badge" id="wlLockCount" style="border-color:#34d399;color:#bbf7d0">🔒 ' + (g.lockedIds ? g.lockedIds.length : 0) + ' / ' + nonPsychics + '</span>' +
          '</div>' +
          timerHtml(g.phaseEndsAtMs) +
        '</div>' +
        '<div class="wl-clue-hero">' +
          '<span class="p-label" style="margin:0;color:#67e8f9">🔮 ПОДСКАЗКА ТЕЛЕПАТА</span>' +
          '<div class="wl-clue-word">«' + API.esc(g.clue || '—') + '»</div>' +
        '</div>' +
        spectrumHtml(g) +
        '<div class="wl-dial-wrap">' +
          buildDialSvg(g, snap, { interactive: canDrag, myVal: localDial }) +
          (canDrag
            ? '<input type="range" class="wl-range" id="wlRange" min="0" max="100" value="' + localDial + '">' +
              '<div class="p-row" style="justify-content:center;gap:14px">' +
                '<span class="p-badge" style="font-size:13px">Стрелка: <b id="wlDialVal" style="color:#67e8f9">' + localDial + '</b> / 100</span>' +
                '<button type="button" class="p-btn p-btn-gold p-btn-lg" id="wlLockBtn">🔒 Зафиксировать стрелку!</button>' +
              '</div>'
            : g.isPsychic
              ? '<div class="p-badge" style="border-color:#22d3ee">👀 Ты Телепат — наблюдай, как друзья крутят стрелки! (Цель: ' + g.target + ')</div>'
              : '<div class="p-badge" style="border-color:#34d399;color:#bbf7d0;font-size:13px;padding:7px 14px">✅ Твоя стрелка зафиксирована на ' + (g.myDial !== null ? g.myDial : localDial) + '! Ждём остальных...</div>') +
        '</div>' +
        '<div id="wlMiniBoard">' + miniBoardHtml(g) + '</div>' +
      '</div>';

    if (canDrag) {
      var rng = root.querySelector('#wlRange');
      if (rng) {
        rng.addEventListener('input', function () {
          var v = Number(rng.value);
          updateNeedleDom(root, v);
          scheduleSendDial(v);
        });
      }
      var svg = root.querySelector('#wlDialSvg');
      if (svg) {
        var dragging = false;
        function applyPointerToSvg(e) {
          var rect = svg.getBoundingClientRect();
          if (!rect.width || !rect.height) return;
          var sx = ((e.clientX - rect.left) / rect.width) * 360;
          var sy = ((e.clientY - rect.top) / rect.height) * 205;
          var dx = sx - CX;
          var dy = CY - sy;
          var val;
          if (dy < -10) {
            val = dx < 0 ? 0 : 100;
          } else {
            var angle = Math.atan2(Math.max(0, dy), dx);
            val = Math.round((1 - angle / Math.PI) * 100);
          }
          updateNeedleDom(root, val);
          scheduleSendDial(localDial);
        }
        svg.addEventListener('pointerdown', function (e) {
          e.preventDefault();
          dragging = true;
          try { svg.setPointerCapture(e.pointerId); } catch (err) {}
          applyPointerToSvg(e);
        });
        svg.addEventListener('pointermove', function (e) {
          if (!dragging) return;
          e.preventDefault();
          applyPointerToSvg(e);
        });
        function stopDrag(e) {
          if (!dragging) return;
          dragging = false;
          try { svg.releasePointerCapture(e.pointerId); } catch (err) {}
        }
        svg.addEventListener('pointerup', stopDrag);
        svg.addEventListener('pointercancel', stopDrag);
      }
      var lockBtn = root.querySelector('#wlLockBtn');
      if (lockBtn) {
        lockBtn.addEventListener('click', function () {
          clearTimeout(dialSendTimer);
          API.sfx.pop();
          API.act('lock_guess', { value: localDial });
        });
      }
    }
  }

  function renderReveal(root, snap, g, isHost) {
    var psy = findPlayer(snap, g.psychicId);
    var psyLabel = psy ? (psy.avatar + ' ' + psy.name) : 'Телепат';

    root.innerHTML =
      '<div class="p-card p-card-glow" style="display:flex;flex-direction:column;gap:14px">' +
        '<div class="p-between">' +
          '<div class="p-row">' +
            '<span class="p-badge">Раунд ' + g.roundNumber + ' / ' + g.totalRounds + '</span>' +
            '<span class="p-badge" style="border-color:#ec4899;color:#fbcfe8">🎯 Цель: ' + g.target + '</span>' +
            '<span class="p-badge" style="border-color:#22d3ee;color:#a5f3fc">📡 ' + API.esc(psyLabel) + ': +' + (g.psychicPoints || 0) + ' очк.</span>' +
          '</div>' +
          timerHtml(g.phaseEndsAtMs) +
        '</div>' +
        '<div class="wl-clue-hero" style="padding:10px 14px">' +
          '<span class="p-label" style="margin:0">ПОДСКАЗКА</span>' +
          '<div class="wl-clue-word" style="font-size:20px">«' + API.esc(g.clue || '—') + '»</div>' +
        '</div>' +
        spectrumHtml(g) +
        '<div class="wl-dial-wrap">' + buildDialSvg(g, snap, { interactive: false }) + '</div>' +
        '<div style="display:flex;flex-direction:column;gap:7px">' +
          '<span class="p-label">Результаты стрелок</span>' +
          (g.roundResults || []).map(function (r) {
            return '<div class="wl-res-row ' + API.esc(r.zone || 'miss') + '">' +
              '<span class="pr-av" style="background:' + API.esc(r.color) + '">' + API.esc(r.avatar) + '</span>' +
              '<span style="font-weight:800;flex:1">' + API.esc(r.name) + '</span>' +
              (r.guess !== null ? '<span class="p-badge">Стрелка: ' + r.guess + ' (Δ' + r.diff + ')</span>' : '') +
              '<span style="font-weight:800">' + API.esc(r.label) + '</span>' +
            '</div>';
          }).join('') +
        '</div>' +
        miniBoardHtml(g) +
        '<div class="p-between" style="padding-top:6px;border-top:1px solid var(--line)">' +
          '<span class="p-sub" style="margin:0">Автопереход по таймеру</span>' +
          (isHost ? '<button type="button" class="p-btn p-btn-primary" id="wlNextBtn">Следующий раунд →</button>' : '') +
        '</div>' +
      '</div>';

    var nBtn = root.querySelector('#wlNextBtn');
    if (nBtn) nBtn.addEventListener('click', function () { API.sfx.click(); API.act('next', {}); });
  }

  function renderFinished(root, g, isHost) {
    var board = g.leaderboard || [];
    var medals = ['🥇', '🥈', '🥉'];
    var top3 = board.slice(0, 3);
    var order = top3.length >= 2 ? [top3[1], top3[0], top3[2]].filter(Boolean) : top3;

    root.innerHTML =
      '<div class="p-card p-card-glow" style="display:flex;flex-direction:column;gap:14px">' +
        '<div style="text-align:center">' +
          '<div style="font-size:42px">📡🏆</div>' +
          '<h1 class="p-h1">Итоги Длины Волны!</h1>' +
          (board[0] ? '<p class="p-sub">Главный телепат: <b style="color:#67e8f9">' + API.esc(board[0].avatar + ' ' + board[0].name) + '</b> (' + board[0].score + ' очк.)</p>' : '') +
        '</div>' +
        '<div class="wl-podium">' +
          order.map(function (p) {
            var r = Math.min(3, Math.max(1, p.rank));
            return '<div class="wl-pod r' + r + '">' +
              '<div style="font-size:26px">' + (medals[r - 1] || ('#' + p.rank)) + '</div>' +
              '<div style="font-size:32px;margin:4px 0">' + API.esc(p.avatar) + '</div>' +
              '<div style="font-weight:800;font-size:14px">' + API.esc(p.name) + '</div>' +
              '<div style="font-family:var(--mono);font-size:18px;font-weight:800;color:#fde047;margin-top:4px">' + p.score + '</div>' +
            '</div>';
          }).join('') +
        '</div>' +
        '<div style="display:flex;flex-direction:column;gap:6px">' +
          board.map(function (e) {
            return '<div class="pr-roster-item">' +
              '<span style="width:24px;font-family:var(--mono);font-weight:800;color:#9eb2cf">#' + e.rank + '</span>' +
              '<span class="pr-av" style="background:' + API.esc(e.color) + '">' + API.esc(e.avatar) + '</span>' +
              '<span style="flex:1">' + API.esc(e.name) + '</span>' +
              '<b style="font-family:var(--mono);color:#67e8f9">' + e.score + ' очк.</b>' +
            '</div>';
          }).join('') +
        '</div>' +
        (isHost
          ? '<div class="p-row" style="justify-content:center;padding-top:8px">' +
              '<button type="button" class="p-btn p-btn-primary p-btn-lg" id="wlRematchBtn">🔄 Реванш</button>' +
              '<button type="button" class="p-btn p-btn-ghost p-btn-lg" id="wlLobbyBtn">В лобби</button>' +
            '</div>'
          : '<div style="text-align:center"><span class="p-badge">👑 Ждём решение хоста</span></div>') +
      '</div>';

    var rBtn = root.querySelector('#wlRematchBtn');
    if (rBtn) rBtn.addEventListener('click', function () { API.sfx.pop(); API.act('rematch', {}); });
    var lBtn = root.querySelector('#wlLobbyBtn');
    if (lBtn) lBtn.addEventListener('click', function () { API.sfx.click(); API.act('to_lobby', {}); });
  }

  API.registerRenderer('wavelength', {
    render: function (root, snap) {
      var g = snap.game;
      if (!g) return;
      var me = API.me();
      var isHost = snap.hostId === me.playerId;

      if (g.phase !== lastPhase) {
        if (g.phase === 'guess') API.sfx.pop();
        else if (g.phase === 'reveal') API.sfx.reveal();
        else if (g.phase === 'finished') API.sfx.win();
        lastPhase = g.phase;
      }

      // Preserve active range/SVG drag for non-psychic during guess
      if (g.phase === 'guess' && !g.isPsychic && !g.hasLocked) {
        var gKey = 'guess:' + g.roundNumber + ':' + (g.clue || '') + ':drag';
        if (mountedKey === gKey && root.querySelector('#wlRange')) {
          var lc = root.querySelector('#wlLockCount');
          if (lc) lc.textContent = '🔒 ' + (g.lockedIds ? g.lockedIds.length : 0) + ' / ' + Math.max(0, snap.players.length - 1);
          var mb = root.querySelector('#wlMiniBoard');
          if (mb) mb.innerHTML = miniBoardHtml(g);
          return;
        }
        mountedKey = gKey;
        lastSig = gKey;
        renderGuess(root, snap, g);
        return;
      }

      // Preserve clue input for psychic during clue phase
      if (g.phase === 'clue' && g.isPsychic) {
        var cKey = 'clue:' + g.roundNumber + ':' + (g.target || 0) + ':psy';
        if (mountedKey === cKey && root.querySelector('#wlClueInput')) {
          return;
        }
        mountedKey = cKey;
        lastSig = cKey;
        renderClue(root, snap, g);
        return;
      }

      mountedKey = '';
      var sig = JSON.stringify({
        p: g.phase,
        h: isHost,
        pc: snap.players.length,
        cfg: g.config,
        rn: g.roundNumber,
        psy: g.psychicId,
        sp: g.spectrum,
        cl: g.clue,
        tg: g.target,
        hl: g.hasLocked,
        lk: g.lockedIds,
        dl: g.isPsychic ? g.dials : null,
        rr: (g.roundResults || []).length,
        lb: (g.leaderboard || []).map(function (x) { return x.playerId + ':' + x.score; }),
      });
      if (sig === lastSig) return;
      lastSig = sig;

      if (g.phase === 'lobby') renderLobby(root, snap, g, isHost);
      else if (g.phase === 'clue') renderClue(root, snap, g);
      else if (g.phase === 'guess') renderGuess(root, snap, g);
      else if (g.phase === 'reveal') renderReveal(root, snap, g, isHost);
      else if (g.phase === 'finished') renderFinished(root, g, isHost);
    },
  });
})();
`;

export const QUIZ_CLIENT_SCRIPT = String.raw`(function () {
  var API = window.PARTY_API;
  if (!API) return;

  API.injectStyle(
    'qzExtraCss',
    '.qz-final-badge{display:inline-flex;align-items:center;gap:5px;padding:4px 11px;border-radius:999px;' +
    'background:linear-gradient(135deg,#fde047,#f97316);color:#1f1202;font-family:var(--mono);font-size:11px;font-weight:800;' +
    'box-shadow:0 0 18px rgba(250,204,21,0.55);animation:pPulse 0.6s infinite alternate}' +
    '.qz-progress{width:100%;height:7px;border-radius:999px;background:rgba(255,255,255,0.09);overflow:hidden}' +
    '.qz-progress-fill{height:100%;border-radius:999px;background:linear-gradient(90deg,#facc15,#fb923c);transition:width 0.45s linear}' +
    '.qz-question-box{padding:clamp(18px,3vw,28px);border-radius:18px;text-align:center;' +
    'background:linear-gradient(135deg,rgba(250,204,21,0.12),rgba(251,146,60,0.09),rgba(15,23,42,0.92));' +
    'border:1.5px solid rgba(250,204,21,0.42)}' +
    '.qz-q-text{font-family:var(--display);font-size:clamp(17px,2.5vw,25px);font-weight:800;line-height:1.35;margin:0;color:#fff}' +
    '.qz-shape{width:30px;height:30px;border-radius:9px;background:rgba(0,0,0,0.28);display:grid;place-items:center;font-size:15px;flex-shrink:0}' +
    '.qz-count-pill{padding:3px 9px;border-radius:999px;background:rgba(0,0,0,0.34);font-family:var(--mono);font-size:12px;font-weight:800;flex-shrink:0}' +
    '.qz-fact-box{padding:13px 16px;border-radius:14px;background:rgba(56,189,248,0.12);border:1.5px solid rgba(56,189,248,0.42);font-size:13px;line-height:1.5;color:#e0f2fe}' +
    '.qz-streak{display:inline-flex;align-items:center;gap:4px;padding:2px 8px;border-radius:999px;background:rgba(251,146,60,0.22);border:1px solid #fb923c;color:#fed7aa;font-family:var(--mono);font-size:11px;font-weight:800}' +
    '.qz-podium{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:10px;align-items:end;margin:14px 0}' +
    '.qz-pod{border-radius:16px;padding:14px 10px;text-align:center;border:1.5px solid var(--line);background:rgba(255,255,255,0.05);animation:qzRise 0.45s ease both}' +
    '.qz-pod.r1{border-color:#facc15;background:linear-gradient(180deg,rgba(250,204,21,0.24),rgba(15,23,42,0.92));padding-top:24px;animation-delay:0.12s}' +
    '.qz-pod.r2{border-color:#cbd5e1;background:linear-gradient(180deg,rgba(203,213,225,0.16),rgba(15,23,42,0.92));animation-delay:0.04s}' +
    '.qz-pod.r3{border-color:#fb923c;background:linear-gradient(180deg,rgba(251,146,60,0.16),rgba(15,23,42,0.92));animation-delay:0.2s}' +
    '@keyframes qzRise{from{opacity:0;transform:translateY(18px)}to{opacity:1;transform:translateY(0)}}' +
    '@media(max-width:640px){.qz-podium{grid-template-columns:1fr}}'
  );

  var SHAPES = ['▲', '◆', '●', '■'];
  var PACKS = [
    { id: 'all', label: 'Всё' },
    { id: 'gamer', label: 'Игры' },
    { id: 'culture', label: 'Культура' },
    { id: 'science', label: 'Наука' },
    { id: 'world', label: 'Мир' },
  ];

  var lastSig = '';
  var lastPhase = '';

  function timerHtml(endsAtMs) {
    if (!endsAtMs) return '';
    var sec = API.timeLeftSec(endsAtMs);
    var cls = 'p-timer' + (sec <= 5 && sec > 0 ? ' danger' : sec <= 15 && sec > 5 ? ' warn' : '');
    return '<span class="' + cls + '" data-countdown-ms="' + endsAtMs + '">⏱ ' + API.fmtTimer(sec) + '</span>';
  }

  // Keyboard shortcuts 1-4 for fast answers
  document.addEventListener('keydown', function (e) {
    var snap = API.getSnap();
    if (!snap || snap.gameId !== 'quiz' || !snap.game || snap.game.phase !== 'question') return;
    if (snap.game.myAnswer) return;
    var tag = document.activeElement && document.activeElement.tagName;
    if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
    var idx = Number(e.key) - 1;
    if (idx >= 0 && idx <= 3) {
      API.sfx.pop();
      API.act('answer', { optionIndex: idx });
    }
  });

  function renderLobby(root, snap, g, isHost) {
    var counts = g.packCounts || {};
    root.innerHTML =
      API.inviteBarHtml() +
      '<div class="p-card p-card-glow" style="display:flex;flex-direction:column;gap:16px">' +
        '<div>' +
          '<h1 class="p-h1">⚡ Квиз-Баттл · Скорость + Стрик</h1>' +
          '<p class="p-sub">Отвечай быстрее всех, копи огненные стрики (×1.2 → ×1.5 → ×2.0) и забирай двойные очки в финальном вопросе! Работает даже в соло.</p>' +
        '</div>' +
        '<div style="display:flex;flex-direction:column;gap:12px">' +
          '<div>' +
            '<span class="p-label">Тематический пак</span>' +
            '<div class="p-seg">' +
              PACKS.map(function (pk) {
                var cnt = counts[pk.id] ? ' (' + counts[pk.id] + ')' : '';
                return '<button type="button" class="' + (g.config.pack === pk.id ? 'active' : '') + '" data-qz-pack="' + pk.id + '"' + (isHost ? '' : ' disabled') + '>' + pk.label + cnt + '</button>';
              }).join('') +
            '</div>' +
          '</div>' +
          '<div class="p-grid-2">' +
            '<div>' +
              '<span class="p-label">Вопросов</span>' +
              '<div class="p-seg">' +
                [7, 10, 15].map(function (r) {
                  return '<button type="button" class="' + (g.config.rounds === r ? 'active' : '') + '" data-qz-rounds="' + r + '"' + (isHost ? '' : ' disabled') + '>' + r + '</button>';
                }).join('') +
              '</div>' +
            '</div>' +
            '<div>' +
              '<span class="p-label">Таймер на вопрос</span>' +
              '<div class="p-seg">' +
                [15, 20, 25].map(function (s) {
                  return '<button type="button" class="' + (g.config.questionSeconds === s ? 'active' : '') + '" data-qz-sec="' + s + '"' + (isHost ? '' : ' disabled') + '>' + s + 'с</button>';
                }).join('') +
              '</div>' +
            '</div>' +
          '</div>' +
        '</div>' +
        '<div class="p-between" style="padding-top:6px;border-top:1px solid var(--line)">' +
          '<span class="p-sub" style="margin:0">Участников: <b>' + snap.players.length + '</b> · Можно стартовать одному или компанией!</span>' +
          (isHost
            ? '<button type="button" class="p-btn p-btn-gold p-btn-lg" id="qzStartBtn">⚡ Поехали!</button>'
            : '<span class="p-badge">👑 Ждём старт от хоста</span>') +
        '</div>' +
      '</div>';

    root.querySelectorAll('[data-qz-pack]').forEach(function (b) {
      b.addEventListener('click', function () { API.sfx.click(); API.act('config', { pack: b.getAttribute('data-qz-pack') }); });
    });
    root.querySelectorAll('[data-qz-rounds]').forEach(function (b) {
      b.addEventListener('click', function () { API.sfx.click(); API.act('config', { rounds: Number(b.getAttribute('data-qz-rounds')) }); });
    });
    root.querySelectorAll('[data-qz-sec]').forEach(function (b) {
      b.addEventListener('click', function () { API.sfx.click(); API.act('config', { questionSeconds: Number(b.getAttribute('data-qz-sec')) }); });
    });
    var sBtn = root.querySelector('#qzStartBtn');
    if (sBtn) sBtn.addEventListener('click', function () { API.sfx.pop(); API.act('start', {}); });
  }

  function renderQuestion(root, g) {
    var q = g.question;
    if (!q) return;
    var myIdx = g.myAnswer ? g.myAnswer.optionIndex : -1;
    var secLeft = API.timeLeftSec(g.phaseEndsAtMs);
    var totalSec = Math.max(1, g.config.questionSeconds || 20);
    var pct = Math.max(0, Math.min(100, Math.round((secLeft / totalSec) * 100)));

    root.innerHTML =
      '<div class="p-card p-card-glow" style="display:flex;flex-direction:column;gap:14px">' +
        '<div class="p-between">' +
          '<div class="p-row">' +
            '<span class="p-badge">Вопрос ' + g.roundNumber + ' / ' + g.totalRounds + '</span>' +
            (g.isFinal ? '<span class="qz-final-badge">⚡ ФИНАЛ ×2</span>' : '') +
            '<span class="p-badge" style="border-color:#facc15;color:#fef08a">' + API.esc(q.category) + '</span>' +
          '</div>' +
          timerHtml(g.phaseEndsAtMs) +
        '</div>' +
        '<div class="qz-progress"><div class="qz-progress-fill" id="qzTimeBar" style="width:' + pct + '%"></div></div>' +
        '<div class="qz-question-box">' +
          '<h2 class="qz-q-text">' + API.esc(q.question) + '</h2>' +
        '</div>' +
        '<div class="qz-grid">' +
          q.options.map(function (opt, i) {
            var picked = myIdx === i ? ' picked' : '';
            var dis = myIdx >= 0 ? ' disabled' : '';
            return '<button type="button" class="qz-opt c' + i + picked + '" data-qz-opt="' + i + '"' + dis + '>' +
              '<span style="display:flex;align-items:center;gap:10px">' +
                '<span class="qz-shape">' + SHAPES[i] + '</span>' +
                '<span>' + API.esc(opt) + '</span>' +
              '</span>' +
              (myIdx === i ? '<span class="qz-count-pill">✓</span>' : '<span style="font-size:11px;opacity:0.55;font-family:var(--mono)">' + (i + 1) + '</span>') +
            '</button>';
          }).join('') +
        '</div>' +
        '<div class="p-between">' +
          '<span class="p-badge">Ответили: <b>' + g.answeredCount + ' / ' + g.expectedCount + '</b></span>' +
          (g.myAnswer
            ? '<span class="p-badge" style="border-color:#34d399;color:#bbf7d0">✅ Ответ принят за ' + (g.myAnswer.answerTimeMs / 1000).toFixed(1) + 'с</span>'
            : '<span class="p-sub" style="margin:0">Клавиши 1–4 для быстрого ответа</span>') +
        '</div>' +
      '</div>';

    root.querySelectorAll('[data-qz-opt]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        API.sfx.pop();
        API.act('answer', { optionIndex: Number(btn.getAttribute('data-qz-opt')) });
      });
    });
  }

  function renderReveal(root, g, isHost) {
    var q = g.question;
    var rev = g.reveal;
    if (!q || !rev) return;
    var myIdx = g.myAnswer ? g.myAnswer.optionIndex : -1;
    var myCorrect = myIdx >= 0 && myIdx === rev.correctIndex;

    root.innerHTML =
      '<div class="p-card p-card-glow" style="display:flex;flex-direction:column;gap:14px">' +
        '<div class="p-between">' +
          '<div class="p-row">' +
            '<span class="p-badge">Вопрос ' + g.roundNumber + ' / ' + g.totalRounds + '</span>' +
            (g.isFinal ? '<span class="qz-final-badge">⚡ ФИНАЛ ×2</span>' : '') +
            '<span class="p-badge" style="border-color:' + (myCorrect ? '#34d399' : '#ff4d6d') + ';color:' + (myCorrect ? '#bbf7d0' : '#fecdd3') + '">' +
              (myIdx < 0 ? '⏱️ Без ответа' : myCorrect ? '✅ Верно!' : '❌ Мимо') +
            '</span>' +
          '</div>' +
          timerHtml(g.phaseEndsAtMs) +
        '</div>' +
        '<div class="qz-question-box" style="padding:14px 18px">' +
          '<h2 class="qz-q-text" style="font-size:clamp(15px,2vw,20px)">' + API.esc(q.question) + '</h2>' +
        '</div>' +
        '<div class="qz-grid">' +
          q.options.map(function (opt, i) {
            var isCorr = i === rev.correctIndex;
            var picked = myIdx === i ? ' picked' : '';
            var stateCls = isCorr ? ' correct' : ' wrong';
            var cnt = rev.optionCounts ? rev.optionCounts[i] : 0;
            return '<button type="button" class="qz-opt c' + i + stateCls + picked + '" disabled>' +
              '<span style="display:flex;align-items:center;gap:10px">' +
                '<span class="qz-shape">' + (isCorr ? '✓' : SHAPES[i]) + '</span>' +
                '<span>' + API.esc(opt) + '</span>' +
              '</span>' +
              '<span class="qz-count-pill">👥 ' + cnt + '</span>' +
            '</button>';
          }).join('') +
        '</div>' +
        (rev.fact ? '<div class="qz-fact-box"><b>💡 Факт:</b> ' + API.esc(rev.fact) + '</div>' : '') +
        '<div style="display:flex;flex-direction:column;gap:6px">' +
          '<span class="p-label">Таблица после вопроса</span>' +
          (rev.playerResults || []).map(function (r) {
            var streakTag = r.streak >= 2
              ? '<span class="qz-streak">🔥 ' + r.streak + (r.streakMultiplier > 1 ? ' ×' + r.streakMultiplier : '') + '</span>'
              : '';
            return '<div class="pr-roster-item" style="border-color:' + (r.correct ? 'rgba(52,211,153,0.45)' : 'rgba(255,255,255,0.08)') + '">' +
              '<span class="pr-av" style="background:' + API.esc(r.color) + '">' + API.esc(r.avatar) + '</span>' +
              '<span style="flex:1">' + API.esc(r.name) + '</span>' +
              streakTag +
              (r.delta > 0 ? '<span class="p-badge" style="border-color:#34d399;color:#86efac">+' + r.delta + '</span>' : '<span style="color:#64748b;font-size:11px">+0</span>') +
              '<b style="font-family:var(--mono);min-width:56px;text-align:right;color:#fde047">' + r.totalScore + '</b>' +
            '</div>';
          }).join('') +
        '</div>' +
        '<div class="p-between" style="padding-top:6px;border-top:1px solid var(--line)">' +
          '<span class="p-sub" style="margin:0">Автопереход по таймеру</span>' +
          (isHost ? '<button type="button" class="p-btn p-btn-gold" id="qzNextBtn">' + (g.isFinal ? 'Итоги квиза →' : 'Следующий вопрос →') + '</button>' : '') +
        '</div>' +
      '</div>';

    var nBtn = root.querySelector('#qzNextBtn');
    if (nBtn) nBtn.addEventListener('click', function () { API.sfx.click(); API.act('next', {}); });
  }

  function renderFinished(root, g, isHost) {
    var board = g.podium || g.leaderboard || [];
    var medals = ['🥇', '🥈', '🥉'];
    var top3 = board.slice(0, 3);
    var order = top3.length >= 2 ? [top3[1], top3[0], top3[2]].filter(Boolean) : top3;

    root.innerHTML =
      '<div class="p-card p-card-glow" style="display:flex;flex-direction:column;gap:14px">' +
        '<div style="text-align:center">' +
          '<div style="font-size:44px">⚡🏆</div>' +
          '<h1 class="p-h1">Подиум Квиз-Баттла!</h1>' +
          (board[0] ? '<p class="p-sub">Победитель: <b style="color:#fde047">' + API.esc(board[0].avatar + ' ' + board[0].name) + '</b> — ' + board[0].score + ' очк. (' + board[0].accuracyPct + '% точности)</p>' : '') +
        '</div>' +
        '<div class="qz-podium">' +
          order.map(function (p) {
            var r = Math.min(3, Math.max(1, p.rank));
            return '<div class="qz-pod r' + r + '">' +
              '<div style="font-size:28px">' + (medals[r - 1] || ('#' + p.rank)) + '</div>' +
              '<div style="font-size:34px;margin:4px 0">' + API.esc(p.avatar) + '</div>' +
              '<div style="font-weight:800;font-size:14px">' + API.esc(p.name) + '</div>' +
              '<div style="font-family:var(--mono);font-size:20px;font-weight:800;color:#fde047;margin-top:4px">' + p.score + '</div>' +
              '<div style="font-size:11px;color:#cbd5e1;margin-top:4px">🎯 ' + p.accuracyPct + '% · 🔥 ' + p.bestStreak + '</div>' +
            '</div>';
          }).join('') +
        '</div>' +
        '<div style="display:flex;flex-direction:column;gap:6px">' +
          board.map(function (e) {
            var speed = e.avgAnswerMs !== null ? (e.avgAnswerMs / 1000).toFixed(1) + 'с' : '—';
            return '<div class="pr-roster-item">' +
              '<span style="width:24px;font-family:var(--mono);font-weight:800;color:#9eb2cf">#' + e.rank + '</span>' +
              '<span class="pr-av" style="background:' + API.esc(e.color) + '">' + API.esc(e.avatar) + '</span>' +
              '<span style="flex:1">' + API.esc(e.name) + '</span>' +
              '<span class="p-badge">🎯 ' + e.accuracyPct + '%</span>' +
              '<span class="qz-streak">🔥 ' + e.bestStreak + '</span>' +
              '<span style="font-size:11px;color:#94a3b8">⏱ ' + speed + '</span>' +
              '<b style="font-family:var(--mono);min-width:56px;text-align:right;color:#fde047">' + e.score + '</b>' +
            '</div>';
          }).join('') +
        '</div>' +
        (isHost
          ? '<div class="p-row" style="justify-content:center;padding-top:8px">' +
              '<button type="button" class="p-btn p-btn-gold p-btn-lg" id="qzRematchBtn">🔄 Реванш</button>' +
              '<button type="button" class="p-btn p-btn-ghost p-btn-lg" id="qzLobbyBtn">В лобби</button>' +
            '</div>'
          : '<div style="text-align:center"><span class="p-badge">👑 Ждём решение хоста</span></div>') +
      '</div>';

    var rBtn = root.querySelector('#qzRematchBtn');
    if (rBtn) rBtn.addEventListener('click', function () { API.sfx.pop(); API.act('rematch', {}); });
    var lBtn = root.querySelector('#qzLobbyBtn');
    if (lBtn) lBtn.addEventListener('click', function () { API.sfx.click(); API.act('to_lobby', {}); });
  }

  API.registerRenderer('quiz', {
    render: function (root, snap) {
      var g = snap.game;
      if (!g) return;
      var me = API.me();
      var isHost = snap.hostId === me.playerId;

      if (g.phase !== lastPhase) {
        if (g.phase === 'question') API.sfx.day();
        else if (g.phase === 'reveal') {
          var ok = g.myAnswer && g.reveal && g.myAnswer.optionIndex === g.reveal.correctIndex;
          if (ok) API.sfx.reveal(); else API.sfx.buzz();
        } else if (g.phase === 'finished') API.sfx.win();
        lastPhase = g.phase;
      }

      var sig = JSON.stringify({
        p: g.phase,
        h: isHost,
        pc: snap.players.length,
        cfg: g.config,
        ri: g.roundIndex,
        ac: g.answeredCount,
        ec: g.expectedCount,
        ma: g.myAnswer ? g.myAnswer.optionIndex : null,
        rv: g.reveal ? g.reveal.correctIndex : null,
        lb: (g.leaderboard || []).map(function (x) { return x.playerId + ':' + x.score; }),
      });
      if (sig === lastSig) return;
      lastSig = sig;

      if (g.phase === 'lobby') renderLobby(root, snap, g, isHost);
      else if (g.phase === 'question') renderQuestion(root, g);
      else if (g.phase === 'reveal') renderReveal(root, g, isHost);
      else if (g.phase === 'finished') renderFinished(root, g, isHost);
    },
    onTick: function (root, snap) {
      if (!root || !snap || !snap.game || snap.game.phase !== 'question') return;
      var bar = root.querySelector('#qzTimeBar');
      if (!bar || !snap.game.phaseEndsAtMs) return;
      var totalSec = Math.max(1, snap.game.config.questionSeconds || 20);
      var sec = API.timeLeftSec(snap.game.phaseEndsAtMs);
      bar.style.width = Math.max(0, Math.min(100, Math.round((sec / totalSec) * 100))) + '%';
    },
  });
})();
`;

export const BLUFF_CLIENT_SCRIPT = String.raw`(function () {
  var API = window.PARTY_API;
  if (!API) return;

  API.injectStyle(
    'blfExtraCss',
    '.blf-fact-card{padding:clamp(18px,2.8vw,28px);border-radius:18px;text-align:center;' +
    'background:linear-gradient(135deg,rgba(236,72,153,0.16),rgba(139,92,246,0.16),rgba(13,20,39,0.94));' +
    'border:1.5px solid rgba(236,72,153,0.48);box-shadow:0 10px 30px rgba(236,72,153,0.12)}' +
    '.blf-fact-text{font-family:var(--display);font-size:clamp(16px,2.3vw,23px);font-weight:700;line-height:1.45;margin:10px 0 0;color:#fff}' +
    '.blf-blank{display:inline-block;padding:1px 12px;margin:0 4px;border-radius:10px;' +
    'background:rgba(250,204,21,0.2);border:2px dashed #facc15;color:#fde047;font-family:var(--mono);font-weight:800}' +
    '.blf-choices{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px}' +
    '.blf-choice{display:flex;flex-direction:column;justify-content:space-between;gap:10px;padding:14px;border-radius:15px;' +
    'border:2px solid rgba(255,255,255,0.18);background:rgba(20,28,54,0.88);transition:transform 0.12s,border-color 0.14s,box-shadow 0.14s}' +
    '.blf-choice.clickable{cursor:pointer}' +
    '.blf-choice.clickable:hover{transform:translateY(-2px);border-color:#f472b6;box-shadow:0 10px 24px rgba(236,72,153,0.24)}' +
    '.blf-choice.mine{border-style:dashed;border-color:rgba(148,163,184,0.45);opacity:0.78}' +
    '.blf-choice.picked{border-color:#38bdf8;box-shadow:0 0 0 2px #38bdf8,0 0 22px rgba(56,189,248,0.35)}' +
    '.blf-choice-txt{font-size:15px;font-weight:800;line-height:1.35;color:#fff;word-break:break-word}' +
    '.blf-like-btn{padding:5px 10px;border-radius:9px;border:1.5px solid rgba(255,255,255,0.18);background:rgba(255,255,255,0.06);' +
    'font-size:12px;font-weight:800;cursor:pointer;transition:transform 0.1s,background 0.12s,border-color 0.12s}' +
    '.blf-like-btn:hover{transform:scale(1.06);border-color:#facc15}' +
    '.blf-like-btn.liked{background:rgba(250,204,21,0.24);border-color:#facc15;color:#fef08a}' +
    '.blf-truth-hero{padding:18px 20px;border-radius:18px;border:2px solid #34d399;' +
    'background:linear-gradient(135deg,rgba(16,185,129,0.24),rgba(6,78,59,0.45));box-shadow:0 0 28px rgba(52,211,153,0.2)}' +
    '.blf-lie-card{padding:13px 15px;border-radius:14px;background:rgba(255,255,255,0.04);border:1.5px solid rgba(236,72,153,0.36);' +
    'display:flex;flex-direction:column;gap:8px}' +
    '.blf-awards{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:10px}' +
    '.blf-award{padding:14px;border-radius:16px;text-align:center;border:1.5px solid rgba(236,72,153,0.45);' +
    'background:linear-gradient(180deg,rgba(236,72,153,0.16),rgba(15,23,42,0.92))}' +
    '.blf-podium{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:10px;align-items:end;margin:12px 0}' +
    '.blf-pod{border-radius:16px;padding:14px 10px;text-align:center;border:1.5px solid var(--line);background:rgba(255,255,255,0.05)}' +
    '.blf-pod.r1{border-color:#facc15;background:linear-gradient(180deg,rgba(250,204,21,0.22),rgba(15,23,42,0.9));padding-top:22px}' +
    '.blf-pod.r2{border-color:#cbd5e1;background:linear-gradient(180deg,rgba(203,213,225,0.16),rgba(15,23,42,0.9))}' +
    '.blf-pod.r3{border-color:#fb923c;background:linear-gradient(180deg,rgba(251,146,60,0.16),rgba(15,23,42,0.9))}' +
    '@media(max-width:680px){.blf-choices,.blf-awards,.blf-podium{grid-template-columns:1fr}}'
  );

  var CARD_TINTS = ['#ec4899', '#8b5cf6', '#38bdf8', '#f59e0b', '#10b981', '#fb7185', '#22d3ee', '#a855f7'];

  var lastSig = '';
  var lastPhase = '';
  var writeMountKey = '';

  function timerHtml(endsAtMs) {
    if (!endsAtMs) return '';
    var sec = API.timeLeftSec(endsAtMs);
    var cls = 'p-timer' + (sec <= 5 && sec > 0 ? ' danger' : sec <= 15 && sec > 5 ? ' warn' : '');
    return '<span class="' + cls + '" data-countdown-ms="' + endsAtMs + '">⏱ ' + API.fmtTimer(sec) + '</span>';
  }

  function formatPromptHtml(prompt) {
    return API.esc(prompt || '').replace(/_{2,}/g, '<span class="blf-blank">______</span>');
  }

  function renderLobby(root, snap, g, isHost) {
    var canStart = snap.players.length >= 2;
    root.innerHTML =
      API.inviteBarHtml() +
      '<div class="p-card p-card-glow" style="display:flex;flex-direction:column;gap:16px">' +
        '<div>' +
          '<h1 class="p-h1">🤡 Блеф-Шоу · Придумай ложь</h1>' +
          '<p class="p-sub">Реальные безумные факты с пропуском. Выдумай правдоподобную ложь (+500 за каждого обманутого друга) и найди настоящую правду (+1000)!</p>' +
        '</div>' +
        '<div class="p-grid-3">' +
          '<div>' +
            '<span class="p-label">Раундов</span>' +
            '<div class="p-seg">' +
              [5, 7, 10].map(function (r) {
                return '<button type="button" class="' + (g.config.rounds === r ? 'active' : '') + '" data-blf-r="' + r + '"' + (isHost ? '' : ' disabled') + '>' + r + '</button>';
              }).join('') +
            '</div>' +
          '</div>' +
          '<div>' +
            '<span class="p-label">Время на блеф</span>' +
            '<div class="p-seg">' +
              [45, 60].map(function (s) {
                return '<button type="button" class="' + (g.config.writeSeconds === s ? 'active' : '') + '" data-blf-ws="' + s + '"' + (isHost ? '' : ' disabled') + '>' + s + 'с</button>';
              }).join('') +
            '</div>' +
          '</div>' +
          '<div>' +
            '<span class="p-label">Голосование</span>' +
            '<div class="p-seg">' +
              [30, 45].map(function (s) {
                return '<button type="button" class="' + (g.config.voteSeconds === s ? 'active' : '') + '" data-blf-vs="' + s + '"' + (isHost ? '' : ' disabled') + '>' + s + 'с</button>';
              }).join('') +
            '</div>' +
          '</div>' +
        '</div>' +
        '<div class="p-between" style="padding-top:6px;border-top:1px solid var(--line)">' +
          '<span class="p-sub" style="margin:0">' + (canStart ? 'Готово к блефу: <b>' + snap.players.length + '</b> игр.' : '⏳ Для «Блеф-Шоу» нужно минимум <b>2 игрока</b>!') + '</span>' +
          (isHost
            ? '<button type="button" class="p-btn p-btn-primary p-btn-lg" id="blfStartBtn"' + (canStart ? '' : ' disabled') + '>🤡 Начать Блеф-Шоу!</button>'
            : '<span class="p-badge">👑 Ждём старт от хоста</span>') +
        '</div>' +
      '</div>';

    root.querySelectorAll('[data-blf-r]').forEach(function (b) {
      b.addEventListener('click', function () { API.sfx.click(); API.act('config', { rounds: Number(b.getAttribute('data-blf-r')) }); });
    });
    root.querySelectorAll('[data-blf-ws]').forEach(function (b) {
      b.addEventListener('click', function () { API.sfx.click(); API.act('config', { writeSeconds: Number(b.getAttribute('data-blf-ws')) }); });
    });
    root.querySelectorAll('[data-blf-vs]').forEach(function (b) {
      b.addEventListener('click', function () { API.sfx.click(); API.act('config', { voteSeconds: Number(b.getAttribute('data-blf-vs')) }); });
    });
    var sBtn = root.querySelector('#blfStartBtn');
    if (sBtn) sBtn.addEventListener('click', function () { API.sfx.pop(); API.act('start', {}); });
  }

  function renderSubPillsHtml(snap, submittedIds) {
    return (snap.players || []).map(function (p) {
      var done = (submittedIds || []).indexOf(p.playerId) >= 0;
      return '<span class="p-badge" style="border-color:' + (done ? '#34d399' : 'rgba(255,255,255,0.14)') + ';opacity:' + (done ? '1' : '0.55') + '">' +
        API.esc(p.avatar) + ' ' + API.esc(p.name) + (done ? ' ✓' : '') +
      '</span>';
    }).join('');
  }

  function renderWrite(root, snap, g) {
    var fact = g.fact;
    if (!fact) return;

    root.innerHTML =
      '<div class="p-card p-card-glow" style="display:flex;flex-direction:column;gap:14px">' +
        '<div class="p-between">' +
          '<div class="p-row">' +
            '<span class="p-badge">Раунд ' + g.roundNumber + ' / ' + g.totalRounds + '</span>' +
            (g.isFinal ? '<span class="p-badge" style="background:#fde047;color:#1f1202;border-color:#fde047">🔥 ФИНАЛ ×2</span>' : '') +
            '<span class="p-badge" style="border-color:#ec4899;color:#fbcfe8">' + API.esc(fact.category) + '</span>' +
          '</div>' +
          timerHtml(g.phaseEndsAtMs) +
        '</div>' +
        '<div class="blf-fact-card">' +
          '<span class="p-label" style="margin:0;color:#f9a8d4">ЗАПОЛНИ ПРОПУСК ПРАВДОПОДОБНОЙ ЛОЖЬЮ</span>' +
          '<div class="blf-fact-text">' + formatPromptHtml(fact.prompt) + '</div>' +
        '</div>' +
        (g.myLie
          ? '<div class="p-card" style="border-color:#34d399;background:rgba(52,211,153,0.14);text-align:center">' +
              '<div style="font-weight:800;font-size:16px;color:#86efac">✓ Твой блеф принят!</div>' +
              '<div style="font-size:15px;font-weight:700;margin-top:6px;color:#fff">«' + API.esc(g.myLie) + '»</div>' +
              '<div class="p-sub">Ждём, пока остальные допишут свои версии...</div>' +
            '</div>'
          : '<form id="blfLieForm" style="display:flex;flex-direction:column;gap:8px">' +
              '<div class="p-between"><span class="p-label" style="margin:0">Твой вариант блефа</span><span class="p-label" id="blfCharCnt" style="margin:0">0 / 70</span></div>' +
              '<div class="p-row">' +
                '<input class="p-input" id="blfLieInput" style="flex:1" maxlength="70" placeholder="Напиши то, во что поверят друзья..." autocomplete="off">' +
                '<button type="submit" class="p-btn p-btn-primary">Отправить блеф!</button>' +
              '</div>' +
            '</form>') +
        '<div style="display:flex;flex-direction:column;gap:8px">' +
          '<span class="p-badge" id="blfSubCount" style="align-self:flex-start">Сдали блеф: ' + g.submittedCount + ' / ' + g.expectedCount + '</span>' +
          '<div class="p-row" id="blfSubPills" style="gap:6px">' + renderSubPillsHtml(snap, g.submittedIds) + '</div>' +
        '</div>' +
      '</div>';

    var inp = root.querySelector('#blfLieInput');
    var cnt = root.querySelector('#blfCharCnt');
    if (inp && cnt) {
      inp.addEventListener('input', function () {
        cnt.textContent = inp.value.length + ' / 70';
      });
    }
    var form = root.querySelector('#blfLieForm');
    if (form) {
      form.addEventListener('submit', function (e) {
        e.preventDefault();
        var val = (inp && inp.value || '').trim();
        if (!val) return;
        API.sfx.pop();
        API.act('submit_lie', { text: val });
      });
    }
  }

  function renderVote(root, g) {
    var fact = g.fact;
    if (!fact) return;

    root.innerHTML =
      '<div class="p-card p-card-glow" style="display:flex;flex-direction:column;gap:14px">' +
        '<div class="p-between">' +
          '<div class="p-row">' +
            '<span class="p-badge">Раунд ' + g.roundNumber + ' / ' + g.totalRounds + '</span>' +
            (g.isFinal ? '<span class="p-badge" style="background:#fde047;color:#1f1202;border-color:#fde047">🔥 ФИНАЛ ×2</span>' : '') +
            '<span class="p-badge" style="border-color:#38bdf8;color:#bae6fd">🗳️ Проголосовали: ' + g.votedCount + ' / ' + g.expectedCount + '</span>' +
          '</div>' +
          timerHtml(g.phaseEndsAtMs) +
        '</div>' +
        '<div class="blf-fact-card" style="padding:16px 18px">' +
          '<span class="p-label" style="margin:0;color:#7dd3fc">ГДЕ НАСТОЯЩАЯ ПРАВДА? (А СМЕШНЫМ БЛЕФАМ СТАВЬ 😂!)</span>' +
          '<div class="blf-fact-text" style="font-size:clamp(15px,2vw,20px)">' + formatPromptHtml(fact.prompt) + '</div>' +
        '</div>' +
        '<div class="blf-choices">' +
          (g.choices || []).map(function (c, idx) {
            var picked = g.myVoteChoiceId === c.id;
            var canVote = !c.isMine && !g.myVoteChoiceId;
            var tint = CARD_TINTS[idx % CARD_TINTS.length];
            var cls = 'blf-choice' + (c.isMine ? ' mine' : '') + (picked ? ' picked' : '') + (canVote ? ' clickable' : '');
            return '<div class="' + cls + '" style="border-left:5px solid ' + tint + '"' + (canVote ? ' data-blf-vote="' + API.esc(c.id) + '"' : '') + '>' +
              '<div class="blf-choice-txt">' + API.esc(c.text) + '</div>' +
              '<div class="p-between">' +
                (c.isMine
                  ? '<span class="p-badge">🎭 Твой блеф</span>'
                  : picked
                    ? '<span class="p-badge" style="border-color:#38bdf8;color:#bae6fd">🗳️ Твой выбор</span>'
                    : canVote
                      ? '<span style="font-size:11px;color:#9eb2cf;font-weight:700">Нажми, если это правда</span>'
                      : '<span style="font-size:11px;color:#64748b">Голос отдан</span>') +
                (!c.isMine
                  ? '<button type="button" class="blf-like-btn' + (c.likedByMe ? ' liked' : '') + '" data-blf-like="' + API.esc(c.id) + '">😂 Лайк' + (c.likedByMe ? ' ✓' : '') + '</button>'
                  : '') +
              '</div>' +
            '</div>';
          }).join('') +
        '</div>' +
      '</div>';

    root.querySelectorAll('[data-blf-vote]').forEach(function (card) {
      card.addEventListener('click', function () {
        API.sfx.pop();
        API.act('vote', { choiceId: card.getAttribute('data-blf-vote') });
      });
    });
    root.querySelectorAll('[data-blf-like]').forEach(function (btn) {
      btn.addEventListener('click', function (e) {
        e.stopPropagation();
        API.sfx.click();
        API.act('like', { choiceId: btn.getAttribute('data-blf-like') });
      });
    });
  }

  function renderReveal(root, g, isHost) {
    var rev = g.reveal;
    if (!rev) return;
    var me = API.me();
    var truthChoice = null;
    var lies = [];
    for (var i = 0; i < (rev.choices || []).length; i++) {
      if (rev.choices[i].isTruth) truthChoice = rev.choices[i];
      else lies.push(rev.choices[i]);
    }

    var truthVotersHtml = truthChoice && truthChoice.voters && truthChoice.voters.length
      ? '<div class="p-row" style="margin-top:10px;gap:6px"><span style="font-size:12px;font-weight:700;color:#bbf7d0">🕵️ Угадали правду:</span>' +
          truthChoice.voters.map(function (v) {
            return '<span class="p-badge" style="border-color:#34d399">' + API.esc(v.avatar + ' ' + v.name) + '</span>';
          }).join('') +
        '</div>'
      : '<div style="margin-top:8px;font-size:12px;color:#a7f3d0;opacity:0.85">😱 Никто не угадал настоящую правду!</div>';

    root.innerHTML =
      '<div class="p-card p-card-glow" style="display:flex;flex-direction:column;gap:14px">' +
        '<div class="p-between">' +
          '<div class="p-row">' +
            '<span class="p-badge">Раунд ' + g.roundNumber + ' / ' + g.totalRounds + '</span>' +
            (rev.isFinal ? '<span class="p-badge" style="background:#fde047;color:#1f1202;border-color:#fde047">🔥 ФИНАЛ ×2</span>' : '') +
          '</div>' +
          timerHtml(g.phaseEndsAtMs) +
        '</div>' +
        '<div class="blf-truth-hero">' +
          '<span class="p-label" style="color:#6ee7b7;margin-bottom:4px">✅ НАСТОЯЩАЯ ПРАВДА</span>' +
          '<div style="font-family:var(--display);font-size:clamp(20px,3vw,28px);font-weight:800;color:#fff">' + API.esc(rev.truth) + '</div>' +
          (rev.explain ? '<p style="margin:8px 0 0;font-size:13px;line-height:1.5;color:#d1fae5">' + API.esc(rev.explain) + '</p>' : '') +
          truthVotersHtml +
        '</div>' +
        (lies.length
          ? '<div style="display:flex;flex-direction:column;gap:8px">' +
              '<span class="p-label">Блефы друзей</span>' +
              lies.map(function (c) {
                var canLateLike = c.authorId !== me.playerId && (!c.likerIds || c.likerIds.indexOf(me.playerId) === -1);
                var victimsHtml = c.voters && c.voters.length
                  ? '<div class="p-row" style="gap:6px"><span style="font-size:12px;font-weight:800;color:#fda4af">«Повелись: ' +
                      c.voters.map(function (v) { return API.esc(v.avatar + ' ' + v.name); }).join(', ') +
                    '»</span></div>'
                  : '<span style="font-size:12px;color:#64748b">Никто не повёлся</span>';
                return '<div class="blf-lie-card">' +
                  '<div class="p-between">' +
                    '<div style="font-size:15px;font-weight:800;color:#fff">«' + API.esc(c.text) + '»</div>' +
                    '<div class="p-row" style="gap:6px">' +
                      '<span class="p-badge" style="border-color:' + API.esc(c.authorColor || '#ec4899') + '">' + API.esc((c.authorAvatar || '🤡') + ' ' + (c.authorName || 'Игрок')) + '</span>' +
                      (c.pointsAwardedToAuthor > 0 ? '<span class="p-badge" style="border-color:#facc15;color:#fef08a">+' + c.pointsAwardedToAuthor + '</span>' : '') +
                    '</div>' +
                  '</div>' +
                  '<div class="p-between">' +
                    victimsHtml +
                    '<div class="p-row" style="gap:6px">' +
                      '<span class="p-badge">😂 ' + (c.likesCount || 0) + '</span>' +
                      (canLateLike ? '<button type="button" class="blf-like-btn" data-blf-rl="' + API.esc(c.id) + '">+😂 (+100)</button>' : '') +
                    '</div>' +
                  '</div>' +
                '</div>';
              }).join('') +
            '</div>'
          : '') +
        '<div style="display:flex;flex-direction:column;gap:6px">' +
          '<span class="p-label">Очки за раунд</span>' +
          (rev.playerDeltas || []).map(function (d) {
            var parts = [];
            if (d.truthPoints > 0) parts.push('правда +' + d.truthPoints);
            if (d.foolPoints > 0) parts.push('обман +' + d.foolPoints);
            if (d.likePoints > 0) parts.push('лайки +' + d.likePoints);
            return '<div class="pr-roster-item">' +
              '<span class="pr-av" style="background:' + API.esc(d.color) + '">' + API.esc(d.avatar) + '</span>' +
              '<span style="flex:1">' + API.esc(d.name) + (parts.length ? ' <span style="font-size:11px;color:#9eb2cf">(' + parts.join(', ') + ')</span>' : '') + '</span>' +
              (d.totalDelta > 0 ? '<span class="p-badge" style="border-color:#34d399;color:#86efac">+' + d.totalDelta + '</span>' : '<span style="font-size:11px;color:#64748b">+0</span>') +
              '<b style="font-family:var(--mono);min-width:56px;text-align:right;color:#fde047">' + d.totalScore + '</b>' +
            '</div>';
          }).join('') +
        '</div>' +
        '<div class="p-between" style="padding-top:6px;border-top:1px solid var(--line)">' +
          '<span class="p-sub" style="margin:0">Автопереход по таймеру</span>' +
          (isHost ? '<button type="button" class="p-btn p-btn-primary" id="blfNextBtn">Дальше →</button>' : '') +
        '</div>' +
      '</div>';

    root.querySelectorAll('[data-blf-rl]').forEach(function (b) {
      b.addEventListener('click', function () {
        API.sfx.pop();
        API.act('like', { choiceId: b.getAttribute('data-blf-rl') });
      });
    });
    var nBtn = root.querySelector('#blfNextBtn');
    if (nBtn) nBtn.addEventListener('click', function () { API.sfx.click(); API.act('next', {}); });
  }

  function renderFinished(root, g, isHost) {
    var board = g.podium || g.leaderboard || [];
    var medals = ['🥇', '🥈', '🥉'];
    var top3 = board.slice(0, 3);
    var order = top3.length >= 2 ? [top3[1], top3[0], top3[2]].filter(Boolean) : top3;
    var awards = g.awards || [];

    root.innerHTML =
      '<div class="p-card p-card-glow" style="display:flex;flex-direction:column;gap:16px">' +
        '<div style="text-align:center">' +
          '<div style="font-size:44px">🤡🏆</div>' +
          '<h1 class="p-h1">Финал Блеф-Шоу!</h1>' +
          (board[0] ? '<p class="p-sub">Король блефа: <b style="color:#f472b6">' + API.esc(board[0].avatar + ' ' + board[0].name) + '</b> (' + board[0].score + ' очк.)</p>' : '') +
        '</div>' +
        '<div class="blf-podium">' +
          order.map(function (p) {
            var r = Math.min(3, Math.max(1, p.rank));
            return '<div class="blf-pod r' + r + '">' +
              '<div style="font-size:26px">' + (medals[r - 1] || ('#' + p.rank)) + '</div>' +
              '<div style="font-size:34px;margin:4px 0">' + API.esc(p.avatar) + '</div>' +
              '<div style="font-weight:800;font-size:14px">' + API.esc(p.name) + '</div>' +
              '<div style="font-family:var(--mono);font-size:20px;font-weight:800;color:#fde047;margin-top:4px">' + p.score + '</div>' +
            '</div>';
          }).join('') +
        '</div>' +
        (awards.length
          ? '<div>' +
              '<span class="p-label">🏅 Номинации шоу</span>' +
              '<div class="blf-awards">' +
                awards.map(function (a) {
                  return '<div class="blf-award">' +
                    '<div style="font-size:32px">' + API.esc(a.emoji) + '</div>' +
                    '<div style="font-family:var(--display);font-size:13px;font-weight:800;color:#f9a8d4;margin-top:4px">' + API.esc(a.title) + '</div>' +
                    '<div style="font-size:15px;font-weight:800;margin-top:6px">' + API.esc(a.avatar + ' ' + a.playerName) + '</div>' +
                    '<div style="font-size:11px;color:#cbd5e1;margin-top:3px">' + API.esc(a.subtitle) + '</div>' +
                  '</div>';
                }).join('') +
              '</div>' +
            '</div>'
          : '') +
        '<div style="display:flex;flex-direction:column;gap:6px">' +
          board.map(function (e) {
            return '<div class="pr-roster-item">' +
              '<span style="width:24px;font-family:var(--mono);font-weight:800;color:#9eb2cf">#' + e.rank + '</span>' +
              '<span class="pr-av" style="background:' + API.esc(e.color) + '">' + API.esc(e.avatar) + '</span>' +
              '<span style="flex:1">' + API.esc(e.name) + '</span>' +
              '<span class="p-badge">🤡 ' + e.friendsFooled + '</span>' +
              '<span class="p-badge">🕵️ ' + e.truthsGuessed + '</span>' +
              '<span class="p-badge">😂 ' + e.likesReceived + '</span>' +
              '<b style="font-family:var(--mono);min-width:56px;text-align:right;color:#fde047">' + e.score + '</b>' +
            '</div>';
          }).join('') +
        '</div>' +
        (isHost
          ? '<div class="p-row" style="justify-content:center;padding-top:8px">' +
              '<button type="button" class="p-btn p-btn-primary p-btn-lg" id="blfRematchBtn">🔄 Реванш</button>' +
              '<button type="button" class="p-btn p-btn-ghost p-btn-lg" id="blfLobbyBtn">В лобби</button>' +
            '</div>'
          : '<div style="text-align:center"><span class="p-badge">👑 Ждём решение хоста</span></div>') +
      '</div>';

    var rBtn = root.querySelector('#blfRematchBtn');
    if (rBtn) rBtn.addEventListener('click', function () { API.sfx.pop(); API.act('rematch', {}); });
    var lBtn = root.querySelector('#blfLobbyBtn');
    if (lBtn) lBtn.addEventListener('click', function () { API.sfx.click(); API.act('to_lobby', {}); });
  }

  API.registerRenderer('bluff', {
    render: function (root, snap) {
      var g = snap.game;
      if (!g) return;
      var me = API.me();
      var isHost = snap.hostId === me.playerId;

      if (g.phase !== lastPhase) {
        if (g.phase === 'write') API.sfx.day();
        else if (g.phase === 'vote') API.sfx.pop();
        else if (g.phase === 'reveal') API.sfx.reveal();
        else if (g.phase === 'finished') API.sfx.win();
        lastPhase = g.phase;
      }

      // Preserve focused lie input during write phase
      if (g.phase === 'write') {
        var wk = 'write:' + g.roundIndex + ':' + (g.myLie ? '1' : '0');
        if (writeMountKey === wk && root.querySelector('#blfSubCount')) {
          var sc = root.querySelector('#blfSubCount');
          if (sc) sc.textContent = 'Сдали блеф: ' + g.submittedCount + ' / ' + g.expectedCount;
          var sp = root.querySelector('#blfSubPills');
          if (sp) sp.innerHTML = renderSubPillsHtml(snap, g.submittedIds);
          return;
        }
        writeMountKey = wk;
        lastSig = wk;
        renderWrite(root, snap, g);
        return;
      }

      writeMountKey = '';
      var sig = JSON.stringify({
        p: g.phase,
        h: isHost,
        pc: snap.players.length,
        cfg: g.config,
        ri: g.roundIndex,
        vc: g.votedCount,
        ec: g.expectedCount,
        mv: g.myVoteChoiceId,
        ch: (g.choices || []).map(function (c) { return c.id + ':' + (c.likedByMe ? 1 : 0); }),
        rv: g.reveal ? g.reveal.choices.map(function (c) { return c.id + ':' + c.likesCount; }) : null,
        lb: (g.leaderboard || []).map(function (x) { return x.playerId + ':' + x.score; }),
      });
      if (sig === lastSig) return;
      lastSig = sig;

      if (g.phase === 'lobby') renderLobby(root, snap, g, isHost);
      else if (g.phase === 'vote') renderVote(root, g);
      else if (g.phase === 'reveal') renderReveal(root, g, isHost);
      else if (g.phase === 'finished') renderFinished(root, g, isHost);
    },
  });
})();
`;
