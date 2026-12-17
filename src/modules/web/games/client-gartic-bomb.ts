/**
 * Клиентские скрипты для двух вечериночных игр хаба `/games`:
 * 1. `GARTIC_CLIENT_SCRIPT` — Сломанный телефон (Gartic Phone: фразы, холст, угадывания, кинопоказ альбомов)
 * 2. `BOMB_CLIENT_SCRIPT` — Бомба в словах (BombParty: живой ввод, пульсирующая бомба, 16-буквенный алфавит)
 *
 * Vanilla ES2020, без внешних зависимостей, с `lastSig`-дедупликацией и сохранением холста/фокуса.
 */

export const GARTIC_CLIENT_SCRIPT = String.raw`(function () {
  var API = window.PARTY_API;
  if (!API) return;

  if (!document.getElementById('garExtraCss')) {
    var st = document.createElement('style');
    st.id = 'garExtraCss';
    st.textContent =
      '.gar-prompt-banner{display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center;' +
      'padding:16px 20px;border-radius:16px;gap:6px;' +
      'background:linear-gradient(135deg,rgba(192,132,252,0.2),rgba(244,114,182,0.16));' +
      'border:1.5px solid rgba(192,132,252,0.52);box-shadow:0 10px 26px rgba(192,132,252,0.12)}' +
      '.gar-prompt-label{font-family:var(--mono);font-size:11px;font-weight:800;letter-spacing:0.1em;text-transform:uppercase;color:#e9d5ff}' +
      '.gar-prompt-text{font-family:var(--display);font-size:clamp(16px,2.4vw,24px);font-weight:800;color:#fff;line-height:1.3;word-break:break-word}' +
      '.gar-progress-strip{display:flex;gap:6px;flex-wrap:wrap;align-items:center}' +
      '.gar-pchip{display:inline-flex;align-items:center;gap:5px;padding:5px 9px;border-radius:10px;font-size:11px;font-weight:700;' +
      'background:rgba(255,255,255,0.05);border:1px solid rgba(255,255,255,0.12);color:#cbd5e1;transition:border-color 0.2s,background 0.2s}' +
      '.gar-pchip.done{border-color:#34d399;background:rgba(52,211,153,0.16);color:#d1fae5}' +
      '.gar-pchip.pending{border-color:rgba(250,204,21,0.35);background:rgba(250,204,21,0.08);color:#fef08a}' +
      '.gar-toolbar{display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap;padding:10px 12px;' +
      'border-radius:14px;background:rgba(9,15,32,0.88);border:1px solid var(--line)}' +
      '.gar-size-btn{width:34px;height:34px;border-radius:10px;border:1.5px solid var(--line);background:rgba(255,255,255,0.06);' +
      'display:grid;place-items:center;cursor:pointer;transition:transform 0.1s,border-color 0.12s,background 0.12s}' +
      '.gar-size-btn.active{border-color:#c084fc;background:rgba(192,132,252,0.25);transform:scale(1.08)}' +
      '.gar-size-dot{border-radius:50%;background:#f8fafc;display:block}' +
      '.gar-input-form{display:flex;flex-direction:column;gap:10px}' +
      '.gar-input-row{display:flex;gap:8px;align-items:stretch}' +
      '.gar-input-row input{flex:1;font-size:15px;padding:12px 14px}' +
      '.gar-char-cnt{font-family:var(--mono);font-size:11px;color:#9eb2cf;text-align:right}' +
      '.gar-wait-card{display:flex;flex-direction:column;align-items:center;text-align:center;gap:14px;padding:24px 18px}' +
      '.gar-wait-pulse{font-size:48px;animation:garFloat 1.8s ease-in-out infinite}' +
      '@keyframes garFloat{0%,100%{transform:translateY(0)}50%{transform:translateY(-6px)}}' +
      '.gar-wait-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(165px,1fr));gap:8px;width:100%}' +
      '.gar-wait-item{display:flex;align-items:center;gap:8px;padding:9px 11px;border-radius:12px;font-size:12px;font-weight:700;' +
      'background:rgba(255,255,255,0.04);border:1px solid rgba(255,255,255,0.1);text-align:left}' +
      '.gar-wait-item.done{border-color:#34d399;background:rgba(52,211,153,0.14)}' +
      '.gar-empty-art{position:absolute;inset:0;display:flex;align-items:center;justify-content:center;pointer-events:none;' +
      'color:#64748b;font-weight:800;font-size:15px;text-align:center;padding:16px}' +
      /* Showcase */
      '.gar-album-tabs{display:flex;gap:8px;flex-wrap:wrap}' +
      '.gar-album-tab{display:inline-flex;align-items:center;gap:7px;padding:8px 13px;border-radius:12px;cursor:pointer;' +
      'border:1.5px solid var(--line);background:rgba(255,255,255,0.05);font-size:12px;font-weight:800;color:#d6e2f7;' +
      'transition:transform 0.12s,border-color 0.15s,background 0.15s}' +
      '.gar-album-tab:hover:not(:disabled){transform:translateY(-1px);border-color:#c084fc}' +
      '.gar-album-tab.active{background:linear-gradient(135deg,rgba(192,132,252,0.32),rgba(244,114,182,0.28));' +
      'border-color:#e879f9;color:#fff;box-shadow:0 6px 18px rgba(192,132,252,0.28)}' +
      '.gar-album-tab:disabled{cursor:default;opacity:0.82}' +
      '.gar-timeline{display:flex;flex-direction:column;gap:14px;padding:4px 0}' +
      '.gar-slide{display:flex;align-items:flex-start;gap:11px;max-width:860px;width:100%}' +
      '.gar-slide.align-r{margin-left:auto;flex-direction:row-reverse}' +
      '.gar-slide.gar-slide-new{animation:garSlideIn 0.36s cubic-bezier(0.22,1,0.36,1) both}' +
      '@keyframes garSlideIn{from{opacity:0;transform:translateY(14px) scale(0.98)}to{opacity:1;transform:translateY(0) scale(1)}}' +
      '.gar-slide-body{flex:1;min-width:0;display:flex;flex-direction:column;gap:5px}' +
      '.gar-slide.align-r .gar-slide-body{align-items:flex-end}' +
      '.gar-slide-meta{display:flex;align-items:center;gap:6px;flex-wrap:wrap;font-size:11px;font-weight:700;color:#9eb2cf}' +
      '.gar-bubble{position:relative;padding:13px 17px;border-radius:18px;font-size:clamp(14px,1.9vw,18px);font-weight:800;' +
      'line-height:1.38;color:#fff;max-width:100%;word-break:break-word;box-shadow:0 10px 24px rgba(0,0,0,0.26)}' +
      '.gar-bubble.write{background:linear-gradient(135deg,#7c3aed,#db2777);border:1.5px solid rgba(244,114,182,0.65);border-top-left-radius:4px}' +
      '.gar-bubble.guess{background:linear-gradient(135deg,#0284c7,#4f46e5);border:1.5px solid rgba(56,189,248,0.6);border-top-right-radius:4px}' +
      '.gar-bubble.timedout{opacity:0.78;border-style:dashed}' +
      '.gar-art-frame{width:min(540px,100%);padding:8px;border-radius:18px;background:rgba(15,23,42,0.92);' +
      'border:1.5px solid rgba(192,132,252,0.45);box-shadow:0 12px 28px rgba(0,0,0,0.35)}' +
      '.gar-showcase-bar{display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap;' +
      'padding:12px 14px;border-radius:15px;background:rgba(8,13,28,0.9);border:1.5px solid rgba(192,132,252,0.35)}' +
      '@media(max-width:640px){.gar-input-row{flex-direction:column}}';
    document.head.appendChild(st);
  }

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
  var MAX_STROKES = 250;
  var MAX_PTS = 380;

  var lastSig = '';
  var lastPhase = '';
  var lastStepIndex = -1;
  var lastShowcaseKey = '';
  var mountedPlayingKey = '';

  var drawStepKey = '';
  var localStrokes = [];
  var currentColor = '#111827';
  var currentSize = 7;
  var isDrawingNow = false;
  var activePointerId = null;
  var activePts = [];
  var drawCanvasEl = null;
  var drawCtx = null;
  var isSubmitting = false;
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

  function paintStrokesList(c, strokes) {
    if (!c) return;
    var context = c.getContext('2d');
    if (!context) return;
    clearCanvasSurface(c, context);
    var list = Array.isArray(strokes) ? strokes : [];
    for (var i = 0; i < list.length; i++) {
      paintStrokeOn(context, c.width, c.height, list[i]);
    }
  }

  function repaintLocalCanvas() {
    if (!drawCanvasEl || !drawCtx) return;
    clearCanvasSurface(drawCanvasEl, drawCtx);
    for (var i = 0; i < localStrokes.length; i++) {
      paintStrokeOn(drawCtx, drawCanvasEl.width, drawCanvasEl.height, localStrokes[i]);
    }
    var cnt = document.getElementById('garStrokeCount');
    if (cnt) cnt.textContent = localStrokes.length + ' / ' + MAX_STROKES;
    var undoBtn = document.getElementById('garUndoBtn');
    if (undoBtn) undoBtn.disabled = localStrokes.length === 0;
  }

  function normCoords(e, el) {
    var r = el.getBoundingClientRect();
    var x = r.width > 0 ? (e.clientX - r.left) / r.width : 0;
    var y = r.height > 0 ? (e.clientY - r.top) / r.height : 0;
    if (x < 0) x = 0; else if (x > 1) x = 1;
    if (y < 0) y = 0; else if (y > 1) y = 1;
    return [Math.round(x * 10000) / 10000, Math.round(y * 10000) / 10000];
  }

  function downsamplePts(pts) {
    if (pts.length <= MAX_PTS) return pts;
    var out = [];
    var lastIdx = pts.length - 1;
    for (var i = 0; i < MAX_PTS; i++) {
      var idx = Math.round((i * lastIdx) / (MAX_PTS - 1));
      out.push(pts[idx]);
    }
    return out;
  }

  function bindDrawCanvas(el) {
    el.addEventListener('pointerdown', function (e) {
      if (isSubmitting) return;
      if (e.button !== undefined && e.button !== 0 && e.pointerType === 'mouse') return;
      if (localStrokes.length >= MAX_STROKES) {
        API.toast('Лимит ' + MAX_STROKES + ' штрихов достигнут — отмени или отправь рисунок!');
        return;
      }
      e.preventDefault();
      isDrawingNow = true;
      activePointerId = e.pointerId;
      try { el.setPointerCapture(e.pointerId); } catch (err) {}
      var pt = normCoords(e, el);
      activePts = [pt];
      paintStrokeOn(drawCtx, el.width, el.height, { color: currentColor, size: currentSize, pts: [pt] });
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
      if (drawCtx && prev) {
        drawCtx.save();
        drawCtx.strokeStyle = currentColor;
        drawCtx.lineWidth = Math.max(1.5, currentSize * WIDTH_SCALE);
        drawCtx.lineCap = 'round';
        drawCtx.lineJoin = 'round';
        drawCtx.beginPath();
        drawCtx.moveTo(prev[0] * el.width, prev[1] * el.height);
        drawCtx.lineTo(pt[0] * el.width, pt[1] * el.height);
        drawCtx.stroke();
        drawCtx.restore();
      }
    });

    function finishStroke(e) {
      if (!isDrawingNow || e.pointerId !== activePointerId) return;
      isDrawingNow = false;
      activePointerId = null;
      try { el.releasePointerCapture(e.pointerId); } catch (err) {}
      if (activePts.length > 0 && localStrokes.length < MAX_STROKES) {
        localStrokes.push({
          color: currentColor,
          size: currentSize,
          pts: downsamplePts(activePts.slice()),
        });
        activePts = [];
        repaintLocalCanvas();
      } else {
        activePts = [];
      }
    }

    el.addEventListener('pointerup', finishStroke);
    el.addEventListener('pointercancel', finishStroke);
  }

  // Keyboard shortcuts: Ctrl+Z undo while drawing, ArrowLeft/Right for host in showcase
  window.addEventListener('keydown', function (e) {
    if (!latestSnap || !latestSnap.game) return;
    var g = latestSnap.game;
    var tag = document.activeElement ? document.activeElement.tagName : '';
    if (tag === 'INPUT' || tag === 'TEXTAREA') return;

    if (
      g.phase === 'playing' &&
      g.currentTask &&
      g.currentTask.stepType === 'draw' &&
      !g.currentTask.alreadySubmitted &&
      (e.ctrlKey || e.metaKey) &&
      (e.key === 'z' || e.key === 'Z' || e.key === 'я' || e.key === 'Я')
    ) {
      if (localStrokes.length > 0 && !isDrawingNow) {
        e.preventDefault();
        API.sfx.click();
        localStrokes.pop();
        repaintLocalCanvas();
      }
      return;
    }

    if (g.phase === 'showcase' && latestSnap.hostId === API.me().playerId) {
      if (e.key === 'ArrowRight' && g.hasNextSlide) {
        e.preventDefault();
        API.sfx.click();
        API.act('showcase_next', {}).catch(function () {});
      } else if (e.key === 'ArrowLeft' && g.hasPrevSlide) {
        e.preventDefault();
        API.sfx.click();
        API.act('showcase_prev', {}).catch(function () {});
      }
    }
  });

  function renderProgressChipsHtml(snap, g) {
    var subSet = {};
    var subs = g.submittedIds || [];
    for (var i = 0; i < subs.length; i++) subSet[subs[i]] = true;

    return (g.expectedIds || []).map(function (pid) {
      var p = findPlayer(snap, pid);
      var done = !!subSet[pid];
      var name = p ? p.name : 'Игрок';
      var av = p ? p.avatar : '🦊';
      return '<span class="gar-pchip ' + (done ? 'done' : 'pending') + '">' +
        '<span>' + API.esc(av) + '</span>' +
        '<span>' + API.esc(name) + '</span>' +
        '<span>' + (done ? '✅' : '⏳') + '</span>' +
      '</span>';
    }).join('');
  }

  function renderWaitingGridHtml(snap, g) {
    var subSet = {};
    var subs = g.submittedIds || [];
    for (var i = 0; i < subs.length; i++) subSet[subs[i]] = true;
    var verb = g.stepType === 'draw' ? 'рисует...' : (g.stepType === 'guess' ? 'угадывает...' : 'пишет...');

    return (g.expectedIds || []).map(function (pid) {
      var p = findPlayer(snap, pid);
      var done = !!subSet[pid];
      var name = p ? p.name : 'Игрок';
      var av = p ? p.avatar : '🦊';
      var col = p ? p.color : '#38bdf8';
      return '<div class="gar-wait-item' + (done ? ' done' : '') + '">' +
        '<span class="pr-av" style="background:' + API.esc(col) + '">' + API.esc(av) + '</span>' +
        '<div style="flex:1;min-width:0">' +
          '<div style="overflow:hidden;text-overflow:ellipsis;white-space:nowrap">' + API.esc(name) + '</div>' +
          '<div style="font-size:10px;color:' + (done ? '#86efac' : '#fde047') + '">' + (done ? '✅ Готово' : '✏️ ' + verb) + '</div>' +
        '</div>' +
      '</div>';
    }).join('');
  }

  function patchPlayingProgress(root, snap, g) {
    var subCount = g.submittedIds ? g.submittedIds.length : 0;
    var expCount = g.expectedIds ? g.expectedIds.length : 0;

    var hdr = root.querySelector('#garStepHeader');
    if (hdr) {
      var modeBadge = g.stepType === 'write'
        ? '✍️ Придумываем фразу'
        : (g.stepType === 'draw' ? '🎨 Рисуем' : '🔍 Угадываем');
      hdr.innerHTML =
        '<div class="p-row">' +
          '<span class="p-badge" style="border-color:#c084fc;color:#f3e8ff">📞 Шаг ' + (g.stepIndex + 1) + ' / ' + g.totalSteps + '</span>' +
          '<span class="p-badge">' + modeBadge + '</span>' +
          '<span class="p-badge" style="border-color:#34d399;color:#bbf7d0">Готово: ' + subCount + '/' + expCount + '</span>' +
        '</div>' +
        '<div class="p-row">' + timerHtml(g.phaseEndsAtMs) + '</div>';
    }

    var strip = root.querySelector('#garProgressStrip');
    if (strip) strip.innerHTML = renderProgressChipsHtml(snap, g);

    var wGrid = root.querySelector('#garWaitGrid');
    if (wGrid) wGrid.innerHTML = renderWaitingGridHtml(snap, g);

    var wCnt = root.querySelector('#garWaitCounter');
    if (wCnt) wCnt.textContent = 'Готово: ' + subCount + ' из ' + expCount;
  }

  function renderLobby(root, snap, g, isHost) {
    var writeOpts = [35, 45, 60];
    var drawOpts = [60, 80, 100];
    var canStart = snap.players.length >= 2;

    root.innerHTML =
      API.inviteBarHtml() +
      '<div class="p-card p-card-glow" style="display:flex;flex-direction:column;gap:16px">' +
        '<div>' +
          '<h1 class="p-h1">📞 Сломанный телефон · Gartic Phone</h1>' +
          '<p class="p-sub">Напиши безумную фразу → друг её нарисует → следующий угадает, что там вообще происходит → в финале смотрим кинопоказ всех альбомов!</p>' +
        '</div>' +
        '<div class="p-grid-2">' +
          '<div>' +
            '<span class="p-label">✍️ Фраза / Догадка</span>' +
            '<div class="p-seg">' +
              writeOpts.map(function (s) {
                return '<button type="button" class="' + (g.config.writeSeconds === s ? 'active' : '') + '" data-gar-write="' + s + '"' + (isHost ? '' : ' disabled') + '>' + s + 'с</button>';
              }).join('') +
            '</div>' +
          '</div>' +
          '<div>' +
            '<span class="p-label">🎨 Рисунок</span>' +
            '<div class="p-seg">' +
              drawOpts.map(function (s) {
                return '<button type="button" class="' + (g.config.drawSeconds === s ? 'active' : '') + '" data-gar-draw="' + s + '"' + (isHost ? '' : ' disabled') + '>' + s + 'с</button>';
              }).join('') +
            '</div>' +
          '</div>' +
        '</div>' +
        '<div class="p-between" style="padding-top:10px;border-top:1px solid var(--line)">' +
          '<span class="p-sub" style="margin:0">' +
            (canStart
              ? 'Игроков в комнате: <b>' + snap.players.length + '</b> · Цепочка из <b>' + (snap.players.length === 2 ? 4 : Math.min(snap.players.length, 8)) + '</b> шагов'
              : '⏳ Для старта нужно минимум <b>2 игрока</b> — отправь ссылку друзьям!') +
          '</span>' +
          (isHost
            ? '<button type="button" class="p-btn p-btn-primary p-btn-lg" id="garStartBtn"' + (canStart ? '' : ' disabled') + '>📞 Запустить телефон!</button>'
            : '<span class="p-badge">👑 Ждём старт от хоста</span>') +
        '</div>' +
      '</div>';

    root.querySelectorAll('[data-gar-write]').forEach(function (b) {
      b.addEventListener('click', function () {
        API.sfx.click();
        API.act('config', { writeSeconds: Number(b.getAttribute('data-gar-write')) }).catch(function () {});
      });
    });
    root.querySelectorAll('[data-gar-draw]').forEach(function (b) {
      b.addEventListener('click', function () {
        API.sfx.click();
        API.act('config', { drawSeconds: Number(b.getAttribute('data-gar-draw')) }).catch(function () {});
      });
    });
    var sBtn = root.querySelector('#garStartBtn');
    if (sBtn) {
      sBtn.addEventListener('click', function () {
        API.sfx.pop();
        API.act('start', {}).catch(function () {});
      });
    }
  }

  function mountPlayingDom(root, snap, g) {
    isDrawingNow = false;
    activePointerId = null;
    activePts = [];
    drawCanvasEl = null;
    drawCtx = null;
    isSubmitting = false;

    var task = g.currentTask;
    var bodyHtml = '';

    if (!g.isParticipant || !task) {
      bodyHtml =
        '<div class="gar-wait-card">' +
          '<div class="gar-wait-pulse">🍿</div>' +
          '<h2 class="p-h1">Ты в режиме зрителя</h2>' +
          '<p class="p-sub">Партия уже идёт! Ты сможешь посмотреть кинопоказ альбомов в финале и подключиться в следующей игре.</p>' +
          '<span class="p-badge" id="garWaitCounter"></span>' +
          '<div class="gar-wait-grid" id="garWaitGrid"></div>' +
        '</div>';
    } else if (task.alreadySubmitted) {
      var myNote = task.stepType === 'draw'
        ? 'Твой шедевр отправлен (' + (task.mySubmittedStrokesCount || 0) + ' штрихов) 🎨'
        : ('Твоя фраза: «' + API.esc(task.mySubmittedText || '') + '»');
      bodyHtml =
        '<div class="gar-wait-card">' +
          '<div class="gar-wait-pulse">✅</div>' +
          '<h2 class="p-h1">Готово! Ждём остальных...</h2>' +
          '<div class="p-badge" style="border-color:#c084fc;color:#f3e8ff;padding:6px 14px;font-size:12px">' + myNote + '</div>' +
          '<span class="p-sub" style="margin:0" id="garWaitCounter"></span>' +
          '<div class="gar-wait-grid" id="garWaitGrid"></div>' +
        '</div>';
    } else if (task.stepType === 'write') {
      bodyHtml =
        '<div class="gar-prompt-banner">' +
          '<span class="gar-prompt-label">📞 НАЧАЛО ЦЕПОЧКИ</span>' +
          '<div class="gar-prompt-text">Придумай самую безумную фразу для друга!</div>' +
          '<span class="p-sub" style="margin:0;color:#e2e8f0">Её придётся нарисовать — чем смешнее сюжет, тем угарнее результат!</span>' +
        '</div>' +
        '<form class="gar-input-form" id="garTextForm">' +
          '<div class="gar-input-row">' +
            '<input class="p-input" id="garTextInput" maxlength="100" autocomplete="off" placeholder="Например: Кот-программист чинит сервер молотком...">' +
            '<button type="submit" class="p-btn p-btn-primary p-btn-lg" id="garTextSubmit">Отправить фразу →</button>' +
          '</div>' +
          '<div class="gar-char-cnt"><span id="garCharLen">0</span> / 100</div>' +
        '</form>';
    } else if (task.stepType === 'draw') {
      var curStepKey = String(g.phaseStartedAtMs || 0) + ':' + String(g.stepIndex);
      if (drawStepKey !== curStepKey) {
        drawStepKey = curStepKey;
        localStrokes = [];
      }
      var colsHtml = PALETTE.map(function (c) {
        var active = c.hex === currentColor ? ' active' : '';
        var extra = c.eraser ? ' style="background:#fff;box-shadow:inset 0 0 0 2px #94a3b8"' : ' style="background:' + c.hex + '"';
        return '<button type="button" class="drw-col' + active + '" data-gar-col="' + c.hex + '" title="' + API.esc(c.name) + '"' + extra + '></button>';
      }).join('');
      var sizesHtml = SIZES.map(function (sz) {
        var active = sz === currentSize ? ' active' : '';
        var dot = Math.max(4, Math.min(22, sz));
        return '<button type="button" class="gar-size-btn' + active + '" data-gar-sz="' + sz + '" title="Кисть ' + sz + 'px">' +
          '<span class="gar-size-dot" style="width:' + dot + 'px;height:' + dot + 'px"></span></button>';
      }).join('');
      var promptText = task.previousText || 'Тайная фраза';

      bodyHtml =
        '<div class="gar-prompt-banner">' +
          '<span class="gar-prompt-label">🎨 ТВОЁ ЗАДАНИЕ</span>' +
          '<div class="gar-prompt-text">Нарисуй: «' + API.esc(promptText) + '»</div>' +
        '</div>' +
        '<div class="drw-canvas-wrap">' +
          '<canvas id="garDrawCanvas" width="' + CANVAS_W + '" height="' + CANVAS_H + '"></canvas>' +
        '</div>' +
        '<div class="gar-toolbar">' +
          '<div class="drw-tools">' + colsHtml + '</div>' +
          '<div class="p-row" style="gap:6px">' + sizesHtml + '</div>' +
          '<div class="p-row" style="gap:6px">' +
            '<span class="p-badge" id="garStrokeCount">0 / ' + MAX_STROKES + '</span>' +
            '<button type="button" class="p-btn p-btn-ghost p-btn-sm" id="garUndoBtn">↩️ Отменить</button>' +
            '<button type="button" class="p-btn p-btn-red p-btn-sm" id="garClearBtn">🗑️ Очистить</button>' +
          '</div>' +
        '</div>' +
        '<div class="p-row" style="justify-content:flex-end">' +
          '<button type="button" class="p-btn p-btn-green p-btn-lg" id="garDrawSubmit" style="width:100%">✅ Готово (отправить рисунок)</button>' +
        '</div>';
    } else if (task.stepType === 'guess') {
      var hasStrokes = Array.isArray(task.previousStrokes) && task.previousStrokes.length > 0;
      bodyHtml =
        '<div class="gar-prompt-banner">' +
          '<span class="gar-prompt-label">🔍 РАСШИФРУЙ ШЕДЕВР</span>' +
          '<div class="gar-prompt-text">Что здесь нарисовано?!</div>' +
        '</div>' +
        '<div class="drw-canvas-wrap" style="pointer-events:none">' +
          '<canvas id="garGuessCanvas" width="' + CANVAS_W + '" height="' + CANVAS_H + '" style="cursor:default"></canvas>' +
          (hasStrokes ? '' : '<div class="gar-empty-art">🫥 Холст пустой — художник не успел! Импровизируй!</div>') +
        '</div>' +
        '<form class="gar-input-form" id="garTextForm">' +
          '<div class="gar-input-row">' +
            '<input class="p-input" id="garTextInput" maxlength="100" autocomplete="off" placeholder="Опиши своими словами, что на рисунке...">' +
            '<button type="submit" class="p-btn p-btn-primary p-btn-lg" id="garTextSubmit">Отправить догадку →</button>' +
          '</div>' +
          '<div class="gar-char-cnt"><span id="garCharLen">0</span> / 100</div>' +
        '</form>';
    }

    root.innerHTML =
      '<div class="p-card p-card-glow" style="display:flex;flex-direction:column;gap:14px">' +
        '<div class="p-between" id="garStepHeader"></div>' +
        '<div class="gar-progress-strip" id="garProgressStrip"></div>' +
        bodyHtml +
      '</div>';

    patchPlayingProgress(root, snap, g);

    // Bind write/guess form
    var textForm = root.querySelector('#garTextForm');
    if (textForm) {
      var textInp = root.querySelector('#garTextInput');
      var charLen = root.querySelector('#garCharLen');
      var submitBtn = root.querySelector('#garTextSubmit');
      if (textInp) {
        textInp.addEventListener('input', function () {
          if (charLen) charLen.textContent = String(textInp.value.length);
        });
        try { textInp.focus(); } catch (err) {}
      }
      textForm.addEventListener('submit', function (e) {
        e.preventDefault();
        if (isSubmitting || !textInp) return;
        var val = textInp.value.trim();
        if (!val) {
          API.sfx.buzz();
          API.toast('Введи фразу перед отправкой!');
          return;
        }
        isSubmitting = true;
        if (submitBtn) submitBtn.disabled = true;
        API.sfx.pop();
        API.act('submit_step', { text: val }).catch(function () {
          isSubmitting = false;
          if (submitBtn) submitBtn.disabled = false;
        });
      });
    }

    // Bind guess read-only canvas
    var guessCanvas = root.querySelector('#garGuessCanvas');
    if (guessCanvas && task && task.previousStrokes) {
      paintStrokesList(guessCanvas, task.previousStrokes);
    }

    // Bind draw canvas & toolbar
    var dCanvas = root.querySelector('#garDrawCanvas');
    if (dCanvas) {
      drawCanvasEl = dCanvas;
      drawCtx = dCanvas.getContext('2d');
      repaintLocalCanvas();
      bindDrawCanvas(dCanvas);

      root.querySelectorAll('[data-gar-col]').forEach(function (btn) {
        btn.addEventListener('click', function () {
          API.sfx.click();
          currentColor = btn.getAttribute('data-gar-col') || '#111827';
          root.querySelectorAll('[data-gar-col]').forEach(function (b) {
            b.classList.toggle('active', b === btn);
          });
        });
      });

      root.querySelectorAll('[data-gar-sz]').forEach(function (btn) {
        btn.addEventListener('click', function () {
          API.sfx.click();
          currentSize = Number(btn.getAttribute('data-gar-sz')) || 7;
          root.querySelectorAll('[data-gar-sz]').forEach(function (b) {
            b.classList.toggle('active', b === btn);
          });
        });
      });

      var undoBtn = root.querySelector('#garUndoBtn');
      if (undoBtn) {
        undoBtn.addEventListener('click', function () {
          if (localStrokes.length === 0) return;
          API.sfx.click();
          localStrokes.pop();
          repaintLocalCanvas();
        });
      }

      var clearBtn = root.querySelector('#garClearBtn');
      if (clearBtn) {
        clearBtn.addEventListener('click', function () {
          if (localStrokes.length === 0) return;
          API.sfx.buzz();
          localStrokes = [];
          repaintLocalCanvas();
        });
      }

      var sendDrawBtn = root.querySelector('#garDrawSubmit');
      if (sendDrawBtn) {
        sendDrawBtn.addEventListener('click', function () {
          if (isSubmitting) return;
          isSubmitting = true;
          sendDrawBtn.disabled = true;
          API.sfx.pop();
          API.act('submit_step', { strokes: localStrokes.slice(0, MAX_STROKES) }).catch(function () {
            isSubmitting = false;
            sendDrawBtn.disabled = false;
          });
        });
      }
    }
  }

  function renderShowcase(root, snap, g, isHost) {
    var albums = Array.isArray(g.albums) ? g.albums : [];
    var albIdx = Math.max(0, Math.min(albums.length - 1, g.showcaseAlbumIdx || 0));
    var curAlbum = albums[albIdx] || null;
    var steps = curAlbum && Array.isArray(curAlbum.steps) ? curAlbum.steps : [];
    var maxStepIdx = steps.length > 0 ? Math.min(steps.length - 1, Math.max(0, g.showcaseStepIdx || 0)) : -1;
    var visibleSteps = maxStepIdx >= 0 ? steps.slice(0, maxStepIdx + 1) : [];
    var showcaseKey = albIdx + ':' + maxStepIdx;
    var isNewReveal = showcaseKey !== lastShowcaseKey;
    lastShowcaseKey = showcaseKey;

    var tabsHtml = albums.map(function (alb, idx) {
      var active = idx === albIdx ? ' active' : '';
      return '<button type="button" class="gar-album-tab' + active + '" data-gar-album="' + idx + '"' + (isHost ? '' : ' disabled') + '>' +
        '<span class="pr-av" style="width:22px;height:22px;font-size:12px;background:' + API.esc(alb.ownerColor) + '">' + API.esc(alb.ownerAvatar) + '</span>' +
        '<span>Альбом ' + API.esc(alb.ownerName) + '</span>' +
      '</button>';
    }).join('');

    var timelineHtml = visibleSteps.map(function (step, idx) {
      var isLatest = idx === visibleSteps.length - 1;
      var alignRight = step.stepType === 'guess';
      var roleTag = step.stepType === 'write'
        ? '✍️ Начальная фраза'
        : (step.stepType === 'draw' ? '🎨 Рисунок' : '🔍 Догадка');
      var timeoutBadge = step.timedOut ? '<span class="p-badge" style="color:#fde047;border-color:#facc15;font-size:10px;padding:2px 6px">⏱ время вышло</span>' : '';
      var contentHtml = '';

      if (step.stepType === 'draw') {
        var hasSt = Array.isArray(step.strokes) && step.strokes.length > 0;
        contentHtml =
          '<div class="gar-art-frame">' +
            '<div class="drw-canvas-wrap" style="pointer-events:none">' +
              '<canvas data-gar-sc-canvas="' + idx + '" width="' + CANVAS_W + '" height="' + CANVAS_H + '" style="cursor:default"></canvas>' +
              (hasSt ? '' : '<div class="gar-empty-art">🫥 Пустой холст (время вышло)</div>') +
            '</div>' +
          '</div>';
      } else {
        contentHtml =
          '<div class="gar-bubble ' + API.esc(step.stepType) + (step.timedOut ? ' timedout' : '') + '">' +
            '«' + API.esc(step.text || '—') + '»' +
          '</div>';
      }

      return '<div class="gar-slide' + (alignRight ? ' align-r' : '') + (isLatest && isNewReveal ? ' gar-slide-new' : '') + '">' +
        '<span class="pr-av" style="width:36px;height:36px;font-size:18px;border-radius:11px;background:' + API.esc(step.authorColor) + '">' + API.esc(step.authorAvatar) + '</span>' +
        '<div class="gar-slide-body">' +
          '<div class="gar-slide-meta">' +
            '<b style="color:#f8fafc">' + API.esc(step.authorName) + '</b>' +
            '<span>· ' + roleTag + ' (#' + (step.stepIndex + 1) + ')</span>' +
            timeoutBadge +
          '</div>' +
          contentHtml +
        '</div>' +
      '</div>';
    }).join('');

    var remainingInAlbum = Math.max(0, steps.length - visibleSteps.length);
    var footerNote = remainingInAlbum > 0
      ? '<div style="text-align:center;color:#9eb2cf;font-size:12px;font-weight:700;padding:4px 0">⬇️ Ещё шагов в этом альбоме: ' + remainingInAlbum + '</div>'
      : (steps.length > 0 ? '<div style="text-align:center;color:#86efac;font-size:12px;font-weight:800;padding:4px 0">🎉 Финал альбома ' + API.esc(curAlbum ? curAlbum.ownerName : '') + '!</div>' : '');

    var controlsHtml = isHost
      ? '<div class="gar-showcase-bar">' +
          '<div class="p-row">' +
            '<button type="button" class="p-btn p-btn-ghost" id="garScPrev"' + (g.hasPrevSlide ? '' : ' disabled') + '>◀ Назад</button>' +
            '<button type="button" class="p-btn p-btn-primary" id="garScNext"' + (g.hasNextSlide ? '' : ' disabled') + '>Далее ▶</button>' +
          '</div>' +
          '<div class="p-row">' +
            '<button type="button" class="p-btn p-btn-green" id="garRematchBtn"' + (snap.players.length >= 2 ? '' : ' disabled') + '>🔄 Новая игра</button>' +
            '<button type="button" class="p-btn p-btn-ghost" id="garLobbyBtn">В лобби</button>' +
          '</div>' +
        '</div>'
      : '<div class="gar-showcase-bar">' +
          '<span class="p-badge" style="border-color:#c084fc;color:#f3e8ff">👑 Хост управляет кинопоказом</span>' +
          '<span class="p-sub" style="margin:0">Кидай реакции в чате справа! 😂🔥</span>' +
        '</div>';

    root.innerHTML =
      '<div class="p-card p-card-glow" style="display:flex;flex-direction:column;gap:14px">' +
        '<div class="p-between">' +
          '<div>' +
            '<h1 class="p-h1">🎬 Кинопоказ альбомов!</h1>' +
            '<p class="p-sub" style="margin:2px 0 0">Смотрим, во что превратились ваши фразы по цепочке</p>' +
          '</div>' +
          '<div class="p-row">' +
            '<span class="p-badge" style="border-color:#e879f9;color:#f5d0fe">Альбом ' + (albIdx + 1) + ' / ' + Math.max(1, albums.length) + '</span>' +
            '<span class="p-badge">Слайд ' + Math.max(1, visibleSteps.length) + ' / ' + Math.max(1, steps.length) + '</span>' +
          '</div>' +
        '</div>' +
        '<div class="gar-album-tabs">' + tabsHtml + '</div>' +
        controlsHtml +
        '<div class="gar-timeline" id="garTimeline">' + timelineHtml + '</div>' +
        footerNote +
        (visibleSteps.length >= 3 ? controlsHtml.replace(/id="gar/g, 'data-gar-btm="1" data-action-id="gar') : '') +
      '</div>';

    // Paint all revealed drawing canvases crisply
    for (var i = 0; i < visibleSteps.length; i++) {
      var stItem = visibleSteps[i];
      if (stItem && stItem.stepType === 'draw') {
        var cEl = root.querySelector('[data-gar-sc-canvas="' + i + '"]');
        if (cEl) paintStrokesList(cEl, stItem.strokes || []);
      }
    }

    if (isNewReveal && visibleSteps.length > 1) {
      var slides = root.querySelectorAll('.gar-slide');
      var lastSlideEl = slides.length ? slides[slides.length - 1] : null;
      if (lastSlideEl && lastSlideEl.scrollIntoView) {
        try { lastSlideEl.scrollIntoView({ behavior: 'smooth', block: 'nearest' }); } catch (err) {}
      }
    }

    // Bind host showcase actions
    if (isHost) {
      root.querySelectorAll('[data-gar-album]').forEach(function (btn) {
        btn.addEventListener('click', function () {
          var idx = Number(btn.getAttribute('data-gar-album'));
          API.sfx.click();
          API.act('showcase_album', { albumIdx: idx }).catch(function () {});
        });
      });

      function bindNav(selector, action) {
        root.querySelectorAll(selector).forEach(function (btn) {
          btn.addEventListener('click', function () {
            API.sfx.click();
            API.act(action, {}).catch(function () {});
          });
        });
      }
      bindNav('#garScPrev, [data-action-id="garScPrev"]', 'showcase_prev');
      bindNav('#garScNext, [data-action-id="garScNext"]', 'showcase_next');
      bindNav('#garRematchBtn, [data-action-id="garRematchBtn"]', 'rematch');
      bindNav('#garLobbyBtn, [data-action-id="garLobbyBtn"]', 'to_lobby');
    }
  }

  function buildSig(snap, g) {
    var pPart = (snap.players || []).map(function (p) {
      return p.playerId + ':' + p.name + ':' + p.avatar + ':' + p.color + ':' + (p.connected ? '1' : '0');
    }).join(',');
    var t = g.currentTask;
    var taskPart = t
      ? [
          t.stepType,
          t.alreadySubmitted ? '1' : '0',
          t.previousText || '',
          t.previousStrokes ? t.previousStrokes.length : -1,
          t.mySubmittedText || '',
          t.mySubmittedStrokesCount || 0,
        ].join('|')
      : 'none';
    var subs = (g.submittedIds || []).slice().sort().join(',');
    var exps = (g.expectedIds || []).join(',');
    return [
      snap.hostId || '',
      pPart,
      g.phase,
      g.config ? (g.config.writeSeconds + '/' + g.config.drawSeconds) : '',
      g.stepIndex,
      g.totalSteps,
      g.stepType || '',
      g.phaseStartedAtMs || 0,
      g.phaseEndsAtMs || 0,
      g.isParticipant ? '1' : '0',
      subs,
      exps,
      taskPart,
      g.showcaseAlbumIdx || 0,
      g.showcaseStepIdx || 0,
      g.hasPrevSlide ? '1' : '0',
      g.hasNextSlide ? '1' : '0',
      g.albums ? g.albums.length : 0,
    ].join('##');
  }

  API.registerRenderer('gartic', {
    render: function (root, snap) {
      latestSnap = snap;
      var g = snap.game;
      if (!g) return;
      var me = API.me();
      var isHost = snap.hostId === me.playerId;

      if (g.phase !== lastPhase) {
        if (g.phase === 'playing') API.sfx.day();
        else if (g.phase === 'showcase') API.sfx.win();
        lastPhase = g.phase;
        lastStepIndex = g.stepIndex;
        if (g.phase !== 'playing') {
          mountedPlayingKey = '';
          drawStepKey = '';
          localStrokes = [];
        }
        if (g.phase !== 'showcase') {
          lastShowcaseKey = '';
        }
      } else if (g.phase === 'playing' && g.stepIndex !== lastStepIndex) {
        API.sfx.day();
        lastStepIndex = g.stepIndex;
      } else if (g.phase === 'showcase') {
        var curSc = (g.showcaseAlbumIdx || 0) + ':' + (g.showcaseStepIdx || 0);
        if (lastShowcaseKey && curSc !== lastShowcaseKey) {
          API.sfx.reveal();
        }
      }

      var sig = buildSig(snap, g);
      if (sig === lastSig) return;
      lastSig = sig;

      if (g.phase === 'lobby') {
        mountedPlayingKey = '';
        renderLobby(root, snap, g, isHost);
        return;
      }

      if (g.phase === 'playing') {
        var t = g.currentTask;
        var pKey = [
          g.phaseStartedAtMs || 0,
          g.stepIndex,
          g.isParticipant ? '1' : '0',
          t ? (t.stepType + ':' + (t.alreadySubmitted ? '1' : '0')) : 'spec',
        ].join('|');

        if (mountedPlayingKey === pKey && root.querySelector('#garStepHeader')) {
          patchPlayingProgress(root, snap, g);
        } else {
          mountedPlayingKey = pKey;
          mountPlayingDom(root, snap, g);
        }
        return;
      }

      if (g.phase === 'showcase') {
        mountedPlayingKey = '';
        renderShowcase(root, snap, g, isHost);
      }
    },
  });
})();
`;

export const BOMB_CLIENT_SCRIPT = String.raw`(function () {
  var API = window.PARTY_API;
  if (!API) return;

  if (!document.getElementById('bmbExtraCss')) {
    var st = document.createElement('style');
    st.id = 'bmbExtraCss';
    st.textContent =
      '.bmb-arena{position:relative;overflow:hidden;display:flex;flex-direction:column;align-items:center;gap:14px;' +
      'padding:clamp(16px,2.4vw,24px);border-radius:20px;' +
      'background:radial-gradient(circle at 50% 35%,rgba(239,68,68,0.22),rgba(13,20,39,0.94) 68%);' +
      'border:2px solid rgba(251,146,60,0.42);box-shadow:0 16px 40px rgba(0,0,0,0.42),0 0 36px rgba(239,68,68,0.16);' +
      'transition:border-color 0.2s,box-shadow 0.2s}' +
      '.bmb-arena.my-turn{border-color:#fb923c;box-shadow:0 16px 44px rgba(0,0,0,0.45),0 0 42px rgba(251,146,60,0.34)}' +
      '.bmb-arena.urgent{border-color:#ff4d6d;box-shadow:0 16px 44px rgba(0,0,0,0.5),0 0 54px rgba(255,77,109,0.48)}' +
      '.bmb-arena.boom-shake{animation:bmbShake 0.45s cubic-bezier(0.36,0.07,0.19,0.97) both}' +
      '@keyframes bmbShake{10%,90%{transform:translate3d(-3px,0,0)}20%,80%{transform:translate3d(5px,0,0)}30%,50%,70%{transform:translate3d(-7px,0,0)}40%,60%{transform:translate3d(7px,0,0)}}' +
      '.bmb-stage{position:relative;display:flex;flex-direction:column;align-items:center;gap:10px;padding:6px 0}' +
      '.bmb-bomb-orb{position:relative;width:122px;height:122px;border-radius:50%;display:grid;place-items:center;' +
      'background:radial-gradient(circle,rgba(255,77,109,0.38) 0%,rgba(239,68,68,0.14) 55%,transparent 75%);' +
      'animation:bmbBombPulse 1.05s ease-in-out infinite}' +
      '.bmb-arena.urgent .bmb-bomb-orb{animation-duration:0.42s}' +
      '.bmb-bomb-orb::before{content:"";position:absolute;inset:-8px;border-radius:50%;' +
      'border:2px dashed rgba(251,146,60,0.55);animation:bmbSpin 9s linear infinite}' +
      '@keyframes bmbBombPulse{0%,100%{transform:scale(1);box-shadow:0 0 24px rgba(239,68,68,0.38)}50%{transform:scale(1.09);box-shadow:0 0 46px rgba(255,77,109,0.72)}}' +
      '@keyframes bmbSpin{from{transform:rotate(0deg)}to{transform:rotate(360deg)}}' +
      '.bmb-bomb-emoji{font-size:clamp(54px,7vw,74px);line-height:1;filter:drop-shadow(0 8px 18px rgba(239,68,68,0.55));user-select:none}' +
      '.bmb-syllable{display:inline-flex;align-items:center;justify-content:center;min-width:140px;padding:10px 26px;border-radius:16px;' +
      'font-family:var(--display);font-size:clamp(28px,5vw,46px);font-weight:800;letter-spacing:0.14em;color:#fff;' +
      'background:linear-gradient(135deg,#ef4444,#ea580c);border:2px solid #fde047;' +
      'box-shadow:0 10px 28px rgba(239,68,68,0.45),inset 0 1px 0 rgba(255,255,255,0.35);text-shadow:0 2px 10px rgba(0,0,0,0.45)}' +
      '.bmb-syllable.pop{animation:bmbSylPop 0.28s cubic-bezier(0.22,1,0.36,1)}' +
      '@keyframes bmbSylPop{0%{transform:scale(0.75)}65%{transform:scale(1.08)}100%{transform:scale(1)}}' +
      '.bmb-fuse-track{width:min(420px,100%);height:8px;border-radius:999px;background:rgba(255,255,255,0.1);overflow:hidden;border:1px solid rgba(255,255,255,0.12)}' +
      '.bmb-fuse-fill{height:100%;width:100%;border-radius:999px;background:linear-gradient(90deg,#34d399,#facc15,#ef4444);transition:width 0.35s linear}' +
      '.bmb-live-wrap{width:min(460px,100%);min-height:42px;padding:8px 16px;border-radius:13px;text-align:center;' +
      'background:rgba(4,8,20,0.78);border:1.5px solid rgba(255,255,255,0.14);' +
      'display:flex;align-items:center;justify-content:center;gap:6px}' +
      '#bmbLiveTyping{font-family:var(--mono);font-size:clamp(16px,2.4vw,22px);font-weight:800;letter-spacing:0.08em;color:#f8fafc;word-break:break-all}' +
      '.bmb-live-empty{color:#64748b;font-size:13px;font-weight:600;letter-spacing:0.02em}' +
      '.bmb-live-match{color:#4ade80;text-decoration:underline;text-decoration-thickness:3px;text-underline-offset:4px}' +
      '.bmb-input-zone{width:min(540px,100%);display:flex;flex-direction:column;gap:6px}' +
      '.bmb-input-form{display:flex;gap:8px;align-items:stretch}' +
      '.bmb-input-form input{flex:1;padding:13px 16px;font-size:16px;font-weight:800;border-width:2px;' +
      'border-color:#fb923c;background:rgba(7,12,26,0.95);box-shadow:0 0 0 3px rgba(251,146,60,0.22)}' +
      '.bmb-input-form input:focus{border-color:#fde047;box-shadow:0 0 0 4px rgba(250,204,21,0.3)}' +
      '.bmb-input-err{min-height:18px;font-size:12px;font-weight:700;color:#fda4af;text-align:center}' +
      '.bmb-wait-turn{text-align:center;padding:10px 14px;border-radius:12px;background:rgba(255,255,255,0.05);' +
      'border:1px solid rgba(255,255,255,0.1);font-size:13px;font-weight:700;color:#cbd5e1}' +
      '.bmb-event-ok{display:inline-flex;align-items:center;justify-content:center;gap:8px;flex-wrap:wrap;' +
      'padding:8px 14px;border-radius:12px;font-size:13px;font-weight:800;' +
      'background:rgba(52,211,153,0.16);border:1.5px solid rgba(52,211,153,0.5);color:#bbf7d0}' +
      '.bmb-event-boom{display:inline-flex;align-items:center;justify-content:center;gap:8px;flex-wrap:wrap;' +
      'padding:10px 16px;border-radius:13px;font-size:14px;font-weight:800;' +
      'background:linear-gradient(135deg,rgba(239,68,68,0.34),rgba(234,88,12,0.28));' +
      'border:1.5px solid #ff4d6d;color:#ffe4e6;box-shadow:0 6px 20px rgba(239,68,68,0.3)}' +
      /* Players Grid */
      '.bmb-players-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(235px,1fr));gap:11px}' +
      '.bmb-pcard{position:relative;padding:12px;border-radius:16px;display:flex;flex-direction:column;gap:9px;' +
      'background:rgba(13,20,39,0.88);border:1.5px solid var(--line);transition:border-color 0.2s,box-shadow 0.2s,transform 0.2s}' +
      '.bmb-pcard.is-me{border-color:rgba(56,189,248,0.5)}' +
      '.bmb-pcard.is-active{border-color:#fb923c;background:linear-gradient(180deg,rgba(251,146,60,0.18),rgba(13,20,39,0.94));' +
      'box-shadow:0 0 0 2px rgba(251,146,60,0.45),0 0 28px rgba(239,68,68,0.35);transform:translateY(-2px)}' +
      '.bmb-pcard.is-dead{opacity:0.46;filter:grayscale(0.65)}' +
      '.bmb-pcard.is-off{opacity:0.65}' +
      '.bmb-hearts{display:flex;align-items:center;gap:3px;font-size:15px;line-height:1}' +
      '.bmb-heart-on{filter:drop-shadow(0 0 6px rgba(255,77,109,0.75))}' +
      '.bmb-heart-off{opacity:0.22;filter:grayscale(1)}' +
      '.bmb-alpha-strip{display:grid;grid-template-columns:repeat(8,1fr);gap:4px}' +
      '.bmb-alpha-ch{height:22px;border-radius:6px;display:grid;place-items:center;font-family:var(--mono);font-size:11px;font-weight:800;' +
      'background:rgba(255,255,255,0.04);border:1px solid rgba(255,255,255,0.1);color:#64748b;transition:all 0.2s}' +
      '.bmb-alpha-ch.lit{background:rgba(52,211,153,0.24);border-color:#34d399;color:#bbf7d0;box-shadow:0 0 8px rgba(52,211,153,0.35)}' +
      '.bmb-recent-strip{display:flex;gap:6px;flex-wrap:wrap;align-items:center}' +
      '.bmb-recent-chip{padding:3px 8px;border-radius:8px;font-family:var(--mono);font-size:11px;font-weight:700;' +
      'background:rgba(255,255,255,0.06);border:1px solid rgba(255,255,255,0.1);color:#cbd5e1}' +
      /* Finished */
      '.bmb-crown{text-align:center;padding:24px 16px;border-radius:18px;' +
      'background:linear-gradient(135deg,rgba(250,204,21,0.22),rgba(251,146,60,0.16));border:2px solid rgba(250,204,21,0.65)}' +
      '.bmb-awards{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:10px}' +
      '.bmb-award-card{padding:12px;border-radius:14px;background:rgba(255,255,255,0.05);border:1px solid var(--line);text-align:center}' +
      '@media(max-width:680px){.bmb-input-form{flex-direction:column}.bmb-awards{grid-template-columns:1fr}}';
    document.head.appendChild(st);
  }

  var DEFAULT_ALPHABET = ['А', 'Б', 'В', 'Г', 'Д', 'Е', 'И', 'К', 'Л', 'М', 'Н', 'О', 'П', 'Р', 'С', 'Т'];

  var lastSig = '';
  var lastPhase = '';
  var mountedArena = false;
  var lastTurnNumber = -1;
  var lastMyTurnNumber = -1;
  var lastAcceptedId = 0;
  var lastExplosionId = 0;
  var lastTickSec = -1;
  var latestSnap = null;
  var typingTimer = 0;
  var lastSentTyping = '';
  var lastTypingSentAt = 0;
  var isSubmittingWord = false;

  function timerHtml(endsAtMs) {
    if (!endsAtMs) return '';
    var sec = API.timeLeftSec(endsAtMs);
    var cls = 'p-timer' + (sec <= 5 && sec > 0 ? ' danger' : sec <= 15 && sec > 5 ? ' warn' : '');
    return '<span class="' + cls + '" data-countdown-ms="' + endsAtMs + '">⏱ ' + API.fmtTimer(sec) + '</span>';
  }

  function renderLiveTypingHtml(text, syllable) {
    var clean = String(text || '').trim();
    if (!clean) {
      return '<span class="bmb-live-empty">печатает слово...</span>';
    }
    var upper = clean.toUpperCase();
    var syl = String(syllable || '').toUpperCase().replace(/Ё/g, 'Е');
    if (syl) {
      var norm = upper.replace(/Ё/g, 'Е');
      var idx = norm.indexOf(syl);
      if (idx >= 0) {
        var before = upper.slice(0, idx);
        var mid = upper.slice(idx, idx + syl.length);
        var after = upper.slice(idx + syl.length);
        return API.esc(before) + '<span class="bmb-live-match">' + API.esc(mid) + '</span>' + API.esc(after);
      }
    }
    return API.esc(upper);
  }

  function updateLiveTypingEl(text, syllable) {
    var el = document.getElementById('bmbLiveTyping');
    if (!el) return;
    el.innerHTML = renderLiveTypingHtml(text, syllable);
  }

  // Real-time typing preview without re-rendering DOM
  API.onCustomEvent('bomb_typing', function (d) {
    if (!d || typeof d.text !== 'string') return;
    if (!latestSnap || !latestSnap.game || latestSnap.game.phase !== 'playing') return;
    var g = latestSnap.game;
    if (d.playerId && g.activePlayerId && d.playerId !== g.activePlayerId) return;
    updateLiveTypingEl(d.text, g.syllable);
  });

  function cancelTypingThrottle() {
    if (typingTimer) {
      clearTimeout(typingTimer);
      typingTimer = 0;
    }
  }

  function sendTypingThrottled(rawVal) {
    var val = String(rawVal || '').slice(0, 32);
    if (!latestSnap || !latestSnap.game || latestSnap.game.phase !== 'playing' || !latestSnap.game.isMyTurn) {
      cancelTypingThrottle();
      return;
    }
    updateLiveTypingEl(val, latestSnap.game.syllable);

    var now = Date.now();
    var sendNow = function (txt) {
      if (!latestSnap || !latestSnap.game || latestSnap.game.phase !== 'playing' || !latestSnap.game.isMyTurn) return;
      if (txt === lastSentTyping) return;
      lastSentTyping = txt;
      lastTypingSentAt = Date.now();
      API.act('typing', { text: txt }).catch(function () {});
    };

    if (now - lastTypingSentAt >= 150) {
      cancelTypingThrottle();
      sendNow(val);
    } else {
      cancelTypingThrottle();
      typingTimer = setTimeout(function () {
        typingTimer = 0;
        sendNow(val);
      }, 150);
    }
  }

  function findBombPlayer(g, pid) {
    if (!g || !g.players || !pid) return null;
    for (var i = 0; i < g.players.length; i++) {
      if (g.players[i].playerId === pid) return g.players[i];
    }
    return null;
  }

  function renderHeartsHtml(lives, maxLives) {
    var slots = Math.max(lives, Math.min(maxLives || 4, 5));
    var out = '';
    for (var i = 0; i < slots; i++) {
      if (i < lives) {
        out += '<span class="bmb-heart-on" title="Жизнь">❤️</span>';
      } else {
        out += '<span class="bmb-heart-off" title="Потеряна">❤️</span>';
      }
    }
    return out;
  }

  function renderPlayersGridHtml(g, myId) {
    var alphabet = Array.isArray(g.bonusAlphabet) && g.bonusAlphabet.length ? g.bonusAlphabet : DEFAULT_ALPHABET;
    return (g.players || []).map(function (p) {
      var isMe = p.playerId === myId;
      var cls = 'bmb-pcard' +
        (p.isActive ? ' is-active' : '') +
        (isMe ? ' is-me' : '') +
        (!p.alive ? ' is-dead' : '') +
        (!p.connected ? ' is-off' : '');

      var usedMap = {};
      var bl = p.bonusLetters || [];
      for (var i = 0; i < bl.length; i++) usedMap[bl[i]] = true;

      var alphaHtml = alphabet.map(function (ch) {
        return '<span class="bmb-alpha-ch' + (usedMap[ch] ? ' lit' : '') + '">' + API.esc(ch) + '</span>';
      }).join('');

      var badges = [];
      if (p.isActive) badges.push('<span class="p-badge" style="border-color:#fb923c;background:rgba(251,146,60,0.22);color:#ffedd5;padding:2px 7px;font-size:10px">💣 ХОД</span>');
      if (!p.alive) badges.push('<span class="p-badge" style="border-color:#f43f5e;color:#fda4af;padding:2px 7px;font-size:10px">💀 ВЫБЫЛ</span>');
      if (p.streak >= 2 && p.alive) badges.push('<span class="p-badge" style="border-color:#facc15;color:#fef08a;padding:2px 7px;font-size:10px">🔥 ' + p.streak + '</span>');

      return '<div class="' + cls + '">' +
        '<div class="p-between" style="gap:6px">' +
          '<div class="p-row" style="gap:8px;min-width:0;flex:1">' +
            '<span class="pr-av" style="background:' + API.esc(p.color) + '">' + API.esc(p.avatar) + '</span>' +
            '<div style="min-width:0;flex:1">' +
              '<div style="font-size:13px;font-weight:800;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">' +
                API.esc(p.name) + (isMe ? ' <span style="color:#7dd3fc;font-size:11px">(ты)</span>' : '') +
              '</div>' +
              '<div style="font-size:10px;color:#9eb2cf">Слов: <b>' + p.wordsCount + '</b>' +
                (p.alphabetsCompleted > 0 ? ' · 💖×' + p.alphabetsCompleted : '') +
              '</div>' +
            '</div>' +
          '</div>' +
          '<div class="bmb-hearts">' + renderHeartsHtml(p.lives, p.maxLives) + '</div>' +
        '</div>' +
        (badges.length ? '<div class="p-row" style="gap:5px">' + badges.join('') + '</div>' : '') +
        '<div>' +
          '<div class="p-between" style="margin-bottom:4px">' +
            '<span style="font-family:var(--mono);font-size:9px;font-weight:700;color:#8da5c9;letter-spacing:0.06em">БОНУС-АЛФАВИТ (+1 ❤️)</span>' +
            '<span style="font-family:var(--mono);font-size:10px;font-weight:800;color:#6ee7b7">' + bl.length + '/' + alphabet.length + '</span>' +
          '</div>' +
          '<div class="bmb-alpha-strip">' + alphaHtml + '</div>' +
        '</div>' +
      '</div>';
    }).join('');
  }

  function renderEventBannerHtml(g) {
    var acc = g.lastAccepted;
    var exp = g.lastExplosion;
    if (exp && (!acc || exp.id > acc.id)) {
      var msg = exp.eliminated
        ? ('💥 БУМ! ' + API.esc(exp.avatar + ' ' + exp.playerName) + ' потерял жизнь и выбывает! (слог «' + API.esc(exp.syllable) + '»)')
        : ('💥 БУМ! ' + API.esc(exp.avatar + ' ' + exp.playerName) + ' потерял жизнь! Осталось ' + exp.livesLeft + ' ❤️');
      return '<div class="bmb-event-boom">' + msg + '</div>';
    }
    if (acc) {
      var extra = '';
      if (acc.healedLife) {
        extra += '<span class="p-badge" style="border-color:#f472b6;background:rgba(244,114,182,0.2);color:#fbcfe8">💖 +1 ❤️ за алфавит!</span>';
      } else if (acc.newBonusLetters && acc.newBonusLetters.length) {
        extra += '<span class="p-badge" style="border-color:#34d399;color:#a7f3d0">+' + API.esc(acc.newBonusLetters.join(' ')) + '</span>';
      }
      return '<div class="bmb-event-ok">✅ ' + API.esc(acc.avatar + ' ' + acc.playerName) + ': «' + API.esc(acc.word) + '»' + extra + '</div>';
    }
    return '<span class="p-sub" style="margin:0">🔥 Впиши русское слово с заданным слогом, пока бомба не рванула!</span>';
  }

  function updateFuseBar(root, g) {
    var fill = root.querySelector('#bmbFuseFill');
    var arena = root.querySelector('#bmbArena');
    if (!g || g.phase !== 'playing' || !g.turnEndsAtMs) return;
    var totalMs = Math.max(1000, (g.turnEndsAtMs - (g.turnStartedAtMs || (g.turnEndsAtMs - (g.currentTurnSeconds || 10) * 1000))));
    var sec = API.timeLeftSec(g.turnEndsAtMs);
    var leftMs = Math.max(0, sec * 1000);
    var pct = Math.max(0, Math.min(100, (leftMs / totalMs) * 100));
    if (fill) fill.style.width = pct.toFixed(1) + '%';
    if (arena) arena.classList.toggle('urgent', sec <= 4 && sec > 0);
  }

  function patchPlayingArena(root, snap, g) {
    var me = API.me();
    var activeP = findBombPlayer(g, g.activePlayerId);
    var turnChanged = g.turnNumber !== lastTurnNumber;

    // Sound & explosion shake on new events
    if (g.lastExplosion && g.lastExplosion.id !== lastExplosionId) {
      lastExplosionId = g.lastExplosion.id;
      API.sfx.buzz();
      var ar = root.querySelector('#bmbArena');
      if (ar) {
        ar.classList.remove('boom-shake');
        void ar.offsetWidth;
        ar.classList.add('boom-shake');
      }
    } else if (g.lastAccepted && g.lastAccepted.id !== lastAcceptedId) {
      lastAcceptedId = g.lastAccepted.id;
      if (g.lastAccepted.healedLife) API.sfx.win();
      else API.sfx.pop();
    }

    var arena = root.querySelector('#bmbArena');
    if (arena) {
      arena.classList.toggle('my-turn', !!g.isMyTurn);
    }

    var topRow = root.querySelector('#bmbTopBar');
    if (topRow) {
      topRow.innerHTML =
        '<div class="p-row">' +
          '<span class="p-badge" style="border-color:#fb923c;color:#fed7aa">💣 Ход #' + g.turnNumber + '</span>' +
          '<span class="p-badge">⚡ Таймер хода: ' + g.currentTurnSeconds + 'с</span>' +
          '<span class="p-badge">📚 Слов: ' + g.usedWordsCount + '</span>' +
        '</div>' +
        '<div class="p-row">' + timerHtml(g.turnEndsAtMs) + '</div>';
    }

    var ownerEl = root.querySelector('#bmbTurnOwner');
    if (ownerEl) {
      if (g.isMyTurn) {
        ownerEl.innerHTML = '<span class="p-badge" style="border-color:#fde047;background:rgba(250,204,21,0.2);color:#fef08a;font-size:12px;padding:5px 12px">🔥 БОМБА У ТЕБЯ! СРОЧНО ВПИШИ СЛОВО!</span>';
      } else if (activeP) {
        ownerEl.innerHTML = '<span class="p-badge" style="font-size:12px;padding:5px 12px">💣 Бомба у: <b style="color:#fff">' + API.esc(activeP.avatar + ' ' + activeP.name) + '</b></span>';
      } else {
        ownerEl.innerHTML = '';
      }
    }

    var sylEl = root.querySelector('#bmbSyllable');
    if (sylEl) {
      var nextSyl = (g.syllable || '—').toUpperCase();
      if (sylEl.textContent !== nextSyl || turnChanged) {
        sylEl.textContent = nextSyl;
        sylEl.classList.remove('pop');
        void sylEl.offsetWidth;
        sylEl.classList.add('pop');
      }
    }

    var evEl = root.querySelector('#bmbEventBanner');
    if (evEl) evEl.innerHTML = renderEventBannerHtml(g);

    // Input form visibility & focus preservation
    var formEl = root.querySelector('#bmbWordForm');
    var inpEl = root.querySelector('#bmbWordInput');
    var errEl = root.querySelector('#bmbInputErr');
    var waitEl = root.querySelector('#bmbWaitTurn');
    var subBtn = root.querySelector('#bmbSubmitBtn');

    if (g.isMyTurn) {
      if (formEl) formEl.classList.remove('hidden');
      if (waitEl) waitEl.classList.add('hidden');
      if (inpEl) {
        inpEl.placeholder = 'Впиши слово со слогом «' + (g.syllable || '') + '»...';
        if (g.turnNumber !== lastMyTurnNumber) {
          lastMyTurnNumber = g.turnNumber;
          lastSentTyping = '';
          isSubmittingWord = false;
          if (subBtn) subBtn.disabled = false;
          inpEl.value = '';
          if (errEl) errEl.textContent = '';
          updateLiveTypingEl('', g.syllable);
          try { inpEl.focus(); } catch (err) {}
        } else if (document.activeElement === document.body || !document.activeElement) {
          try { inpEl.focus(); } catch (err) {}
        }
      }
    } else {
      cancelTypingThrottle();
      lastSentTyping = '';
      isSubmittingWord = false;
      if (formEl) formEl.classList.add('hidden');
      if (waitEl) {
        waitEl.classList.remove('hidden');
        waitEl.innerHTML = activeP
          ? ('👀 Ждём слово со слогом <b style="color:#fde047">«' + API.esc((g.syllable || '').toUpperCase()) + '»</b> от <b>' + API.esc(activeP.avatar + ' ' + activeP.name) + '</b>...')
          : '⏳ Ожидание следующего хода...';
      }
      if (errEl) errEl.textContent = '';
      updateLiveTypingEl(g.liveTyping || '', g.syllable);
    }

    if (turnChanged) {
      lastTurnNumber = g.turnNumber;
      lastTickSec = -1;
    }

    var gridEl = root.querySelector('#bmbPlayersGrid');
    if (gridEl) gridEl.innerHTML = renderPlayersGridHtml(g, me.playerId);

    var recWrap = root.querySelector('#bmbRecentWrap');
    var recEl = root.querySelector('#bmbRecentWords');
    if (recWrap && recEl) {
      var rw = g.recentWords || [];
      recWrap.classList.toggle('hidden', rw.length === 0);
      recEl.innerHTML = rw.map(function (w) {
        return '<span class="bmb-recent-chip">' + API.esc(w) + '</span>';
      }).join('');
    }

    updateFuseBar(root, g);
  }

  function mountPlayingArena(root, snap, g) {
    mountedArena = true;
    lastTurnNumber = -1;
    lastMyTurnNumber = -1;
    lastSentTyping = '';
    isSubmittingWord = false;
    cancelTypingThrottle();

    root.innerHTML =
      '<div class="bmb-arena" id="bmbArena">' +
        '<div class="p-between" id="bmbTopBar" style="width:100%"></div>' +
        '<div id="bmbTurnOwner"></div>' +
        '<div class="bmb-stage">' +
          '<div class="bmb-bomb-orb"><span class="bmb-bomb-emoji">💣</span></div>' +
          '<div class="bmb-syllable" id="bmbSyllable">—</div>' +
        '</div>' +
        '<div class="bmb-fuse-track"><div class="bmb-fuse-fill" id="bmbFuseFill"></div></div>' +
        '<div class="bmb-live-wrap">' +
          '<span id="bmbLiveTyping"><span class="bmb-live-empty">печатает слово...</span></span>' +
        '</div>' +
        '<div class="bmb-input-zone">' +
          '<form class="bmb-input-form hidden" id="bmbWordForm">' +
            '<input class="p-input" id="bmbWordInput" maxlength="32" autocomplete="off" autocorrect="off" autocapitalize="off" spellcheck="false" placeholder="Впиши слово со слогом ...">' +
            '<button type="submit" class="p-btn p-btn-gold p-btn-lg" id="bmbSubmitBtn">💣 Отправить!</button>' +
          '</form>' +
          '<div class="bmb-input-err" id="bmbInputErr"></div>' +
          '<div class="bmb-wait-turn" id="bmbWaitTurn"></div>' +
        '</div>' +
        '<div id="bmbEventBanner" style="text-align:center"></div>' +
      '</div>' +
      '<div class="p-card" style="display:flex;flex-direction:column;gap:12px">' +
        '<div class="p-between">' +
          '<span class="p-label" style="margin:0">👥 Игроки на арене · Собери 16 букв алфавита для +1 ❤️</span>' +
        '</div>' +
        '<div class="bmb-players-grid" id="bmbPlayersGrid"></div>' +
        '<div id="bmbRecentWrap" class="hidden" style="padding-top:8px;border-top:1px solid var(--line)">' +
          '<span class="p-label">Последние названные слова (повторять нельзя)</span>' +
          '<div class="bmb-recent-strip" id="bmbRecentWords"></div>' +
        '</div>' +
      '</div>';

    var formEl = root.querySelector('#bmbWordForm');
    var inpEl = root.querySelector('#bmbWordInput');
    var errEl = root.querySelector('#bmbInputErr');
    var subBtn = root.querySelector('#bmbSubmitBtn');

    if (inpEl) {
      inpEl.addEventListener('input', function () {
        if (errEl) errEl.textContent = '';
        sendTypingThrottled(inpEl.value);
      });
    }

    if (formEl) {
      formEl.addEventListener('submit', function (e) {
        e.preventDefault();
        if (isSubmittingWord || !inpEl) return;
        if (!latestSnap || !latestSnap.game || !latestSnap.game.isMyTurn) return;
        var word = inpEl.value.trim();
        if (!word) {
          if (errEl) errEl.textContent = 'Введи слово!';
          API.sfx.buzz();
          try { inpEl.focus(); } catch (err) {}
          return;
        }
        cancelTypingThrottle();
        isSubmittingWord = true;
        if (subBtn) subBtn.disabled = true;
        if (errEl) errEl.textContent = '';

        API.act('submit_word', { word: word }).then(function () {
          isSubmittingWord = false;
          if (subBtn) subBtn.disabled = false;
          inpEl.value = '';
          lastSentTyping = '';
        }).catch(function (err) {
          isSubmittingWord = false;
          if (subBtn) subBtn.disabled = false;
          if (errEl) errEl.textContent = (err && err.message) ? err.message : 'Слово не подходит!';
          try {
            inpEl.focus();
            inpEl.select();
          } catch (e2) {}
        });
      });
    }

    patchPlayingArena(root, snap, g);
  }

  function renderLobby(root, snap, g, isHost) {
    var livesOpts = [2, 3, 4];
    var diffOpts = [
      { id: 'easy', label: 'Лёгкие' },
      { id: 'mix', label: 'Микс' },
      { id: 'hard', label: 'Сложные' },
    ];
    var secOpts = [10, 12, 15];
    var canStart = snap.players.length >= 2;

    root.innerHTML =
      API.inviteBarHtml() +
      '<div class="p-card p-card-glow" style="display:flex;flex-direction:column;gap:16px">' +
        '<div>' +
          '<h1 class="p-h1">💣 Бомба в словах · BombParty</h1>' +
          '<p class="p-sub">Тикающая бомба летит по кругу: впиши русское слово с выпавшим слогом, пока не рванула! Каждые 4 хода таймер ускоряется. Собери все 16 букв бонусного алфавита — получи +1 ❤️!</p>' +
        '</div>' +
        '<div class="p-grid-3">' +
          '<div>' +
            '<span class="p-label">❤️ Жизни</span>' +
            '<div class="p-seg">' +
              livesOpts.map(function (lv) {
                return '<button type="button" class="' + (g.config.lives === lv ? 'active' : '') + '" data-bmb-lives="' + lv + '"' + (isHost ? '' : ' disabled') + '>' + lv + ' ❤️</button>';
              }).join('') +
            '</div>' +
          '</div>' +
          '<div>' +
            '<span class="p-label">🔥 Сложность</span>' +
            '<div class="p-seg">' +
              diffOpts.map(function (d) {
                return '<button type="button" class="' + (g.config.difficulty === d.id ? 'active' : '') + '" data-bmb-diff="' + d.id + '"' + (isHost ? '' : ' disabled') + '>' + d.label + '</button>';
              }).join('') +
            '</div>' +
          '</div>' +
          '<div>' +
            '<span class="p-label">⏱ Таймер</span>' +
            '<div class="p-seg">' +
              secOpts.map(function (s) {
                return '<button type="button" class="' + (g.config.startSeconds === s ? 'active' : '') + '" data-bmb-sec="' + s + '"' + (isHost ? '' : ' disabled') + '>' + s + 'с</button>';
              }).join('') +
            '</div>' +
          '</div>' +
        '</div>' +
        '<div class="p-between" style="padding-top:10px;border-top:1px solid var(--line)">' +
          '<span class="p-sub" style="margin:0">' +
            (canStart
              ? 'Готовы к взрывам: <b>' + snap.players.length + '</b> игр.'
              : '⏳ Для старта нужно минимум <b>2 игрока</b> — отправь ссылку друзьям!') +
          '</span>' +
          (isHost
            ? '<button type="button" class="p-btn p-btn-red p-btn-lg" id="bmbStartBtn"' + (canStart ? '' : ' disabled') + '>💣 Зажечь фитиль!</button>'
            : '<span class="p-badge">👑 Ждём старт от хоста</span>') +
        '</div>' +
      '</div>';

    root.querySelectorAll('[data-bmb-lives]').forEach(function (b) {
      b.addEventListener('click', function () {
        API.sfx.click();
        API.act('config', { lives: Number(b.getAttribute('data-bmb-lives')) }).catch(function () {});
      });
    });
    root.querySelectorAll('[data-bmb-diff]').forEach(function (b) {
      b.addEventListener('click', function () {
        API.sfx.click();
        API.act('config', { difficulty: b.getAttribute('data-bmb-diff') }).catch(function () {});
      });
    });
    root.querySelectorAll('[data-bmb-sec]').forEach(function (b) {
      b.addEventListener('click', function () {
        API.sfx.click();
        API.act('config', { startSeconds: Number(b.getAttribute('data-bmb-sec')) }).catch(function () {});
      });
    });
    var sBtn = root.querySelector('#bmbStartBtn');
    if (sBtn) {
      sBtn.addEventListener('click', function () {
        API.sfx.pop();
        API.act('start', {}).catch(function () {});
      });
    }
  }

  function renderFinished(root, snap, g, isHost) {
    var board = Array.isArray(g.leaderboard) ? g.leaderboard : [];
    var winner = null;
    for (var i = 0; i < board.length; i++) {
      if (board[i].isWinner || (g.winnerId && board[i].playerId === g.winnerId)) {
        winner = board[i];
        break;
      }
    }
    if (!winner && board.length) winner = board[0];

    var mostWords = null;
    var longestHolder = null;
    var mostAlpha = null;
    var totalAlpha = 0;

    for (var j = 0; j < board.length; j++) {
      var e = board[j];
      totalAlpha += (e.alphabetsCompleted || 0);
      if (!mostWords || e.wordsCount > mostWords.wordsCount) mostWords = e;
      if (e.longestWord && (!longestHolder || e.longestWord.length > (longestHolder.longestWord ? longestHolder.longestWord.length : 0))) {
        longestHolder = e;
      }
      if (!mostAlpha || e.alphabetsCompleted > mostAlpha.alphabetsCompleted) mostAlpha = e;
    }

    var medals = ['🥇', '🥈', '🥉'];

    root.innerHTML =
      '<div class="p-card p-card-glow" style="display:flex;flex-direction:column;gap:16px">' +
        '<div class="bmb-crown">' +
          '<div style="font-size:48px;line-height:1">👑</div>' +
          '<h1 class="p-h1" style="margin-top:8px">' + (winner ? (API.esc(winner.avatar + ' ' + winner.name) + ' — выживший чемпион!') : 'Партия завершена!') + '</h1>' +
          (winner
            ? '<p class="p-sub" style="color:#fef08a;font-weight:700">Слов названо: ' + winner.wordsCount +
              ' · Осталось жизней: ' + winner.lives + ' ❤️ · Всего слов в партии: ' + g.usedWordsCount + '</p>'
            : '') +
        '</div>' +
        '<div class="bmb-awards">' +
          '<div class="bmb-award-card">' +
            '<span class="p-label">🗣️ Больше всех слов</span>' +
            '<div style="font-size:15px;font-weight:800">' + (mostWords && mostWords.wordsCount > 0 ? API.esc(mostWords.avatar + ' ' + mostWords.name) : '—') + '</div>' +
            '<div style="font-family:var(--mono);font-size:18px;font-weight:800;color:#7dd3fc;margin-top:4px">' + (mostWords ? mostWords.wordsCount : 0) + ' слов</div>' +
          '</div>' +
          '<div class="bmb-award-card">' +
            '<span class="p-label">📏 Самое длинное слово</span>' +
            '<div style="font-size:15px;font-weight:800">' + (longestHolder ? API.esc(longestHolder.avatar + ' ' + longestHolder.name) : '—') + '</div>' +
            '<div style="font-family:var(--mono);font-size:15px;font-weight:800;color:#fde047;margin-top:4px;word-break:break-all">' +
              (longestHolder && longestHolder.longestWord ? ('«' + API.esc(longestHolder.longestWord) + '» (' + longestHolder.longestWord.length + ')') : '—') +
            '</div>' +
          '</div>' +
          '<div class="bmb-award-card">' +
            '<span class="p-label">🔤 Собрано алфавитов</span>' +
            '<div style="font-size:15px;font-weight:800">' + (mostAlpha && mostAlpha.alphabetsCompleted > 0 ? API.esc(mostAlpha.avatar + ' ' + mostAlpha.name) : 'Никто не успел') + '</div>' +
            '<div style="font-family:var(--mono);font-size:18px;font-weight:800;color:#6ee7b7;margin-top:4px">' +
              (mostAlpha && mostAlpha.alphabetsCompleted > 0 ? (mostAlpha.alphabetsCompleted + ' (всего ' + totalAlpha + ')') : '0') +
            '</div>' +
          '</div>' +
        '</div>' +
        '<div style="display:flex;flex-direction:column;gap:6px">' +
          '<span class="p-label">Таблица результатов</span>' +
          board.map(function (row) {
            return '<div class="pr-roster-item' + (row.isWinner ? ' me' : '') + '">' +
              '<span style="width:26px;font-family:var(--mono);font-weight:800">' + (medals[row.rank - 1] || ('#' + row.rank)) + '</span>' +
              '<span class="pr-av" style="background:' + API.esc(row.color) + '">' + API.esc(row.avatar) + '</span>' +
              '<div style="flex:1;min-width:0">' +
                '<div style="overflow:hidden;text-overflow:ellipsis;white-space:nowrap">' + API.esc(row.name) + (row.isWinner ? ' 👑' : '') + '</div>' +
                '<div style="font-size:10px;color:#9eb2cf">Серия: 🔥' + row.bestStreak +
                  ' · Алфавиты: 💖' + row.alphabetsCompleted +
                  (row.longestWord ? (' · Макс: «' + API.esc(row.longestWord) + '»') : '') +
                '</div>' +
              '</div>' +
              '<span class="p-badge" style="color:' + (row.alive ? '#fca5a5' : '#94a3b8') + '">' + (row.alive ? (row.lives + ' ❤️') : '💀') + '</span>' +
              '<b style="font-family:var(--mono);min-width:56px;text-align:right;color:#7dd3fc">' + row.wordsCount + ' сл.</b>' +
            '</div>';
          }).join('') +
        '</div>' +
        (isHost
          ? '<div class="p-row" style="justify-content:center;padding-top:6px">' +
              '<button type="button" class="p-btn p-btn-red p-btn-lg" id="bmbRematchBtn"' + (snap.players.length >= 2 ? '' : ' disabled') + '>💣 Ещё раунд!</button>' +
              '<button type="button" class="p-btn p-btn-ghost p-btn-lg" id="bmbLobbyBtn">В лобби</button>' +
            '</div>'
          : '<div style="text-align:center"><span class="p-badge">👑 Ждём решение хоста</span></div>') +
      '</div>';

    var rBtn = root.querySelector('#bmbRematchBtn');
    if (rBtn) rBtn.addEventListener('click', function () { API.sfx.pop(); API.act('rematch', {}).catch(function () {}); });
    var lBtn = root.querySelector('#bmbLobbyBtn');
    if (lBtn) lBtn.addEventListener('click', function () { API.sfx.click(); API.act('to_lobby', {}).catch(function () {}); });
  }

  function buildSig(snap, g) {
    var snapP = (snap.players || []).map(function (p) {
      return p.playerId + ':' + p.name + ':' + p.avatar + ':' + p.color + ':' + (p.connected ? '1' : '0');
    }).join(',');
    var gp = (g.players || []).map(function (p) {
      return [
        p.playerId,
        p.name,
        p.avatar,
        p.color,
        p.connected ? '1' : '0',
        p.lives,
        p.maxLives,
        p.alive ? '1' : '0',
        (p.bonusLetters || []).join(''),
        p.wordsCount,
        p.streak,
        p.alphabetsCompleted,
        p.isActive ? '1' : '0',
      ].join(':');
    }).join(',');
    return [
      snap.hostId || '',
      snapP,
      g.phase,
      g.config ? (g.config.lives + '/' + g.config.difficulty + '/' + g.config.startSeconds) : '',
      g.turnNumber,
      g.successfulTurns,
      g.currentTurnSeconds,
      g.turnStartedAtMs || 0,
      g.turnEndsAtMs || 0,
      g.activePlayerId || '',
      g.isMyTurn ? '1' : '0',
      g.syllable || '',
      g.usedWordsCount || 0,
      g.lastAccepted ? g.lastAccepted.id : 0,
      g.lastExplosion ? g.lastExplosion.id : 0,
      g.winnerId || '',
      gp,
    ].join('##');
  }

  API.registerRenderer('bomb', {
    render: function (root, snap) {
      latestSnap = snap;
      var g = snap.game;
      if (!g) return;
      var me = API.me();
      var isHost = snap.hostId === me.playerId;

      if (g.phase !== lastPhase) {
        if (g.phase === 'playing') {
          API.sfx.day();
          lastAcceptedId = g.lastAccepted ? g.lastAccepted.id : 0;
          lastExplosionId = g.lastExplosion ? g.lastExplosion.id : 0;
        } else if (g.phase === 'finished') {
          API.sfx.win();
        }
        lastPhase = g.phase;
        if (g.phase !== 'playing') {
          mountedArena = false;
          cancelTypingThrottle();
        }
      }

      var sig = buildSig(snap, g);
      if (sig === lastSig) {
        // Fallback live typing sync when only g.liveTyping changed (no DOM rebuild)
        if (g.phase === 'playing' && !g.isMyTurn) {
          updateLiveTypingEl(g.liveTyping || '', g.syllable);
        }
        return;
      }
      lastSig = sig;

      if (g.phase === 'lobby') {
        mountedArena = false;
        renderLobby(root, snap, g, isHost);
        return;
      }

      if (g.phase === 'playing') {
        if (mountedArena && root.querySelector('#bmbArena')) {
          patchPlayingArena(root, snap, g);
        } else {
          mountPlayingArena(root, snap, g);
        }
        return;
      }

      if (g.phase === 'finished') {
        mountedArena = false;
        renderFinished(root, snap, g, isHost);
      }
    },

    onTick: function (root, snap) {
      var g = snap && snap.game;
      if (!g || g.phase !== 'playing' || !g.turnEndsAtMs) return;
      updateFuseBar(root, g);
      var sec = API.timeLeftSec(g.turnEndsAtMs);
      if (sec <= 3 && sec > 0 && sec !== lastTickSec) {
        lastTickSec = sec;
        API.sfx.tick();
      }
    },
  });
})();
`;
