/**
 * Клиентские модули рендеринга для настольных мультиплеерных хитов:
 * 1. «Покер Техасский Холдем» (`POKER_CLIENT_SCRIPT`)
 * 2. «Монополия Онлайн» (`MONOPOLY_CLIENT_SCRIPT`)
 * Подключаются через `renderPartyRoomPage` поверх `window.PARTY_API` (ES2020-safe, 0 зависимостей).
 */

export const POKER_CLIENT_SCRIPT = String.raw`(function () {
  var API = window.PARTY_API;
  if (!API) return;

  function ensureStyle() {
    if (document.getElementById('pokerClientStyle')) return;
    var st = document.createElement('style');
    st.id = 'pokerClientStyle';
    st.textContent = [
      '.pkr-wrap{display:flex;flex-direction:column;gap:14px;}',

      /* ── VIP Изумрудный овальный покерный стол ── */
      '.pkr-table-shell{position:relative;border-radius:36px;padding:12px;background:linear-gradient(155deg,#432818 0%,#241209 55%,#130905 100%);border:2px solid rgba(250,204,21,0.48);box-shadow:0 22px 54px rgba(0,0,0,0.62),inset 0 2px 4px rgba(255,232,163,0.22);}',
      '.pkr-oval-felt{position:relative;border-radius:28px;padding:16px 14px 18px;background:radial-gradient(ellipse at 50% 44%,#177a4d 0%,#0c4d2f 56%,#052617 100%);border:2px solid rgba(250,204,21,0.34);box-shadow:inset 0 0 70px rgba(0,0,0,0.58),inset 0 0 0 1px rgba(255,255,255,0.08);display:flex;flex-direction:column;gap:14px;overflow:hidden;}',
      '.pkr-oval-felt::before{content:"";position:absolute;inset:12px;border-radius:999px;border:1.5px dashed rgba(250,204,21,0.22);pointer-events:none;}',

      '.pkr-felt-top{position:relative;z-index:2;display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;}',
      '.pkr-street-pill{display:inline-flex;align-items:center;gap:6px;padding:5px 12px;border-radius:999px;font-family:var(--display);font-size:11px;font-weight:800;letter-spacing:0.04em;text-transform:uppercase;background:rgba(4,19,12,0.74);border:1.5px solid rgba(250,204,21,0.5);color:#fef08a;}',
      '.pkr-blinds-pill{display:inline-flex;align-items:center;gap:5px;padding:4px 10px;border-radius:999px;font-family:var(--mono);font-size:11px;font-weight:700;background:rgba(4,19,12,0.62);border:1px solid rgba(255,255,255,0.16);color:#d1fae5;}',

      /* ── Места игроков вокруг стола ── */
      '.pkr-opp-ring{position:relative;z-index:2;display:flex;flex-wrap:wrap;justify-content:center;gap:10px;}',
      '.pkr-seat{position:relative;flex:0 1 178px;min-width:146px;max-width:210px;padding:9px 10px;border-radius:16px;background:rgba(7,15,26,0.86);border:1.5px solid rgba(255,255,255,0.16);display:flex;flex-direction:column;gap:6px;box-shadow:0 8px 20px rgba(0,0,0,0.42);transition:transform 0.16s,border-color 0.2s,box-shadow 0.2s,opacity 0.2s;}',
      '.pkr-seat.me{border-color:rgba(56,189,248,0.62);background:rgba(12,26,46,0.9);}',
      '.pkr-seat.turn{border-color:#facc15;box-shadow:0 0 0 2px rgba(250,204,21,0.42),0 0 26px rgba(250,204,21,0.34);transform:translateY(-2px);animation:pkrTurnGlow 1.2s ease-in-out infinite alternate;}',
      '.pkr-seat.allin{border-color:#fb923c;box-shadow:0 0 0 2px rgba(249,115,22,0.45),0 0 22px rgba(249,115,22,0.32);}',
      '.pkr-seat.winner{border-color:#34d399;box-shadow:0 0 0 2.5px rgba(52,211,153,0.65),0 0 28px rgba(16,185,129,0.45);}',
      '.pkr-seat.folded{opacity:0.48;filter:grayscale(0.55);}',
      '@keyframes pkrTurnGlow{from{box-shadow:0 0 0 2px rgba(250,204,21,0.32),0 0 14px rgba(250,204,21,0.22);}to{box-shadow:0 0 0 3px rgba(250,204,21,0.68),0 0 28px rgba(250,204,21,0.46);}}',

      '.pkr-seat-head{display:flex;align-items:center;gap:7px;min-width:0;}',
      '.pkr-seat-name{font-size:12px;font-weight:800;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;flex:1;}',
      '.pkr-chips-row{display:flex;align-items:center;justify-content:space-between;gap:6px;flex-wrap:wrap;}',
      '.pkr-stack{font-family:var(--mono);font-size:12px;font-weight:800;color:#fde047;display:inline-flex;align-items:center;gap:3px;}',
      '.pkr-pos-badges{display:inline-flex;gap:3px;align-items:center;}',
      '.pkr-pos-chip{display:inline-grid;place-items:center;min-width:20px;height:20px;padding:0 5px;border-radius:999px;font-family:var(--mono);font-size:10px;font-weight:900;line-height:1;box-shadow:0 2px 6px rgba(0,0,0,0.45);}',
      '.pkr-pos-chip.d{background:linear-gradient(135deg,#fef08a,#eab308);color:#1c1102;border:1.5px solid #fff;}',
      '.pkr-pos-chip.sb{background:linear-gradient(135deg,#38bdf8,#0284c7);color:#fff;}',
      '.pkr-pos-chip.bb{background:linear-gradient(135deg,#fb7185,#e11d48);color:#fff;}',

      '.pkr-seat-cards{display:flex;align-items:center;justify-content:center;gap:5px;min-height:56px;}',
      '.pkr-seat-foot{display:flex;align-items:center;justify-content:space-between;gap:5px;flex-wrap:wrap;}',
      '.pkr-bet-pill{display:inline-flex;align-items:center;gap:4px;padding:2px 8px;border-radius:999px;font-family:var(--mono);font-size:10px;font-weight:800;background:rgba(250,204,21,0.18);border:1px solid rgba(250,204,21,0.58);color:#fef08a;}',
      '.pkr-act-tag{font-size:10px;font-weight:800;padding:2px 7px;border-radius:999px;background:rgba(255,255,255,0.09);color:#cbd5e1;white-space:nowrap;max-width:100%;overflow:hidden;text-overflow:ellipsis;}',
      '.pkr-act-tag.win{background:rgba(52,211,153,0.24);border:1px solid rgba(52,211,153,0.68);color:#bbf7d0;}',
      '.pkr-act-tag.allin{background:rgba(249,115,22,0.28);border:1px solid rgba(251,146,60,0.72);color:#ffedd5;}',

      /* ── Центр стола: банк и 5 общих карт ── */
      '.pkr-board-center{position:relative;z-index:2;display:flex;flex-direction:column;align-items:center;gap:12px;padding:10px 6px;}',
      '.pkr-pot-wrap{display:flex;flex-direction:column;align-items:center;gap:6px;}',
      '.pkr-pot-pill{display:inline-flex;align-items:center;gap:8px;padding:7px 18px;border-radius:999px;background:linear-gradient(135deg,rgba(15,23,42,0.92),rgba(30,41,59,0.92));border:2px solid rgba(250,204,21,0.76);box-shadow:0 8px 24px rgba(0,0,0,0.45),0 0 22px rgba(250,204,21,0.26);font-family:var(--display);font-size:14px;font-weight:800;color:#fef08a;}',
      '.pkr-sidepots{display:flex;gap:6px;flex-wrap:wrap;justify-content:center;}',
      '.pkr-sidepot-chip{font-family:var(--mono);font-size:10px;font-weight:700;padding:2px 8px;border-radius:999px;background:rgba(4,19,12,0.7);border:1px solid rgba(250,204,21,0.38);color:#fde68a;}',

      '.pkr-comm-row{display:flex;align-items:center;justify-content:center;gap:9px;flex-wrap:wrap;}',
      '.pkr-slot{width:76px;height:108px;border-radius:12px;border:2px solid rgba(250,204,21,0.34);background:rgba(3,20,12,0.42);box-shadow:inset 0 0 18px rgba(0,0,0,0.46);display:flex;align-items:center;justify-content:center;position:relative;}',
      '.pkr-slot-empty-mark{font-size:20px;opacity:0.2;color:#fef08a;user-select:none;}',

      /* ── Глянцевые игральные карты ── */
      '.pkr-card{position:relative;width:74px;height:106px;border-radius:11px;border:1.5px solid #cbd5e1;background:linear-gradient(165deg,#ffffff 0%,#f8fafc 62%,#e2e8f0 100%);color:#0f172a;box-shadow:0 8px 18px rgba(0,0,0,0.48),inset 0 1px 0 #ffffff;display:flex;align-items:center;justify-content:center;user-select:none;overflow:hidden;animation:pkrDealPop 0.22s cubic-bezier(0.22,1,0.36,1);}',
      '@keyframes pkrDealPop{from{transform:scale(0.84) translateY(-8px);opacity:0.4;}to{transform:scale(1) translateY(0);opacity:1;}}',
      '.pkr-card::before{content:"";position:absolute;inset:0;background:linear-gradient(135deg,rgba(255,255,255,0.45) 0%,transparent 48%,rgba(15,23,42,0.06) 100%);pointer-events:none;}',
      '.pkr-card.red{color:#dc2626;}',
      '.pkr-card.hi{border:2.5px solid #facc15;box-shadow:0 0 0 2px rgba(250,204,21,0.45),0 10px 24px rgba(250,204,21,0.36);}',
      '.pkr-card.lg{width:88px;height:126px;border-radius:13px;}',
      '.pkr-card.sm{width:40px;height:56px;border-radius:7px;border-width:1px;}',
      '.pkr-card-tl,.pkr-card-br{position:absolute;display:flex;flex-direction:column;align-items:center;line-height:0.95;font-weight:900;}',
      '.pkr-card-tl{top:5px;left:6px;}',
      '.pkr-card-br{bottom:5px;right:6px;transform:rotate(180deg);}',
      '.pkr-card-rk{font-family:var(--display);font-size:14px;letter-spacing:-0.05em;}',
      '.pkr-card-su{font-size:13px;}',
      '.pkr-card-mid{font-size:34px;line-height:1;filter:drop-shadow(0 1px 1px rgba(0,0,0,0.12));}',
      '.pkr-card.lg .pkr-card-rk{font-size:17px;}',
      '.pkr-card.lg .pkr-card-su{font-size:15px;}',
      '.pkr-card.lg .pkr-card-mid{font-size:42px;}',
      '.pkr-card.sm .pkr-card-tl{top:3px;left:3px;}',
      '.pkr-card.sm .pkr-card-br{display:none;}',
      '.pkr-card.sm .pkr-card-rk{font-size:10px;}',
      '.pkr-card.sm .pkr-card-su{font-size:9px;}',
      '.pkr-card.sm .pkr-card-mid{font-size:18px;margin-top:8px;}',

      /* ── Рубашка карты ── */
      '.pkr-back{width:40px;height:56px;border-radius:7px;border:2px solid #f8fafc;background:repeating-linear-gradient(45deg,#7f1d1d 0,#7f1d1d 4px,#991b1b 4px,#991b1b 8px);box-shadow:0 5px 12px rgba(0,0,0,0.48),inset 0 0 0 2px rgba(250,204,21,0.52);display:grid;place-items:center;position:relative;overflow:hidden;}',
      '.pkr-back::after{content:"♦";font-size:14px;color:rgba(250,204,21,0.72);}',

      '.pkr-ticker{position:relative;z-index:2;width:100%;max-width:680px;margin:0 auto;padding:8px 14px;border-radius:12px;background:rgba(4,16,10,0.72);border:1px solid rgba(255,255,255,0.14);font-size:12px;font-weight:700;color:#d1fae5;text-align:center;}',
      '.pkr-showdown-banner{position:relative;z-index:2;width:100%;max-width:680px;margin:0 auto;padding:12px 16px;border-radius:15px;background:linear-gradient(135deg,rgba(16,185,129,0.28),rgba(250,204,21,0.22));border:2px solid rgba(250,204,21,0.75);box-shadow:0 10px 28px rgba(0,0,0,0.4);text-align:center;display:flex;flex-direction:column;gap:5px;}',

      /* ── Панель героя и ставок ── */
      '.pkr-hero-panel{display:grid;grid-template-columns:auto minmax(0,1fr);gap:16px;align-items:center;}',
      '.pkr-hero-cards-box{display:flex;flex-direction:column;align-items:center;gap:8px;}',
      '.pkr-hero-cards{display:flex;align-items:center;gap:10px;}',
      '.pkr-hand-badge{display:inline-flex;align-items:center;gap:6px;padding:5px 12px;border-radius:999px;font-size:12px;font-weight:800;background:linear-gradient(135deg,rgba(16,185,129,0.24),rgba(250,204,21,0.2));border:1.5px solid rgba(52,211,153,0.62);color:#ecfdf5;white-space:nowrap;}',
      '.pkr-controls-col{display:flex;flex-direction:column;gap:10px;min-width:0;}',
      '.pkr-action-row{display:flex;flex-wrap:wrap;gap:8px;align-items:center;}',
      '.pkr-raise-box{padding:10px 12px;border-radius:14px;background:rgba(5,11,24,0.72);border:1px solid rgba(250,204,21,0.34);display:flex;flex-direction:column;gap:8px;}',
      '.pkr-preset-row{display:flex;flex-wrap:wrap;gap:6px;align-items:center;justify-content:space-between;}',
      '.pkr-slider-row{display:flex;align-items:center;gap:10px;}',
      '.pkr-range{flex:1;accent-color:#facc15;cursor:pointer;height:6px;}',
      '.pkr-range-val{font-family:var(--mono);font-size:14px;font-weight:800;color:#fde047;min-width:70px;text-align:right;}',

      '.pkr-podium{text-align:center;padding:24px 18px;border-radius:20px;border:2px solid rgba(250,204,21,0.72);background:radial-gradient(85% 95% at 50% 0%,rgba(16,185,129,0.32),rgba(13,20,39,0.95));box-shadow:0 18px 44px rgba(0,0,0,0.45);}',
      '.pkr-rank-row{display:flex;align-items:center;gap:10px;padding:10px 13px;border-radius:12px;background:rgba(255,255,255,0.05);border:1px solid rgba(255,255,255,0.1);font-size:13px;font-weight:700;}',
      '.pkr-rank-row.first{background:rgba(250,204,21,0.16);border-color:rgba(250,204,21,0.58);}',

      '@media (max-width:740px){.pkr-hero-panel{grid-template-columns:1fr;justify-items:center;}.pkr-controls-col{width:100%;}.pkr-slot{width:56px;height:80px;}.pkr-card{width:54px;height:78px;}.pkr-card-rk{font-size:11px;}.pkr-card-su{font-size:10px;}.pkr-card-mid{font-size:24px;}.pkr-card.lg{width:74px;height:106px;}.pkr-card.lg .pkr-card-mid{font-size:32px;}.pkr-seat{min-width:132px;flex:1 1 132px;}}'
    ].join('');
    document.head.appendChild(st);
  }

  var SUITS = {
    spades: { sym: '♠', red: false },
    hearts: { sym: '♥', red: true },
    clubs: { sym: '♣', red: false },
    diamonds: { sym: '♦', red: true }
  };

  var RANKS = {
    2: '2', 3: '3', 4: '4', 5: '5', 6: '6', 7: '7', 8: '8', 9: '9', 10: '10',
    11: 'J', 12: 'Q', 13: 'K', 14: 'A'
  };

  var STREET_LABELS = {
    preflop: 'Префлоп',
    flop: 'Флоп',
    turn: 'Тёрн',
    river: 'Ривер',
    showdown: 'Вскрытие'
  };

  var lastSig = null;
  var prevStreet = null;
  var prevHandNum = -1;
  var prevActionTs = 0;
  var raiseDraft = 0;
  var raiseContextKey = '';

  function fmtNum(n) {
    return String(Math.floor(Number(n) || 0)).replace(/\B(?=(\d{3})+(?!\d))/g, ' ');
  }

  function renderCardHtml(card, sizeCls, highlighted) {
    var su = SUITS[card.suit] || { sym: '♠', red: false };
    var rk = RANKS[card.rank] || String(card.rank);
    var cls = 'pkr-card' + (sizeCls ? ' ' + sizeCls : '') + (su.red ? ' red' : '') + (highlighted ? ' hi' : '');
    return '<div class="' + cls + '">' +
      '<div class="pkr-card-tl"><span class="pkr-card-rk">' + API.esc(rk) + '</span><span class="pkr-card-su">' + su.sym + '</span></div>' +
      '<div class="pkr-card-mid">' + su.sym + '</div>' +
      '<div class="pkr-card-br"><span class="pkr-card-rk">' + API.esc(rk) + '</span><span class="pkr-card-su">' + su.sym + '</span></div>' +
    '</div>';
  }

  function renderCardBackHtml() {
    return '<div class="pkr-back"></div>';
  }

  function computeSig(snap) {
    var playersBrief = (snap.players || []).map(function (p) {
      return [p.playerId, p.name, p.avatar, p.color, p.connected, p.isHost];
    });
    return JSON.stringify({
      hostId: snap.hostId,
      players: playersBrief,
      game: snap.game
    });
  }

  function handleTransitions(g, meId) {
    if (prevStreet !== null && g.street !== prevStreet) {
      if (g.street === 'flop' || g.street === 'turn' || g.street === 'river') {
        API.sfx.reveal();
      } else if (g.street === 'showdown') {
        var myWon = false;
        (g.seats || []).forEach(function (s) {
          if (s.playerId === meId && s.wonAmount > 0) myWon = true;
        });
        if (myWon) API.sfx.win();
        else API.sfx.reveal();
      } else if (g.street === 'finished') {
        API.sfx.win();
      }
    }
    if (g.lastAction && g.lastAction.ts && g.lastAction.ts !== prevActionTs && prevActionTs !== 0) {
      if (g.lastAction.type === 'raise' || g.lastAction.type === 'all_in') API.sfx.pop();
      else if (g.lastAction.type === 'call' || g.lastAction.type === 'check') API.sfx.click();
    }
    prevStreet = g.street;
    prevHandNum = g.handNumber;
    if (g.lastAction && g.lastAction.ts) prevActionTs = g.lastAction.ts;
  }

  function syncRaiseDraft(g) {
    var ctxKey = g.handNumber + '|' + g.street + '|' + g.currentBet + '|' + g.currentTurnId;
    if (ctxKey !== raiseContextKey) {
      raiseContextKey = ctxKey;
      raiseDraft = g.minRaiseTo || 0;
    }
    if (raiseDraft < g.minRaiseTo) raiseDraft = g.minRaiseTo;
    if (raiseDraft > g.maxRaiseTo) raiseDraft = g.maxRaiseTo;
  }

  function renderLobby(snap, g, meId, isHost) {
    var cfg = g.config || { startingStack: 2500, smallBlind: 25, bigBlind: 50, autoRebuy: true };
    var seats = g.seats || [];
    var canStart = isHost && seats.length >= 2;

    var stackOpts = [1000, 2500, 5000].map(function (v) {
      return '<button type="button" class="' + (cfg.startingStack === v ? 'active' : '') + '"' +
        (isHost ? '' : ' disabled') + ' data-pkr-cfg="stack" data-val="' + v + '">' + fmtNum(v) + '</button>';
    }).join('');

    var blindOpts = [10, 25, 50].map(function (sb) {
      return '<button type="button" class="' + (cfg.smallBlind === sb ? 'active' : '') + '"' +
        (isHost ? '' : ' disabled') + ' data-pkr-cfg="sb" data-val="' + sb + '">' + sb + ' / ' + (sb * 2) + '</button>';
    }).join('');

    var rebuyOpts =
      '<button type="button" class="' + (cfg.autoRebuy ? 'active' : '') + '"' + (isHost ? '' : ' disabled') + ' data-pkr-cfg="rebuy" data-val="true">♻️ Авто-докупка</button>' +
      '<button type="button" class="' + (!cfg.autoRebuy ? 'active' : '') + '"' + (isHost ? '' : ' disabled') + ' data-pkr-cfg="rebuy" data-val="false">🏆 На выбывание</button>';

    var rosterHtml = seats.map(function (s, idx) {
      var isMe = s.playerId === meId;
      return '<div class="pkr-rank-row' + (isMe ? ' first' : '') + '">' +
        '<span class="p-badge">#' + (idx + 1) + '</span>' +
        '<span class="pr-av" style="background:' + API.esc(s.color) + '">' + API.esc(s.avatar) + '</span>' +
        '<span style="flex:1">' + API.esc(s.name) + (isMe ? ' (ты)' : '') + '</span>' +
        '<span class="pkr-stack">🪙 ' + fmtNum(cfg.startingStack) + '</span>' +
      '</div>';
    }).join('');

    return '<div class="pkr-wrap">' +
      '<div class="p-card p-card-glow">' +
        '<div class="p-between">' +
          '<div>' +
            '<h1 class="p-h1">💎 Покер Техасский Холдем</h1>' +
            '<p class="p-sub">VIP-стол на 2–8 игроков: честный 7-карточный оценщик, сайд-поты, хедз-ап блайнды и таймер 30с.</p>' +
          '</div>' +
          '<span class="p-badge">👥 ' + seats.length + ' / 8</span>' +
        '</div>' +
        '<div style="margin-top:12px">' + API.inviteBarHtml() + '</div>' +
      '</div>' +

      '<div class="p-card">' +
        '<div class="p-grid-3">' +
          '<div><span class="p-label">Стартовый стек</span><div class="p-seg">' + stackOpts + '</div></div>' +
          '<div><span class="p-label">Блайнды (SB / BB)</span><div class="p-seg">' + blindOpts + '</div></div>' +
          '<div><span class="p-label">При обнулении стека</span><div class="p-seg">' + rebuyOpts + '</div></div>' +
        '</div>' +
        '<div style="margin-top:14px;display:flex;flex-direction:column;gap:8px">' +
          '<span class="p-label">Игроки за столом</span>' +
          (rosterHtml || '<div class="p-sub">Ожидание игроков...</div>') +
        '</div>' +
        '<div class="p-row" style="margin-top:16px">' +
          (isHost
            ? '<button type="button" class="p-btn p-btn-gold p-btn-lg" data-pkr-start="1"' + (canStart ? '' : ' disabled') + '>💎 Раздать карты</button>'
            : '<span class="p-badge">⏳ Ждём, пока хост раздаст карты...</span>') +
          (seats.length < 2 ? '<span class="p-sub">Позови хотя бы ещё одного игрока!</span>' : '') +
        '</div>' +
      '</div>' +
    '</div>';
  }

  function renderSeatCard(s, meId, showBestIds) {
    var isMe = s.playerId === meId;
    var cls = 'pkr-seat' +
      (isMe ? ' me' : '') +
      (s.isTurn ? ' turn' : '') +
      (s.allIn && !s.folded ? ' allin' : '') +
      (s.wonAmount > 0 ? ' winner' : '') +
      (s.folded || s.out ? ' folded' : '');

    var badges = '';
    if (s.isDealer) badges += '<span class="pkr-pos-chip d" title="Дилер">D</span>';
    if (s.isSmallBlind) badges += '<span class="pkr-pos-chip sb" title="Малый блайнд">SB</span>';
    if (s.isBigBlind) badges += '<span class="pkr-pos-chip bb" title="Большой блайнд">BB</span>';

    var cardsHtml = '';
    if (s.holeCards && s.holeCards.length > 0) {
      cardsHtml = s.holeCards.map(function (c) {
        return renderCardHtml(c, 'sm', showBestIds[c.id] === true);
      }).join('');
    } else if (s.hasHoleCards) {
      cardsHtml = renderCardBackHtml() + renderCardBackHtml();
    } else {
      cardsHtml = '<span style="font-size:11px;color:#64748b">' + (s.out ? 'Вне раздачи' : 'Сбросил') + '</span>';
    }

    var tagHtml = '';
    if (s.wonAmount > 0) {
      tagHtml = '<span class="pkr-act-tag win">🏆 +' + fmtNum(s.wonAmount) + (s.showdownHandName ? ' · ' + API.esc(s.showdownHandName) : '') + '</span>';
    } else if (s.showdownHandName) {
      tagHtml = '<span class="pkr-act-tag">' + API.esc(s.showdownHandName) + '</span>';
    } else if (s.allIn && !s.folded) {
      tagHtml = '<span class="pkr-act-tag allin">🔥 ALL-IN</span>';
    } else if (s.lastActionLabel) {
      tagHtml = '<span class="pkr-act-tag">' + API.esc(s.lastActionLabel) + '</span>';
    }

    return '<div class="' + cls + '">' +
      '<div class="pkr-seat-head">' +
        '<span class="pr-av" style="background:' + API.esc(s.color) + '">' + API.esc(s.avatar) + '</span>' +
        '<span class="pkr-seat-name">' + API.esc(s.name) + (isMe ? ' (ты)' : '') + '</span>' +
        '<div class="pkr-pos-badges">' + badges + '</div>' +
      '</div>' +
      '<div class="pkr-chips-row">' +
        '<span class="pkr-stack">🪙 ' + fmtNum(s.chips) + '</span>' +
        (s.streetBet > 0 ? '<span class="pkr-bet-pill">Ставка ' + fmtNum(s.streetBet) + '</span>' : '') +
      '</div>' +
      '<div class="pkr-seat-cards">' + cardsHtml + '</div>' +
      (tagHtml ? '<div class="pkr-seat-foot">' + tagHtml + '</div>' : '') +
    '</div>';
  }

  function renderTable(snap, g, meId, isHost) {
    var seats = g.seats || [];
    var mySeat = null;
    var otherSeats = [];
    seats.forEach(function (s) {
      if (s.playerId === meId) mySeat = s;
      else otherSeats.push(s);
    });

    var bestMap = {};
    (g.myBestCardIds || []).forEach(function (cid) { bestMap[cid] = true; });

    // Arrange opponents around top arc
    var oppHtml = otherSeats.map(function (s) {
      return renderSeatCard(s, meId, {});
    }).join('');

    // Community cards (5 brass slots)
    var comm = g.communityCards || [];
    var watermarks = ['♠', '♥', '♣', '♦', '★'];
    var slotsHtml = '';
    for (var i = 0; i < 5; i++) {
      var card = comm[i];
      slotsHtml += '<div class="pkr-slot">' +
        (card
          ? renderCardHtml(card, '', bestMap[card.id] === true)
          : '<span class="pkr-slot-empty-mark">' + watermarks[i] + '</span>') +
      '</div>';
    }

    // Side pots pills
    var sidePotsHtml = '';
    if (g.sidePots && g.sidePots.length > 1) {
      sidePotsHtml = '<div class="pkr-sidepots">' + g.sidePots.map(function (sp, idx) {
        return '<span class="pkr-sidepot-chip">' + (idx === 0 ? 'Осн. банк' : 'Сайд-пот #' + idx) + ': ' + fmtNum(sp.amount) + '</span>';
      }).join('') + '</div>';
    }

    // Timer badge
    var timerHtml = '';
    if (g.turnEndsAtMs) {
      timerHtml = '<span class="p-timer" data-countdown-ms="' + g.turnEndsAtMs + '">⏱ ' + API.fmtTimer(API.timeLeftSec(g.turnEndsAtMs)) + '</span>';
    } else if (g.street === 'showdown' && g.nextHandAutoAtMs) {
      timerHtml = '<span class="p-timer" data-countdown-ms="' + g.nextHandAutoAtMs + '">⏱ ' + API.fmtTimer(API.timeLeftSec(g.nextHandAutoAtMs)) + '</span>';
    }

    // Showdown banner
    var showdownHtml = '';
    if (g.street === 'showdown') {
      var awardLines = (g.potAwards || []).map(function (aw) {
        var names = (aw.winnerIds || []).map(function (wid) {
          var found = seats.find(function (x) { return x.playerId === wid; });
          return found ? (found.avatar + ' ' + found.name) : 'Игрок';
        }).join(' & ');
        return '<div style="font-size:14px;font-weight:800;color:#fef08a">🏆 ' + API.esc(names) + ' забирает ' + fmtNum(aw.amount) + ' — <span style="color:#6ee7b7">' + API.esc(aw.handName) + '</span></div>';
      }).join('');
      showdownHtml = '<div class="pkr-showdown-banner">' +
        (awardLines || '<div style="font-weight:800">Раздача завершена!</div>') +
        '<div class="p-row" style="justify-content:center;margin-top:6px">' +
          '<button type="button" class="p-btn p-btn-gold" data-pkr-act="next_hand">🃏 Следующая раздача</button>' +
          (isHost ? '<button type="button" class="p-btn p-btn-ghost p-btn-sm" data-pkr-act="finish_game">🏁 Завершить стол</button>' : '') +
        '</div>' +
      '</div>';
    }

    // Hero bottom panel
    var heroCardsHtml = '';
    if (mySeat && mySeat.holeCards && mySeat.holeCards.length > 0) {
      heroCardsHtml = mySeat.holeCards.map(function (c) {
        return renderCardHtml(c, 'lg', bestMap[c.id] === true);
      }).join('');
    } else if (mySeat && mySeat.out) {
      heroCardsHtml = '<div class="p-badge">⏳ Ждёшь следующую раздачу</div>';
    } else {
      heroCardsHtml = '<div class="p-badge">👀 Режим зрителя</div>';
    }

    var myBadges = '';
    if (mySeat) {
      if (mySeat.isDealer) myBadges += '<span class="pkr-pos-chip d">D</span>';
      if (mySeat.isSmallBlind) myBadges += '<span class="pkr-pos-chip sb">SB</span>';
      if (mySeat.isBigBlind) myBadges += '<span class="pkr-pos-chip bb">BB</span>';
    }

    var controlsHtml = '';
    if (g.canAct && mySeat) {
      var halfPot = Math.max(g.minRaiseTo, Math.min(g.maxRaiseTo, g.currentBet + Math.max(g.config.bigBlind, Math.floor(g.pot / 2))));
      var fullPot = Math.max(g.minRaiseTo, Math.min(g.maxRaiseTo, g.currentBet + Math.max(g.config.bigBlind, g.pot)));
      var step = Math.max(10, Math.floor((g.config.smallBlind || 10) / 2));

      controlsHtml += '<div class="pkr-action-row">' +
        '<button type="button" class="p-btn p-btn-red" data-pkr-act="fold">🏳️ Фолд</button>' +
        (g.canCheck
          ? '<button type="button" class="p-btn p-btn-green" data-pkr-act="check">✅ Чек</button>'
          : '<button type="button" class="p-btn p-btn-blue" data-pkr-act="call">💵 Колл ' + fmtNum(Math.min(g.toCall, mySeat.chips)) + '</button>') +
        (g.canRaise
          ? '<button type="button" class="p-btn p-btn-gold" id="pkrRaiseSubmitBtn" data-pkr-raise-submit="1">⬆️ ' + (g.currentBet === 0 ? 'Бет ' : 'Рейз до ') + fmtNum(raiseDraft) + '</button>'
          : '') +
        '<button type="button" class="p-btn p-btn-primary" data-pkr-act="all_in">🔥 ALL-IN (' + fmtNum(mySeat.chips + mySeat.streetBet) + ')</button>' +
      '</div>';

      if (g.canRaise && g.maxRaiseTo > g.minRaiseTo) {
        controlsHtml += '<div class="pkr-raise-box">' +
          '<div class="pkr-preset-row">' +
            '<span class="p-label" style="margin:0">Размер ставки</span>' +
            '<div class="p-row" style="gap:6px">' +
              '<button type="button" class="p-btn p-btn-ghost p-btn-sm" data-pkr-preset="' + g.minRaiseTo + '">Мин (' + fmtNum(g.minRaiseTo) + ')</button>' +
              '<button type="button" class="p-btn p-btn-ghost p-btn-sm" data-pkr-preset="' + halfPot + '">½ Пота</button>' +
              '<button type="button" class="p-btn p-btn-ghost p-btn-sm" data-pkr-preset="' + fullPot + '">Пот</button>' +
              '<button type="button" class="p-btn p-btn-ghost p-btn-sm" data-pkr-preset="' + g.maxRaiseTo + '">ALL-IN</button>' +
            '</div>' +
          '</div>' +
          '<div class="pkr-slider-row">' +
            '<input type="range" class="pkr-range" id="pkrRaiseRange" min="' + g.minRaiseTo + '" max="' + g.maxRaiseTo + '" step="' + step + '" value="' + raiseDraft + '">' +
            '<span class="pkr-range-val" id="pkrRaiseVal">' + fmtNum(raiseDraft) + '</span>' +
          '</div>' +
        '</div>';
      }
    } else if (g.canRebuy) {
      controlsHtml = '<div class="pkr-action-row">' +
        '<button type="button" class="p-btn p-btn-green p-btn-lg" data-pkr-act="rebuy">💵 Докупить стек (+' + fmtNum(g.config.startingStack) + ')</button>' +
      '</div>';
    } else if (g.street !== 'showdown') {
      var curSeat = seats.find(function (x) { return x.playerId === g.currentTurnId; });
      controlsHtml = '<div class="p-badge">' +
        (curSeat ? ('⏳ Ход игрока ' + API.esc(curSeat.avatar) + ' ' + API.esc(curSeat.name) + '...') : '⏳ Подготовка раздачи...') +
      '</div>';
    }

    return '<div class="pkr-wrap">' +
      '<div class="pkr-table-shell">' +
        '<div class="pkr-oval-felt">' +
          '<div class="pkr-felt-top">' +
            '<div class="p-row" style="gap:7px">' +
              '<span class="pkr-street-pill">💎 ' + API.esc(STREET_LABELS[g.street] || g.street) + '</span>' +
              '<span class="pkr-blinds-pill">Раздача #' + g.handNumber + ' · ' + g.config.smallBlind + '/' + g.config.bigBlind + '</span>' +
            '</div>' +
            '<div class="p-row" style="gap:7px">' +
              timerHtml +
              (isHost && g.street !== 'showdown'
                ? '<button type="button" class="p-btn p-btn-ghost p-btn-sm" data-pkr-act="finish_game">🏁 Итоги</button>'
                : '') +
            '</div>' +
          '</div>' +

          '<div class="pkr-opp-ring">' + (oppHtml || '<div class="p-badge">Ожидание соперников...</div>') + '</div>' +

          '<div class="pkr-board-center">' +
            '<div class="pkr-pot-wrap">' +
              '<div class="pkr-pot-pill">🏆 БАНК: ' + fmtNum(g.pot) + '</div>' +
              sidePotsHtml +
            '</div>' +
            '<div class="pkr-comm-row">' + slotsHtml + '</div>' +
          '</div>' +

          showdownHtml +
          (g.lastAction ? '<div class="pkr-ticker">' + API.esc(g.lastAction.text) + '</div>' : '') +
        '</div>' +
      '</div>' +

      '<div class="p-card' + (g.canAct ? ' p-card-glow' : '') + '">' +
        '<div class="pkr-hero-panel">' +
          '<div class="pkr-hero-cards-box">' +
            '<div class="pkr-hero-cards">' + heroCardsHtml + '</div>' +
            (g.myHandHint ? '<span class="pkr-hand-badge">✨ ' + API.esc(g.myHandHint) + '</span>' : '') +
          '</div>' +
          '<div class="pkr-controls-col">' +
            (mySeat
              ? '<div class="p-between">' +
                  '<div class="p-row" style="gap:8px">' +
                    '<span class="pr-av" style="background:' + API.esc(mySeat.color) + '">' + API.esc(mySeat.avatar) + '</span>' +
                    '<strong style="font-size:14px">' + API.esc(mySeat.name) + '</strong>' +
                    '<div class="pkr-pos-badges">' + myBadges + '</div>' +
                    (mySeat.folded ? '<span class="p-badge">🏳️ Фолд</span>' : '') +
                    (mySeat.allIn && !mySeat.folded ? '<span class="pkr-act-tag allin">🔥 ALL-IN</span>' : '') +
                  '</div>' +
                  '<div class="p-row" style="gap:8px">' +
                    '<span class="pkr-stack" style="font-size:15px">🪙 ' + fmtNum(mySeat.chips) + '</span>' +
                    (mySeat.streetBet > 0 ? '<span class="pkr-bet-pill">В банке: ' + fmtNum(mySeat.streetBet) + '</span>' : '') +
                  '</div>' +
                '</div>'
              : '') +
            controlsHtml +
          '</div>' +
        '</div>' +
      '</div>' +
    '</div>';
  }

  function renderFinished(snap, g, meId, isHost) {
    var ranked = (g.seats || []).slice().sort(function (a, b) {
      return b.chips - a.chips;
    });
    var champ = ranked[0];

    var rowsHtml = ranked.map(function (s, idx) {
      var medal = idx === 0 ? '🥇' : idx === 1 ? '🥈' : idx === 2 ? '🥉' : ('#' + (idx + 1));
      return '<div class="pkr-rank-row' + (idx === 0 ? ' first' : '') + '">' +
        '<span style="font-size:16px;min-width:28px">' + medal + '</span>' +
        '<span class="pr-av" style="background:' + API.esc(s.color) + '">' + API.esc(s.avatar) + '</span>' +
        '<span style="flex:1">' + API.esc(s.name) + (s.playerId === meId ? ' (ты)' : '') + '</span>' +
        '<span class="p-badge">🏆 ' + s.handsWon + ' раздач</span>' +
        (s.rebuys > 0 ? '<span class="p-badge">♻️ ' + s.rebuys + '</span>' : '') +
        '<span class="pkr-stack">🪙 ' + fmtNum(s.chips) + '</span>' +
      '</div>';
    }).join('');

    return '<div class="pkr-wrap">' +
      '<div class="pkr-podium">' +
        '<div style="font-size:42px;margin-bottom:6px">👑</div>' +
        '<h1 class="p-h1">' + (champ ? (API.esc(champ.avatar) + ' ' + API.esc(champ.name) + ' — Чемпион стола!') : 'Покерный стол завершён') + '</h1>' +
        '<p class="p-sub">Сыграно раздач: ' + g.handNumber + (champ ? (' · Итоговый стек: ' + fmtNum(champ.chips)) : '') + '</p>' +
        '<div class="p-row" style="justify-content:center;margin-top:16px">' +
          (isHost
            ? '<button type="button" class="p-btn p-btn-gold p-btn-lg" data-pkr-act="rematch">🔁 Новая игра</button>' +
              '<button type="button" class="p-btn p-btn-ghost" data-pkr-act="to_lobby">🏠 В лобби</button>'
            : '<span class="p-badge">⏳ Ждём решения хоста...</span>') +
        '</div>' +
      '</div>' +
      '<div class="p-card" style="display:flex;flex-direction:column;gap:8px">' +
        '<span class="p-label">Итоговая таблица</span>' +
        rowsHtml +
      '</div>' +
    '</div>';
  }

  function bindEvents(root, g) {
    root.querySelectorAll('[data-pkr-cfg]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var key = btn.getAttribute('data-pkr-cfg');
        var raw = btn.getAttribute('data-val');
        var payload = {};
        if (key === 'stack') payload.startingStack = Number(raw);
        else if (key === 'sb') payload.smallBlind = Number(raw);
        else if (key === 'rebuy') payload.autoRebuy = raw === 'true';
        API.sfx.click();
        API.act('set_config', payload).catch(function () {});
      });
    });

    var startBtn = root.querySelector('[data-pkr-start]');
    if (startBtn) {
      startBtn.addEventListener('click', function () {
        API.sfx.reveal();
        API.act('start_game', {}).catch(function () {});
      });
    }

    root.querySelectorAll('[data-pkr-act]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        if (btn.disabled) return;
        var actName = btn.getAttribute('data-pkr-act');
        if (!actName) return;
        API.sfx.click();
        API.act(actName, {}).catch(function () {});
      });
    });

    var rangeEl = root.querySelector('#pkrRaiseRange');
    var valEl = root.querySelector('#pkrRaiseVal');
    var submitEl = root.querySelector('#pkrRaiseSubmitBtn');

    function updateRaiseUi(val) {
      raiseDraft = Math.max(g.minRaiseTo || 0, Math.min(g.maxRaiseTo || 0, Math.floor(Number(val) || 0)));
      if (rangeEl) rangeEl.value = String(raiseDraft);
      if (valEl) valEl.textContent = fmtNum(raiseDraft);
      if (submitEl) {
        submitEl.textContent = '⬆️ ' + (g.currentBet === 0 ? 'Бет ' : 'Рейз до ') + fmtNum(raiseDraft);
      }
    }

    if (rangeEl) {
      rangeEl.addEventListener('input', function () {
        updateRaiseUi(rangeEl.value);
      });
    }

    root.querySelectorAll('[data-pkr-preset]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        API.sfx.click();
        updateRaiseUi(btn.getAttribute('data-pkr-preset'));
      });
    });

    if (submitEl) {
      submitEl.addEventListener('click', function () {
        API.sfx.pop();
        if (raiseDraft >= g.maxRaiseTo) {
          API.act('all_in', {}).catch(function () {});
        } else {
          API.act('raise', { amount: raiseDraft }).catch(function () {});
        }
      });
    }
  }

  function renderPoker(root, snap) {
    ensureStyle();
    if (!root || !snap || !snap.game) return;
    var g = snap.game;
    var meId = API.me().playerId;
    handleTransitions(g, meId);
    syncRaiseDraft(g);

    var sig = computeSig(snap);
    if (sig === lastSig) return;
    lastSig = sig;

    var isHost = snap.hostId === meId;
    if (g.street === 'lobby') {
      root.innerHTML = renderLobby(snap, g, meId, isHost);
    } else if (g.street === 'finished') {
      root.innerHTML = renderFinished(snap, g, meId, isHost);
    } else {
      root.innerHTML = renderTable(snap, g, meId, isHost);
    }
    bindEvents(root, g);
  }

  API.registerRenderer('poker', {
    render: renderPoker
  });
})();
`;

export const MONOPOLY_CLIENT_SCRIPT = String.raw`(function () {
  var API = window.PARTY_API;
  if (!API) return;

  function ensureStyle() {
    if (document.getElementById('monopolyClientStyle')) return;
    var st = document.createElement('style');
    st.id = 'monopolyClientStyle';
    st.textContent = [
      '.mnp-wrap{display:flex;flex-direction:column;gap:14px;}',

      /* ── Полоса игроков-магнатов ── */
      '.mnp-players-bar{display:flex;flex-wrap:wrap;gap:8px;}',
      '.mnp-pl{flex:1 1 152px;min-width:142px;padding:9px 11px;border-radius:14px;background:rgba(13,20,39,0.88);border:1.5px solid rgba(255,255,255,0.12);display:flex;flex-direction:column;gap:5px;transition:transform 0.16s,border-color 0.2s,box-shadow 0.2s;}',
      '.mnp-pl.me{border-color:rgba(56,189,248,0.48);}',
      '.mnp-pl.turn{border-color:#facc15;box-shadow:0 0 0 2px rgba(250,204,21,0.36),0 0 22px rgba(250,204,21,0.24);transform:translateY(-2px);}',
      '.mnp-pl.bankrupt{opacity:0.44;filter:grayscale(0.7);}',
      '.mnp-pl-top{display:flex;align-items:center;gap:7px;min-width:0;}',
      '.mnp-pl-name{font-size:12px;font-weight:800;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;flex:1;}',
      '.mnp-pl-cash{font-family:var(--mono);font-size:14px;font-weight:800;color:#15803d;}',
      '.mnp-pl-sub{display:flex;align-items:center;justify-content:space-between;gap:6px;font-family:var(--mono);font-size:10px;color:#94a3b8;}',
      '.mnp-pl-dots{display:flex;flex-wrap:wrap;gap:3px;min-height:8px;}',
      '.mnp-pl-dot{width:10px;height:10px;border-radius:3px;border:1px solid rgba(255,255,255,0.55);}',

      /* ── 7x7 Периметровая доска Монополии ── */
      '.mnp-board-frame{padding:8px;border-radius:22px;background:linear-gradient(155deg,#0d2e1e 0%,#061810 100%);border:2px solid rgba(52,211,153,0.42);box-shadow:0 20px 50px rgba(0,0,0,0.55);}',
      '.mnp-board{display:grid;grid-template-columns:repeat(7,minmax(0,1fr));grid-template-rows:repeat(7,minmax(0,1fr));gap:4px;aspect-ratio:1 / 1;width:100%;max-width:780px;margin:0 auto;}',

      '.mnp-tile{position:relative;border-radius:10px;background:linear-gradient(180deg,rgba(20,31,54,0.95),rgba(11,18,34,0.98));border:1.5px solid rgba(255,255,255,0.16);display:flex;flex-direction:column;justify-content:space-between;overflow:hidden;cursor:pointer;user-select:none;transition:transform 0.12s,border-color 0.16s,box-shadow 0.16s;min-height:0;min-width:0;}',
      '.mnp-tile:hover{border-color:rgba(255,255,255,0.65);z-index:3;}',
      '.mnp-tile.selected{border-color:#facc15;box-shadow:0 0 0 2px rgba(250,204,21,0.65),0 0 18px rgba(250,204,21,0.35);z-index:4;}',
      '.mnp-tile.pending{border-color:#34d399;box-shadow:0 0 0 2px rgba(52,211,153,0.7),0 0 20px rgba(52,211,153,0.45);z-index:4;}',
      '.mnp-tile.mortgaged{opacity:0.65;}',
      '.mnp-tile.corner{background:radial-gradient(circle at 50% 35%,rgba(250,204,21,0.18),rgba(11,18,34,0.98));border-color:rgba(250,204,21,0.42);}',
      '.mnp-tile.corner-jail{background:radial-gradient(circle at 50% 35%,rgba(239,68,68,0.22),rgba(11,18,34,0.98));border-color:rgba(248,113,113,0.45);}',
      '.mnp-tile.corner-park{background:radial-gradient(circle at 50% 35%,rgba(34,197,94,0.22),rgba(11,18,34,0.98));border-color:rgba(52,211,153,0.48);}',

      '.mnp-bar{height:16px;width:100%;display:flex;align-items:center;justify-content:center;gap:1px;font-size:9px;line-height:1;padding:0 2px;flex-shrink:0;border-bottom:1px solid rgba(0,0,0,0.35);}',
      '.mnp-tile-body{flex:1;display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center;padding:2px 3px;gap:1px;min-height:0;}',
      '.mnp-tile-em{font-size:clamp(12px,1.8vw,18px);line-height:1;}',
      '.mnp-tile-nm{font-size:clamp(7.5px,0.95vw,10.5px);font-weight:800;line-height:1.1;color:#f1f5f9;word-break:break-word;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden;}',
      '.mnp-tile-pr{font-family:var(--mono);font-size:clamp(7.5px,0.9vw,10px);font-weight:700;color:#93c5fd;}',
      '.mnp-mort-tag{position:absolute;top:18px;left:50%;transform:translateX(-50%);padding:1px 4px;border-radius:4px;background:rgba(239,68,68,0.92);color:#fff;font-family:var(--mono);font-size:8px;font-weight:900;z-index:3;}',
      '.mnp-owner-foot{height:6px;width:100%;flex-shrink:0;}',

      /* ── Фишки игроков на клетках ── */
      '.mnp-tokens{position:absolute;inset:auto 2px 7px 2px;display:flex;flex-wrap:wrap;justify-content:center;gap:2px;pointer-events:none;z-index:5;}',
      '.mnp-tok{width:20px;height:20px;border-radius:999px;display:grid;place-items:center;font-size:11px;border:2px solid #ffffff;box-shadow:0 3px 8px rgba(0,0,0,0.68);line-height:1;}',
      '.mnp-tok.active{animation:mnpHop 0.7s ease-in-out infinite alternate;box-shadow:0 0 0 2px #facc15,0 4px 12px rgba(250,204,21,0.75);}',
      '@keyframes mnpHop{from{transform:translateY(0) scale(1);}to{transform:translateY(-4px) scale(1.14);}}',

      /* ── Центральный стол 5x5 внутри доски ── */
      '.mnp-center{grid-row:2 / 7;grid-column:2 / 7;border-radius:16px;padding:12px;background:radial-gradient(ellipse at 50% 35%,rgba(16,66,44,0.92),rgba(7,20,16,0.96));border:1.5px solid rgba(52,211,153,0.34);display:flex;flex-direction:column;justify-content:space-between;gap:8px;overflow:hidden;min-height:0;}',
      '.mnp-center-top{display:flex;align-items:center;justify-content:space-between;gap:6px;flex-wrap:wrap;}',
      '.mnp-pot-badge{display:inline-flex;align-items:center;gap:5px;padding:4px 9px;border-radius:999px;font-family:var(--mono);font-size:11px;font-weight:800;background:rgba(34,197,94,0.2);border:1px solid rgba(52,211,153,0.62);color:#bbf7d0;}',

      /* ── Кубики 2d6 ── */
      '.mnp-dice-stage{display:flex;align-items:center;justify-content:center;gap:12px;padding:4px 0;}',
      '.mnp-die{width:46px;height:46px;border-radius:11px;background:linear-gradient(145deg,#ffffff 0%,#e2e8f0 100%);border:2px solid #94a3b8;box-shadow:0 6px 14px rgba(0,0,0,0.48),inset 0 2px 0 #ffffff;display:grid;grid-template-columns:repeat(3,1fr);grid-template-rows:repeat(3,1fr);padding:6px;gap:2px;place-items:center;}',
      '.mnp-die.roll{animation:mnpDiePop 0.34s cubic-bezier(0.22,1,0.36,1);}',
      '@keyframes mnpDiePop{0%{transform:rotate(-28deg) scale(0.75);}60%{transform:rotate(12deg) scale(1.1);}100%{transform:rotate(0) scale(1);}}',
      '.mnp-pip{width:8px;height:8px;border-radius:50%;background:#0f172a;box-shadow:inset 0 1px 1px rgba(255,255,255,0.25);}',
      '.mnp-die-sum{font-family:var(--display);font-size:16px;font-weight:800;color:#fef08a;}',

      /* ── Карта Шанс / Казна ── */
      '.mnp-card-banner{padding:8px 10px;border-radius:12px;background:linear-gradient(135deg,rgba(250,204,21,0.2),rgba(168,85,247,0.2));border:1.5px solid rgba(250,204,21,0.62);font-size:11px;line-height:1.35;text-align:center;}',
      '.mnp-card-banner b{color:#fef08a;}',

      /* ── Блок контекстных действий в центре ── */
      '.mnp-center-act{display:flex;flex-direction:column;align-items:center;gap:7px;text-align:center;}',
      '.mnp-center-btns{display:flex;flex-wrap:wrap;justify-content:center;gap:6px;}',
      '.mnp-auc-box{width:100%;padding:9px 10px;border-radius:12px;background:rgba(15,23,42,0.88);border:1.5px solid rgba(250,204,21,0.68);display:flex;flex-direction:column;gap:6px;align-items:center;}',
      '.mnp-debt-box{width:100%;padding:9px 10px;border-radius:12px;background:rgba(127,29,29,0.45);border:1.5px solid #fb7185;display:flex;flex-direction:column;gap:6px;align-items:center;}',

      /* ── Лента событий внутри центра ── */
      '.mnp-feed{display:flex;flex-direction:column;gap:3px;max-height:84px;overflow-y:auto;padding:6px 8px;border-radius:10px;background:rgba(4,12,10,0.62);border:1px solid rgba(255,255,255,0.1);font-size:10.5px;line-height:1.35;}',
      '.mnp-ev{color:#cbd5e1;}',
      '.mnp-ev.good{color:#86efac;}',
      '.mnp-ev.bad{color:#fda4af;}',
      '.mnp-ev.card{color:#fde68a;}',
      '.mnp-ev.auction{color:#7dd3fc;}',

      /* ── Нижняя панель: Карточка улицы + Мои улицы ── */
      '.mnp-bottom-grid{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1.25fr);gap:12px;align-items:start;}',
      '.mnp-deed{border-radius:16px;overflow:hidden;background:rgba(13,20,39,0.92);border:1.5px solid rgba(255,255,255,0.16);display:flex;flex-direction:column;}',
      '.mnp-deed-head{padding:11px 14px;color:#fff;font-family:var(--display);font-size:13px;font-weight:800;display:flex;align-items:center;justify-content:space-between;gap:8px;text-shadow:0 2px 6px rgba(0,0,0,0.45);}',
      '.mnp-deed-body{padding:12px 14px;display:flex;flex-direction:column;gap:8px;font-size:12px;}',
      '.mnp-rent-grid{display:grid;grid-template-columns:1fr auto;gap:4px 10px;font-family:var(--mono);font-size:11px;padding:8px 10px;border-radius:10px;background:rgba(5,10,22,0.65);border:1px solid rgba(255,255,255,0.08);}',
      '.mnp-rent-grid .hi{color:#fde047;font-weight:800;}',

      '.mnp-prop-list{display:flex;flex-direction:column;gap:6px;max-height:270px;overflow-y:auto;}',
      '.mnp-prop-row{display:flex;align-items:center;gap:8px;padding:7px 9px;border-radius:11px;background:rgba(255,255,255,0.04);border:1px solid rgba(255,255,255,0.1);font-size:12px;flex-wrap:wrap;}',
      '.mnp-prop-swatch{width:12px;height:26px;border-radius:4px;flex-shrink:0;}',

      '.mnp-podium{text-align:center;padding:24px 18px;border-radius:20px;border:2px solid rgba(250,204,21,0.72);background:radial-gradient(85% 95% at 50% 0%,rgba(34,197,94,0.3),rgba(13,20,39,0.95));}',
      '.mnp-rank-row{display:flex;align-items:center;gap:10px;padding:10px 13px;border-radius:12px;background:rgba(255,255,255,0.05);border:1px solid rgba(255,255,255,0.1);font-size:13px;font-weight:700;}',
      '.mnp-rank-row.first{background:rgba(250,204,21,0.16);border-color:rgba(250,204,21,0.58);}',

      '@media (max-width:860px){.mnp-bottom-grid{grid-template-columns:1fr;}.mnp-board{gap:2px;}.mnp-bar{height:11px;font-size:7px;}.mnp-tok{width:15px;height:15px;font-size:9px;border-width:1.5px;}.mnp-center{padding:7px;gap:5px;}.mnp-die{width:34px;height:34px;padding:4px;}.mnp-pip{width:6px;height:6px;}.mnp-feed{max-height:56px;font-size:9.5px;}}'
    ].join('');
    document.head.appendChild(st);
  }

  var PIP_MAP = {
    1: [4],
    2: [0, 8],
    3: [0, 4, 8],
    4: [0, 2, 6, 8],
    5: [0, 2, 4, 6, 8],
    6: [0, 2, 3, 5, 6, 8]
  };

  var lastSig = null;
  var lastRoot = null;
  var lastRenderedSnap = null;
  var selectedTileIdx = null;
  var prevDiceTs = 0;
  var prevEventId = 0;
  var prevPhase = null;

  function fmtRub(n) {
    return String(Math.floor(Number(n) || 0)).replace(/\B(?=(\d{3})+(?!\d))/g, ' ') + '₽';
  }

  function renderDieHtml(val, anim) {
    var pips = PIP_MAP[val] || PIP_MAP[1];
    var cells = '';
    for (var i = 0; i < 9; i++) {
      cells += pips.indexOf(i) >= 0 ? '<span class="mnp-pip"></span>' : '<span></span>';
    }
    return '<div class="mnp-die' + (anim ? ' roll' : '') + '">' + cells + '</div>';
  }

  function renderHousesIcons(houses) {
    if (!houses || houses <= 0) return '';
    if (houses >= 5) return '🏨';
    var out = '';
    for (var i = 0; i < houses; i++) out += '🏠';
    return out;
  }

  function computeSig(snap) {
    var playersBrief = (snap.players || []).map(function (p) {
      return [p.playerId, p.name, p.avatar, p.color, p.connected, p.isHost];
    });
    return JSON.stringify({
      hostId: snap.hostId,
      players: playersBrief,
      game: snap.game,
      selectedTileIdx: selectedTileIdx
    });
  }

  function handleTransitions(g) {
    var diceJustRolled = g.lastDiceTs && g.lastDiceTs !== prevDiceTs && prevDiceTs !== 0;
    if (diceJustRolled) API.sfx.pop();
    if (prevPhase !== null && g.phase !== prevPhase) {
      if (g.phase === 'finished') API.sfx.win();
      else API.sfx.reveal();
    }
    var evs = g.events || [];
    var latestId = evs.length ? evs[evs.length - 1].id : 0;
    if (latestId > prevEventId && prevEventId !== 0 && !diceJustRolled) {
      var lastEv = evs[evs.length - 1];
      if (lastEv.kind === 'good') API.sfx.reveal();
      else if (lastEv.kind === 'bad') API.sfx.buzz();
    }
    prevDiceTs = g.lastDiceTs || 0;
    prevEventId = latestId;
    prevPhase = g.phase;
    return diceJustRolled;
  }

  function resolveDefaultSelectedTile(g, meId) {
    if (g.turnStage === 'await_buy' && g.pendingTileIndex !== null) return g.pendingTileIndex;
    if (g.turnStage === 'auction' && g.auction) return g.auction.tileIndex;
    if (selectedTileIdx !== null && selectedTileIdx >= 0 && selectedTileIdx < 24) return selectedTileIdx;
    var me = (g.playersState || []).find(function (p) { return p.playerId === meId; });
    if (me) return me.position;
    return 1;
  }

  function renderLobby(snap, g, meId, isHost) {
    var cfg = g.config || { startingCash: 1500, maxTurns: 60, freeParkingJackpot: true };
    var pls = g.playersState || [];
    var canStart = isHost && pls.length >= 2;

    var cashOpts = [1200, 1500, 2000].map(function (v) {
      return '<button type="button" class="' + (cfg.startingCash === v ? 'active' : '') + '"' +
        (isHost ? '' : ' disabled') + ' data-mnp-cfg="cash" data-val="' + v + '">' + fmtRub(v) + '</button>';
    }).join('');

    var turnOpts = [
      { v: 40, label: '⚡ 40 ходов' },
      { v: 60, label: '🎲 60 ходов' },
      { v: 0, label: '∞ До банкротства' }
    ].map(function (o) {
      return '<button type="button" class="' + (cfg.maxTurns === o.v ? 'active' : '') + '"' +
        (isHost ? '' : ' disabled') + ' data-mnp-cfg="turns" data-val="' + o.v + '">' + o.label + '</button>';
    }).join('');

    var parkOpts =
      '<button type="button" class="' + (cfg.freeParkingJackpot ? 'active' : '') + '"' + (isHost ? '' : ' disabled') + ' data-mnp-cfg="park" data-val="true">🅿️ Банк штрафов ВКЛ</button>' +
      '<button type="button" class="' + (!cfg.freeParkingJackpot ? 'active' : '') + '"' + (isHost ? '' : ' disabled') + ' data-mnp-cfg="park" data-val="false">Классика (0₽)</button>';

    var rosterHtml = pls.map(function (p, idx) {
      return '<div class="mnp-rank-row' + (p.playerId === meId ? ' first' : '') + '">' +
        '<span class="p-badge">#' + (idx + 1) + '</span>' +
        '<span class="pr-av" style="background:' + API.esc(p.color) + '">' + API.esc(p.avatar) + '</span>' +
        '<span style="flex:1">' + API.esc(p.name) + (p.playerId === meId ? ' (ты)' : '') + '</span>' +
        '<span class="mnp-pl-cash" style="font-size:13px">' + fmtRub(cfg.startingCash) + '</span>' +
      '</div>';
    }).join('');

    return '<div class="mnp-wrap">' +
      '<div class="p-card p-card-glow">' +
        '<div class="p-between">' +
          '<div>' +
            '<h1 class="p-h1">🎩 Монополия Онлайн</h1>' +
            '<p class="p-sub">Динамичная 24-клеточная доска 7×7 для 2–6 магнатов: улицы, монополии, отели, Шанс, Казна, тюрьма и живые аукционы!</p>' +
          '</div>' +
          '<span class="p-badge">👥 ' + pls.length + ' / 6</span>' +
        '</div>' +
        '<div style="margin-top:12px">' + API.inviteBarHtml() + '</div>' +
      '</div>' +

      '<div class="p-card">' +
        '<div class="p-grid-3">' +
          '<div><span class="p-label">Стартовый капитал</span><div class="p-seg">' + cashOpts + '</div></div>' +
          '<div><span class="p-label">Длительность партии</span><div class="p-seg">' + turnOpts + '</div></div>' +
          '<div><span class="p-label">Бесплатная парковка</span><div class="p-seg">' + parkOpts + '</div></div>' +
        '</div>' +
        '<div style="margin-top:14px;display:flex;flex-direction:column;gap:8px">' +
          '<span class="p-label">Игроки в комнате</span>' +
          (rosterHtml || '<div class="p-sub">Ожидание игроков...</div>') +
        '</div>' +
        '<div class="p-row" style="margin-top:16px">' +
          (isHost
            ? '<button type="button" class="p-btn p-btn-green p-btn-lg" data-mnp-start="1"' + (canStart ? '' : ' disabled') + '>🎩 Начать Монополию</button>'
            : '<span class="p-badge">⏳ Ждём старта от хоста...</span>') +
          (pls.length < 2 ? '<span class="p-sub">Нужно минимум 2 игрока!</span>' : '') +
        '</div>' +
      '</div>' +
    '</div>';
  }

  function renderPlayersStrip(g, meId) {
    var board = g.board || [];
    return '<div class="mnp-players-bar">' + (g.playersState || []).map(function (p) {
      var isMe = p.playerId === meId;
      var cls = 'mnp-pl' + (isMe ? ' me' : '') + (p.isTurn ? ' turn' : '') + (p.bankrupt ? ' bankrupt' : '');
      var dots = board.filter(function (t) { return t.ownerId === p.playerId; }).map(function (t) {
        return '<span class="mnp-pl-dot" title="' + API.esc(t.name) + '" style="background:' + API.esc(t.groupColor || '#38bdf8') + (t.mortgaged ? ';opacity:0.35' : '') + '"></span>';
      }).join('');

      var badges = '';
      if (p.bankrupt) badges += ' 💀 Банкрот';
      else if (p.inJail) badges += ' ⛓️ Тюрьма';
      if (p.jailFreeCards > 0) badges += ' 🔑×' + p.jailFreeCards;

      return '<div class="' + cls + '">' +
        '<div class="mnp-pl-top">' +
          '<span class="pr-av" style="background:' + API.esc(p.color) + '">' + API.esc(p.avatar) + '</span>' +
          '<span class="mnp-pl-name">' + API.esc(p.name) + (isMe ? ' (ты)' : '') + '</span>' +
          (p.isTurn ? '<span style="font-size:11px">🎲</span>' : '') +
        '</div>' +
        '<div class="mnp-pl-cash">' + fmtRub(p.cash) + '</div>' +
        '<div class="mnp-pl-sub"><span>Капитал: ' + fmtRub(p.netWorth) + '</span><span>' + API.esc(badges) + '</span></div>' +
        '<div class="mnp-pl-dots">' + (dots || '<span style="font-size:9px;color:#64748b">Нет улиц</span>') + '</div>' +
      '</div>';
    }).join('') + '</div>';
  }

  function renderTileCell(tile, playersByPos, ownersMap, curTurnId, activeSelIdx, g) {
    var isCorner = tile.type === 'start' || tile.type === 'jail' || tile.type === 'free_parking' || tile.type === 'go_to_jail';
    var cls = 'mnp-tile' +
      (isCorner ? ' corner' : '') +
      (tile.type === 'go_to_jail' || tile.type === 'jail' ? ' corner-jail' : '') +
      (tile.type === 'free_parking' ? ' corner-park' : '') +
      (tile.index === activeSelIdx ? ' selected' : '') +
      ((g.pendingTileIndex === tile.index || (g.auction && g.auction.tileIndex === tile.index)) ? ' pending' : '') +
      (tile.mortgaged ? ' mortgaged' : '');

    var owner = tile.ownerId ? ownersMap[tile.ownerId] : null;
    var barHtml = '';
    if (tile.groupColor) {
      barHtml = '<div class="mnp-bar" style="background:' + API.esc(tile.groupColor) + '">' + renderHousesIcons(tile.houses) + '</div>';
    }

    var subText = '';
    if (tile.price > 0) {
      subText = owner ? ('Аренда ' + tile.currentRent + '₽') : (tile.price + '₽');
    } else if (tile.type === 'free_parking' && g.config.freeParkingJackpot) {
      subText = fmtRub(g.freeParkingPot);
    } else if (tile.type === 'start') {
      subText = '+200₽';
    }

    var onTile = playersByPos[tile.index] || [];
    var tokensHtml = onTile.length
      ? '<div class="mnp-tokens">' + onTile.map(function (p) {
          return '<span class="mnp-tok' + (p.playerId === curTurnId ? ' active' : '') + '" title="' + API.esc(p.name) + '" style="background:' + API.esc(p.color) + '">' + API.esc(p.avatar) + '</span>';
        }).join('') + '</div>'
      : '';

    return '<div class="' + cls + '" style="grid-row:' + tile.row + ';grid-column:' + tile.col + '" data-mnp-tile="' + tile.index + '">' +
      barHtml +
      (tile.mortgaged ? '<span class="mnp-mort-tag">ЗАЛОГ</span>' : '') +
      '<div class="mnp-tile-body">' +
        '<div class="mnp-tile-em">' + API.esc(tile.emoji) + '</div>' +
        '<div class="mnp-tile-nm">' + API.esc(tile.shortName) + '</div>' +
        (subText ? '<div class="mnp-tile-pr">' + API.esc(subText) + '</div>' : '') +
      '</div>' +
      tokensHtml +
      '<div class="mnp-owner-foot" style="background:' + (owner ? API.esc(owner.color) : 'transparent') + '"></div>' +
    '</div>';
  }

  function renderCenterPanel(g, ownersMap, meId, isHost, diceAnim) {
    var curPlayer = g.currentTurnId ? ownersMap[g.currentTurnId] : null;
    var timerHtml = g.turnEndsAtMs
      ? '<span class="p-timer" style="padding:3px 9px;font-size:11px" data-countdown-ms="' + g.turnEndsAtMs + '">⏱ ' + API.fmtTimer(API.timeLeftSec(g.turnEndsAtMs)) + '</span>'
      : '';

    var turnLimitLabel = g.config.maxTurns > 0 ? (g.turnNumber + '/' + g.config.maxTurns) : ('#' + g.turnNumber);

    // Dice stage
    var d1 = g.lastDice ? g.lastDice[0] : 1;
    var d2 = g.lastDice ? g.lastDice[1] : 6;
    var isDouble = g.lastDice && d1 === d2;
    var diceHtml = '<div class="mnp-dice-stage">' +
      renderDieHtml(d1, diceAnim) +
      renderDieHtml(d2, diceAnim) +
      '<div style="display:flex;flex-direction:column;gap:2px">' +
        '<span class="mnp-die-sum">' + (g.lastDice ? ('= ' + (d1 + d2)) : '2d6') + '</span>' +
        (isDouble ? '<span class="p-badge" style="color:#fef08a;border-color:#facc15;padding:1px 6px;font-size:10px">⚡ ДУБЛЬ!</span>' : '') +
      '</div>' +
    '</div>';

    // Chance / Chest card banner
    var cardHtml = '';
    if (g.lastCard) {
      var deckName = g.lastCard.deck === 'chance' ? 'ШАНС' : 'КАЗНА';
      cardHtml = '<div class="mnp-card-banner">' +
        '<b>' + API.esc(g.lastCard.emoji) + ' ' + deckName + ': ' + API.esc(g.lastCard.title) + '</b> — ' + API.esc(g.lastCard.text) +
      '</div>';
    }

    // Context actions
    var actHtml = '';
    if (g.turnStage === 'auction' && g.auction) {
      var auc = g.auction;
      var aucTile = g.board[auc.tileIndex];
      var leader = auc.highestBidderId ? ownersMap[auc.highestBidderId] : null;
      var next10 = g.minAuctionBid;
      var next25 = Math.max(next10, auc.currentBid + 25);
      var next50 = Math.max(next10, auc.currentBid + 50);
      var me = ownersMap[meId];
      var myCash = me ? me.cash : 0;

      actHtml = '<div class="mnp-auc-box">' +
        '<div style="font-size:12px;font-weight:800;color:#fef08a">🔨 АУКЦИОН: ' + API.esc(aucTile ? aucTile.name : '') + '</div>' +
        '<div style="font-size:11px;color:#cbd5e1">' +
          (leader
            ? ('Лидирует ' + API.esc(leader.avatar) + ' ' + API.esc(leader.name) + ' — <b style="color:#4ade80">' + fmtRub(auc.currentBid) + '</b>')
            : ('Ставок пока нет (мин. ' + fmtRub(next10) + ')')) +
        '</div>' +
        '<div class="mnp-center-btns">' +
          (g.canBidAuction
            ? '<button type="button" class="p-btn p-btn-green p-btn-sm" data-mnp-bid="' + next10 + '">+' + fmtRub(next10) + '</button>' +
              (myCash >= next25 ? '<button type="button" class="p-btn p-btn-gold p-btn-sm" data-mnp-bid="' + next25 + '">' + fmtRub(next25) + '</button>' : '') +
              (myCash >= next50 ? '<button type="button" class="p-btn p-btn-primary p-btn-sm" data-mnp-bid="' + next50 + '">' + fmtRub(next50) + '</button>' : '')
            : '') +
          (g.canPassAuction
            ? '<button type="button" class="p-btn p-btn-ghost p-btn-sm" data-mnp-act="pass_auction">🚫 Пас</button>'
            : '<span class="p-badge">' + (auc.highestBidderId === meId ? '👑 Твоя ставка лидирует!' : '⏳ Наблюдаешь') + '</span>') +
        '</div>' +
      '</div>';
    } else if (g.turnStage === 'debt' && g.debt) {
      var debtor = ownersMap[g.debt.debtorId];
      actHtml = '<div class="mnp-debt-box">' +
        '<div style="font-size:12px;font-weight:800;color:#fecdd3">⚠️ ДОЛГ ' + fmtRub(g.debt.amount) + ' (' + API.esc(g.debt.reason) + ')</div>' +
        (g.isMyTurn
          ? '<div style="font-size:11px;color:#ffe4e6">Продай дома или заложи улицы ниже, затем оплати долг!</div>' +
            '<div class="mnp-center-btns">' +
              '<button type="button" class="p-btn p-btn-green p-btn-sm" data-mnp-act="pay_debt"' + (g.canPayDebt ? '' : ' disabled') + '>✅ Оплатить ' + fmtRub(g.debt.amount) + '</button>' +
              '<button type="button" class="p-btn p-btn-red p-btn-sm" data-mnp-act="declare_bankruptcy">🏳️ Банкротство</button>' +
            '</div>'
          : '<div style="font-size:11px;color:#ffe4e6">Ждём, пока ' + API.esc(debtor ? debtor.name : 'игрок') + ' соберёт деньги...</div>') +
      '</div>';
    } else if (g.isMyTurn) {
      var btns = '';
      if (g.canPayJail) {
        btns += '<button type="button" class="p-btn p-btn-gold p-btn-sm" data-mnp-act="pay_jail">💸 Залог 50₽</button>';
      }
      if (g.canUseJailCard) {
        btns += '<button type="button" class="p-btn p-btn-blue p-btn-sm" data-mnp-act="use_jail_card">🔑 Карта выхода</button>';
      }
      if (g.canRoll) {
        btns += '<button type="button" class="p-btn p-btn-green" data-mnp-act="roll_dice">🎲 ' + (g.canRollAgain ? 'Бросить ещё раз (дубль!)' : 'Бросить кубики') + '</button>';
      }
      if (g.turnStage === 'await_buy' && g.pendingTileIndex !== null) {
        var pt = g.board[g.pendingTileIndex];
        btns += '<button type="button" class="p-btn p-btn-green" data-mnp-act="buy_property"' + (g.canBuy ? '' : ' disabled') + '>🏠 Купить «' + API.esc(pt.shortName) + '» (' + fmtRub(pt.price) + ')</button>';
        btns += '<button type="button" class="p-btn p-btn-ghost p-btn-sm" data-mnp-act="decline_property">🔨 Аукцион / Отказ</button>';
      }
      if (g.canEndTurn) {
        btns += '<button type="button" class="p-btn p-btn-gold" data-mnp-act="end_turn">✅ Завершить ход</button>';
      }
      actHtml = '<div class="mnp-center-act"><div class="mnp-center-btns">' + btns + '</div></div>';
    } else {
      actHtml = '<div class="mnp-center-act"><span class="p-badge">⏳ Ход: ' +
        (curPlayer ? (API.esc(curPlayer.avatar) + ' ' + API.esc(curPlayer.name)) : '...') +
      '</span></div>';
    }

    // Event feed (latest 5 reversed so newest is visible)
    var evs = (g.events || []).slice(-5).reverse();
    var feedHtml = '<div class="mnp-feed">' + (evs.length
      ? evs.map(function (ev) {
          return '<div class="mnp-ev ' + API.esc(ev.kind) + '">' + API.esc(ev.text) + '</div>';
        }).join('')
      : '<div class="mnp-ev">События партии появятся здесь...</div>') + '</div>';

    return '<div class="mnp-center">' +
      '<div class="mnp-center-top">' +
        '<span class="p-badge">Ход ' + turnLimitLabel + '</span>' +
        (g.config.freeParkingJackpot ? '<span class="mnp-pot-badge">🅿️ ' + fmtRub(g.freeParkingPot) + '</span>' : '') +
        '<div class="p-row" style="gap:5px">' +
          timerHtml +
          (isHost ? '<button type="button" class="p-btn p-btn-ghost p-btn-sm" style="padding:3px 7px" data-mnp-act="finish_game" title="Завершить и подвести итоги">🏁</button>' : '') +
        '</div>' +
      '</div>' +
      diceHtml +
      cardHtml +
      actHtml +
      feedHtml +
    '</div>';
  }

  function renderDeedInspector(tile, ownersMap, meId) {
    if (!tile) return '';
    var owner = tile.ownerId ? ownersMap[tile.ownerId] : null;
    var headBg = tile.groupColor || '#1e293b';

    var bodyHtml = '';
    if (tile.type === 'street') {
      var r = tile.rents || [0, 0, 0, 0, 0, 0];
      bodyHtml =
        '<div class="p-between">' +
          '<span class="p-badge">Цена: ' + fmtRub(tile.price) + '</span>' +
          '<span class="p-badge">Дом: ' + fmtRub(tile.houseCost) + '</span>' +
          '<span class="p-badge">' + (owner ? ('Владелец: ' + API.esc(owner.avatar) + ' ' + API.esc(owner.name)) : 'Свободна') + '</span>' +
        '</div>' +
        '<div class="mnp-rent-grid">' +
          '<span>Базовая аренда</span><span class="' + (tile.houses === 0 ? 'hi' : '') + '">' + fmtRub(r[0]) + '</span>' +
          '<span>Монополия (2 улицы)</span><span>' + fmtRub(r[0] * 2) + '</span>' +
          '<span>🏠 1 дом</span><span class="' + (tile.houses === 1 ? 'hi' : '') + '">' + fmtRub(r[1]) + '</span>' +
          '<span>🏠🏠 2 дома</span><span class="' + (tile.houses === 2 ? 'hi' : '') + '">' + fmtRub(r[2]) + '</span>' +
          '<span>🏠🏠🏠 3 дома</span><span class="' + (tile.houses === 3 ? 'hi' : '') + '">' + fmtRub(r[3]) + '</span>' +
          '<span>🏠🏠🏠🏠 4 дома</span><span class="' + (tile.houses === 4 ? 'hi' : '') + '">' + fmtRub(r[4]) + '</span>' +
          '<span>🏨 Отель</span><span class="' + (tile.houses === 5 ? 'hi' : '') + '">' + fmtRub(r[5]) + '</span>' +
        '</div>';
    } else if (tile.type === 'station') {
      bodyHtml =
        '<div class="p-between">' +
          '<span class="p-badge">Цена: ' + fmtRub(tile.price) + '</span>' +
          '<span class="p-badge">' + (owner ? ('Владелец: ' + API.esc(owner.avatar) + ' ' + API.esc(owner.name)) : 'Свободен') + '</span>' +
        '</div>' +
        '<div class="mnp-rent-grid">' +
          '<span>1 Портал во владении</span><span>' + fmtRub(tile.rents[0]) + '</span>' +
          '<span>2 Портала во владении</span><span>' + fmtRub(tile.rents[1]) + '</span>' +
        '</div>';
    } else {
      var desc = tile.type === 'start'
        ? 'Проход через СТАРТ приносит +200₽, а точная остановка — ещё +100₽ бонусом!'
        : tile.type === 'jail'
          ? 'Если попал сюда по ходу — ты просто в гостях. Из тюрьмы можно выйти дублем, за 50₽ или картой.'
          : tile.type === 'free_parking'
            ? 'Все налоги и штрафы копятся здесь — вставший на клетку забирает весь банк!'
            : tile.type === 'go_to_jail'
              ? 'Отправляет фишку сразу на клетку Тюрьмы без бонуса за круг.'
              : tile.type === 'tax'
                ? 'Обязательный налог ' + fmtRub(tile.taxAmount) + ' в банк Бесплатной парковки.'
                : 'Тяни случайную карточку события — удача или подстава!';
      bodyHtml = '<p class="p-sub" style="margin:0">' + API.esc(desc) + '</p>';
    }

    var manageBtns = '';
    if (tile.ownerId === meId) {
      if (tile.canBuild) {
        manageBtns += '<button type="button" class="p-btn p-btn-green p-btn-sm" data-mnp-prop="build_house" data-idx="' + tile.index + '">🏗️ ' + (tile.houses === 4 ? 'Построить Отель' : 'Построить дом') + ' (-' + fmtRub(tile.houseCost) + ')</button>';
      }
      if (tile.canSellHouse) {
        manageBtns += '<button type="button" class="p-btn p-btn-ghost p-btn-sm" data-mnp-prop="sell_house" data-idx="' + tile.index + '">🏚️ Продать дом (+' + fmtRub(Math.floor(tile.houseCost / 2)) + ')</button>';
      }
      if (tile.canMortgage) {
        manageBtns += '<button type="button" class="p-btn p-btn-red p-btn-sm" data-mnp-prop="mortgage" data-idx="' + tile.index + '">🏦 Заложить (+' + fmtRub(tile.mortgageValue) + ')</button>';
      }
      if (tile.canUnmortgage) {
        manageBtns += '<button type="button" class="p-btn p-btn-blue p-btn-sm" data-mnp-prop="mortgage" data-idx="' + tile.index + '">🔓 Выкупить (-' + fmtRub(tile.unmortgageCost) + ')</button>';
      }
    }

    return '<div class="mnp-deed">' +
      '<div class="mnp-deed-head" style="background:' + API.esc(headBg) + '">' +
        '<span>' + API.esc(tile.emoji) + ' ' + API.esc(tile.name) + '</span>' +
        '<span>' + renderHousesIcons(tile.houses) + (tile.mortgaged ? ' 🔒' : '') + '</span>' +
      '</div>' +
      '<div class="mnp-deed-body">' +
        bodyHtml +
        (manageBtns ? '<div class="p-row" style="gap:6px;margin-top:4px">' + manageBtns + '</div>' : '') +
      '</div>' +
    '</div>';
  }

  function renderMyPortfolio(g, meId) {
    var mine = (g.board || []).filter(function (t) { return t.ownerId === meId; });
    var rows = mine.length
      ? mine.map(function (t) {
          return '<div class="mnp-prop-row">' +
            '<span class="mnp-prop-swatch" style="background:' + API.esc(t.groupColor || '#38bdf8') + '"></span>' +
            '<div style="flex:1;min-width:110px;cursor:pointer" data-mnp-tile="' + t.index + '">' +
              '<div style="font-weight:800">' + API.esc(t.name) + ' ' + renderHousesIcons(t.houses) + '</div>' +
              '<div style="font-size:10px;color:#94a3b8">' + (t.mortgaged ? 'В залоге' : ('Аренда: ' + fmtRub(t.currentRent))) + '</div>' +
            '</div>' +
            '<div class="p-row" style="gap:4px">' +
              (t.canBuild ? '<button type="button" class="p-btn p-btn-green p-btn-sm" data-mnp-prop="build_house" data-idx="' + t.index + '">+🏠 ' + fmtRub(t.houseCost) + '</button>' : '') +
              (t.canSellHouse ? '<button type="button" class="p-btn p-btn-ghost p-btn-sm" data-mnp-prop="sell_house" data-idx="' + t.index + '">-🏠</button>' : '') +
              (t.canMortgage ? '<button type="button" class="p-btn p-btn-red p-btn-sm" data-mnp-prop="mortgage" data-idx="' + t.index + '">Залог +' + fmtRub(t.mortgageValue) + '</button>' : '') +
              (t.canUnmortgage ? '<button type="button" class="p-btn p-btn-blue p-btn-sm" data-mnp-prop="mortgage" data-idx="' + t.index + '">Выкуп -' + fmtRub(t.unmortgageCost) + '</button>' : '') +
            '</div>' +
          '</div>';
        }).join('')
      : '<div class="p-sub">Пока у тебя нет купленных улиц. Бросай кубики и скупай районы!</div>';

    return '<div class="p-card" style="padding:14px">' +
      '<div class="p-between" style="margin-bottom:8px">' +
        '<span class="p-label" style="margin:0">🏘️ Мои владения (' + mine.length + ')</span>' +
        '<span class="p-sub" style="margin:0;font-size:11px">Клик по клетке на доске открывает карточку</span>' +
      '</div>' +
      '<div class="mnp-prop-list">' + rows + '</div>' +
    '</div>';
  }

  function renderPlaying(snap, g, meId, isHost, diceAnim) {
    var ownersMap = {};
    var playersByPos = {};
    (g.playersState || []).forEach(function (p) {
      ownersMap[p.playerId] = p;
      if (!p.bankrupt) {
        if (!playersByPos[p.position]) playersByPos[p.position] = [];
        playersByPos[p.position].push(p);
      }
    });

    var activeSelIdx = resolveDefaultSelectedTile(g, meId);
    var tilesHtml = (g.board || []).map(function (tile) {
      return renderTileCell(tile, playersByPos, ownersMap, g.currentTurnId, activeSelIdx, g);
    }).join('');

    var selTile = (g.board || [])[activeSelIdx] || null;

    return '<div class="mnp-wrap">' +
      renderPlayersStrip(g, meId) +
      '<div class="mnp-board-frame">' +
        '<div class="mnp-board">' +
          tilesHtml +
          renderCenterPanel(g, ownersMap, meId, isHost, diceAnim) +
        '</div>' +
      '</div>' +
      '<div class="mnp-bottom-grid">' +
        renderDeedInspector(selTile, ownersMap, meId) +
        renderMyPortfolio(g, meId) +
      '</div>' +
    '</div>';
  }

  function renderFinished(snap, g, meId, isHost) {
    var ranked = (g.playersState || []).slice().sort(function (a, b) {
      if (a.bankrupt !== b.bankrupt) return a.bankrupt ? 1 : -1;
      return b.netWorth - a.netWorth;
    });
    var winner = ranked[0];

    var rowsHtml = ranked.map(function (p, idx) {
      var medal = idx === 0 ? '🥇' : idx === 1 ? '🥈' : idx === 2 ? '🥉' : ('#' + (idx + 1));
      return '<div class="mnp-rank-row' + (idx === 0 ? ' first' : '') + '">' +
        '<span style="font-size:16px;min-width:28px">' + medal + '</span>' +
        '<span class="pr-av" style="background:' + API.esc(p.color) + '">' + API.esc(p.avatar) + '</span>' +
        '<span style="flex:1">' + API.esc(p.name) + (p.playerId === meId ? ' (ты)' : '') + (p.bankrupt ? ' 💀' : '') + '</span>' +
        '<span class="p-badge">🏘️ ' + p.propertyCount + ' ул.</span>' +
        '<span class="mnp-pl-cash" style="font-size:13px">' + fmtRub(p.netWorth) + '</span>' +
      '</div>';
    }).join('');

    return '<div class="mnp-wrap">' +
      '<div class="mnp-podium">' +
        '<div style="font-size:44px;margin-bottom:6px">🎩</div>' +
        '<h1 class="p-h1">' + (winner ? (API.esc(winner.avatar) + ' ' + API.esc(winner.name) + ' — Главный Магнат!') : 'Партия завершена') + '</h1>' +
        '<p class="p-sub">Ходов сыграно: ' + g.turnNumber + (winner ? (' · Итоговый капитал: ' + fmtRub(winner.netWorth)) : '') + '</p>' +
        '<div class="p-row" style="justify-content:center;margin-top:16px">' +
          (isHost
            ? '<button type="button" class="p-btn p-btn-green p-btn-lg" data-mnp-act="rematch">🔁 Реванш</button>' +
              '<button type="button" class="p-btn p-btn-ghost" data-mnp-act="to_lobby">🏠 В лобби</button>'
            : '<span class="p-badge">⏳ Ждём решения хоста...</span>') +
        '</div>' +
      '</div>' +
      '<div class="p-card" style="display:flex;flex-direction:column;gap:8px">' +
        '<span class="p-label">Итоговый рейтинг магнатов</span>' +
        rowsHtml +
      '</div>' +
    '</div>';
  }

  function bindEvents(root) {
    root.querySelectorAll('[data-mnp-cfg]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var key = btn.getAttribute('data-mnp-cfg');
        var raw = btn.getAttribute('data-val');
        var payload = {};
        if (key === 'cash') payload.startingCash = Number(raw);
        else if (key === 'turns') payload.maxTurns = Number(raw);
        else if (key === 'park') payload.freeParkingJackpot = raw === 'true';
        API.sfx.click();
        API.act('set_config', payload).catch(function () {});
      });
    });

    var startBtn = root.querySelector('[data-mnp-start]');
    if (startBtn) {
      startBtn.addEventListener('click', function () {
        API.sfx.reveal();
        API.act('start_game', {}).catch(function () {});
      });
    }

    root.querySelectorAll('[data-mnp-act]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        if (btn.disabled) return;
        var actName = btn.getAttribute('data-mnp-act');
        if (!actName) return;
        API.sfx.click();
        API.act(actName, {}).catch(function () {});
      });
    });

    root.querySelectorAll('[data-mnp-bid]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var amount = Number(btn.getAttribute('data-mnp-bid'));
        if (!amount) return;
        API.sfx.pop();
        API.act('bid', { amount: amount }).catch(function () {});
      });
    });

    root.querySelectorAll('[data-mnp-prop]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var actName = btn.getAttribute('data-mnp-prop');
        var idx = Number(btn.getAttribute('data-idx'));
        if (!actName || isNaN(idx)) return;
        API.sfx.click();
        API.act(actName, { tileIndex: idx }).catch(function () {});
      });
    });

    root.querySelectorAll('[data-mnp-tile]').forEach(function (el) {
      el.addEventListener('click', function () {
        var idx = Number(el.getAttribute('data-mnp-tile'));
        if (isNaN(idx)) return;
        API.sfx.click();
        selectedTileIdx = idx;
        if (lastRoot && lastRenderedSnap) renderMonopoly(lastRoot, lastRenderedSnap);
      });
    });
  }

  function renderMonopoly(root, snap) {
    ensureStyle();
    if (!root || !snap || !snap.game) return;
    lastRoot = root;
    lastRenderedSnap = snap;
    var g = snap.game;
    var meId = API.me().playerId;
    var diceAnim = handleTransitions(g);

    var sig = computeSig(snap);
    if (sig === lastSig) return;
    lastSig = sig;

    var isHost = snap.hostId === meId;
    if (g.phase === 'lobby') {
      root.innerHTML = renderLobby(snap, g, meId, isHost);
    } else if (g.phase === 'finished') {
      root.innerHTML = renderFinished(snap, g, meId, isHost);
    } else {
      root.innerHTML = renderPlaying(snap, g, meId, isHost, diceAnim);
    }
    bindEvents(root);
  }

  API.registerRenderer('monopoly', {
    render: renderMonopoly
  });
})();
`;
