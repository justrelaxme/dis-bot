/**
 * Клиентские модули рендеринга для мультиплеерных игр «Кодовые имена» (Codenames) и «Бункер» (Bunker).
 * Подключаются через `renderPartyRoomPage` поверх единой оболочки `window.PARTY_API` (ES2020-safe, 0 зависимостей).
 */

export const CODENAMES_CLIENT_SCRIPT = String.raw`(function () {
  var API = window.PARTY_API;
  if (!API) return;

  function ensureStyle() {
    API.injectStyle('cnClientStyle', [
      '.cn-lobby-head{display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap;padding:2px 0 12px;border-bottom:1.5px dashed rgba(94,67,36,0.34);}',
      '.cn-brief-line{margin:0;flex:1;min-width:240px;font-size:13px;font-weight:600;color:#4a3721;line-height:1.4;}',
      '.cn-team-box{position:relative;padding:16px 15px 14px;border-radius:6px;border:1.5px solid #a88758;background:linear-gradient(180deg,#fdf8ea 0%,#f2e5c5 100%);color:#1f160e;display:flex;flex-direction:column;gap:10px;box-shadow:0 6px 16px rgba(56,36,14,0.14),inset 0 1px 0 rgba(255,252,242,0.9);}',
      '.cn-team-box.red{border-color:#b91c1c;border-top:5px solid #991b1b;background:linear-gradient(180deg,#fdf5f0 0%,#f5e2cf 100%);}',
      '.cn-team-box.blue{border-color:#1d4ed8;border-top:5px solid #1e3a8a;background:linear-gradient(180deg,#f3f6fb 0%,#e6e2cf 100%);}',
      '.cn-clip{position:absolute;top:-12px;right:10px;width:16px;height:28px;border:2.5px solid #78716c;border-radius:999px;background:transparent;box-shadow:inset 0 0 0 1px rgba(255,255,255,0.5),0 2px 4px rgba(0,0,0,0.22);pointer-events:none;transform:rotate(8deg);}',
      '.cn-clip::after{content:"";position:absolute;inset:4px 2.5px 6px;border:2px solid #57534e;border-radius:999px;}',
      '.cn-team-head{display:flex;align-items:center;justify-content:space-between;gap:8px;padding-bottom:8px;border-bottom:1px dashed rgba(94,67,36,0.3);}',
      '.cn-team-head .p-badge,.cn-team-count{margin-right:34px;flex-shrink:0;}',
      '.cn-div-title{margin:0;font-family:var(--display);font-size:15px;font-weight:800;letter-spacing:0.04em;text-transform:uppercase;}',
      '.cn-team-box.red .cn-div-title{color:#881313;}',
      '.cn-team-box.blue .cn-div-title{color:#172e73;}',
      '.cn-team-list{display:flex;flex-direction:column;gap:6px;min-height:64px;}',
      '.cn-member-row{display:flex;align-items:center;gap:8px;padding:7px 10px;border-radius:5px;background:rgba(255,252,244,0.88);border:1px solid rgba(120,86,44,0.32);font-size:13px;font-weight:700;color:#1f160e;}',
      '.cn-member-row.cap{border-color:#b45309;background:#fef3c7;}',
      '.cn-role-tag{font-family:var(--mono);font-size:10px;font-weight:800;padding:2px 7px;border-radius:3px;text-transform:uppercase;}',
      '.cn-role-tag.cap{background:#92400e;color:#fef3c7;border:1px solid #78350f;}',
      '.cn-role-tag.op{background:rgba(94,67,36,0.14);color:#3f2d18;border:1px solid rgba(94,67,36,0.34);}',
      '.cn-auto-cap-note{font-size:11px;font-weight:700;color:#92400e;background:rgba(180,83,9,0.1);border:1px dashed rgba(180,83,9,0.45);border-radius:4px;padding:5px 8px;}',
      '.cn-lobby-cta{display:flex;flex-direction:column;align-items:center;gap:10px;margin-top:16px;padding-top:14px;border-top:1.5px dashed rgba(94,67,36,0.32);}',
      '.cn-start-btn{min-width:min(310px,100%);letter-spacing:0.06em;text-transform:uppercase;font-family:var(--mono);}',
      '.cn-start-dot{width:10px;height:10px;border-radius:50%;background:#fff;box-shadow:0 0 0 2px rgba(255,255,255,0.35);display:inline-block;flex-shrink:0;}',
      'body[data-game="codenames"] .cn-start-btn:disabled,.cn-start-btn:disabled{background:#9f2d38;color:#fff5f5;border-color:#7f1d1d;box-shadow:0 3px 0 #5c1010;opacity:0.78;cursor:not-allowed;}',
      '.cn-lobby-status{font-size:12.5px;color:#5b462c;font-weight:600;}',
      '.cn-lobby-status b{color:#1f160e;}',
      '.cn-lobby-warn{color:#991b1b;font-weight:800;}',
      '.cn-rules-wrap{margin-top:12px;}',
      '.cn-rules-wrap .p-rules-drawer{background:rgba(255,250,236,0.72);border-color:#a88758;border-radius:6px;}',
      '.cn-rules-wrap .p-rules-drawer > summary{color:#3f2d18;}',
      '.cn-rules-wrap .p-rules-drawer > summary::after{color:#991b1b;}',
      '.cn-score-banner{display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap;}',
      '.cn-score-banner.turn-red{border-color:#b91c1c !important;box-shadow:0 12px 30px rgba(0,0,0,0.42),0 0 0 2px rgba(185,28,28,0.28);}',
      '.cn-score-banner.turn-blue{border-color:#1d4ed8 !important;box-shadow:0 12px 30px rgba(0,0,0,0.42),0 0 0 2px rgba(29,78,216,0.28);}',
      '.cn-scores{display:flex;align-items:center;gap:10px;flex-wrap:wrap;}',
      '.cn-score-pill{display:inline-flex;align-items:center;gap:8px;padding:8px 14px;border-radius:6px;font-family:var(--display);font-weight:800;font-size:16px;border:2px solid transparent;transition:transform 0.16s,box-shadow 0.16s;}',
      '.cn-score-pill.red{background:#991b1b;border-color:#7f1d1d;color:#fff5f5;}',
      '.cn-score-pill.blue{background:#1e3a8a;border-color:#172554;color:#eff6ff;}',
      '.cn-score-pill.active{transform:scale(1.05);}',
      '.cn-score-pill.red.active{box-shadow:0 0 0 3px rgba(185,28,28,0.34),0 6px 14px rgba(153,27,27,0.35);}',
      '.cn-score-pill.blue.active{box-shadow:0 0 0 3px rgba(29,78,216,0.34),0 6px 14px rgba(30,58,138,0.35);}',
      '.cn-score-pill small{font-family:var(--mono);font-size:11px;font-weight:700;opacity:0.82;}',
      '.cn-turn-badge{display:inline-flex;align-items:center;gap:6px;padding:4px 11px;border-radius:4px;font-family:var(--mono);font-size:11px;font-weight:800;letter-spacing:0.06em;text-transform:uppercase;}',
      '.cn-turn-badge.red{background:#991b1b;color:#fef2f2;border:1.5px solid #7f1d1d;}',
      '.cn-turn-badge.blue{background:#1e3a8a;color:#eff6ff;border:1.5px solid #172554;}',
      '.cn-role-chip{display:inline-flex;align-items:center;gap:5px;padding:3px 9px;border-radius:4px;font-family:var(--mono);font-size:11px;font-weight:800;border:1.5px solid rgba(94,67,36,0.4);background:rgba(255,250,238,0.75);color:#1f160e;}',
      '.cn-role-chip.red{border-color:#b91c1c;color:#881313;background:rgba(185,28,28,0.08);}',
      '.cn-role-chip.blue{border-color:#1d4ed8;color:#172e73;background:rgba(29,78,216,0.08);}',
      '.cn-keycard-wrap{display:inline-flex;align-items:center;gap:9px;padding:6px 9px;border-radius:6px;background:#231913;border:2px solid #8a6c43;box-shadow:0 4px 12px rgba(0,0,0,0.3),inset 0 1px 0 rgba(255,235,195,0.18);}',
      '.cn-keycard-wrap.first-red{border-color:#dc2626;}',
      '.cn-keycard-wrap.first-blue{border-color:#2563eb;}',
      '.cn-keycard-meta{display:flex;flex-direction:column;gap:2px;font-family:var(--mono);font-size:9.5px;font-weight:800;letter-spacing:0.08em;color:#f3e6c8;text-transform:uppercase;}',
      '.cn-keycard-meta small{font-size:8.5px;color:#c9b48a;font-weight:700;}',
      '.cn-keycard{display:grid;grid-template-columns:repeat(5,10px);grid-template-rows:repeat(5,10px);gap:2px;padding:3px;border-radius:4px;background:#120d0a;border:1px solid rgba(243,230,200,0.22);}',
      '.cn-kc-cell{width:10px;height:10px;border-radius:2px;display:block;position:relative;}',
      '.cn-kc-cell.red{background:#dc2626;}',
      '.cn-kc-cell.blue{background:#2563eb;}',
      '.cn-kc-cell.neutral{background:#d4bf95;}',
      '.cn-kc-cell.assassin{background:#18181b;box-shadow:inset 0 0 0 1.5px #ef4444;}',
      '.cn-kc-cell.done{opacity:0.24;transform:scale(0.8);}',
      '.cn-clue-pill{padding:12px 16px;border-radius:6px;display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap;border:2px solid transparent;color:#ffffff;box-shadow:0 8px 20px rgba(0,0,0,0.26);}',
      '.cn-clue-pill.red{background:linear-gradient(135deg,#991b1b,#7f1d1d);border-color:#fca5a5;}',
      '.cn-clue-pill.blue{background:linear-gradient(135deg,#1e3a8a,#172554);border-color:#93c5fd;}',
      '.cn-clue-main{font-family:var(--display);font-size:clamp(15px,2.2vw,20px);font-weight:800;letter-spacing:0.03em;color:#fff;}',
      '.cn-clue-sub-badge{display:inline-flex;align-items:center;gap:5px;padding:4px 10px;border-radius:4px;background:rgba(0,0,0,0.34);border:1px solid rgba(255,255,255,0.28);font-family:var(--mono);font-size:11px;font-weight:800;color:#fef3c7;}',
      '.cn-clue-form{display:flex;flex-direction:column;gap:10px;}',
      '.cn-clue-title{font-family:var(--mono);font-size:11px;font-weight:800;letter-spacing:0.08em;text-transform:uppercase;color:#7c2d12;}',
      '.cn-clue-row{display:flex;gap:10px;flex-wrap:wrap;align-items:center;}',
      '.cn-clue-row input{flex:1;min-width:190px;text-transform:uppercase;letter-spacing:0.06em;font-weight:800;}',
      '.cn-num-grid{display:flex;gap:5px;flex-wrap:wrap;align-items:center;}',
      '.cn-num-btn{width:34px;height:34px;border-radius:5px;border:1.5px solid #a88d5b;background:#fbf4e2;color:#1f160e;font-family:var(--mono);font-size:13px;font-weight:800;cursor:pointer;box-shadow:0 2px 0 #a38552;transition:transform 0.1s,background 0.14s,border-color 0.14s;}',
      '.cn-num-btn:hover{border-color:#991b1b;transform:translateY(-1px);}',
      '.cn-num-btn.active{background:#991b1b;color:#fef3c7;border-color:#7f1d1d;box-shadow:0 2px 0 #450a0a;}',
      '.cn-confirm-bar{display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap;padding:11px 14px;border-radius:6px;background:linear-gradient(180deg,#fef3c7,#f5e1a8);border:2px solid #b45309;color:#1f160e;box-shadow:0 6px 16px rgba(0,0,0,0.22);}',
      '.cn-confirm-bar.idle{background:linear-gradient(180deg,#f5e9cc,#e9d7b0);border:1.5px dashed #a88758;color:#4a3721;}',
      '.cn-confirm-word{color:#991b1b;font-family:var(--mono);font-weight:800;text-decoration:underline;text-decoration-style:dashed;text-underline-offset:3px;}',
      '.cn-board{perspective:1100px;}',
      '.cn-card{position:relative;min-height:86px;padding:19px 7px 10px;border-radius:6px;border:2px solid #b09362;background:linear-gradient(180deg,#fcf7ea 0%,#efe2c4 100%);color:#1f160e;font-family:var(--mono);box-shadow:0 3px 0 #a38552,0 6px 12px rgba(0,0,0,0.18),inset 0 0 0 3px rgba(176,147,98,0.22);transform-style:preserve-3d;overflow:hidden;}',
      '.cn-card-code{position:absolute;top:4px;left:6px;font-family:var(--mono);font-size:8.5px;font-weight:800;letter-spacing:0.08em;opacity:0.62;pointer-events:none;}',
      '.cn-card.revealed .cn-card-code{opacity:0.78;}',
      '.cn-card-word{position:relative;z-index:2;font-weight:800;font-size:clamp(10px,1.25vw,13px);letter-spacing:0.04em;text-transform:uppercase;word-break:break-word;line-height:1.2;}',
      '.cn-card.cn-selected{border-color:#b45309 !important;box-shadow:0 0 0 3px rgba(217,119,6,0.45),0 6px 18px rgba(146,64,14,0.32) !important;transform:translateY(-3px);}',
      '.cn-card.cn-readonly{cursor:default;}',
      '.cn-card.cn-readonly:hover{transform:none !important;}',
      '.cn-card.key-red::before,.cn-card.key-blue::before,.cn-card.key-neutral::before,.cn-card.key-assassin::before{content:"";position:absolute;top:0;left:0;right:0;height:4px;pointer-events:none;}',
      '.cn-card.key-red::before{background:#dc2626;}',
      '.cn-card.key-blue::before{background:#2563eb;}',
      '.cn-card.key-neutral::before{background:#a68b5b;}',
      '.cn-card.key-assassin::before{background:#ef4444;}',
      '.cn-card.cn-unrevealed-end{border-style:dashed;opacity:0.84;}',
      '.cn-card-corner{position:absolute;top:4px;right:6px;font-size:11px;line-height:1;opacity:0.95;z-index:2;}',
      '.cn-key-dot{display:inline-block;width:9px;height:9px;border-radius:50%;border:1.5px solid rgba(31,22,14,0.45);}',
      '.cn-key-dot.red{background:#dc2626;}',
      '.cn-key-dot.blue{background:#2563eb;}',
      '.cn-key-dot.neutral{background:#c2ad83;}',
      '.cn-agent-wm{position:absolute;right:-4px;bottom:-6px;width:44px;height:44px;opacity:0.2;pointer-events:none;z-index:1;}',
      '.cn-agent-tag{position:relative;z-index:2;margin-top:3px;font-family:var(--mono);font-size:8.5px;font-weight:800;letter-spacing:0.12em;text-transform:uppercase;padding:1px 5px;border-radius:3px;background:rgba(0,0,0,0.22);}',
      '.cn-card.revealed.col-neutral .cn-agent-tag{background:rgba(43,33,20,0.14);color:#2b2114;}',
      '.cn-card.revealed.col-assassin{box-shadow:0 3px 0 #09090b,0 6px 14px rgba(0,0,0,0.45),inset 0 0 18px rgba(239,68,68,0.28);}',
      '.cn-card.cn-just-revealed{animation:cnFlipSlam 0.48s cubic-bezier(0.22,1,0.36,1) both;}',
      '@keyframes cnFlipSlam{0%{transform:perspective(700px) rotateY(-88deg) scale(1.08);filter:brightness(1.35);}62%{transform:perspective(700px) rotateY(10deg) scale(1.03);filter:brightness(1.08);}100%{transform:perspective(700px) rotateY(0deg) scale(1);filter:brightness(1);}}',
      '.cn-card-by{position:relative;z-index:2;margin-top:3px;font-size:9px;font-weight:700;opacity:0.9;max-width:100%;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;padding:1px 6px;border-radius:999px;background:rgba(0,0,0,0.28);color:#fff;}',
      '.cn-card.revealed.col-neutral .cn-card-by{background:rgba(43,33,20,0.16);color:#2b2114;}',
      '.cn-log-list{display:flex;flex-wrap:wrap;gap:6px;margin-top:8px;}',
      '.cn-log-chip{display:inline-flex;align-items:center;gap:6px;padding:5px 10px;border-radius:4px;font-size:12px;font-weight:700;border:1.5px solid transparent;}',
      '.cn-log-chip.red{background:#991b1b;border-color:#7f1d1d;color:#fff5f5;}',
      '.cn-log-chip.blue{background:#1e3a8a;border-color:#172554;color:#eff6ff;}',
      '.cn-win-banner{text-align:center;padding:24px 18px;border-radius:8px;border:2px solid transparent;color:#ffffff;box-shadow:0 16px 38px rgba(0,0,0,0.45);}',
      '.cn-win-banner.red{background:radial-gradient(85% 95% at 50% 0%,#b91c1c,#5c0e14);border-color:#fca5a5;}',
      '.cn-win-banner.blue{background:radial-gradient(85% 95% at 50% 0%,#1d4ed8,#0f2259);border-color:#93c5fd;}',
      '.cn-win-banner .p-badge{background:rgba(0,0,0,0.3);border-color:rgba(255,255,255,0.32);color:#fef3c7;}',
      '.cn-win-banner .p-btn-ghost{background:rgba(255,255,255,0.14);border-color:rgba(255,255,255,0.42);color:#ffffff;}',
      '.cn-host-bar{display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap;padding:8px 12px;border-radius:6px;background:rgba(243,230,200,0.12);border:1px dashed rgba(212,164,89,0.4);color:#f3e6c8;}',
      '.cn-host-bar .p-btn-ghost{background:rgba(34,20,11,0.82);border-color:rgba(212,164,89,0.5);color:#f4e6c8;}',
      '@media (max-width:640px){.cn-card{min-height:68px;padding:15px 4px 7px;}.cn-card-code{font-size:7.5px;top:3px;left:4px;}.cn-card-corner{top:3px;right:4px;font-size:10px;}.cn-card-by,.cn-agent-tag{display:none;}.cn-keycard{grid-template-columns:repeat(5,8px);grid-template-rows:repeat(5,8px);}.cn-kc-cell{width:8px;height:8px;}}'
    ].join(''));
  }

  var lastSig = null;
  var selectedCardIdx = null;
  var draftClueWord = '';
  var draftClueCount = 2;
  var prevPhase = null;
  var prevTurnNumber = -1;
  var prevRevealedCount = 0;
  var prevRevealedSet = {};
  var justRevealedSet = {};
  var rulesDrawerOpen = false;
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

  var SPY_SVG = '<svg class="cn-agent-wm" viewBox="0 0 48 48" fill="currentColor" aria-hidden="true">' +
    '<path d="M12 20h24l-3-9c-1-3-3-4-9-4s-8 1-9 4l-3 9zm-5 3h34a2 2 0 0 1 0 4H7a2 2 0 0 1 0-4zm9 6h16c4 0 8 4 9 11H7c1-7 5-11 9-11z"/>' +
  '</svg>';
  var SKULL_SVG = '<svg class="cn-agent-wm" viewBox="0 0 48 48" fill="currentColor" aria-hidden="true">' +
    '<path d="M24 6C14 6 8 13 8 22c0 5 2 9 6 12v6h20v-6c4-3 6-7 6-12 0-9-6-16-16-16zm-6 20a4 4 0 1 1 0-8 4 4 0 0 1 0 8zm12 0a4 4 0 1 1 0-8 4 4 0 0 1 0 8zm-8 11v-4h4v4h-4z"/>' +
  '</svg>';

  function playerMap(players) {
    var map = {};
    (players || []).forEach(function (p) { map[p.playerId] = p; });
    return map;
  }

  function packLabel(id) {
    for (var i = 0; i < PACK_OPTS.length; i++) {
      if (PACK_OPTS[i].id === id) return PACK_OPTS[i].label;
    }
    return '🎲 Микс';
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
    var nextRevealedSet = {};
    justRevealedSet = {};

    for (var i = 0; i < cards.length; i++) {
      if (cards[i].revealed) {
        revealedCount++;
        nextRevealedSet[cards[i].index] = true;
        if (prevPhase !== null && prevPhase !== 'lobby' && !prevRevealedSet[cards[i].index]) {
          justRevealedSet[cards[i].index] = true;
        }
      }
    }

    if (prevPhase !== null) {
      if (g.phase === 'finished' && prevPhase !== 'finished') {
        if (g.winReason === 'assassin') API.sfx.buzz();
        else API.sfx.fanfare();
      } else if (revealedCount > prevRevealedCount) {
        API.sfx.stampSlam();
      } else if (g.phase === 'guess' && prevPhase === 'clue') {
        API.sfx.day();
      } else if (g.phase === 'clue' && prevPhase === 'lobby') {
        API.sfx.cardFlip();
      } else if (g.turnNumber !== prevTurnNumber && g.phase === 'clue') {
        API.sfx.pop();
      }
    }

    if (g.phase === 'lobby') {
      prevRevealedSet = {};
      justRevealedSet = {};
    } else {
      prevRevealedSet = nextRevealedSet;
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
          var col = p ? p.color : '#1e3a8a';
          var isMe = m.playerId === meId;
          var isCap = m.role === 'spymaster';
          return '<div class="cn-member-row' + (isCap ? ' cap' : '') + '">' +
            '<span class="pr-av" style="background:' + API.esc(col) + '">' + API.esc(av) + '</span>' +
            '<span style="flex:1;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">' + API.esc(name) + (isMe ? ' (ты)' : '') + '</span>' +
            '<span class="cn-role-tag ' + (isCap ? 'cap' : 'op') + '">' + (isCap ? '👑 Капитан' : '🕵️ Агент') + '</span>' +
          '</div>';
        }).join('')
      : '<div style="font-size:12px;color:#6e5230;padding:14px 8px;text-align:center">Отдел пуст — займи роль ниже</div>';

    var capActive = myTeam === teamId && myRole === 'spymaster';
    var opActive = myTeam === teamId && myRole === 'operative';
    var teamBtnCls = teamId === 'red' ? 'p-btn-red' : 'p-btn-blue';

    return '<div class="cn-team-box ' + teamId + '">' +
      '<span class="cn-clip" aria-hidden="true"></span>' +
      '<div class="cn-team-head">' +
        '<h3 class="cn-div-title">' + emoji + ' ' + title + '</h3>' +
        '<span class="p-badge cn-team-count">' + members.length + ' чел.</span>' +
      '</div>' +
      '<div class="cn-team-list">' + rowsHtml + '</div>' +
      (!capMembers.length && ordered.length
        ? '<div class="cn-auto-cap-note">💡 Капитан назначится автоматически при старте</div>'
        : '') +
      '<div class="p-row" style="margin-top:auto">' +
        '<button type="button" class="p-btn p-btn-sm ' + (capActive ? 'p-btn-gold' : 'p-btn-ghost') + '" style="flex:1" data-cn-role="' + teamId + ':spymaster">' +
          (capActive ? '✓ 👑 Ты Капитан' : '👑 Капитан') +
        '</button>' +
        '<button type="button" class="p-btn p-btn-sm ' + (opActive ? teamBtnCls : 'p-btn-ghost') + '" style="flex:1" data-cn-role="' + teamId + ':operative">' +
          (opActive ? '✓ 🕵️ Ты Агент' : '🕵️ Агент') +
        '</button>' +
      '</div>' +
    '</div>';
  }

  function renderLobby(snap, g, me, isHost) {
    var pMap = playerMap(snap.players);
    var playersCount = (snap.players || []).length;
    var curPack = (g.config && g.config.pack) || 'mix';
    var curTimer = g.config ? g.config.turnSeconds : 90;

    var packHtml = PACK_OPTS.map(function (o) {
      var act = curPack === o.id;
      return '<button type="button" class="' + (act ? 'active' : '') + '"' + (isHost ? '' : ' disabled') + ' data-cn-pack="' + o.id + '">' + o.label + '</button>';
    }).join('');

    var timerSegHtml = TIMER_OPTS.map(function (o) {
      var act = curTimer === o.val;
      return '<button type="button" class="' + (act ? 'active' : '') + '"' + (isHost ? '' : ' disabled') + ' data-cn-timer="' + o.val + '">' + o.label + '</button>';
    }).join('');

    var timerLabel = curTimer ? ('⏱ ' + curTimer + 'с') : '∞ Без таймера';

    return API.inviteBarHtml() +
      '<section class="p-card p-card-glow">' +
        '<div class="cn-lobby-head">' +
          '<p class="cn-brief-line">Разделитесь на Красный и Синий отделы: капитаны видят ключ-карту, агенты выходят на связь и обходят убийцу 💀.</p>' +
          (isHost
            ? '<button type="button" class="p-btn p-btn-ghost p-btn-sm" data-cn-act="randomize_teams">🎲 Перемешать отделы</button>'
            : '') +
        '</div>' +
        '<div class="p-grid-2" style="margin-top:16px">' +
          renderTeamColumn('red', 'Красный Отдел', '🔴', g.teams && g.teams.red, pMap, me.playerId, g.viewerTeam, g.viewerRole) +
          renderTeamColumn('blue', 'Синий Отдел', '🔵', g.teams && g.teams.blue, pMap, me.playerId, g.viewerTeam, g.viewerRole) +
        '</div>' +
        '<div class="cn-lobby-cta">' +
          (isHost
            ? '<button type="button" class="p-btn p-btn-primary p-btn-lg cn-start-btn"' + (playersCount < 2 ? ' disabled' : '') + ' data-cn-act="start"><span class="cn-start-dot" aria-hidden="true"></span>Начать операцию</button>'
            : '<span class="p-badge">⏳ Ждём сигнала от руководителя операции...</span>') +
          '<div class="cn-lobby-status">Агентов в комнате: <b>' + playersCount + '</b>' +
            (playersCount < 2 ? ' · <span class="cn-lobby-warn">нужно минимум 2 игрока</span>' : ' · досье готовы к вскрытию') +
          '</div>' +
        '</div>' +
        '<div class="cn-rules-wrap">' +
          '<details class="p-rules-drawer" id="cnRulesDrawer"' + (rulesDrawerOpen ? ' open' : '') + '>' +
            '<summary><span>📁 Словарь: ' + API.esc(packLabel(curPack)) + ' · ' + timerLabel + '</span></summary>' +
            '<div class="p-rules-drawer-body">' +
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
            '</div>' +
          '</details>' +
        '</div>' +
      '</section>';
  }

  function renderKeycardMini(g) {
    var cards = g.cards || [];
    if (cards.length !== 25) return '';
    var hasColors = false;
    for (var i = 0; i < cards.length; i++) {
      if (!cards[i].revealed && cards[i].color) { hasColors = true; break; }
    }
    if (!hasColors && g.viewerRole !== 'spymaster') return '';
    var firstTeam = (g.redTotal || 0) >= (g.blueTotal || 0) ? 'red' : 'blue';
    var cells = cards.map(function (c, idx) {
      var col = c.color || 'neutral';
      var code = 'CODE-' + (idx < 9 ? '0' : '') + (idx + 1);
      return '<span class="cn-kc-cell ' + API.esc(col) + (c.revealed ? ' done' : '') + '" title="' + code + ': ' + API.esc(c.word) + '"></span>';
    }).join('');

    return '<div class="cn-keycard-wrap first-' + firstTeam + '" title="Ключ-карта Капитана 5×5">' +
      '<div class="cn-keycard">' + cells + '</div>' +
      '<div class="cn-keycard-meta"><span>KEYCARD</span><small>5×5 КЛЮЧ</small></div>' +
    '</div>';
  }

  function renderBoard(g, pMap, isFinished) {
    var cards = g.cards || [];
    return '<div class="cn-board">' + cards.map(function (c, pos) {
      var cls = 'cn-card';
      var corner = '';
      var byHtml = '';
      var wmHtml = '';
      var tagHtml = '';
      var codeTag = 'CODE-' + (pos < 9 ? '0' : '') + (pos + 1);

      if (c.revealed) {
        cls += ' revealed col-' + (c.color || 'neutral');
        if (justRevealedSet[c.index]) cls += ' cn-just-revealed';
        if (c.color === 'assassin') {
          corner = '<span class="cn-card-corner">💀</span>';
          wmHtml = SKULL_SVG;
          tagHtml = '<span class="cn-agent-tag">УБИЙЦА</span>';
        } else if (c.color === 'red') {
          corner = '<span class="cn-card-corner">🔴</span>';
          wmHtml = SPY_SVG;
          tagHtml = '<span class="cn-agent-tag">АГЕНТ</span>';
        } else if (c.color === 'blue') {
          corner = '<span class="cn-card-corner">🔵</span>';
          wmHtml = SPY_SVG;
          tagHtml = '<span class="cn-agent-tag">АГЕНТ</span>';
        } else {
          corner = '<span class="cn-card-corner">⚪</span>';
          tagHtml = '<span class="cn-agent-tag">ПРОХОЖИЙ</span>';
        }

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
          var col = p ? p.color : '#1f160e';
          var nm = p ? p.name : 'Игрок';
          return '<span class="cn-mark-dot" style="border-color:' + API.esc(col) + '" title="' + API.esc(nm) + '">' + API.esc(av) + '</span>';
        }).join('') + '</div>';
      }

      var clickable = !isFinished && !c.revealed && g.canGuess;
      return '<button type="button" class="' + cls + '"' + (clickable ? ' data-cn-card="' + c.index + '"' : ' disabled') + '>' +
        '<span class="cn-card-code">' + codeTag + '</span>' +
        corner +
        wmHtml +
        '<span class="cn-card-word">' + API.esc(c.word) + '</span>' +
        tagHtml +
        marksHtml +
        byHtml +
      '</button>';
    }).join('') + '</div>';
  }

  function renderClueLog(g) {
    var log = g.clueLog || [];
    if (!log.length) return '';
    return '<section class="p-card" style="padding:14px">' +
      '<span class="p-label" style="margin:0">📜 Журнал шифровок (' + log.length + ')</span>' +
      '<div class="cn-log-list">' + log.slice().reverse().map(function (c) {
        var em = c.team === 'red' ? '🔴' : '🔵';
        return '<span class="cn-log-chip ' + c.team + '">' + em + ' <b>' + API.esc(c.word) + '</b> — ' + c.count +
          ' <span style="opacity:0.82;font-weight:500">(' + API.esc(c.byPlayerName) + ')</span></span>';
      }).join('') + '</div>' +
    '</section>';
  }

  function renderPlaying(snap, g, me, isHost) {
    var pMap = playerMap(snap.players);
    var isRedTurn = g.turn === 'red';
    var turnEmoji = isRedTurn ? '🔴' : '🔵';
    var turnName = isRedTurn ? 'КРАСНЫХ' : 'СИНИХ';
    var phaseText = g.phase === 'clue' ? 'Капитан готовит шифровку' : 'Агенты вскрывают карты';

    var roleBadge = '';
    if (g.viewerTeam && g.viewerRole) {
      var myEm = g.viewerTeam === 'red' ? '🔴' : '🔵';
      var myRoleText = g.viewerRole === 'spymaster' ? '👑 Капитан' : '🕵️ Агент';
      roleBadge = '<span class="cn-role-chip ' + g.viewerTeam + '">Ты: ' + myEm + ' ' + myRoleText + '</span>';
    } else {
      roleBadge = '<span class="cn-role-chip">👀 Наблюдатель</span>';
    }

    var keycardHtml = renderKeycardMini(g);

    var topBanner = '<section class="p-card p-card-glow cn-score-banner turn-' + g.turn + '">' +
      '<div class="cn-scores">' +
        '<div class="cn-score-pill red' + (isRedTurn ? ' active' : '') + '">🔴 ' + g.redLeft + '<small>/' + g.redTotal + '</small></div>' +
        '<div class="cn-score-pill blue' + (!isRedTurn ? ' active' : '') + '">🔵 ' + g.blueLeft + '<small>/' + g.blueTotal + '</small></div>' +
        keycardHtml +
      '</div>' +
      '<div style="display:flex;flex-direction:column;gap:5px;align-items:flex-end;flex:1;min-width:210px">' +
        '<div class="p-row" style="justify-content:flex-end">' +
          '<span class="cn-turn-badge ' + g.turn + '">' + turnEmoji + ' ХОД ' + turnName + ' · #' + g.turnNumber + '</span>' +
          timerHtml(g.turnEndsAtMs) +
        '</div>' +
        '<div class="p-row" style="justify-content:flex-end">' +
          roleBadge +
          '<span style="font-size:12px;color:#5b462c;font-weight:600">' + phaseText + '</span>' +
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
        controlHtml = '<section class="p-card p-card-glow" style="border-color:' + (isRedTurn ? '#b91c1c' : '#1d4ed8') + '">' +
          '<form class="cn-clue-form" id="cnClueForm">' +
            '<div class="p-between">' +
              '<span class="cn-clue-title">👑 Твой ход, Капитан! Передай шифровку: 1 слово + число карт</span>' +
              '<span style="font-size:11.5px;color:#5b462c;font-weight:600">' + (draftClueCount === 0 ? '0 = без ограничений (до 9 попыток)' : 'Команда получит ' + (draftClueCount + 1) + ' попыт.') + '</span>' +
            '</div>' +
            '<div class="cn-clue-row">' +
              '<input class="p-input" id="cnClueWord" maxlength="32" autocomplete="off" placeholder="Одно слово, например: ОКЕАН" value="' + API.esc(draftClueWord) + '">' +
              '<button type="submit" class="p-btn ' + (isRedTurn ? 'p-btn-red' : 'p-btn-blue') + '">Отправить шифровку →</button>' +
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
          '<div>' + turnEmoji + ' ' + spyLabel + ' шифрует подсказку для ' + (isRedTurn ? 'Красного' : 'Синего') + ' отдела...</div>' +
          '<span class="cn-clue-sub-badge">⏳ Фаза подсказки</span>' +
        '</div>';
      }
    } else if (g.phase === 'guess') {
      var clue = g.currentClue;
      if (clue) {
        controlHtml += '<div class="cn-clue-pill ' + clue.team + '">' +
          '<div class="cn-clue-main">ШИФРОВКА: «' + API.esc(clue.word) + '» — ' + clue.count + '</div>' +
          '<div class="p-row">' +
            '<span class="cn-clue-sub-badge">осталось попыток: <b>' + g.guessesLeft + '</b></span>' +
            '<span style="font-size:12px;color:#fef3c7;opacity:0.9">от ' + API.esc(clue.byPlayerName) + '</span>' +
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
            '<div style="font-size:14px;font-weight:800">🎯 Выбрано досье: <span class="cn-confirm-word">«' + API.esc(selCard.word) + '»</span></div>' +
            '<div class="p-row">' +
              '<button type="button" class="p-btn p-btn-gold" data-cn-reveal="' + selCard.index + '">👁️ Вскрыть карту</button>' +
              '<button type="button" class="p-btn p-btn-ghost p-btn-sm" data-cn-toggle-mark="' + selCard.index + '">' + (isMarkedByMe ? '📌 Снять метку' : '📌 Отметить') + '</button>' +
              '<button type="button" class="p-btn p-btn-ghost p-btn-sm" data-cn-act="end_turn">⏭️ Завершить ход</button>' +
            '</div>' +
          '</div>';
        } else {
          controlHtml += '<div class="cn-confirm-bar idle">' +
            '<div style="font-size:13px;font-weight:600">👆 Нажми на любую карточку ниже, чтобы отметить и вскрыть агента</div>' +
            '<button type="button" class="p-btn p-btn-ghost p-btn-sm" data-cn-act="end_turn">⏭️ Завершить ход</button>' +
          '</div>';
        }
      }
    }

    var hostBar = isHost
      ? '<div class="cn-host-bar">' +
          '<span style="font-family:var(--mono);font-size:11px;font-weight:700;letter-spacing:0.06em">УПРАВЛЕНИЕ ОПЕРАЦИЕЙ</span>' +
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
    var winTitle = winTeam === 'red' ? '🏆 ПОБЕДА КРАСНОГО ОТДЕЛА!' : '🏆 ПОБЕДА СИНЕГО ОТДЕЛА!';
    var reasonText = g.winReason === 'assassin'
      ? '💀 Вскрыт чёрный убийца! Операция прервана мгновенно.'
      : '🎯 Все агенты вышли на связь!';

    return '<section class="cn-win-banner ' + winTeam + '">' +
        '<h1 class="p-h1" style="font-size:clamp(22px,3.4vw,32px);color:#ffffff">' + winTitle + '</h1>' +
        '<p style="font-size:15px;color:#fef3c7;margin:8px 0 0;font-weight:600">' + reasonText + '</p>' +
        '<div class="p-row" style="justify-content:center;margin-top:14px">' +
          '<span class="p-badge">🔴 Осталось: ' + g.redLeft + ' / ' + g.redTotal + '</span>' +
          '<span class="p-badge">🔵 Осталось: ' + g.blueLeft + ' / ' + g.blueTotal + '</span>' +
          '<span class="p-badge">Ходов: ' + g.turnNumber + '</span>' +
        '</div>' +
        '<div class="p-row" style="justify-content:center;margin-top:16px">' +
          (isHost
            ? '<button type="button" class="p-btn p-btn-gold p-btn-lg" data-cn-act="rematch">🔄 Новая партия</button>' +
              '<button type="button" class="p-btn p-btn-ghost p-btn-lg" data-cn-act="to_lobby">🏠 В лобби</button>'
            : '<span class="p-badge">⏳ Ждём, пока хост запустит новую операцию...</span>') +
        '</div>' +
      '</section>' +
      '<section class="p-card" style="padding:clamp(10px,1.5vw,16px)">' +
        '<div class="p-between" style="margin-bottom:10px">' +
          '<span class="p-label" style="margin:0">🗺️ Полная карта операции (пунктир — нераскрытые карточки)</span>' +
        '</div>' +
        renderBoard(g, pMap, true) +
      '</section>' +
      renderClueLog(g);
  }

  function bindHandlers(root, snap) {
    var g = snap.game;
    var me = API.me();

    var rulesEl = root.querySelector('#cnRulesDrawer');
    if (rulesEl) {
      rulesEl.addEventListener('toggle', function () {
        rulesDrawerOpen = !!rulesEl.open;
      });
    }

    root.querySelectorAll('[data-cn-role]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        API.sfx.cardFlip();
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
        var actName = btn.getAttribute('data-cn-act');
        if (actName === 'start') API.sfx.stampSlam();
        else API.sfx.click();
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
        API.sfx.stampSlam();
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
        API.sfx.stampSlam();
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
    var sig = computeSig(snap);
    if (sig === lastSig) {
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
    API.injectStyle('bnkClientStyle', [
      '.bnk-crt-surface{position:relative;overflow:hidden;background:linear-gradient(180deg,#121a0b 0%,#0b1107 100%);border:2px solid rgba(245,184,46,0.48);border-radius:4px;box-shadow:inset 0 0 36px rgba(245,184,46,0.07),0 14px 34px rgba(0,0,0,0.62);}',
      '.bnk-crt-surface::after{content:"";position:absolute;inset:0;pointer-events:none;background:repeating-linear-gradient(to bottom,rgba(245,184,46,0.03) 0 1px,rgba(0,0,0,0.18) 1px 3px);opacity:0.75;}',
      '.bnk-crt-surface > *{position:relative;z-index:1;}',
      '.bnk-hazard-bar{height:8px;width:100%;background:repeating-linear-gradient(-45deg,#f5b82e 0 12px,#11180a 12px 24px);border-bottom:1px solid rgba(245,184,46,0.55);}',
      '.bnk-hazard-bar.bottom{border-bottom:none;border-top:1px solid rgba(245,184,46,0.55);}',
      '.bnk-lobby-stage{padding:0 !important;}',
      '.bnk-lobby-body{display:flex;flex-direction:column;align-items:center;text-align:center;gap:14px;padding:clamp(18px,3vw,28px) clamp(16px,2.5vw,26px);}',
      '.bnk-vault-door-wrap{position:relative;width:188px;height:188px;display:grid;place-items:center;filter:drop-shadow(0 0 22px rgba(245,184,46,0.22));}',
      '.bnk-vault-svg{width:188px;height:188px;display:block;}',
      '.bnk-vault-gear{transform-origin:100px 100px;animation:bnkGearIdle 42s linear infinite;}',
      '@keyframes bnkGearIdle{from{transform:rotate(0deg);}to{transform:rotate(360deg);}}',
      '.bnk-lobby-sub{margin:0;max-width:540px;font-size:13px;line-height:1.5;color:#cbd7ae;}',
      '.bnk-launch-btn{min-width:min(310px,100%);font-size:15px !important;letter-spacing:0.1em;box-shadow:0 4px 0 #784705,0 0 26px rgba(245,184,46,0.34) !important;}',
      '.bnk-lobby-meta{font-size:12px;color:#98a87c;}',
      '.bnk-lobby-meta b{color:#f5b82e;}',
      '.bnk-lobby-warn{color:#f87171;font-weight:800;}',
      '.bnk-drawer-wrap{width:100%;max-width:560px;text-align:left;}',
      '.bnk-drawer-wrap .p-rules-drawer{background:rgba(11,17,7,0.92);border-color:rgba(245,184,46,0.42);border-radius:4px;}',
      '.bnk-drawer-wrap .p-rules-drawer > summary{color:#cbd7ae;}',
      '.bnk-drawer-wrap .p-rules-drawer > summary::after{color:#f5b82e;}',
      '.bnk-cat-card{position:relative;overflow:hidden;background:linear-gradient(160deg,rgba(92,32,12,0.52),rgba(18,26,11,0.96) 58%,#0b1107 100%);border:2px solid rgba(245,184,46,0.62);box-shadow:inset 0 0 36px rgba(239,68,68,0.12),0 14px 36px rgba(0,0,0,0.64);}',
      '.bnk-cat-card::after{content:"";position:absolute;inset:0;pointer-events:none;background:repeating-linear-gradient(to bottom,rgba(245,184,46,0.03) 0 1px,rgba(0,0,0,0.2) 1px 3px);}',
      '.bnk-cat-card > *{position:relative;z-index:1;}',
      '.bnk-alert-led{display:inline-flex;align-items:center;gap:6px;padding:3px 9px;border-radius:3px;border:1px solid rgba(239,68,68,0.65);background:rgba(127,29,29,0.42);font-family:var(--mono);font-size:10.5px;font-weight:800;letter-spacing:0.1em;color:#fca5a5;}',
      '.bnk-alert-dot{width:7px;height:7px;border-radius:50%;background:#ef4444;box-shadow:0 0 10px #ef4444;animation:bnkBlink 1s steps(2) infinite;}',
      '@keyframes bnkBlink{0%{opacity:1;}100%{opacity:0.25;}}',
      '.bnk-cat-title{margin:8px 0 0;font-family:var(--display);font-size:clamp(24px,3.2vw,34px);font-weight:700;letter-spacing:0.04em;color:#fde68a;text-shadow:0 0 14px rgba(245,184,46,0.35);}',
      '.bnk-note-box{margin-top:10px;padding:10px 13px;border-radius:3px;background:rgba(8,12,5,0.78);border:1px solid rgba(245,184,46,0.34);border-left:3px solid #f5b82e;font-size:12.5px;line-height:1.48;color:#f4e6b8;}',
      '.bnk-phase-pill{display:inline-flex;align-items:center;gap:6px;padding:4px 10px;border-radius:3px;font-family:var(--mono);font-size:11px;font-weight:800;text-transform:uppercase;letter-spacing:0.05em;}',
      '.bnk-phase-pill.reveal{background:rgba(245,184,46,0.18);border:1px solid #f5b82e;color:#fde68a;}',
      '.bnk-phase-pill.discuss{background:rgba(74,222,128,0.16);border:1px solid #4ade80;color:#bbf7d0;}',
      '.bnk-phase-pill.vote{background:rgba(239,68,68,0.22);border:1px solid #f87171;color:#fecaca;}',
      '.bnk-phase-pill.vote_result{background:rgba(249,115,22,0.22);border:1px solid #fb923c;color:#fed7aa;}',
      '.bnk-my-card{position:relative;overflow:hidden;padding:clamp(14px,2vw,18px);border-radius:4px;border:2px solid rgba(245,184,46,0.62);background:linear-gradient(180deg,#151f0d 0%,#0b1107 100%);box-shadow:inset 0 0 28px rgba(245,184,46,0.08),0 12px 30px rgba(0,0,0,0.58);}',
      '.bnk-dossier{position:relative;overflow:hidden;padding:13px;border-radius:4px;background:linear-gradient(180deg,#121a0b 0%,#0b1107 100%);border:1.5px solid rgba(245,184,46,0.42);display:flex;flex-direction:column;gap:7px;}',
      '.bnk-dossier.me{border-color:#f5b82e;box-shadow:0 0 22px rgba(245,184,46,0.18);}',
      '.bnk-dossier.exiled{opacity:0.86;border-color:rgba(239,68,68,0.55);background:linear-gradient(180deg,#1a100c 0%,#0d0907 100%);filter:none;}',
      '.bnk-dossier.exiled > .bnk-trait{opacity:0.56;}',
      '.bnk-exile-stamp{position:absolute;top:50%;left:50%;transform:translate(-50%,-50%) rotate(-14deg);z-index:6;pointer-events:none;padding:6px 14px;border:3px double #ef4444;border-radius:4px;background:rgba(24,6,6,0.88);color:#fca5a5;font-family:var(--mono);font-size:12px;font-weight:800;letter-spacing:0.14em;text-transform:uppercase;white-space:nowrap;box-shadow:0 6px 20px rgba(0,0,0,0.72),0 0 16px rgba(239,68,68,0.34);text-shadow:0 0 8px rgba(239,68,68,0.5);}',
      '.bnk-dossier.survivor-win{border-color:#4ade80;box-shadow:0 0 22px rgba(74,222,128,0.2);}',
      '.bnk-trait{position:relative;display:flex;align-items:center;justify-content:space-between;gap:8px;padding:7px 9px;border-radius:3px;font-size:12px;background:rgba(8,13,5,0.82);border:1px solid rgba(245,184,46,0.22);overflow:hidden;}',
      '.bnk-trait.revealed{background:rgba(245,184,46,0.11);border-color:rgba(245,184,46,0.48);}',
      '.bnk-trait.locked{background:rgba(8,12,5,0.92);border-color:rgba(245,184,46,0.18);color:#8a9a70;}',
      '.bnk-trait.bnk-just-revealed{animation:bnkDeclassify 0.56s cubic-bezier(0.22,1,0.36,1) both;}',
      '@keyframes bnkDeclassify{0%{clip-path:inset(0 100% 0 0);background:rgba(245,184,46,0.36);border-color:#fde68a;}65%{clip-path:inset(0 0 0 0);background:rgba(74,222,128,0.22);border-color:#4ade80;}100%{clip-path:inset(0 0 0 0);background:rgba(245,184,46,0.11);border-color:rgba(245,184,46,0.48);}}',
      '.bnk-declass-tag{display:inline-block;margin-left:6px;padding:1px 5px;border-radius:2px;border:1px solid #4ade80;background:rgba(74,222,128,0.16);color:#86efac;font-family:var(--mono);font-size:9px;font-weight:800;letter-spacing:0.1em;}',
      '.bnk-redacted{display:inline-flex;align-items:center;gap:6px;margin-top:2px;padding:2px 8px;border-radius:2px;background:repeating-linear-gradient(-45deg,#050803 0 6px,#1e2414 6px 12px);border:1px solid rgba(245,184,46,0.3);color:#f5b82e;font-family:var(--mono);font-size:11px;font-weight:800;letter-spacing:0.08em;}',
      '.bnk-redacted-tag{font-size:9px;color:#98a87c;letter-spacing:0.12em;text-transform:uppercase;}',
      '.bnk-trait-val{font-weight:700;color:#f7ecc7;word-break:break-word;}',
      '.bnk-trait-key{font-size:11px;color:#98a87c;font-weight:700;white-space:nowrap;}',
      '.bnk-trait-col{display:flex;flex-direction:column;gap:2px;min-width:0;flex:1;}',
      '.bnk-action-box{margin-top:6px;padding:12px 14px;border-radius:4px;background:linear-gradient(135deg,rgba(245,184,46,0.16),rgba(132,204,22,0.08));border:1.5px solid rgba(245,184,46,0.55);display:flex;flex-direction:column;gap:8px;}',
      '.bnk-action-box.used{background:rgba(8,12,5,0.65);border-color:rgba(245,184,46,0.2);opacity:0.72;}',
      '.bnk-vote-arena{border:2px solid rgba(239,68,68,0.65) !important;background:linear-gradient(160deg,rgba(127,29,29,0.34),#0b1107 68%) !important;}',
      '.bnk-vote-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(200px,1fr));gap:10px;margin-top:12px;}',
      '.bnk-vote-btn{display:flex;flex-direction:column;gap:6px;padding:12px;border-radius:4px;border:1.5px solid rgba(245,184,46,0.32);background:#0f1609;color:#f4e6b8;text-align:left;cursor:pointer;transition:transform 0.12s,border-color 0.14s,background 0.14s,box-shadow 0.14s;}',
      '.bnk-vote-btn:hover:not(:disabled){transform:translateY(-2px);border-color:#f87171;background:rgba(127,29,29,0.34);}',
      '.bnk-vote-btn.picked{border-color:#f5b82e;background:rgba(153,27,27,0.42);box-shadow:0 0 0 2px rgba(245,184,46,0.4),0 8px 20px rgba(0,0,0,0.45);}',
      '.bnk-vote-btn.shielded{opacity:0.65;cursor:not-allowed;border-color:rgba(74,222,128,0.45);background:rgba(20,40,18,0.65);}',
      '.bnk-result-banner{border:2px solid #ef4444;background:radial-gradient(85% 95% at 50% 0%,rgba(185,28,28,0.36),#0b1107 76%);}',
      '.bnk-result-banner.safe{border-color:#4ade80;background:radial-gradient(85% 95% at 50% 0%,rgba(22,101,52,0.38),#0b1107 76%);}',
      '.bnk-tally-list{display:flex;flex-wrap:wrap;gap:8px;margin-top:12px;}',
      '.bnk-tally-chip{display:inline-flex;align-items:center;gap:6px;padding:6px 11px;border-radius:3px;background:#121a0b;border:1px solid rgba(245,184,46,0.34);font-size:12px;font-weight:700;color:#f4e6b8;}',
      '.bnk-tally-chip.top{border-color:#ef4444;background:rgba(153,27,27,0.36);color:#fecaca;}',
      '.bnk-log-list{display:flex;flex-direction:column;gap:6px;margin-top:8px;}',
      '.bnk-log-item{display:flex;align-items:flex-start;gap:8px;padding:8px 10px;border-radius:3px;background:rgba(245,184,46,0.08);border:1px solid rgba(245,184,46,0.22);border-left:3px solid #f5b82e;font-size:12px;line-height:1.45;color:#f4e6b8;}',
      '.bnk-verdict-card{text-align:center;padding:24px 18px;border:2px solid transparent;}',
      '.bnk-verdict-card.good{background:radial-gradient(85% 95% at 50% 0%,rgba(22,101,52,0.45),#0b1107 74%);border-color:#4ade80;box-shadow:0 16px 40px rgba(22,163,74,0.22);}',
      '.bnk-verdict-card.mid{background:radial-gradient(85% 95% at 50% 0%,rgba(161,98,7,0.45),#0b1107 74%);border-color:#f5b82e;box-shadow:0 16px 40px rgba(245,184,46,0.22);}',
      '.bnk-verdict-card.bad{background:radial-gradient(85% 95% at 50% 0%,rgba(153,27,27,0.45),#0b1107 74%);border-color:#ef4444;box-shadow:0 16px 40px rgba(220,38,38,0.24);}',
      '.bnk-score-num{font-family:var(--display);font-size:clamp(42px,6vw,64px);font-weight:700;line-height:1;color:#fde68a;text-shadow:0 0 18px rgba(245,184,46,0.4);}',
      '.bnk-score-bar{max-width:360px;height:10px;margin:10px auto 0;border-radius:2px;background:#080c05;border:1px solid rgba(245,184,46,0.35);overflow:hidden;}',
      '.bnk-score-fill{height:100%;transition:width 0.5s ease;}',
      '.bnk-highlights{display:flex;flex-wrap:wrap;justify-content:center;gap:7px;margin-top:14px;}'
    ].join(''));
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
    reveal: { label: '👁️ ФАЗА 1: ВСКРЫТИЕ', hint: 'Каждый выживший открывает 1 скрытую характеристику' },
    discuss: { label: '🗣️ ФАЗА 2: ДЕБАТЫ', hint: 'Докажи свою пользу для колонии или примени спецкарту' },
    vote: { label: '🗳️ ФАЗА 3: ШЛЮЗ', hint: 'Выберите, кто останется за дверью бункера' },
    vote_result: { label: '🚪 ИТОГИ ШЛЮЗА', hint: 'Шлюз бункера пересчитывает экипаж...' }
  };

  var DISCUSS_OPTS = [60, 90, 120];
  var VOTE_OPTS = [30, 45];

  var lastSig = null;
  var selectedActionTarget = '';
  var prevPhase = null;
  var prevRevealedTotal = 0;
  var prevRevealedMap = {};
  var justRevealedMap = {};
  var prevActionLogLen = 0;
  var rulesDrawerOpen = false;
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

  function snapshotRevealed(g) {
    var total = 0;
    var map = {};
    var dossiers = g.dossiers || {};
    Object.keys(dossiers).forEach(function (pid) {
      var d = dossiers[pid];
      if (!d || !d.traits) return;
      for (var i = 0; i < d.traits.length; i++) {
        if (d.traits[i].revealed) {
          total++;
          map[pid + ':' + d.traits[i].key] = true;
        }
      }
    });
    return { total: total, map: map };
  }

  function handleTransitions(g) {
    var revSnap = snapshotRevealed(g);
    var revTotal = revSnap.total;
    var actLen = (g.actionLog || []).length;
    justRevealedMap = {};

    if (prevPhase !== null && prevPhase !== 'lobby' && g.phase !== 'lobby') {
      Object.keys(revSnap.map).forEach(function (k) {
        if (!prevRevealedMap[k]) justRevealedMap[k] = true;
      });
    }

    if (prevPhase !== null) {
      if (g.phase !== prevPhase) {
        if (g.phase === 'reveal') API.sfx.airlock();
        else if (g.phase === 'discuss') API.sfx.day();
        else if (g.phase === 'vote') API.sfx.night();
        else if (g.phase === 'vote_result') {
          if (g.lastVoteResult && g.lastVoteResult.exiledId) API.sfx.airlock();
          else API.sfx.pop();
        } else if (g.phase === 'finished') {
          var score = (g.verdict && g.verdict.survivalScore) || 0;
          if (score >= 50) API.sfx.fanfare();
          else API.sfx.airlock();
        }
      } else if (actLen > prevActionLogLen) {
        API.sfx.stampSlam();
      } else if (revTotal > prevRevealedTotal) {
        API.sfx.stampSlam();
      }
    }

    prevPhase = g.phase;
    prevRevealedTotal = revTotal;
    prevRevealedMap = g.phase === 'lobby' ? {} : revSnap.map;
    prevActionLogLen = actLen;
  }

  function vaultDoorSvg(slotsPreview, totalPlayers) {
    var teeth = '';
    for (var i = 0; i < 12; i++) {
      var deg = i * 30;
      teeth += '<rect x="91" y="4" width="18" height="16" rx="2" fill="#2c351e" stroke="#f5b82e" stroke-width="1.5" transform="rotate(' + deg + ' 100 100)"/>';
    }
    return '<div class="bnk-vault-door-wrap">' +
      '<svg class="bnk-vault-svg" viewBox="0 0 200 200" fill="none" aria-label="Стальной шлюз бункера">' +
        '<g class="bnk-vault-gear">' +
          teeth +
          '<circle cx="100" cy="100" r="82" fill="#171f0e" stroke="#f5b82e" stroke-width="3"/>' +
          '<circle cx="100" cy="100" r="71" fill="none" stroke="rgba(245,184,46,0.4)" stroke-width="2" stroke-dasharray="10 6"/>' +
          '<line x1="100" y1="24" x2="100" y2="176" stroke="rgba(245,184,46,0.28)" stroke-width="5"/>' +
          '<line x1="24" y1="100" x2="176" y2="100" stroke="rgba(245,184,46,0.28)" stroke-width="5"/>' +
          '<line x1="46" y1="46" x2="154" y2="154" stroke="rgba(245,184,46,0.22)" stroke-width="4"/>' +
          '<line x1="154" y1="46" x2="46" y2="154" stroke="rgba(245,184,46,0.22)" stroke-width="4"/>' +
        '</g>' +
        '<circle cx="100" cy="100" r="56" fill="#0b1107" stroke="#f5b82e" stroke-width="3"/>' +
        '<circle cx="100" cy="100" r="49" fill="none" stroke="#4ade80" stroke-width="1.2" stroke-opacity="0.5"/>' +
        '<text x="100" y="76" text-anchor="middle" fill="#98a87c" font-family="JetBrains Mono,monospace" font-size="9" font-weight="800" letter-spacing="2">VAULT-01</text>' +
        '<text x="100" y="96" text-anchor="middle" fill="#f5b82e" font-family="JetBrains Mono,monospace" font-size="11" font-weight="800" letter-spacing="1.5">МЕСТ</text>' +
        '<text x="100" y="124" text-anchor="middle" fill="#4ade80" font-family="VT323,JetBrains Mono,monospace" font-size="30" font-weight="700">' + slotsPreview + ' / ' + totalPlayers + '</text>' +
      '</svg>' +
    '</div>';
  }

  function renderLobby(snap, g, isHost) {
    var players = snap.players || [];
    var totalPreview = Math.max(2, players.length);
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
      '<section class="p-card bnk-crt-surface bnk-lobby-stage">' +
        '<div class="bnk-hazard-bar" aria-hidden="true"></div>' +
        '<div class="bnk-lobby-body">' +
          vaultDoorSvg(slotsPreview, totalPreview) +
          '<div>' +
            '<h1 class="p-h1" style="margin:0">БУНКЕР · ПОСЛЕДНЕЕ УБЕЖИЩЕ</h1>' +
            '<p class="bnk-lobby-sub" style="margin-top:6px">Вскрывайте досье по одной карте, доказывайте свою пользу колонии и решайте, кто останется снаружи.</p>' +
          '</div>' +
          (isHost
            ? '<button type="button" class="p-btn p-btn-gold p-btn-lg bnk-launch-btn"' + (players.length < 2 ? ' disabled' : '') + ' data-bnk-act="start">☢️ ОТКРЫТЬ ШЛЮЗ</button>'
            : '<span class="p-badge" style="border-color:#f5b82e;color:#fde68a">⏳ Ждём, пока командир откроет шлюз...</span>') +
          '<div class="bnk-lobby-meta">У шлюза: <b>' + players.length + '</b> · В убежище попадёт: <b>' + slotsPreview + '</b>' +
            (players.length < 2 ? ' · <span class="bnk-lobby-warn">нужно минимум 2 участника</span>' : ' · герметизация проверена') +
          '</div>' +
          '<div class="bnk-drawer-wrap">' +
            '<details class="p-rules-drawer" id="bnkRulesDrawer"' + (rulesDrawerOpen ? ' open' : '') + '>' +
              '<summary><span>⏱ Таймеры протокола · Дебаты: ' + discSec + 'с · Шлюз: ' + voteSec + 'с</span></summary>' +
              '<div class="p-rules-drawer-body">' +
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
              '</div>' +
            '</details>' +
          '</div>' +
        '</div>' +
        '<div class="bnk-hazard-bar bottom" aria-hidden="true"></div>' +
      '</section>';
  }

  function renderCatastropheCard(g, isHost) {
    var cat = g.catastrophe || { title: 'Катастрофа', summary: '', duration: '', bunkerNote: '' };
    var pMeta = PHASE_META[g.phase] || { label: g.phase, hint: '' };

    return '<section class="p-card p-card-glow bnk-cat-card">' +
      '<div class="p-between">' +
        '<div class="p-row">' +
          '<span class="bnk-alert-led"><span class="bnk-alert-dot"></span>УГРОЗА Ω</span>' +
          '<span class="bnk-phase-pill ' + API.esc(g.phase) + '">' + pMeta.label + '</span>' +
          '<span class="p-badge" style="border-color:rgba(245,184,46,0.55);color:#fde68a">Р' + g.round + ' · 🚪 ' + g.bunkerSlots + ' мест · ❤️ ' + g.aliveCount + '</span>' +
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
        (cat.duration ? '<span class="p-badge" style="background:rgba(127,29,29,0.45);border-color:rgba(248,113,113,0.6);color:#fecaca">⏳ ' + API.esc(cat.duration) + '</span>' : '') +
      '</div>' +
      '<p class="p-sub" style="color:#f4e6b8;margin-top:6px">' + API.esc(cat.summary) + '</p>' +
      (cat.bunkerNote
        ? '<div class="bnk-note-box"><b style="color:#f5b82e">🏚️ ПАРАМЕТРЫ УБЕЖИЩА:</b> ' + API.esc(cat.bunkerNote) + '</div>'
        : '') +
    '</section>';
  }

  function renderPersonalDossier(g, me, pMap) {
    var d = g.viewerDossier;
    if (!d) {
      return '<section class="p-card bnk-crt-surface" style="text-align:center">' +
        '<span class="p-badge" style="border-color:#f5b82e;color:#fde68a">👀 Режим наблюдения</span>' +
        '<p class="p-sub">Вы подключились после закрытия шлюза — попадёте в следующий апокалипсис.</p>' +
      '</section>';
    }

    var badges = '';
    if (d.alive) {
      badges += '<span class="p-badge" style="border-color:#4ade80;color:#86efac">● В СТРОЮ</span>';
    } else {
      badges += '<span class="p-badge" style="border-color:#ef4444;color:#fca5a5">🚪 ИЗГНАН · Р' + (d.exiledRound || '?') + '</span>';
    }
    if (d.shielded) badges += '<span class="p-badge" style="border-color:#4ade80;color:#bbf7d0">🛡️ ИММУНИТЕТ</span>';
    if (d.doubleVote) badges += '<span class="p-badge" style="border-color:#f5b82e;color:#fde68a">🗳️ ×2 ГОЛОС</span>';
    if (g.phase === 'reveal' && d.alive) {
      if (g.canRevealTrait) {
        badges += '<span class="p-badge" style="background:rgba(245,184,46,0.22);border-color:#f5b82e;color:#fde68a">👁️ ВСКРОЙ 1 КАРТУ</span>';
      } else {
        badges += '<span class="p-badge" style="border-color:#4ade80;color:#bbf7d0">✓ КАРТА ВСКРЫТА</span>';
      }
    }

    var traitsHtml = (d.traits || []).map(function (t) {
      var em = TRAIT_EMOJI[t.key] || '📄';
      var showRevealBtn = g.phase === 'reveal' && g.canRevealTrait && !t.revealed;
      var justRev = !!justRevealedMap[me.playerId + ':' + t.key];
      return '<div class="bnk-trait' + (t.revealed ? ' revealed' : '') + (justRev ? ' bnk-just-revealed' : '') + '">' +
        '<div class="bnk-trait-col">' +
          '<span class="bnk-trait-key">' + em + ' ' + API.esc(t.label) + ' · ' +
            (t.revealed
              ? '<span style="color:#4ade80">ОТКРЫТО</span>'
              : '<span style="color:#98a87c">СЕКРЕТНО</span>') +
            (justRev ? '<span class="bnk-declass-tag">РАССЕКРЕЧЕНО</span>' : '') +
          '</span>' +
          '<span class="bnk-trait-val">' + API.esc(t.value || '') + '</span>' +
        '</div>' +
        (showRevealBtn
          ? '<button type="button" class="p-btn p-btn-gold p-btn-sm" data-bnk-reveal="' + API.esc(t.key) + '">👁️ Вскрыть</button>'
          : '<span style="font-size:13px;opacity:0.75">' + (t.revealed ? '👁️' : '🔒') + '</span>') +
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
          : '<span style="font-size:12px;color:#98a87c">Нет доступных целей</span>';
      }

      actionHtml = '<div class="bnk-action-box' + (ac.used ? ' used' : '') + '">' +
        '<div class="p-between">' +
          '<div style="font-weight:800;font-size:13px;color:' + (ac.used ? '#98a87c' : '#fde68a') + '">⚡ СПЕЦКАРТА: ' + API.esc(ac.title) + '</div>' +
          '<span class="p-badge">' + (ac.used ? '✓ Использована' : (g.canUseAction ? '⚡ Доступна сейчас' : '🔒 В фазах вскрытия / дебатов')) + '</span>' +
        '</div>' +
        '<div style="font-size:12px;color:#e5dcb5;line-height:1.45">' + API.esc(ac.desc) + '</div>' +
        (g.canUseAction && !ac.used
          ? '<div class="p-row" style="margin-top:2px">' +
              targetSelectHtml +
              '<button type="button" class="p-btn p-btn-gold p-btn-sm"' + (ac.needsTarget && !hasValidTarget ? ' disabled' : '') + ' data-bnk-use-action="1">⚡ Применить спецкарту!</button>' +
            '</div>'
          : '') +
      '</div>';
    }

    return '<section class="bnk-dossier me bnk-my-card' + (d.alive ? '' : ' exiled') + '">' +
      (!d.alive ? '<div class="bnk-exile-stamp">ШЛЮЗ ЗАКРЫТ · ИЗГНАН</div>' : '') +
      '<div class="p-between">' +
        '<div class="p-row">' +
          '<span class="pr-av" style="background:' + API.esc(me.color) + '">' + API.esc(me.avatar) + '</span>' +
          '<h3 class="p-h2">📁 ЛИЧНОЕ ДЕЛО · ' + API.esc(me.name) + '</h3>' +
        '</div>' +
        '<div class="p-row">' + badges + '</div>' +
      '</div>' +
      (g.phase === 'reveal' && g.canRevealTrait && g.round === 1
        ? '<div style="font-size:12px;color:#fde68a">💡 Совет: в 1-м раунде обычно вскрывают 💼 Профессию, но ты можешь открыть любую карту.</div>'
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
      bodyHtml = '<p class="p-sub" style="margin-top:8px">🚪 Вы наблюдаете за голосованием снаружи — скоро узнаем, кто покинет убежище.</p>';
    } else if (!g.canVote) {
      bodyHtml = '<p class="p-sub" style="margin-top:8px">🛡️ Все остальные выжившие под защитой иммунитета в этом раунде.</p>';
    } else {
      bodyHtml = '<div class="bnk-vote-grid">' + aliveOthers.map(function (pid) {
        var p = pMap[pid];
        var d = g.dossiers[pid];
        var name = p ? p.name : 'Игрок';
        var av = p ? p.avatar : '👤';
        var col = p ? p.color : '#f5b82e';
        var profTrait = d && d.traits && d.traits.find(function (t) { return t.key === 'profession'; });
        var profHint = profTrait && profTrait.revealed && profTrait.value ? ('💼 ' + profTrait.value) : '💼 ████████';
        var isPicked = g.myVote === pid;
        var cls = 'bnk-vote-btn' + (d.shielded ? ' shielded' : '') + (isPicked ? ' picked' : '');

        return '<button type="button" class="' + cls + '"' + (d.shielded ? ' disabled' : ' data-bnk-vote="' + API.esc(pid) + '"') + '>' +
          '<div class="p-between">' +
            '<div class="p-row" style="gap:7px">' +
              '<span class="pr-av" style="background:' + API.esc(col) + '">' + API.esc(av) + '</span>' +
              '<b style="font-size:13px">' + API.esc(name) + '</b>' +
            '</div>' +
            (d.shielded
              ? '<span class="p-badge" style="border-color:#4ade80;color:#bbf7d0">🛡️ Щит</span>'
              : (isPicked ? '<span class="p-badge" style="border-color:#f5b82e;color:#fde68a">✓ Выбор</span>' : '')) +
          '</div>' +
          '<div style="font-size:11px;color:#98a87c;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">' + API.esc(profHint) + '</div>' +
        '</button>';
      }).join('') + '</div>';
    }

    return '<section class="p-card p-card-glow bnk-vote-arena">' +
      '<div class="p-between">' +
        '<div>' +
          '<h3 class="p-h2" style="color:#fecaca">🗳️ ГОЛОСОВАНИЕ ШЛЮЗА: КТО ОСТАНЕТСЯ СНАРУЖИ?</h3>' +
          '<p class="p-sub">Нажми на кандидата (голос можно изменить до окончания раунда).</p>' +
        '</div>' +
        '<div class="p-row">' +
          (dMe && dMe.doubleVote ? '<span class="p-badge" style="border-color:#f5b82e;background:rgba(245,184,46,0.22);color:#fde68a">🗳️ ×2 ГОЛОС</span>' : '') +
          '<span class="p-badge">Голосов: ' + g.votedCount + ' / ' + g.eligibleVotersCount + '</span>' +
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
      ? '<div style="margin-top:10px;font-size:12px;color:#98a87c;line-height:1.5">' +
          vr.votes.map(function (v) {
            var vp = pMap[v.voterId];
            var tp = pMap[v.targetId];
            return API.esc(vp ? vp.name : v.voterId) + ' → <b style="color:#f4e6b8">' + API.esc(tp ? tp.name : v.targetId) + '</b>' + (v.weight > 1 ? ' <span style="color:#f5b82e">(×' + v.weight + ')</span>' : '');
          }).join(' · ') +
        '</div>'
      : '';

    var titleHtml = vr.exiledId && vr.exiledName
      ? '<h2 class="p-h1" style="color:#fca5a5">🚪 ШЛЮЗ ЗАКРЫТ · ИЗГНАН: ' + API.esc(vr.exiledName) + '</h2>' +
        (vr.tieBroken ? '<p class="p-sub" style="color:#fde68a">⚖️ Ничья по голосам — судьбу решил жребий протокола!</p>' : '')
      : '<h2 class="p-h1" style="color:#86efac">🛡️ ШЛЮЗ УДЕРЖАН — НИКТО НЕ ИЗГНАН!</h2>';

    return '<section class="p-card p-card-glow bnk-result-banner' + (vr.exiledId ? '' : ' safe') + '">' +
      titleHtml +
      (vr.willFinish
        ? '<p class="p-sub" style="color:#86efac;font-weight:700">🏁 Места в убежище заполнены — запускаем расчёт выживания колонии!</p>'
        : '') +
      tallyHtml +
      votesDetail +
    '</section>';
  }

  function renderDossierCard(pid, d, pMap, meId, phase, isFinished) {
    var p = pMap[pid];
    var name = p ? p.name : 'Игрок';
    var av = p ? p.avatar : '👤';
    var col = p ? p.color : '#84cc16';
    var isMe = pid === meId;

    var cls = 'bnk-dossier';
    if (isFinished && d.alive) cls += ' survivor-win';
    else if (isMe) cls += ' me';
    if (!d.alive) cls += ' exiled';

    var statusBadges = '';
    if (d.alive) {
      statusBadges += '<span class="p-badge" style="border-color:rgba(74,222,128,0.55);color:#86efac">' + (isFinished ? '✅ В БУНКЕРЕ' : '● ЖИВ') + '</span>';
    } else {
      statusBadges += '<span class="p-badge" style="border-color:rgba(239,68,68,0.6);color:#fca5a5">🚪 ИЗГНАН · Р' + (d.exiledRound || '?') + '</span>';
    }
    if (!isFinished && d.shielded) {
      statusBadges += '<span class="p-badge" style="border-color:#4ade80;color:#bbf7d0">🛡️ ЩИТ</span>';
    }
    if (!isFinished && d.doubleVote) {
      statusBadges += '<span class="p-badge" style="border-color:#f5b82e;color:#fde68a">🗳️ ×2</span>';
    }
    if (phase === 'reveal' && d.alive) {
      statusBadges += d.revealedThisRound
        ? '<span class="p-badge" style="border-color:#4ade80;color:#bbf7d0">👁️ Вскрыл</span>'
        : '<span class="p-badge">⏳ Выбирает</span>';
    } else if (phase === 'vote' && d.alive && d.hasVoted) {
      statusBadges += '<span class="p-badge" style="border-color:#f5b82e;color:#fde68a">✓ Голос</span>';
    }

    var traitsHtml = (d.traits || []).map(function (t) {
      var em = TRAIT_EMOJI[t.key] || '📄';
      var showVal = isFinished || t.revealed;
      var justRev = !isFinished && t.revealed && !!justRevealedMap[pid + ':' + t.key];
      return '<div class="bnk-trait ' + (showVal ? 'revealed' : 'locked') + (justRev ? ' bnk-just-revealed' : '') + '">' +
        '<div class="bnk-trait-col">' +
          '<span class="bnk-trait-key">' + em + ' ' + API.esc(t.label) + (justRev ? '<span class="bnk-declass-tag">РАССЕКРЕЧЕНО</span>' : '') + '</span>' +
          (showVal
            ? '<span class="bnk-trait-val">' + API.esc(t.value || '') + '</span>'
            : '<span class="bnk-redacted" aria-label="Скрыто"><span>████████</span><span class="bnk-redacted-tag">СЕКРЕТНО</span></span>') +
        '</div>' +
      '</div>';
    }).join('');

    var actionFooter = '';
    if (isFinished && d.actionCard) {
      actionFooter = '<div style="font-size:11px;color:#fde68a;padding-top:4px;border-top:1px dashed rgba(245,184,46,0.28)">⚡ ' +
        API.esc(d.actionCard.title) + (d.actionCard.used ? ' (сыграна)' : ' (не сыграна)') + '</div>';
    } else if (!isFinished && d.actionCard && d.actionCard.used) {
      actionFooter = '<div style="font-size:11px;color:#98a87c;padding-top:4px;border-top:1px dashed rgba(245,184,46,0.24)">⚡ Сыграна: ' + API.esc(d.actionCard.title) + '</div>';
    } else if (!isFinished && d.alive && d.hasUnusedActionCard) {
      actionFooter = '<div style="font-size:11px;color:#fde68a;opacity:0.9;padding-top:4px;border-top:1px dashed rgba(245,184,46,0.24)">⚡ Спецкарта на руках</div>';
    }

    return '<article class="' + cls + '">' +
      (!d.alive ? '<div class="bnk-exile-stamp">ШЛЮЗ ЗАКРЫТ · ИЗГНАН</div>' : '') +
      '<div class="p-between" style="gap:6px">' +
        '<div class="p-row" style="gap:7px;min-width:0">' +
          '<span class="pr-av" style="background:' + API.esc(col) + '">' + API.esc(av) + '</span>' +
          '<b style="font-size:13px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;color:#f7ecc7">' + API.esc(name) + (isMe ? ' (ты)' : '') + '</b>' +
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
    return '<section class="p-card bnk-crt-surface" style="padding:14px">' +
      '<span class="p-label" style="margin:0">⚡ ЖУРНАЛ СПЕЦКАРТ (' + log.length + ')</span>' +
      '<div class="bnk-log-list">' + log.slice().reverse().map(function (ev) {
        return '<div class="bnk-log-item">' +
          '<span class="p-badge" style="flex-shrink:0;border-color:#f5b82e;color:#fde68a">Р' + ev.round + '</span>' +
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
      ? '<div class="p-between" style="opacity:0.9">' +
          '<span style="font-size:12px;color:#98a87c">ТЕРМИНАЛ КОМАНДИРА</span>' +
          '<div class="p-row">' +
            '<button type="button" class="p-btn p-btn-ghost p-btn-sm" data-bnk-act="rematch">🔄 Новый апокалипсис</button>' +
            '<button type="button" class="p-btn p-btn-ghost p-btn-sm" data-bnk-act="to_lobby">🏠 В лобби</button>' +
          '</div>' +
        '</div>'
      : '';

    return renderCatastropheCard(g, isHost) +
      phaseSection +
      renderPersonalDossier(g, me, pMap) +
      '<section class="p-card bnk-crt-surface">' +
        '<div class="p-between" style="margin-bottom:10px">' +
          '<h3 class="p-h2">👥 ДОСЬЕ УЧАСТНИКОВ УБЕЖИЩА</h3>' +
          '<span class="p-badge" style="border-color:rgba(245,184,46,0.45);color:#fde68a">В строю: ' + aliveIds.length + ' · Изгнано: ' + exiledIds.length + '</span>' +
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
    var barCol = tier === 'good' ? 'linear-gradient(90deg,#4ade80,#16a34a)' : (tier === 'mid' ? 'linear-gradient(90deg,#fde047,#f59e0b)' : 'linear-gradient(90deg,#f87171,#dc2626)');
    var cat = g.catastrophe;

    var highlightsHtml = (v.highlights || []).length
      ? '<div class="bnk-highlights">' + v.highlights.map(function (h) {
          return '<span class="p-badge" style="background:rgba(11,17,7,0.85);border-color:rgba(245,184,46,0.4);color:#f4e6b8;font-family:var(--body);font-size:12px">' + API.esc(h) + '</span>';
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
        '<span class="p-label" style="color:#f5b82e">☢️ ШАНС ВЫЖИВАНИЯ КОЛОНИИ</span>' +
        '<div class="bnk-score-num">' + score + '%</div>' +
        '<div class="bnk-score-bar"><div class="bnk-score-fill" style="width:' + Math.max(4, Math.min(100, score)) + '%;background:' + barCol + '"></div></div>' +
        '<h1 class="p-h1" style="margin-top:14px">' + API.esc(v.verdictTitle) + '</h1>' +
        '<p class="p-sub" style="color:#f4e6b8;max-width:620px;margin:8px auto 0">' + API.esc(v.verdictSummary) + '</p>' +
        (cat ? '<div style="margin-top:10px"><span class="p-badge" style="border-color:rgba(245,184,46,0.5);color:#fde68a">☢️ ' + API.esc(cat.title) + ' · ' + API.esc(cat.duration) + '</span></div>' : '') +
        highlightsHtml +
        '<div class="p-row" style="justify-content:center;margin-top:18px">' +
          (isHost
            ? '<button type="button" class="p-btn p-btn-gold p-btn-lg" data-bnk-act="rematch">🔄 Новый апокалипсис</button>' +
              '<button type="button" class="p-btn p-btn-ghost p-btn-lg" data-bnk-act="to_lobby">🏠 В лобби</button>'
            : '<span class="p-badge">⏳ Ждём решения командира...</span>') +
        '</div>' +
      '</section>' +
      '<section class="p-card bnk-crt-surface">' +
        '<div class="p-between" style="margin-bottom:10px">' +
          '<h3 class="p-h2" style="color:#4ade80">✅ ВЫЖИВШИЕ В БУНКЕРЕ (' + (v.survivors || []).length + ')</h3>' +
          '<span class="p-badge" style="border-color:#4ade80;color:#86efac">Все карты рассекречены</span>' +
        '</div>' +
        '<div class="p-grid-auto">' + survCards + '</div>' +
      '</section>' +
      ((v.exiled || []).length
        ? '<section class="p-card bnk-crt-surface">' +
            '<div class="p-between" style="margin-bottom:10px">' +
              '<h3 class="p-h2" style="color:#fca5a5">🚪 ОСТАЛИСЬ ЗА ШЛЮЗОМ (' + v.exiled.length + ')</h3>' +
            '</div>' +
            '<div class="p-grid-auto">' + exiledCards + '</div>' +
          '</section>'
        : '') +
      renderActionLog(g);
  }

  function bindHandlers(root, snap) {
    var g = snap.game;

    var rulesEl = root.querySelector('#bnkRulesDrawer');
    if (rulesEl) {
      rulesEl.addEventListener('toggle', function () {
        rulesDrawerOpen = !!rulesEl.open;
      });
    }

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
        var actName = btn.getAttribute('data-bnk-act');
        if (actName === 'start') API.sfx.airlock();
        else API.sfx.click();
        if (actName) API.act(actName, {}).catch(function () {});
      });
    });

    root.querySelectorAll('[data-bnk-reveal]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var key = btn.getAttribute('data-bnk-reveal');
        if (!key) return;
        btn.disabled = true;
        API.sfx.stampSlam();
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
        API.sfx.stampSlam();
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
