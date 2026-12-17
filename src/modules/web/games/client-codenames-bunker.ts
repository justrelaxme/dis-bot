/**
 * Клиентские модули рендеринга для мультиплеерных игр «Кодовые имена» (Codenames) и «Бункер» (Bunker).
 * Подключаются через `renderPartyRoomPage` поверх единой оболочки `window.PARTY_API` (ES2020-safe, 0 зависимостей).
 */

export const CODENAMES_CLIENT_SCRIPT = String.raw`(function () {
  var API = window.PARTY_API;
  if (!API) return;

  function ensureStyle() {
    if (document.getElementById('cnClientStyle')) return;
    var st = document.createElement('style');
    st.id = 'cnClientStyle';
    st.textContent = [
      '.cn-team-box{padding:15px;border-radius:16px;border:1.5px solid var(--line);display:flex;flex-direction:column;gap:10px;}',
      '.cn-team-box.red{background:linear-gradient(160deg,rgba(225,29,72,0.18),rgba(13,20,39,0.88));border-color:rgba(255,77,109,0.52);}',
      '.cn-team-box.blue{background:linear-gradient(160deg,rgba(37,99,235,0.2),rgba(13,20,39,0.88));border-color:rgba(56,189,248,0.52);}',
      '.cn-team-head{display:flex;align-items:center;justify-content:space-between;gap:8px;}',
      '.cn-team-list{display:flex;flex-direction:column;gap:6px;min-height:64px;}',
      '.cn-member-row{display:flex;align-items:center;gap:8px;padding:7px 10px;border-radius:10px;background:rgba(255,255,255,0.05);border:1px solid rgba(255,255,255,0.09);font-size:13px;font-weight:700;}',
      '.cn-member-row.cap{border-color:rgba(250,204,21,0.55);background:rgba(250,204,21,0.09);}',
      '.cn-role-tag{font-family:var(--mono);font-size:10px;font-weight:800;padding:2px 7px;border-radius:999px;text-transform:uppercase;}',
      '.cn-role-tag.cap{background:rgba(250,204,21,0.22);color:#fef08a;border:1px solid rgba(250,204,21,0.5);}',
      '.cn-role-tag.op{background:rgba(255,255,255,0.08);color:#cbd5e1;border:1px solid rgba(255,255,255,0.16);}',
      '.cn-score-banner{display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap;}',
      '.cn-score-banner.turn-red{border-color:rgba(255,77,109,0.68);box-shadow:0 12px 34px rgba(0,0,0,0.36),0 0 26px rgba(255,77,109,0.2);}',
      '.cn-score-banner.turn-blue{border-color:rgba(56,189,248,0.68);box-shadow:0 12px 34px rgba(0,0,0,0.36),0 0 26px rgba(56,189,248,0.2);}',
      '.cn-scores{display:flex;align-items:center;gap:10px;flex-wrap:wrap;}',
      '.cn-score-pill{display:inline-flex;align-items:center;gap:8px;padding:8px 14px;border-radius:14px;font-family:var(--display);font-weight:800;font-size:16px;border:1.5px solid transparent;transition:transform 0.16s,box-shadow 0.16s;}',
      '.cn-score-pill.red{background:rgba(225,29,72,0.22);border-color:rgba(255,77,109,0.5);color:#ffe4e6;}',
      '.cn-score-pill.blue{background:rgba(37,99,235,0.22);border-color:rgba(56,189,248,0.5);color:#e0f2fe;}',
      '.cn-score-pill.active{transform:scale(1.04);box-shadow:0 0 20px rgba(255,255,255,0.16);}',
      '.cn-score-pill.red.active{border-color:#ff4d6d;box-shadow:0 0 22px rgba(255,77,109,0.38);}',
      '.cn-score-pill.blue.active{border-color:#38bdf8;box-shadow:0 0 22px rgba(56,189,248,0.38);}',
      '.cn-score-pill small{font-family:var(--mono);font-size:11px;font-weight:700;opacity:0.75;}',
      '.cn-clue-pill{padding:13px 16px;border-radius:15px;display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap;border:1.5px solid rgba(255,255,255,0.22);}',
      '.cn-clue-pill.red{background:linear-gradient(135deg,rgba(225,29,72,0.36),rgba(136,19,55,0.28));border-color:rgba(255,77,109,0.7);}',
      '.cn-clue-pill.blue{background:linear-gradient(135deg,rgba(37,99,235,0.36),rgba(12,74,110,0.3));border-color:rgba(56,189,248,0.7);}',
      '.cn-clue-main{font-family:var(--display);font-size:clamp(15px,2.2vw,20px);font-weight:800;letter-spacing:0.01em;}',
      '.cn-clue-form{display:flex;flex-direction:column;gap:10px;}',
      '.cn-clue-row{display:flex;gap:10px;flex-wrap:wrap;align-items:center;}',
      '.cn-clue-row input{flex:1;min-width:190px;text-transform:uppercase;letter-spacing:0.04em;font-weight:800;}',
      '.cn-num-grid{display:flex;gap:5px;flex-wrap:wrap;align-items:center;}',
      '.cn-num-btn{width:34px;height:34px;border-radius:10px;border:1.5px solid var(--line);background:rgba(255,255,255,0.06);font-family:var(--mono);font-size:13px;font-weight:800;cursor:pointer;transition:transform 0.1s,background 0.14s,border-color 0.14s;}',
      '.cn-num-btn:hover{border-color:#fff;transform:translateY(-1px);}',
      '.cn-num-btn.active{background:linear-gradient(135deg,#fde047,#f59e0b);color:#1f1202;border-color:#fde047;box-shadow:0 0 14px rgba(250,204,21,0.38);}',
      '.cn-confirm-bar{display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap;padding:11px 14px;border-radius:14px;background:rgba(250,204,21,0.1);border:1.5px solid rgba(250,204,21,0.52);}',
      '.cn-confirm-bar.idle{background:rgba(255,255,255,0.04);border-color:var(--line);}',
      '.cn-card{color:var(--ink);font-family:var(--body);}',
      '.cn-card.cn-selected{border-color:#facc15 !important;box-shadow:0 0 0 3px rgba(250,204,21,0.45),0 8px 22px rgba(250,204,21,0.24) !important;transform:translateY(-2px);}',
      '.cn-card.cn-readonly{cursor:default;}',
      '.cn-card.cn-readonly:hover{transform:none !important;border-color:rgba(255,255,255,0.16);}',
      '.cn-card.cn-readonly.key-red:hover{border-color:rgba(255,77,109,0.7);}',
      '.cn-card.cn-readonly.key-blue:hover{border-color:rgba(56,189,248,0.7);}',
      '.cn-card.cn-readonly.key-neutral:hover{border-color:rgba(226,206,165,0.45);}',
      '.cn-card.cn-readonly.key-assassin:hover{border-color:#ef4444;}',
      '.cn-card.cn-unrevealed-end{border-style:dashed;opacity:0.86;}',
      '.cn-card-corner{position:absolute;top:5px;right:6px;font-size:11px;line-height:1;opacity:0.92;}',
      '.cn-key-dot{display:inline-block;width:9px;height:9px;border-radius:50%;border:1px solid rgba(255,255,255,0.6);}',
      '.cn-key-dot.red{background:#ff4d6d;}',
      '.cn-key-dot.blue{background:#38bdf8;}',
      '.cn-key-dot.neutral{background:#cbd5e1;}',
      '.cn-card-by{margin-top:4px;font-size:9px;font-weight:700;opacity:0.85;max-width:100%;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;padding:1px 6px;border-radius:999px;background:rgba(0,0,0,0.28);}',
      '.cn-log-list{display:flex;flex-wrap:wrap;gap:6px;margin-top:8px;}',
      '.cn-log-chip{display:inline-flex;align-items:center;gap:6px;padding:5px 10px;border-radius:999px;font-size:12px;font-weight:700;border:1px solid transparent;}',
      '.cn-log-chip.red{background:rgba(225,29,72,0.18);border-color:rgba(255,77,109,0.45);color:#ffe4e6;}',
      '.cn-log-chip.blue{background:rgba(37,99,235,0.18);border-color:rgba(56,189,248,0.45);color:#e0f2fe;}',
      '.cn-win-banner{text-align:center;padding:24px 18px;border-radius:18px;border:2px solid transparent;}',
      '.cn-win-banner.red{background:radial-gradient(80% 90% at 50% 0%,rgba(255,77,109,0.34),rgba(13,20,39,0.92));border-color:#ff4d6d;box-shadow:0 16px 40px rgba(225,29,72,0.25);}',
      '.cn-win-banner.blue{background:radial-gradient(80% 90% at 50% 0%,rgba(56,189,248,0.34),rgba(13,20,39,0.92));border-color:#38bdf8;box-shadow:0 16px 40px rgba(37,99,235,0.25);}',
      '@media (max-width:640px){.cn-card-corner{top:3px;right:4px;font-size:10px;}.cn-card-by{display:none;}}'
    ].join('');
    document.head.appendChild(st);
  }

  var lastSig = null;
  var lastRenderedSnap = null;
  var selectedCardIdx = null;
  var draftClueWord = '';
  var draftClueCount = 2;
  var prevPhase = null;
  var prevTurnNumber = -1;
  var prevRevealedCount = 0;
  var lastTickSec = -1;

  var PACK_OPTS = [
    { id: 'mix', label: '🎲 Микс' },
    { id: 'classic', label: '📚 Классика' },
    { id: 'gamer', label: '🎮 Геймерский' },
    { id: 'chaos', label: '🔥 Хаос' }
  ];
  var TIMER_OPTS = [
    { val: 0, label: '∞ Без таймера' },
    { val: 60, label: '⏱ 60с' },
    { val: 90, label: '⏱ 90с' }
  ];

  function playerMap(players) {
    var map = {};
    (players || []).forEach(function (p) { map[p.playerId] = p; });
    return map;
  }

  function timerHtml(endsAtMs) {
    if (!endsAtMs) return '';
    var sec = API.timeLeftSec(endsAtMs);
    var cls = 'p-timer' + (sec <= 5 && sec > 0 ? ' danger' : (sec <= 15 && sec > 5 ? ' warn' : ''));
    return '<span class="' + cls + '" data-countdown-ms="' + endsAtMs + '">⏱ ' + API.esc(API.fmtTimer(sec)) + '</span>';
  }

  function computeSig(snap) {
    var pSig = (snap.players || []).map(function (p) {
      return p.playerId + '|' + p.name + '|' + p.avatar + '|' + p.color + '|' + (p.isHost ? '1' : '0') + '|' + (p.connected ? '1' : '0');
    }).join(';');
    return (snap.hostId || '') + '##' + pSig + '##' + JSON.stringify(snap.game || null);
  }

  function handleTransitions(g) {
    var revealedCount = 0;
    var cards = g.cards || [];
    for (var i = 0; i < cards.length; i++) {
      if (cards[i].revealed) revealedCount++;
    }

    if (prevPhase !== null) {
      if (g.phase === 'finished' && prevPhase !== 'finished') {
        if (g.winReason === 'assassin') API.sfx.buzz();
        else API.sfx.win();
      } else if (revealedCount > prevRevealedCount) {
        if (g.turnNumber !== prevTurnNumber) API.sfx.pop();
        else API.sfx.reveal();
      } else if (g.phase === 'guess' && prevPhase === 'clue') {
        API.sfx.day();
      } else if (g.phase === 'clue' && prevPhase === 'lobby') {
        API.sfx.reveal();
      } else if (g.turnNumber !== prevTurnNumber && g.phase === 'clue') {
        API.sfx.pop();
      }
    }

    if (g.phase !== 'guess' || g.turnNumber !== prevTurnNumber) {
      selectedCardIdx = null;
    } else if (selectedCardIdx !== null) {
      var sel = cards[selectedCardIdx];
      if (!sel || sel.revealed) selectedCardIdx = null;
    }

    if (g.phase !== 'clue' || g.turnNumber !== prevTurnNumber) {
      draftClueWord = '';
      draftClueCount = 2;
    }

    prevPhase = g.phase;
    prevTurnNumber = g.turnNumber;
    prevRevealedCount = revealedCount;
  }

  function renderTeamColumn(teamId, title, emoji, teamSummary, pMap, meId, myTeam, myRole) {
    var members = (teamSummary && teamSummary.members) || [];
    var capMembers = members.filter(function (m) { return m.role === 'spymaster'; });
    var opMembers = members.filter(function (m) { return m.role !== 'spymaster'; });
    var ordered = capMembers.concat(opMembers);

    var rowsHtml = ordered.length
      ? ordered.map(function (m) {
          var p = pMap[m.playerId];
          var name = p ? p.name : 'Игрок';
          var av = p ? p.avatar : '🕵️';
          var col = p ? p.color : '#38bdf8';
          var isMe = m.playerId === meId;
          var isCap = m.role === 'spymaster';
          return '<div class="cn-member-row' + (isCap ? ' cap' : '') + '">' +
            '<span class="pr-av" style="background:' + API.esc(col) + '">' + API.esc(av) + '</span>' +
            '<span style="flex:1;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">' + API.esc(name) + (isMe ? ' (ты)' : '') + '</span>' +
            '<span class="cn-role-tag ' + (isCap ? 'cap' : 'op') + '">' + (isCap ? '👑 Капитан' : '🕵️ Агент') + '</span>' +
          '</div>';
        }).join('')
      : '<div style="font-size:12px;color:var(--muted);padding:14px 8px;text-align:center">Пока никого — занимай слот!</div>';

    var capActive = myTeam === teamId && myRole === 'spymaster';
    var opActive = myTeam === teamId && myRole === 'operative';
    var teamBtnCls = teamId === 'red' ? 'p-btn-red' : 'p-btn-blue';

    return '<div class="cn-team-box ' + teamId + '">' +
      '<div class="cn-team-head">' +
        '<h3 class="p-h2">' + emoji + ' ' + title + '</h3>' +
        '<span class="p-badge">' + members.length + ' чел.</span>' +
      '</div>' +
      '<div class="cn-team-list">' + rowsHtml + '</div>' +
      (!capMembers.length && ordered.length
        ? '<div style="font-size:11px;color:#fde047">💡 Капитан назначится автоматически при старте</div>'
        : '') +
      '<div class="p-row" style="margin-top:auto">' +
        '<button type="button" class="p-btn p-btn-sm ' + (capActive ? 'p-btn-gold' : 'p-btn-ghost') + '" style="flex:1" data-cn-role="' + teamId + ':spymaster">' +
          (capActive ? '✓ 👑 Ты Капитан' : '👑 Стать Капитаном') +
        '</button>' +
        '<button type="button" class="p-btn p-btn-sm ' + (opActive ? teamBtnCls : 'p-btn-ghost') + '" style="flex:1" data-cn-role="' + teamId + ':operative">' +
          (opActive ? '✓ 🕵️ Ты Агент' : '🕵️ Стать Агентом') +
        '</button>' +
      '</div>' +
    '</div>';
  }

  function renderLobby(snap, g, me, isHost) {
    var pMap = playerMap(snap.players);
    var playersCount = (snap.players || []).length;
    var packHtml = PACK_OPTS.map(function (o) {
      var act = g.config && g.config.pack === o.id;
      return '<button type="button" class="' + (act ? 'active' : '') + '"' + (isHost ? '' : ' disabled') + ' data-cn-pack="' + o.id + '">' + o.label + '</button>';
    }).join('');

    var curTimer = g.config ? g.config.turnSeconds : 90;
    var timerSegHtml = TIMER_OPTS.map(function (o) {
      var act = curTimer === o.val;
      return '<button type="button" class="' + (act ? 'active' : '') + '"' + (isHost ? '' : ' disabled') + ' data-cn-timer="' + o.val + '">' + o.label + '</button>';
    }).join('');

    return API.inviteBarHtml() +
      '<section class="p-card p-card-glow">' +
        '<div class="p-between">' +
          '<div>' +
            '<h1 class="p-h1">🕵️ Кодовые имена · Лобби</h1>' +
            '<p class="p-sub">Разделитесь на Красных и Синих. Капитаны видят цвета и дают подсказку из 1 слова, агенты вскрывают своих и обходят чёрного убийцу 💀.</p>' +
          '</div>' +
          (isHost
            ? '<button type="button" class="p-btn p-btn-ghost" data-cn-act="randomize_teams">🎲 Перемешать команды</button>'
            : '') +
        '</div>' +
        '<div class="p-grid-2" style="margin-top:14px">' +
          renderTeamColumn('red', 'Красная команда', '🔴', g.teams && g.teams.red, pMap, me.playerId, g.viewerTeam, g.viewerRole) +
          renderTeamColumn('blue', 'Синяя команда', '🔵', g.teams && g.teams.blue, pMap, me.playerId, g.viewerTeam, g.viewerRole) +
        '</div>' +
      '</section>' +
      '<section class="p-card">' +
        '<div class="p-grid-2">' +
          '<div>' +
            '<span class="p-label">📚 Словарь карт' + (isHost ? '' : ' (выбирает хост)') + '</span>' +
            '<div class="p-seg">' + packHtml + '</div>' +
          '</div>' +
          '<div>' +
            '<span class="p-label">⏱ Таймер хода' + (isHost ? '' : ' (выбирает хост)') + '</span>' +
            '<div class="p-seg">' + timerSegHtml + '</div>' +
          '</div>' +
        '</div>' +
        '<div class="p-between" style="margin-top:16px;padding-top:14px;border-top:1px solid var(--line)">' +
          '<div style="font-size:13px;color:var(--muted)">Игроков в комнате: <b style="color:#fff">' + playersCount + '</b>' +
            (playersCount < 2 ? ' · <span style="color:#fde047">нужно минимум 2 игрока для старта</span>' : ' · готовы к операции!') +
          '</div>' +
          (isHost
            ? '<button type="button" class="p-btn p-btn-primary p-btn-lg"' + (playersCount < 2 ? ' disabled' : '') + ' data-cn-act="start">🚀 Начать партию</button>'
            : '<span class="p-badge">⏳ Ждём старта от хоста...</span>') +
        '</div>' +
      '</section>';
  }

  function renderBoard(g, pMap, isFinished) {
    var cards = g.cards || [];
    return '<div class="cn-board">' + cards.map(function (c) {
      var cls = 'cn-card';
      var corner = '';
      var byHtml = '';

      if (c.revealed) {
        cls += ' revealed col-' + (c.color || 'neutral');
        if (c.color === 'assassin') corner = '<span class="cn-card-corner">💀</span>';
        else if (c.color === 'red') corner = '<span class="cn-card-corner">🔴</span>';
        else if (c.color === 'blue') corner = '<span class="cn-card-corner">🔵</span>';
        else corner = '<span class="cn-card-corner">⚪</span>';

        if (c.revealedBy && pMap[c.revealedBy]) {
          byHtml = '<div class="cn-card-by">' + API.esc(pMap[c.revealedBy].avatar) + ' ' + API.esc(pMap[c.revealedBy].name) + '</div>';
        }
      } else {
        if (c.color) {
          cls += ' key-' + c.color;
          if (c.color === 'assassin') {
            corner = '<span class="cn-card-corner" title="Чёрный убийца">💀</span>';
          } else {
            corner = '<span class="cn-card-corner"><span class="cn-key-dot ' + c.color + '"></span></span>';
          }
        }
        if (isFinished) {
          cls += ' cn-unrevealed-end cn-readonly';
        } else if (g.canGuess) {
          if (selectedCardIdx === c.index) cls += ' cn-selected';
        } else {
          cls += ' cn-readonly';
        }
      }

      var marksHtml = '';
      if (!c.revealed && c.marks && c.marks.length) {
        marksHtml = '<div class="cn-marks">' + c.marks.map(function (pid) {
          var p = pMap[pid];
          var av = p ? p.avatar : '•';
          var col = p ? p.color : '#fff';
          var nm = p ? p.name : 'Игрок';
          return '<span class="cn-mark-dot" style="border-color:' + API.esc(col) + '" title="' + API.esc(nm) + '">' + API.esc(av) + '</span>';
        }).join('') + '</div>';
      }

      var clickable = !isFinished && !c.revealed && g.canGuess;
      return '<button type="button" class="' + cls + '"' + (clickable ? ' data-cn-card="' + c.index + '"' : ' disabled') + '>' +
        corner +
        '<span class="cn-card-word">' + API.esc(c.word) + '</span>' +
        marksHtml +
        byHtml +
      '</button>';
    }).join('') + '</div>';
  }

  function renderClueLog(g) {
    var log = g.clueLog || [];
    if (!log.length) return '';
    return '<section class="p-card" style="padding:14px">' +
      '<span class="p-label" style="margin:0">📜 История подсказок (' + log.length + ')</span>' +
      '<div class="cn-log-list">' + log.slice().reverse().map(function (c) {
        var em = c.team === 'red' ? '🔴' : '🔵';
        return '<span class="cn-log-chip ' + c.team + '">' + em + ' <b>' + API.esc(c.word) + '</b> — ' + c.count +
          ' <span style="opacity:0.75;font-weight:500">(' + API.esc(c.byPlayerName) + ')</span></span>';
      }).join('') + '</div>' +
    '</section>';
  }

  function renderPlaying(snap, g, me, isHost) {
    var pMap = playerMap(snap.players);
    var isRedTurn = g.turn === 'red';
    var turnEmoji = isRedTurn ? '🔴' : '🔵';
    var turnName = isRedTurn ? 'КРАСНЫХ' : 'СИНИХ';
    var phaseText = g.phase === 'clue' ? 'Капитан придумывает подсказку' : 'Агенты выбирают карты';

    var roleBadge = '';
    if (g.viewerTeam && g.viewerRole) {
      var myEm = g.viewerTeam === 'red' ? '🔴' : '🔵';
      var myRoleText = g.viewerRole === 'spymaster' ? '👑 Капитан (видишь цвета)' : '🕵️ Агент';
      roleBadge = '<span class="p-badge" style="border-color:' + (g.viewerTeam === 'red' ? 'rgba(255,77,109,0.6)' : 'rgba(56,189,248,0.6)') + '">Ты: ' + myEm + ' ' + myRoleText + '</span>';
    } else {
      roleBadge = '<span class="p-badge">👀 Наблюдатель</span>';
    }

    var topBanner = '<section class="p-card p-card-glow cn-score-banner turn-' + g.turn + '">' +
      '<div class="cn-scores">' +
        '<div class="cn-score-pill red' + (isRedTurn ? ' active' : '') + '">🔴 ' + g.redLeft + '<small>/' + g.redTotal + '</small></div>' +
        '<div class="cn-score-pill blue' + (!isRedTurn ? ' active' : '') + '">🔵 ' + g.blueLeft + '<small>/' + g.blueTotal + '</small></div>' +
      '</div>' +
      '<div style="display:flex;flex-direction:column;gap:4px;align-items:flex-end;flex:1;min-width:210px">' +
        '<div class="p-row" style="justify-content:flex-end">' +
          '<span class="p-badge" style="background:' + (isRedTurn ? 'rgba(225,29,72,0.28)' : 'rgba(37,99,235,0.28)') + ';border-color:' + (isRedTurn ? '#ff4d6d' : '#38bdf8') + '">' +
            turnEmoji + ' ХОД ' + turnName + ' · #' + g.turnNumber +
          '</span>' +
          timerHtml(g.turnEndsAtMs) +
        '</div>' +
        '<div class="p-row" style="justify-content:flex-end">' +
          roleBadge +
          '<span style="font-size:12px;color:var(--muted)">' + phaseText + '</span>' +
        '</div>' +
      '</div>' +
    '</section>';

    var controlHtml = '';
    if (g.phase === 'clue') {
      if (g.canGiveClue) {
        var numsHtml = '';
        for (var n = 0; n <= 9; n++) {
          numsHtml += '<button type="button" class="cn-num-btn' + (draftClueCount === n ? ' active' : '') + '" data-cn-num="' + n + '">' + n + '</button>';
        }
        controlHtml = '<section class="p-card p-card-glow" style="border-color:' + (isRedTurn ? '#ff4d6d' : '#38bdf8') + '">' +
          '<form class="cn-clue-form" id="cnClueForm">' +
            '<div class="p-between">' +
              '<span class="p-label" style="margin:0;color:#fde047">👑 Твой ход, Капитан! Дай подсказку из 1 слова + число карт</span>' +
              '<span style="font-size:11px;color:var(--muted)">' + (draftClueCount === 0 ? '0 = без ограничений (до 9 попыток)' : 'Команда получит ' + (draftClueCount + 1) + ' попыт.') + '</span>' +
            '</div>' +
            '<div class="cn-clue-row">' +
              '<input class="p-input" id="cnClueWord" maxlength="32" autocomplete="off" placeholder="Одно слово, например: ОКЕАН" value="' + API.esc(draftClueWord) + '">' +
              '<button type="submit" class="p-btn ' + (isRedTurn ? 'p-btn-red' : 'p-btn-blue') + '">Дать подсказку →</button>' +
            '</div>' +
            '<div class="p-row">' +
              '<span class="p-label" style="margin:0">Число:</span>' +
              '<div class="cn-num-grid">' + numsHtml + '</div>' +
            '</div>' +
          '</form>' +
        '</section>';
      } else {
        var activeTeamInfo = g.teams && g.teams[g.turn];
        var spyId = activeTeamInfo && activeTeamInfo.spymasterId;
        var spy = spyId ? pMap[spyId] : null;
        var spyLabel = spy ? (API.esc(spy.avatar) + ' <b>' + API.esc(spy.name) + '</b>') : 'Капитан';
        controlHtml = '<div class="cn-clue-pill ' + g.turn + '">' +
          '<div>' + turnEmoji + ' ' + spyLabel + ' придумывает ассоциацию для команды ' + (isRedTurn ? 'красных' : 'синих') + '...</div>' +
          '<span class="p-badge">⏳ Фаза подсказки</span>' +
        '</div>';
      }
    } else if (g.phase === 'guess') {
      var clue = g.currentClue;
      if (clue) {
        controlHtml += '<div class="cn-clue-pill ' + clue.team + '">' +
          '<div class="cn-clue-main">ПОДСКАЗКА: «' + API.esc(clue.word) + '» — ' + clue.count + '</div>' +
          '<div class="p-row">' +
            '<span class="p-badge" style="background:rgba(0,0,0,0.34)">осталось попыток: <b>' + g.guessesLeft + '</b></span>' +
            '<span style="font-size:12px;opacity:0.85">от ' + API.esc(clue.byPlayerName) + '</span>' +
          '</div>' +
        '</div>';
      }

      if (g.canGuess) {
        var selCard = (selectedCardIdx !== null && g.cards && g.cards[selectedCardIdx] && !g.cards[selectedCardIdx].revealed)
          ? g.cards[selectedCardIdx]
          : null;
        if (selCard) {
          var isMarkedByMe = (selCard.marks || []).indexOf(me.playerId) !== -1;
          controlHtml += '<div class="cn-confirm-bar">' +
            '<div style="font-size:14px;font-weight:800">🎯 Выбрано: <span style="color:#fde047">«' + API.esc(selCard.word) + '»</span></div>' +
            '<div class="p-row">' +
              '<button type="button" class="p-btn p-btn-gold" data-cn-reveal="' + selCard.index + '">👁️ Вскрыть карту</button>' +
              '<button type="button" class="p-btn p-btn-ghost p-btn-sm" data-cn-toggle-mark="' + selCard.index + '">' + (isMarkedByMe ? '📌 Снять метку' : '📌 Поставить метку') + '</button>' +
              '<button type="button" class="p-btn p-btn-ghost p-btn-sm" data-cn-act="end_turn">⏭️ Завершить ход</button>' +
            '</div>' +
          '</div>';
        } else {
          controlHtml += '<div class="cn-confirm-bar idle">' +
            '<div style="font-size:13px;color:var(--muted)">👆 Нажми на любую карту на поле, чтобы отметить её для команды и вскрыть без мискликов</div>' +
            '<button type="button" class="p-btn p-btn-ghost p-btn-sm" data-cn-act="end_turn">⏭️ Завершить ход</button>' +
          '</div>';
        }
      }
    }

    var hostBar = isHost
      ? '<div class="p-between" style="opacity:0.85">' +
          '<span style="font-size:12px;color:var(--muted)">Управление хоста</span>' +
          '<div class="p-row">' +
            '<button type="button" class="p-btn p-btn-ghost p-btn-sm" data-cn-act="rematch">🔄 Новая раскладка</button>' +
            '<button type="button" class="p-btn p-btn-ghost p-btn-sm" data-cn-act="to_lobby">🏠 В лобби</button>' +
          '</div>' +
        '</div>'
      : '';

    return topBanner +
      controlHtml +
      '<section class="p-card" style="padding:clamp(10px,1.5vw,16px)">' + renderBoard(g, pMap, false) + '</section>' +
      renderClueLog(g) +
      hostBar;
  }

  function renderFinished(snap, g, isHost) {
    var pMap = playerMap(snap.players);
    var winTeam = g.winner === 'blue' ? 'blue' : 'red';
    var winTitle = winTeam === 'red' ? '🏆 ПОБЕДА КРАСНЫХ!' : '🏆 ПОБЕДА СИНИХ!';
    var reasonText = g.winReason === 'assassin'
      ? '💀 Вскрыт чёрный убийца! Мгновенная победа!'
      : '🎯 Все агенты найдены!';

    return '<section class="cn-win-banner ' + winTeam + '">' +
        '<h1 class="p-h1" style="font-size:clamp(22px,3.4vw,32px)">' + winTitle + '</h1>' +
        '<p class="p-sub" style="font-size:15px;color:#fff;margin-top:8px">' + reasonText + '</p>' +
        '<div class="p-row" style="justify-content:center;margin-top:14px">' +
          '<span class="p-badge">🔴 Осталось: ' + g.redLeft + ' / ' + g.redTotal + '</span>' +
          '<span class="p-badge">🔵 Осталось: ' + g.blueLeft + ' / ' + g.blueTotal + '</span>' +
          '<span class="p-badge">Ходов: ' + g.turnNumber + '</span>' +
        '</div>' +
        '<div class="p-row" style="justify-content:center;margin-top:16px">' +
          (isHost
            ? '<button type="button" class="p-btn p-btn-primary p-btn-lg" data-cn-act="rematch">🔄 Новая партия</button>' +
              '<button type="button" class="p-btn p-btn-ghost p-btn-lg" data-cn-act="to_lobby">🏠 В лобби</button>'
            : '<span class="p-badge">⏳ Ждём, пока хост запустит новую партию...</span>') +
        '</div>' +
      '</section>' +
      '<section class="p-card" style="padding:clamp(10px,1.5vw,16px)">' +
        '<div class="p-between" style="margin-bottom:10px">' +
          '<span class="p-label" style="margin:0">🗺️ Полная карта операции (пунктир — не открытые карты)</span>' +
        '</div>' +
        renderBoard(g, pMap, true) +
      '</section>' +
      renderClueLog(g);
  }

  function bindHandlers(root, snap) {
    var g = snap.game;
    var me = API.me();

    root.querySelectorAll('[data-cn-role]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        API.sfx.click();
        var parts = (btn.getAttribute('data-cn-role') || '').split(':');
        if (parts.length === 2) {
          API.act('set_role', { team: parts[0], role: parts[1] }).catch(function () {});
        }
      });
    });

    root.querySelectorAll('[data-cn-pack]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        API.sfx.click();
        API.act('config', { pack: btn.getAttribute('data-cn-pack') }).catch(function () {});
      });
    });

    root.querySelectorAll('[data-cn-timer]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        API.sfx.click();
        API.act('config', { turnSeconds: Number(btn.getAttribute('data-cn-timer')) }).catch(function () {});
      });
    });

    root.querySelectorAll('[data-cn-act]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        API.sfx.click();
        var actName = btn.getAttribute('data-cn-act');
        if (actName) API.act(actName, {}).catch(function () {});
      });
    });

    var clueInp = root.querySelector('#cnClueWord');
    if (clueInp) {
      clueInp.addEventListener('input', function () {
        draftClueWord = clueInp.value;
      });
    }

    root.querySelectorAll('[data-cn-num]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        API.sfx.click();
        draftClueCount = Number(btn.getAttribute('data-cn-num'));
        root.querySelectorAll('[data-cn-num]').forEach(function (x) {
          x.classList.toggle('active', x === btn);
        });
        var form = root.querySelector('#cnClueForm');
        if (form) {
          var hint = form.querySelector('.p-between span:last-child');
          if (hint) {
            hint.textContent = draftClueCount === 0
              ? '0 = без ограничений (до 9 попыток)'
              : 'Команда получит ' + (draftClueCount + 1) + ' попыт.';
          }
        }
      });
    });

    var clueForm = root.querySelector('#cnClueForm');
    if (clueForm) {
      clueForm.addEventListener('submit', function (e) {
        e.preventDefault();
        var word = ((clueInp && clueInp.value) || '').trim();
        if (!word) {
          API.sfx.buzz();
          API.toast('Введи слово-подсказку!');
          if (clueInp) clueInp.focus();
          return;
        }
        if (/\s/.test(word)) {
          API.sfx.buzz();
          API.toast('Подсказка должна быть одним словом без пробелов!');
          if (clueInp) clueInp.focus();
          return;
        }
        API.sfx.click();
        API.act('give_clue', { word: word, count: draftClueCount }).then(function () {
          draftClueWord = '';
          draftClueCount = 2;
        }).catch(function () {});
      });
    }

    root.querySelectorAll('[data-cn-card]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        if (!g || !g.canGuess) return;
        var idx = Number(btn.getAttribute('data-cn-card'));
        var card = g.cards && g.cards[idx];
        if (!card || card.revealed) return;
        API.sfx.click();
        var hasMyMark = (card.marks || []).indexOf(me.playerId) !== -1;

        if (selectedCardIdx === idx) {
          selectedCardIdx = null;
          renderDom(root, snap);
          if (hasMyMark) API.act('mark', { index: idx }).catch(function () {});
        } else {
          selectedCardIdx = idx;
          renderDom(root, snap);
          if (!hasMyMark) API.act('mark', { index: idx }).catch(function () {});
        }
      });
    });

    root.querySelectorAll('[data-cn-reveal]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var idx = Number(btn.getAttribute('data-cn-reveal'));
        btn.disabled = true;
        API.sfx.click();
        selectedCardIdx = null;
        API.act('reveal', { index: idx }).catch(function () {
          btn.disabled = false;
        });
      });
    });

    root.querySelectorAll('[data-cn-toggle-mark]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var idx = Number(btn.getAttribute('data-cn-toggle-mark'));
        API.sfx.click();
        API.act('mark', { index: idx }).catch(function () {});
      });
    });
  }

  function renderDom(root, snap) {
    var g = snap.game;
    var me = API.me();
    var isHost = snap.hostId === me.playerId;

    var hadClueFocus = document.activeElement && document.activeElement.id === 'cnClueWord';
    var selStart = hadClueFocus ? document.activeElement.selectionStart : null;
    var selEnd = hadClueFocus ? document.activeElement.selectionEnd : null;
    if (hadClueFocus) draftClueWord = document.activeElement.value;

    var html = '';
    if (g.phase === 'lobby') {
      html = renderLobby(snap, g, me, isHost);
    } else if (g.phase === 'finished') {
      html = renderFinished(snap, g, isHost);
    } else {
      html = renderPlaying(snap, g, me, isHost);
    }

    root.innerHTML = html;
    bindHandlers(root, snap);

    if (hadClueFocus) {
      var inp = root.querySelector('#cnClueWord');
      if (inp) {
        inp.focus();
        if (selStart !== null && selEnd !== null) {
          try { inp.setSelectionRange(selStart, selEnd); } catch (err) {}
        }
      }
    }
  }

  function render(root, snap) {
    if (!snap || !snap.game) return;
    ensureStyle();
    lastRenderedSnap = snap;
    var sig = computeSig(snap);
    if (sig === lastSig) {
      // Prevent room-shell's bindInviteButtons(root) from stacking duplicate listeners when skipping DOM rebuild
      root.querySelectorAll('[data-copy-invite]').forEach(function (b) {
        var clone = b.cloneNode(true);
        if (b.parentNode) b.parentNode.replaceChild(clone, b);
      });
      return;
    }
    lastSig = sig;
    handleTransitions(snap.game);
    renderDom(root, snap);
  }

  function onTick(root, snap) {
    if (!snap || !snap.game) return;
    var g = snap.game;
    if ((g.phase === 'clue' || g.phase === 'guess') && g.turnEndsAtMs) {
      var sec = API.timeLeftSec(g.turnEndsAtMs);
      if (sec <= 5 && sec > 0 && sec !== lastTickSec) {
        lastTickSec = sec;
        API.sfx.tick();
      } else if (sec > 5) {
        lastTickSec = -1;
      }
    }
  }

  API.registerRenderer('codenames', { render: render, onTick: onTick });
})();
`;

export const BUNKER_CLIENT_SCRIPT = String.raw`(function () {
  var API = window.PARTY_API;
  if (!API) return;

  function ensureStyle() {
    if (document.getElementById('bnkClientStyle')) return;
    var st = document.createElement('style');
    st.id = 'bnkClientStyle';
    st.textContent = [
      '.bnk-hero{background:radial-gradient(85% 90% at 12% 0%,rgba(245,158,11,0.28),transparent 62%),radial-gradient(75% 85% at 92% 100%,rgba(239,68,68,0.26),transparent 65%),rgba(13,20,39,0.9);border-color:rgba(245,158,11,0.58);}',
      '.bnk-cat-card{background:linear-gradient(155deg,rgba(124,45,18,0.44),rgba(69,10,10,0.38) 52%,rgba(13,20,39,0.92));border:1.5px solid rgba(249,115,22,0.65);box-shadow:0 14px 38px rgba(0,0,0,0.4),0 0 28px rgba(239,68,68,0.18);}',
      '.bnk-cat-title{margin:8px 0 0;font-family:var(--display);font-size:clamp(18px,2.7vw,26px);font-weight:800;color:#fed7aa;}',
      '.bnk-note-box{margin-top:10px;padding:10px 13px;border-radius:12px;background:rgba(0,0,0,0.34);border-left:3px solid #f59e0b;font-size:13px;line-height:1.45;color:#fef3c7;}',
      '.bnk-phase-pill{display:inline-flex;align-items:center;gap:6px;padding:5px 11px;border-radius:999px;font-family:var(--mono);font-size:11px;font-weight:800;text-transform:uppercase;letter-spacing:0.04em;}',
      '.bnk-phase-pill.reveal{background:rgba(250,204,21,0.2);border:1px solid #facc15;color:#fef08a;}',
      '.bnk-phase-pill.discuss{background:rgba(56,189,248,0.2);border:1px solid #38bdf8;color:#bae6fd;}',
      '.bnk-phase-pill.vote{background:rgba(244,63,94,0.24);border:1px solid #fb7185;color:#fecdd3;}',
      '.bnk-phase-pill.vote_result{background:rgba(249,115,22,0.26);border:1px solid #fb923c;color:#fed7aa;}',
      '.bnk-my-card{padding:clamp(14px,2vw,18px);border-radius:18px;background:linear-gradient(160deg,rgba(245,158,11,0.14),rgba(15,23,42,0.92));}',
      '.bnk-trait-val{font-weight:700;color:#fff;word-break:break-word;}',
      '.bnk-trait-key{font-size:11px;color:var(--muted);font-weight:700;white-space:nowrap;}',
      '.bnk-trait-col{display:flex;flex-direction:column;gap:2px;min-width:0;flex:1;}',
      '.bnk-action-box{margin-top:6px;padding:12px 14px;border-radius:14px;background:linear-gradient(135deg,rgba(250,204,21,0.16),rgba(245,158,11,0.08));border:1.5px solid rgba(250,204,21,0.55);display:flex;flex-direction:column;gap:8px;}',
      '.bnk-action-box.used{background:rgba(255,255,255,0.03);border-color:var(--line);opacity:0.7;}',
      '.bnk-vote-arena{border-color:rgba(251,113,133,0.62);background:linear-gradient(160deg,rgba(190,18,60,0.22),rgba(13,20,39,0.92));}',
      '.bnk-vote-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(200px,1fr));gap:10px;margin-top:12px;}',
      '.bnk-vote-btn{display:flex;flex-direction:column;gap:6px;padding:12px;border-radius:14px;border:1.5px solid rgba(255,255,255,0.16);background:rgba(255,255,255,0.05);text-align:left;cursor:pointer;transition:transform 0.12s,border-color 0.14s,background 0.14s,box-shadow 0.14s;}',
      '.bnk-vote-btn:hover:not(:disabled){transform:translateY(-2px);border-color:#fb7185;background:rgba(244,63,94,0.16);}',
      '.bnk-vote-btn.picked{border-color:#facc15;background:rgba(244,63,94,0.28);box-shadow:0 0 0 2px rgba(250,204,21,0.42),0 8px 20px rgba(244,63,94,0.24);}',
      '.bnk-vote-btn.shielded{opacity:0.62;cursor:not-allowed;border-color:rgba(56,189,248,0.45);background:rgba(56,189,248,0.08);}',
      '.bnk-result-banner{border:2px solid #fb7185;background:radial-gradient(80% 90% at 50% 0%,rgba(244,63,94,0.3),rgba(13,20,39,0.94));}',
      '.bnk-result-banner.safe{border-color:#38bdf8;background:radial-gradient(80% 90% at 50% 0%,rgba(56,189,248,0.26),rgba(13,20,39,0.94));}',
      '.bnk-tally-list{display:flex;flex-wrap:wrap;gap:8px;margin-top:12px;}',
      '.bnk-tally-chip{display:inline-flex;align-items:center;gap:6px;padding:6px 11px;border-radius:11px;background:rgba(255,255,255,0.07);border:1px solid rgba(255,255,255,0.16);font-size:12px;font-weight:700;}',
      '.bnk-tally-chip.top{border-color:#fb7185;background:rgba(244,63,94,0.24);color:#ffe4e6;}',
      '.bnk-dossier.survivor-win{border-color:rgba(52,211,153,0.72);box-shadow:0 0 22px rgba(52,211,153,0.16);}',
      '.bnk-log-list{display:flex;flex-direction:column;gap:6px;margin-top:8px;}',
      '.bnk-log-item{display:flex;align-items:flex-start;gap:8px;padding:8px 10px;border-radius:10px;background:rgba(250,204,21,0.08);border-left:3px solid #f59e0b;font-size:12px;line-height:1.45;}',
      '.bnk-verdict-card{text-align:center;padding:24px 18px;border:2px solid transparent;}',
      '.bnk-verdict-card.good{background:radial-gradient(85% 95% at 50% 0%,rgba(52,211,153,0.3),rgba(13,20,39,0.94));border-color:#34d399;box-shadow:0 16px 40px rgba(16,185,129,0.22);}',
      '.bnk-verdict-card.mid{background:radial-gradient(85% 95% at 50% 0%,rgba(250,204,21,0.28),rgba(13,20,39,0.94));border-color:#facc15;box-shadow:0 16px 40px rgba(245,158,11,0.22);}',
      '.bnk-verdict-card.bad{background:radial-gradient(85% 95% at 50% 0%,rgba(244,63,94,0.32),rgba(13,20,39,0.94));border-color:#fb7185;box-shadow:0 16px 40px rgba(225,29,72,0.22);}',
      '.bnk-score-num{font-family:var(--display);font-size:clamp(34px,5vw,52px);font-weight:800;line-height:1.05;}',
      '.bnk-score-bar{max-width:360px;height:10px;margin:10px auto 0;border-radius:999px;background:rgba(255,255,255,0.12);overflow:hidden;}',
      '.bnk-score-fill{height:100%;border-radius:999px;transition:width 0.5s ease;}',
      '.bnk-highlights{display:flex;flex-wrap:wrap;justify-content:center;gap:7px;margin-top:14px;}'
    ].join('');
    document.head.appendChild(st);
  }

  var TRAIT_EMOJI = {
    profession: '💼',
    health: '❤️‍🩹',
    biology: '🧬',
    hobby: '🎯',
    luggage: '🎒',
    phobia: '🧠'
  };

  var REVEAL_CARD_KEY = {
    reveal_health: 'health',
    reveal_phobia: 'phobia',
    reveal_luggage: 'luggage'
  };

  var PHASE_META = {
    reveal: { label: '👁️ Фаза 1: Вскрытие карт', hint: 'Каждый выживший открывает 1 скрытую характеристику' },
    discuss: { label: '🗣️ Фаза 2: Обсуждение', hint: 'Докажи свою пользу для колонии или примени спецкарту' },
    vote: { label: '🗳️ Фаза 3: Голосование', hint: 'Выберите, кто останется за дверью бункера' },
    vote_result: { label: '🚪 Итоги голосования', hint: 'Шлюз бункера пересчитывает экипаж...' }
  };

  var DISCUSS_OPTS = [60, 90, 120];
  var VOTE_OPTS = [30, 45];

  var lastSig = null;
  var selectedActionTarget = '';
  var prevPhase = null;
  var prevRevealedTotal = 0;
  var prevActionLogLen = 0;
  var lastTickSec = -1;

  function playerMap(players) {
    var map = {};
    (players || []).forEach(function (p) { map[p.playerId] = p; });
    return map;
  }

  function plurVotes(n) {
    var m10 = n % 10;
    var m100 = n % 100;
    if (m10 === 1 && m100 !== 11) return n + ' голос';
    if (m10 >= 2 && m10 <= 4 && (m100 < 12 || m100 > 14)) return n + ' голоса';
    return n + ' голосов';
  }

  function timerHtml(endsAtMs) {
    if (!endsAtMs) return '';
    var sec = API.timeLeftSec(endsAtMs);
    var cls = 'p-timer' + (sec <= 5 && sec > 0 ? ' danger' : (sec <= 15 && sec > 5 ? ' warn' : ''));
    return '<span class="' + cls + '" data-countdown-ms="' + endsAtMs + '">⏱ ' + API.esc(API.fmtTimer(sec)) + '</span>';
  }

  function computeSig(snap) {
    var pSig = (snap.players || []).map(function (p) {
      return p.playerId + '|' + p.name + '|' + p.avatar + '|' + p.color + '|' + (p.isHost ? '1' : '0') + '|' + (p.connected ? '1' : '0');
    }).join(';');
    return (snap.hostId || '') + '##' + pSig + '##' + JSON.stringify(snap.game || null);
  }

  function countTotalRevealed(g) {
    var total = 0;
    var dossiers = g.dossiers || {};
    Object.keys(dossiers).forEach(function (pid) {
      var d = dossiers[pid];
      if (!d || !d.traits) return;
      for (var i = 0; i < d.traits.length; i++) {
        if (d.traits[i].revealed) total++;
      }
    });
    return total;
  }

  function handleTransitions(g) {
    var revTotal = countTotalRevealed(g);
    var actLen = (g.actionLog || []).length;

    if (prevPhase !== null) {
      if (g.phase !== prevPhase) {
        if (g.phase === 'reveal') API.sfx.reveal();
        else if (g.phase === 'discuss') API.sfx.day();
        else if (g.phase === 'vote') API.sfx.night();
        else if (g.phase === 'vote_result') {
          if (g.lastVoteResult && g.lastVoteResult.exiledId) API.sfx.buzz();
          else API.sfx.pop();
        } else if (g.phase === 'finished') {
          API.sfx.win();
        }
      } else if (actLen > prevActionLogLen) {
        API.sfx.pop();
      } else if (revTotal > prevRevealedTotal) {
        API.sfx.reveal();
      }
    }

    prevPhase = g.phase;
    prevRevealedTotal = revTotal;
    prevActionLogLen = actLen;
  }

  function renderLobby(snap, g, isHost) {
    var players = snap.players || [];
    var slotsPreview = Math.max(1, Math.floor(players.length / 2));
    var discSec = g.config ? g.config.discussionSeconds : 90;
    var voteSec = g.config ? g.config.voteSeconds : 45;

    var discSeg = DISCUSS_OPTS.map(function (sec) {
      return '<button type="button" class="' + (discSec === sec ? 'active' : '') + '"' + (isHost ? '' : ' disabled') + ' data-bnk-disc="' + sec + '">🗣️ ' + sec + 'с</button>';
    }).join('');
    var voteSeg = VOTE_OPTS.map(function (sec) {
      return '<button type="button" class="' + (voteSec === sec ? 'active' : '') + '"' + (isHost ? '' : ' disabled') + ' data-bnk-vote-sec="' + sec + '">🗳️ ' + sec + 'с</button>';
    }).join('');

    return API.inviteBarHtml() +
      '<section class="p-card p-card-glow bnk-hero">' +
        '<div class="p-row" style="margin-bottom:8px">' +
          '<span class="p-badge" style="border-color:#f59e0b;color:#fde68a">☢️ ПРОТОКОЛ ВЫЖИВАНИЯ</span>' +
          '<span class="p-badge">🚪 Мест в бункере: ' + slotsPreview + ' из ' + Math.max(2, players.length) + '</span>' +
        '</div>' +
        '<h1 class="p-h1">☢️ Бункер: Последнее убежище</h1>' +
        '<p class="p-sub" style="color:#e2e8f0;margin-top:8px">' +
          'Над Землёй нависла глобальная катастрофа, а герметичный бункер вместит лишь половину экипажа. ' +
          'Каждый получит уникальное досье (профессия, здоровье, биология, хобби, багаж, фобия) и тайную ⚡ спецкарту. ' +
          'Вскрывайте карты по одной, убеждайте остальных в своей ценности и голосуйте, кто останется снаружи!' +
        '</p>' +
      '</section>' +
      '<section class="p-card">' +
        '<div class="p-grid-2">' +
          '<div>' +
            '<span class="p-label">🗣️ Обсуждение' + (isHost ? '' : ' (выбирает хост)') + '</span>' +
            '<div class="p-seg">' + discSeg + '</div>' +
          '</div>' +
          '<div>' +
            '<span class="p-label">🗳️ Голосование' + (isHost ? '' : ' (выбирает хост)') + '</span>' +
            '<div class="p-seg">' + voteSeg + '</div>' +
          '</div>' +
        '</div>' +
        '<div class="p-between" style="margin-top:16px;padding-top:14px;border-top:1px solid var(--line)">' +
          '<div style="font-size:13px;color:var(--muted)">Участников у шлюза: <b style="color:#fff">' + players.length + '</b>' +
            (players.length < 2 ? ' · <span style="color:#fde047">нужно минимум 2 игрока (оптимально 4–10)</span>' : ' · шлюз готов к открытию!') +
          '</div>' +
          (isHost
            ? '<button type="button" class="p-btn p-btn-gold p-btn-lg"' + (players.length < 2 ? ' disabled' : '') + ' data-bnk-act="start">☢️ Открыть бункер (Старт)</button>'
            : '<span class="p-badge">⏳ Ждём, пока хост откроет бункер...</span>') +
        '</div>' +
      '</section>';
  }

  function renderCatastropheCard(g, isHost) {
    var cat = g.catastrophe || { title: 'Катастрофа', summary: '', duration: '', bunkerNote: '' };
    var pMeta = PHASE_META[g.phase] || { label: g.phase, hint: '' };

    return '<section class="p-card p-card-glow bnk-cat-card">' +
      '<div class="p-between">' +
        '<div class="p-row">' +
          '<span class="bnk-phase-pill ' + API.esc(g.phase) + '">' + pMeta.label + '</span>' +
          '<span class="p-badge">Раунд ' + g.round + '</span>' +
          '<span class="p-badge" style="border-color:rgba(245,158,11,0.55);color:#fde68a">🚪 Мест в бункере: ' + g.bunkerSlots + '</span>' +
          '<span class="p-badge" style="border-color:rgba(52,211,153,0.5);color:#a7f3d0">❤️ Живых: ' + g.aliveCount + '</span>' +
        '</div>' +
        '<div class="p-row">' +
          timerHtml(g.phaseEndsAtMs) +
          (isHost
            ? '<button type="button" class="p-btn p-btn-primary p-btn-sm" data-bnk-act="next_phase">Следующая фаза →</button>'
            : '') +
        '</div>' +
      '</div>' +
      '<div class="p-between" style="margin-top:8px;align-items:baseline">' +
        '<h2 class="bnk-cat-title">☢️ ' + API.esc(cat.title) + '</h2>' +
        (cat.duration ? '<span class="p-badge" style="background:rgba(239,68,68,0.22);border-color:rgba(248,113,113,0.5)">⏳ ' + API.esc(cat.duration) + '</span>' : '') +
      '</div>' +
      '<p class="p-sub" style="color:#f1f5f9;margin-top:6px">' + API.esc(cat.summary) + '</p>' +
      (cat.bunkerNote
        ? '<div class="bnk-note-box"><b>🏚️ Бункер:</b> ' + API.esc(cat.bunkerNote) + '</div>'
        : '') +
    '</section>';
  }

  function renderPersonalDossier(g, me, pMap) {
    var d = g.viewerDossier;
    if (!d) {
      return '<section class="p-card" style="text-align:center">' +
        '<span class="p-badge">👀 Вы наблюдаете за этой партией</span>' +
        '<p class="p-sub">Вы подключились после старта — вы автоматически попадёте в следующий раунд после рестарта.</p>' +
      '</section>';
    }

    var badges = '';
    if (d.alive) {
      badges += '<span class="p-badge" style="border-color:#34d399;color:#a7f3d0">✅ В игре</span>';
    } else {
      badges += '<span class="p-badge" style="border-color:#fb7185;color:#fecdd3">🚪 Изгнан (раунд ' + (d.exiledRound || '?') + ')</span>';
    }
    if (d.shielded) badges += '<span class="p-badge" style="border-color:#38bdf8;color:#bae6fd">🛡️ Защищён щитом</span>';
    if (d.doubleVote) badges += '<span class="p-badge" style="border-color:#facc15;color:#fef08a">🗳️ ×2 Голос</span>';
    if (g.phase === 'reveal' && d.alive) {
      if (g.canRevealTrait) {
        badges += '<span class="p-badge" style="background:rgba(250,204,21,0.24);border-color:#facc15;color:#fef08a">👁️ Выбери 1 карту для вскрытия!</span>';
      } else {
        badges += '<span class="p-badge" style="border-color:#34d399;color:#bbf7d0">✓ Карта раунда вскрыта</span>';
      }
    }

    var traitsHtml = (d.traits || []).map(function (t) {
      var em = TRAIT_EMOJI[t.key] || '📄';
      var showRevealBtn = g.phase === 'reveal' && g.canRevealTrait && !t.revealed;
      return '<div class="bnk-trait' + (t.revealed ? ' revealed' : '') + '">' +
        '<div class="bnk-trait-col">' +
          '<span class="bnk-trait-key">' + em + ' ' + API.esc(t.label) + ' · ' +
            (t.revealed
              ? '<span style="color:#fde047">Открыто</span>'
              : '<span style="color:#94a3b8">Скрыто</span>') +
          '</span>' +
          '<span class="bnk-trait-val">' + API.esc(t.value || '') + '</span>' +
        '</div>' +
        (showRevealBtn
          ? '<button type="button" class="p-btn p-btn-gold p-btn-sm" data-bnk-reveal="' + API.esc(t.key) + '">👁️ Вскрыть</button>'
          : '<span style="font-size:13px;opacity:0.7">' + (t.revealed ? '👁️' : '🔒') + '</span>') +
      '</div>';
    }).join('');

    var actionHtml = '';
    if (d.actionCard) {
      var ac = d.actionCard;
      var targetSelectHtml = '';
      var hasValidTarget = true;

      if (g.canUseAction && !ac.used && ac.needsTarget) {
        var revealKey = REVEAL_CARD_KEY[ac.id] || null;
        var targets = (g.playerOrder || []).filter(function (pid) {
          if (pid === me.playerId) return false;
          var td = g.dossiers && g.dossiers[pid];
          return td && td.alive;
        });

        var isSelValid = targets.indexOf(selectedActionTarget) !== -1;
        if (!isSelValid) {
          // Prefer a target whose relevant trait is still hidden when using a reveal card
          var preferred = '';
          if (revealKey) {
            for (var ti = 0; ti < targets.length; ti++) {
              var cand = g.dossiers[targets[ti]];
              var tr = cand && cand.traits && cand.traits.find(function (x) { return x.key === revealKey; });
              if (tr && !tr.revealed) { preferred = targets[ti]; break; }
            }
          }
          selectedActionTarget = preferred || targets[0] || '';
        }

        hasValidTarget = targets.length > 0;
        var optsHtml = targets.map(function (pid) {
          var p = pMap[pid];
          var name = p ? (p.avatar + ' ' + p.name) : pid;
          var note = '';
          if (revealKey && g.dossiers[pid]) {
            var tr2 = (g.dossiers[pid].traits || []).find(function (x) { return x.key === revealKey; });
            if (tr2 && tr2.revealed) note = ' (уже вскрыто)';
          }
          return '<option value="' + API.esc(pid) + '"' + (pid === selectedActionTarget ? ' selected' : '') + '>' + API.esc(name + note) + '</option>';
        }).join('');

        targetSelectHtml = hasValidTarget
          ? '<select class="p-input" id="bnkActionTarget" style="max-width:280px;padding:8px 10px;font-size:13px">' + optsHtml + '</select>'
          : '<span style="font-size:12px;color:var(--muted)">Нет доступных целей</span>';
      }

      actionHtml = '<div class="bnk-action-box' + (ac.used ? ' used' : '') + '">' +
        '<div class="p-between">' +
          '<div style="font-weight:800;font-size:13px;color:' + (ac.used ? 'var(--muted)' : '#fde047') + '">⚡ Спецкарта: ' + API.esc(ac.title) + '</div>' +
          '<span class="p-badge">' + (ac.used ? '✓ Использована' : (g.canUseAction ? '⚡ Доступна сейчас' : '🔒 В фазах вскрытия / споров')) + '</span>' +
        '</div>' +
        '<div style="font-size:12px;color:#e2e8f0;line-height:1.4">' + API.esc(ac.desc) + '</div>' +
        (g.canUseAction && !ac.used
          ? '<div class="p-row" style="margin-top:2px">' +
              targetSelectHtml +
              '<button type="button" class="p-btn p-btn-gold p-btn-sm"' + (ac.needsTarget && !hasValidTarget ? ' disabled' : '') + ' data-bnk-use-action="1">⚡ Применить спецкарту!</button>' +
            '</div>'
          : '') +
      '</div>';
    }

    return '<section class="bnk-dossier me bnk-my-card' + (d.alive ? '' : ' exiled') + '">' +
      '<div class="p-between">' +
        '<div class="p-row">' +
          '<span class="pr-av" style="background:' + API.esc(me.color) + '">' + API.esc(me.avatar) + '</span>' +
          '<h3 class="p-h2">📁 Твоё досье · ' + API.esc(me.name) + '</h3>' +
        '</div>' +
        '<div class="p-row">' + badges + '</div>' +
      '</div>' +
      (g.phase === 'reveal' && g.canRevealTrait && g.round === 1
        ? '<div style="font-size:12px;color:#fde68a">💡 Совет: в 1-м раунде обычно вскрывают 💼 Профессию, но ты можешь выбрать любую карту!</div>'
        : '') +
      '<div class="p-grid-2" style="margin-top:4px">' + traitsHtml + '</div>' +
      actionHtml +
    '</section>';
  }

  function renderVotingArena(g, me, pMap) {
    var dMe = g.viewerDossier;
    var aliveOthers = (g.playerOrder || []).filter(function (pid) {
      if (pid === me.playerId) return false;
      var d = g.dossiers && g.dossiers[pid];
      return d && d.alive;
    });

    var bodyHtml = '';
    if (!dMe || !dMe.alive) {
      bodyHtml = '<p class="p-sub" style="margin-top:8px">🚪 Вы наблюдаете за голосованием со стороны — скоро узнаем, кто покинет бункер.</p>';
    } else if (!g.canVote) {
      bodyHtml = '<p class="p-sub" style="margin-top:8px">🛡️ Все остальные выжившие под защитой бронежилетов в этом раунде.</p>';
    } else {
      bodyHtml = '<div class="bnk-vote-grid">' + aliveOthers.map(function (pid) {
        var p = pMap[pid];
        var d = g.dossiers[pid];
        var name = p ? p.name : 'Игрок';
        var av = p ? p.avatar : '👤';
        var col = p ? p.color : '#f59e0b';
        var profTrait = d && d.traits && d.traits.find(function (t) { return t.key === 'profession'; });
        var profHint = profTrait && profTrait.revealed && profTrait.value ? ('💼 ' + profTrait.value) : '💼 Профессия скрыта';
        var isPicked = g.myVote === pid;
        var cls = 'bnk-vote-btn' + (d.shielded ? ' shielded' : '') + (isPicked ? ' picked' : '');

        return '<button type="button" class="' + cls + '"' + (d.shielded ? ' disabled' : ' data-bnk-vote="' + API.esc(pid) + '"') + '>' +
          '<div class="p-between">' +
            '<div class="p-row" style="gap:7px">' +
              '<span class="pr-av" style="background:' + API.esc(col) + '">' + API.esc(av) + '</span>' +
              '<b style="font-size:13px">' + API.esc(name) + '</b>' +
            '</div>' +
            (d.shielded
              ? '<span class="p-badge" style="border-color:#38bdf8;color:#bae6fd">🛡️ Защищён</span>'
              : (isPicked ? '<span class="p-badge" style="border-color:#facc15;color:#fef08a">✓ Твой голос</span>' : '')) +
          '</div>' +
          '<div style="font-size:11px;color:var(--muted);overflow:hidden;text-overflow:ellipsis;white-space:nowrap">' + API.esc(profHint) + '</div>' +
        '</button>';
      }).join('') + '</div>';
    }

    return '<section class="p-card p-card-glow bnk-vote-arena">' +
      '<div class="p-between">' +
        '<div>' +
          '<h3 class="p-h2">🗳️ Голосование: кто останется за дверью?</h3>' +
          '<p class="p-sub">Нажми на кандидата (голос можно поменять, пока не проголосовали все).</p>' +
        '</div>' +
        '<div class="p-row">' +
          (dMe && dMe.doubleVote ? '<span class="p-badge" style="border-color:#facc15;background:rgba(250,204,21,0.22);color:#fef08a">🗳️ ×2 Двойной голос!</span>' : '') +
          '<span class="p-badge">Проголосовало ' + g.votedCount + ' / ' + g.eligibleVotersCount + '</span>' +
        '</div>' +
      '</div>' +
      bodyHtml +
    '</section>';
  }

  function renderVoteResult(g, pMap) {
    var vr = g.lastVoteResult;
    if (!vr) return '';

    var tallyEntries = Object.keys(vr.tally || {}).map(function (pid) {
      return { pid: pid, score: vr.tally[pid] || 0 };
    }).filter(function (x) { return x.score > 0; }).sort(function (a, b) { return b.score - a.score; });

    var tallyHtml = tallyEntries.length
      ? '<div class="bnk-tally-list">' + tallyEntries.map(function (x) {
          var p = pMap[x.pid];
          var label = p ? (p.avatar + ' ' + p.name) : x.pid;
          var isTop = x.pid === vr.exiledId;
          return '<span class="bnk-tally-chip' + (isTop ? ' top' : '') + '">' + API.esc(label) + ': <b>' + plurVotes(x.score) + '</b></span>';
        }).join('') + '</div>'
      : '';

    var votesDetail = (vr.votes || []).length
      ? '<div style="margin-top:10px;font-size:12px;color:var(--muted);line-height:1.5">' +
          vr.votes.map(function (v) {
            var vp = pMap[v.voterId];
            var tp = pMap[v.targetId];
            return API.esc(vp ? vp.name : v.voterId) + ' → <b>' + API.esc(tp ? tp.name : v.targetId) + '</b>' + (v.weight > 1 ? ' <span style="color:#fde047">(×' + v.weight + ')</span>' : '');
          }).join(' · ') +
        '</div>'
      : '';

    var titleHtml = vr.exiledId && vr.exiledName
      ? '<h2 class="p-h1" style="color:#fecdd3">🚪 Изгнан: ' + API.esc(vr.exiledName) + '</h2>' +
        (vr.tieBroken ? '<p class="p-sub" style="color:#fde047">⚖️ Ничья по голосам — судьбу решил жребий!</p>' : '')
      : '<h2 class="p-h1" style="color:#bae6fd">🛡️ Никто не изгнан в этом раунде!</h2>';

    return '<section class="p-card p-card-glow bnk-result-banner' + (vr.exiledId ? '' : ' safe') + '">' +
      titleHtml +
      (vr.willFinish
        ? '<p class="p-sub" style="color:#a7f3d0;font-weight:700">🏁 Места в бункере заполнены — подводим итог выживания колонии!</p>'
        : '') +
      tallyHtml +
      votesDetail +
    '</section>';
  }

  function renderDossierCard(pid, d, pMap, meId, phase, isFinished) {
    var p = pMap[pid];
    var name = p ? p.name : 'Игрок';
    var av = p ? p.avatar : '👤';
    var col = p ? p.color : '#64748b';
    var isMe = pid === meId;

    var cls = 'bnk-dossier';
    if (isFinished && d.alive) cls += ' survivor-win';
    else if (isMe) cls += ' me';
    if (!d.alive) cls += ' exiled';

    var statusBadges = '';
    if (d.alive) {
      statusBadges += '<span class="p-badge" style="border-color:rgba(52,211,153,0.5);color:#a7f3d0">' + (isFinished ? '✅ Выжил' : '❤️ Жив') + '</span>';
    } else {
      statusBadges += '<span class="p-badge" style="border-color:rgba(251,113,133,0.5);color:#fecdd3">🚪 Изгнан · Р' + (d.exiledRound || '?') + '</span>';
    }
    if (!isFinished && d.shielded) {
      statusBadges += '<span class="p-badge" style="border-color:#38bdf8;color:#bae6fd">🛡️ Щит</span>';
    }
    if (!isFinished && d.doubleVote) {
      statusBadges += '<span class="p-badge" style="border-color:#facc15;color:#fef08a">🗳️ ×2</span>';
    }
    if (phase === 'reveal' && d.alive) {
      statusBadges += d.revealedThisRound
        ? '<span class="p-badge" style="border-color:#34d399;color:#bbf7d0">👁️ Вскрыл</span>'
        : '<span class="p-badge">⏳ Выбирает</span>';
    } else if (phase === 'vote' && d.alive && d.hasVoted) {
      statusBadges += '<span class="p-badge" style="border-color:#facc15;color:#fef08a">✓ Голос</span>';
    }

    var traitsHtml = (d.traits || []).map(function (t) {
      var em = TRAIT_EMOJI[t.key] || '📄';
      var showVal = isFinished || t.revealed;
      return '<div class="bnk-trait ' + (showVal ? 'revealed' : 'locked') + '">' +
        '<div class="bnk-trait-col">' +
          '<span class="bnk-trait-key">' + em + ' ' + API.esc(t.label) + '</span>' +
          '<span class="' + (showVal ? 'bnk-trait-val' : '') + '">' +
            (showVal ? API.esc(t.value || '') : '🔒 Скрыто') +
          '</span>' +
        '</div>' +
      '</div>';
    }).join('');

    var actionFooter = '';
    if (isFinished && d.actionCard) {
      actionFooter = '<div style="font-size:11px;color:#fde68a;padding-top:4px;border-top:1px solid var(--line)">⚡ ' +
        API.esc(d.actionCard.title) + (d.actionCard.used ? ' (сыграна)' : ' (не сыграна)') + '</div>';
    } else if (!isFinished && d.actionCard && d.actionCard.used) {
      actionFooter = '<div style="font-size:11px;color:var(--muted);padding-top:4px;border-top:1px solid var(--line)">⚡ Сыграна: ' + API.esc(d.actionCard.title) + '</div>';
    } else if (!isFinished && d.alive && d.hasUnusedActionCard) {
      actionFooter = '<div style="font-size:11px;color:#fde68a;opacity:0.85;padding-top:4px;border-top:1px solid var(--line)">⚡ Спецкарта на руках</div>';
    }

    return '<article class="' + cls + '">' +
      '<div class="p-between" style="gap:6px">' +
        '<div class="p-row" style="gap:7px;min-width:0">' +
          '<span class="pr-av" style="background:' + API.esc(col) + '">' + API.esc(av) + '</span>' +
          '<b style="font-size:13px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">' + API.esc(name) + (isMe ? ' (ты)' : '') + '</b>' +
        '</div>' +
      '</div>' +
      '<div class="p-row" style="gap:5px">' + statusBadges + '</div>' +
      traitsHtml +
      actionFooter +
    '</article>';
  }

  function renderActionLog(g) {
    var log = g.actionLog || [];
    if (!log.length) return '';
    return '<section class="p-card" style="padding:14px">' +
      '<span class="p-label" style="margin:0">⚡ Журнал спецкарт (' + log.length + ')</span>' +
      '<div class="bnk-log-list">' + log.slice().reverse().map(function (ev) {
        return '<div class="bnk-log-item">' +
          '<span class="p-badge" style="flex-shrink:0">Р' + ev.round + '</span>' +
          '<span>' + API.esc(ev.summary) + '</span>' +
        '</div>';
      }).join('') + '</div>' +
    '</section>';
  }

  function renderActive(snap, g, me, isHost) {
    var pMap = playerMap(snap.players);
    var order = g.playerOrder || [];
    var aliveIds = order.filter(function (pid) { return g.dossiers && g.dossiers[pid] && g.dossiers[pid].alive; });
    var exiledIds = order.filter(function (pid) { return g.dossiers && g.dossiers[pid] && !g.dossiers[pid].alive; });
    var sortedIds = aliveIds.concat(exiledIds);

    var gridCards = sortedIds.map(function (pid) {
      return renderDossierCard(pid, g.dossiers[pid], pMap, me.playerId, g.phase, false);
    }).join('');

    var phaseSection = '';
    if (g.phase === 'vote') phaseSection = renderVotingArena(g, me, pMap);
    else if (g.phase === 'vote_result') phaseSection = renderVoteResult(g, pMap);

    var hostBar = isHost
      ? '<div class="p-between" style="opacity:0.85">' +
          '<span style="font-size:12px;color:var(--muted)">Управление хоста</span>' +
          '<div class="p-row">' +
            '<button type="button" class="p-btn p-btn-ghost p-btn-sm" data-bnk-act="rematch">🔄 Новый апокалипсис</button>' +
            '<button type="button" class="p-btn p-btn-ghost p-btn-sm" data-bnk-act="to_lobby">🏠 В лобби</button>' +
          '</div>' +
        '</div>'
      : '';

    return renderCatastropheCard(g, isHost) +
      phaseSection +
      renderPersonalDossier(g, me, pMap) +
      '<section class="p-card">' +
        '<div class="p-between" style="margin-bottom:10px">' +
          '<h3 class="p-h2">👥 Все участники бункера</h3>' +
          '<span class="p-badge">Живых: ' + aliveIds.length + ' · Изгнано: ' + exiledIds.length + '</span>' +
        '</div>' +
        '<div class="p-grid-auto">' + gridCards + '</div>' +
      '</section>' +
      renderActionLog(g) +
      hostBar;
  }

  function renderFinished(snap, g, me, isHost) {
    var pMap = playerMap(snap.players);
    var v = g.verdict || { survivalScore: 50, verdictTitle: 'Бункер запечатан', verdictSummary: '', highlights: [], survivors: [], exiled: [] };
    var score = v.survivalScore || 0;
    var tier = score >= 65 ? 'good' : (score >= 45 ? 'mid' : 'bad');
    var barCol = tier === 'good' ? 'linear-gradient(90deg,#34d399,#10b981)' : (tier === 'mid' ? 'linear-gradient(90deg,#fde047,#f59e0b)' : 'linear-gradient(90deg,#fb7185,#e11d48)');
    var cat = g.catastrophe;

    var highlightsHtml = (v.highlights || []).length
      ? '<div class="bnk-highlights">' + v.highlights.map(function (h) {
          return '<span class="p-badge" style="background:rgba(0,0,0,0.34);font-family:var(--body);font-size:12px">' + API.esc(h) + '</span>';
        }).join('') + '</div>'
      : '';

    var survCards = (v.survivors || []).map(function (pid) {
      var d = g.dossiers && g.dossiers[pid];
      return d ? renderDossierCard(pid, d, pMap, me.playerId, 'finished', true) : '';
    }).join('');

    var exiledCards = (v.exiled || []).map(function (pid) {
      var d = g.dossiers && g.dossiers[pid];
      return d ? renderDossierCard(pid, d, pMap, me.playerId, 'finished', true) : '';
    }).join('');

    return '<section class="p-card p-card-glow bnk-verdict-card ' + tier + '">' +
        '<span class="p-label" style="color:#e2e8f0">☢️ ШАНС ВЫЖИВАНИЯ КОЛОНИИ</span>' +
        '<div class="bnk-score-num">' + score + '%</div>' +
        '<div class="bnk-score-bar"><div class="bnk-score-fill" style="width:' + Math.max(4, Math.min(100, score)) + '%;background:' + barCol + '"></div></div>' +
        '<h1 class="p-h1" style="margin-top:14px">' + API.esc(v.verdictTitle) + '</h1>' +
        '<p class="p-sub" style="color:#f1f5f9;max-width:620px;margin:8px auto 0">' + API.esc(v.verdictSummary) + '</p>' +
        (cat ? '<div style="margin-top:10px"><span class="p-badge">☢️ ' + API.esc(cat.title) + ' · ' + API.esc(cat.duration) + '</span></div>' : '') +
        highlightsHtml +
        '<div class="p-row" style="justify-content:center;margin-top:18px">' +
          (isHost
            ? '<button type="button" class="p-btn p-btn-gold p-btn-lg" data-bnk-act="rematch">🔄 Новый апокалипсис</button>' +
              '<button type="button" class="p-btn p-btn-ghost p-btn-lg" data-bnk-act="to_lobby">🏠 В лобби</button>'
            : '<span class="p-badge">⏳ Ждём решения хоста...</span>') +
        '</div>' +
      '</section>' +
      '<section class="p-card">' +
        '<div class="p-between" style="margin-bottom:10px">' +
          '<h3 class="p-h2" style="color:#6ee7b7">✅ Выжившие в бункере (' + (v.survivors || []).length + ')</h3>' +
          '<span class="p-badge">Все карты вскрыты</span>' +
        '</div>' +
        '<div class="p-grid-auto">' + survCards + '</div>' +
      '</section>' +
      ((v.exiled || []).length
        ? '<section class="p-card">' +
            '<div class="p-between" style="margin-bottom:10px">' +
              '<h3 class="p-h2" style="color:#fda4af">🚪 Остались за дверью (' + v.exiled.length + ')</h3>' +
            '</div>' +
            '<div class="p-grid-auto">' + exiledCards + '</div>' +
          '</section>'
        : '') +
      renderActionLog(g);
  }

  function bindHandlers(root, snap) {
    var g = snap.game;

    root.querySelectorAll('[data-bnk-disc]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        API.sfx.click();
        API.act('config', { discussionSeconds: Number(btn.getAttribute('data-bnk-disc')) }).catch(function () {});
      });
    });

    root.querySelectorAll('[data-bnk-vote-sec]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        API.sfx.click();
        API.act('config', { voteSeconds: Number(btn.getAttribute('data-bnk-vote-sec')) }).catch(function () {});
      });
    });

    root.querySelectorAll('[data-bnk-act]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        API.sfx.click();
        var actName = btn.getAttribute('data-bnk-act');
        if (actName) API.act(actName, {}).catch(function () {});
      });
    });

    root.querySelectorAll('[data-bnk-reveal]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var key = btn.getAttribute('data-bnk-reveal');
        if (!key) return;
        btn.disabled = true;
        API.sfx.click();
        API.act('reveal_trait', { key: key }).catch(function () {
          btn.disabled = false;
        });
      });
    });

    var targetSel = root.querySelector('#bnkActionTarget');
    if (targetSel) {
      targetSel.addEventListener('change', function () {
        selectedActionTarget = targetSel.value;
      });
    }

    root.querySelectorAll('[data-bnk-use-action]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var ac = g && g.viewerDossier && g.viewerDossier.actionCard;
        if (!ac || ac.used) return;
        var payload = {};
        if (ac.needsTarget) {
          var sel = root.querySelector('#bnkActionTarget');
          var tid = sel ? sel.value : selectedActionTarget;
          if (!tid) {
            API.sfx.buzz();
            API.toast('Выбери цель для спецкарты!');
            return;
          }
          payload.targetId = tid;
        }
        btn.disabled = true;
        API.sfx.click();
        API.act('use_action', payload).catch(function () {
          btn.disabled = false;
        });
      });
    });

    root.querySelectorAll('[data-bnk-vote]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var tid = btn.getAttribute('data-bnk-vote');
        if (!tid) return;
        API.sfx.click();
        API.act('vote', { targetId: tid }).catch(function () {});
      });
    });
  }

  function render(root, snap) {
    if (!snap || !snap.game) return;
    ensureStyle();
    var sig = computeSig(snap);
    if (sig === lastSig) {
      root.querySelectorAll('[data-copy-invite]').forEach(function (b) {
        var clone = b.cloneNode(true);
        if (b.parentNode) b.parentNode.replaceChild(clone, b);
      });
      return;
    }
    lastSig = sig;

    var g = snap.game;
    var me = API.me();
    var isHost = snap.hostId === me.playerId;

    handleTransitions(g);

    if (g.phase === 'lobby') {
      root.innerHTML = renderLobby(snap, g, isHost);
    } else if (g.phase === 'finished') {
      root.innerHTML = renderFinished(snap, g, me, isHost);
    } else {
      root.innerHTML = renderActive(snap, g, me, isHost);
    }

    bindHandlers(root, snap);
  }

  function onTick(root, snap) {
    if (!snap || !snap.game) return;
    var g = snap.game;
    if (g.phaseEndsAtMs && (g.phase === 'discuss' || g.phase === 'vote' || g.phase === 'vote_result')) {
      var sec = API.timeLeftSec(g.phaseEndsAtMs);
      if (sec <= 5 && sec > 0 && sec !== lastTickSec) {
        lastTickSec = sec;
        API.sfx.tick();
      } else if (sec > 5) {
        lastTickSec = -1;
      }
    }
  }

  API.registerRenderer('bunker', { render: render, onTick: onTick });
})();
`;
