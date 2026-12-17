/**
 * Клиентские модули рендеринга для карточных мультиплеерных игр «UNO» и «Дурак» (Переводной / Подкидной).
 * Подключаются через `renderPartyRoomPage` поверх единой оболочки `window.PARTY_API` (ES2020-safe, 0 зависимостей).
 */

export const UNO_CLIENT_SCRIPT = String.raw`(function () {
  var API = window.PARTY_API;
  if (!API) return;

  function ensureStyle() {
    API.injectStyle('unoClientStyle', [
      '.uno-wrap{display:flex;flex-direction:column;gap:14px;}',
      '.uno-lobby-stage{display:flex;flex-direction:column;align-items:center;gap:14px;text-align:center;padding:24px 18px;border-radius:24px;background:radial-gradient(ellipse at 50% 35%,rgba(20,104,80,0.92),rgba(8,38,30,0.96));border:3px solid rgba(255,255,255,0.84);box-shadow:inset 0 0 0 4px rgba(10,48,38,0.85),0 18px 42px rgba(0,0,0,0.46);}',
      '.uno-lobby-seats{display:flex;flex-wrap:wrap;justify-content:center;gap:8px;max-width:640px;}',
      '.uno-seat-chip{display:inline-flex;align-items:center;gap:7px;padding:6px 12px 6px 8px;border-radius:999px;background:rgba(6,28,22,0.82);border:1.5px solid rgba(255,255,255,0.42);font-size:12px;font-weight:800;color:#fff;}',
      '.uno-seat-chip.me{border-color:#fde047;box-shadow:0 0 0 2px rgba(250,204,21,0.28);}',
      '.uno-seat-chip.empty{background:rgba(6,28,22,0.36);border:1.5px dashed rgba(255,255,255,0.28);color:rgba(255,255,255,0.58);font-weight:700;padding:7px 12px;}',
      '.uno-opp-bar{display:flex;flex-wrap:wrap;gap:9px;align-items:stretch;}',
      '.uno-opp{position:relative;flex:1 1 150px;min-width:142px;max-width:240px;padding:10px 11px;border-radius:14px;background:rgba(8,40,31,0.9);border:1.5px solid rgba(255,255,255,0.24);display:flex;flex-direction:column;gap:7px;transition:transform 0.16s,border-color 0.2s,box-shadow 0.2s;}',
      '.uno-opp.me{background:rgba(12,56,44,0.94);border-color:rgba(250,204,21,0.62);}',
      '.uno-opp.turn{border-color:#fde047;box-shadow:0 0 0 2px rgba(250,204,21,0.34),0 0 24px rgba(250,204,21,0.28);transform:translateY(-2px);}',
      '.uno-opp.vuln{border-color:#ff4d6d;box-shadow:0 0 0 2px rgba(255,77,109,0.4),0 0 22px rgba(255,77,109,0.35);}',
      '.uno-opp-top{display:flex;align-items:center;gap:8px;min-width:0;}',
      '.uno-opp-name{font-size:12px;font-weight:800;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;flex:1;}',
      '.uno-opp-meta{display:flex;align-items:center;justify-content:space-between;gap:6px;flex-wrap:wrap;}',
      '.uno-cnt-pill{display:inline-flex;align-items:center;gap:4px;padding:3px 8px;border-radius:999px;font-family:var(--mono);font-size:11px;font-weight:800;background:rgba(255,255,255,0.09);border:1px solid rgba(255,255,255,0.16);color:#e2ecff;}',
      '.uno-cnt-pill.low{background:rgba(251,146,60,0.22);border-color:rgba(251,146,60,0.65);color:#fed7aa;}',
      '.uno-cnt-pill.one{background:rgba(244,63,94,0.26);border-color:#fb7185;color:#ffe4e6;}',
      '.uno-badge-uno{display:inline-flex;align-items:center;gap:3px;padding:2px 8px;border-radius:999px;font-family:var(--display);font-size:10px;font-weight:800;background:linear-gradient(135deg,#facc15,#f97316);color:#1f1002;box-shadow:0 0 12px rgba(250,204,21,0.45);}',
      '.uno-turn-dot{display:inline-flex;align-items:center;gap:4px;font-family:var(--mono);font-size:10px;font-weight:800;color:#fef08a;}',
      '.uno-catch-btn{width:100%;padding:6px 9px;border-radius:10px;border:1.5px solid #fda4af;background:linear-gradient(135deg,#ff2e55,#be123c);color:#fff;font-size:11px;font-weight:800;cursor:pointer;box-shadow:0 0 18px rgba(255,46,85,0.55);animation:unoFlash 0.55s ease-in-out infinite alternate;}',
      '.uno-catch-btn:hover{filter:brightness(1.12);transform:scale(1.02);}',
      '@keyframes unoFlash{from{box-shadow:0 0 10px rgba(255,46,85,0.45);transform:scale(1);}to{box-shadow:0 0 24px rgba(255,77,109,0.92);transform:scale(1.03);}}',

      '.uno-table{position:relative;overflow:hidden;border-radius:22px;padding:22px 18px 18px;border:2px solid rgba(255,255,255,0.34);background:rgba(8,38,30,0.92);display:flex;flex-direction:column;align-items:center;gap:16px;transition:box-shadow 0.45s ease,border-color 0.45s ease,background 0.45s ease;}',
      '.uno-table.col-red{border-color:rgba(244,63,94,0.75);background:radial-gradient(70% 80% at 50% 42%,rgba(239,68,68,0.34),rgba(8,34,26,0.95) 72%);box-shadow:0 16px 40px rgba(0,0,0,0.42),0 0 42px rgba(239,68,68,0.26);}',
      '.uno-table.col-blue{border-color:rgba(56,189,248,0.75);background:radial-gradient(70% 80% at 50% 42%,rgba(37,99,235,0.36),rgba(8,34,26,0.95) 72%);box-shadow:0 16px 40px rgba(0,0,0,0.42),0 0 42px rgba(59,130,246,0.28);}',
      '.uno-table.col-green{border-color:rgba(52,211,153,0.75);background:radial-gradient(70% 80% at 50% 42%,rgba(16,185,129,0.34),rgba(8,34,26,0.95) 72%);box-shadow:0 16px 40px rgba(0,0,0,0.42),0 0 42px rgba(16,185,129,0.26);}',
      '.uno-table.col-yellow{border-color:rgba(250,204,21,0.78);background:radial-gradient(70% 80% at 50% 42%,rgba(245,158,11,0.34),rgba(8,34,26,0.95) 72%);box-shadow:0 16px 40px rgba(0,0,0,0.42),0 0 42px rgba(250,204,21,0.26);}',

      '.uno-table-top{width:100%;display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;}',
      '.uno-dir-pill{display:inline-flex;align-items:center;gap:6px;padding:5px 11px;border-radius:999px;font-family:var(--mono);font-size:11px;font-weight:800;background:rgba(5,24,18,0.7);border:1px solid rgba(255,255,255,0.24);color:#ecfdf5;}',
      '.uno-color-pill{display:inline-flex;align-items:center;gap:7px;padding:6px 13px;border-radius:999px;font-size:12px;font-weight:800;border:1.5px solid rgba(255,255,255,0.34);box-shadow:0 6px 18px rgba(0,0,0,0.28);}',
      '.uno-color-pill.red{background:linear-gradient(135deg,rgba(239,68,68,0.88),rgba(185,28,28,0.92));color:#fff;}',
      '.uno-color-pill.blue{background:linear-gradient(135deg,rgba(59,130,246,0.88),rgba(29,78,216,0.92));color:#fff;}',
      '.uno-color-pill.green{background:linear-gradient(135deg,rgba(16,185,129,0.88),rgba(4,120,87,0.92));color:#fff;}',
      '.uno-color-pill.yellow{background:linear-gradient(135deg,rgba(250,204,21,0.95),rgba(217,119,6,0.94));color:#1c1102;}',

      '.uno-center-row{display:flex;align-items:center;justify-content:center;gap:clamp(18px,4vw,42px);flex-wrap:wrap;padding:6px 0;}',
      '.uno-pile-col{display:flex;flex-direction:column;align-items:center;gap:8px;}',
      '.uno-pile-cap{font-family:var(--mono);font-size:11px;font-weight:700;color:#d1fae5;}',

      /* ── Классическая глянцевая UNO-карта ── */
      '.uno-card{position:relative;width:82px;height:122px;border-radius:14px;border:3px solid rgba(255,255,255,0.92);padding:6px;display:flex;align-items:center;justify-content:center;user-select:none;overflow:hidden;box-shadow:0 10px 22px rgba(0,0,0,0.46),inset 0 1px 0 rgba(255,255,255,0.45);transition:transform 0.16s cubic-bezier(0.22,1,0.36,1),box-shadow 0.16s,filter 0.16s,opacity 0.16s;font-family:var(--display);color:#fff;}',
      '.uno-card::before{content:"";position:absolute;inset:0;background:linear-gradient(135deg,rgba(255,255,255,0.32) 0%,rgba(255,255,255,0.08) 38%,transparent 52%,rgba(0,0,0,0.18) 100%);pointer-events:none;z-index:2;}',
      '.uno-card-oval{position:absolute;width:86%;height:68%;border-radius:50%;transform:rotate(-24deg);border:2.5px solid rgba(255,255,255,0.82);background:rgba(255,255,255,0.16);box-shadow:inset 0 0 14px rgba(0,0,0,0.18);pointer-events:none;z-index:1;}',
      '.uno-card-tl,.uno-card-br{position:absolute;z-index:3;font-size:13px;font-weight:800;line-height:1;text-shadow:0 2px 4px rgba(0,0,0,0.55);}',
      '.uno-card-tl{top:6px;left:7px;}',
      '.uno-card-br{bottom:6px;right:7px;transform:rotate(180deg);}',
      '.uno-card-mid{position:relative;z-index:3;font-size:30px;font-weight:800;line-height:1;text-shadow:0 3px 8px rgba(0,0,0,0.52);letter-spacing:-0.03em;}',
      '.uno-card.c-red{background:linear-gradient(160deg,#ff4b5c 0%,#dc2626 54%,#991b1b 100%);}',
      '.uno-card.c-blue{background:linear-gradient(160deg,#38bdf8 0%,#2563eb 54%,#1e3a8a 100%);}',
      '.uno-card.c-green{background:linear-gradient(160deg,#34d399 0%,#059669 54%,#065f46 100%);}',
      '.uno-card.c-yellow{background:linear-gradient(160deg,#fde047 0%,#eab308 55%,#b45309 100%);color:#fff;}',
      '.uno-card.c-yellow .uno-card-mid,.uno-card.c-yellow .uno-card-tl,.uno-card.c-yellow .uno-card-br{text-shadow:0 2px 6px rgba(92,45,0,0.75);}',
      '.uno-card.c-wild{background:radial-gradient(circle at 25% 25%,rgba(239,68,68,0.82),transparent 46%),radial-gradient(circle at 78% 24%,rgba(59,130,246,0.85),transparent 46%),radial-gradient(circle at 24% 78%,rgba(16,185,129,0.82),transparent 46%),radial-gradient(circle at 78% 78%,rgba(250,204,21,0.88),transparent 46%),linear-gradient(160deg,#1e1b4b,#090d1e);}',
      '.uno-card.c-wild .uno-card-oval{background:rgba(9,13,30,0.58);border-color:rgba(255,255,255,0.9);}',

      '.uno-card-lg{width:116px;height:172px;border-radius:18px;border-width:4px;}',
      '.uno-card-lg .uno-card-tl,.uno-card-lg .uno-card-br{font-size:17px;}',
      '.uno-card-lg .uno-card-tl{top:9px;left:10px;}',
      '.uno-card-lg .uno-card-br{bottom:9px;right:10px;}',
      '.uno-card-lg .uno-card-mid{font-size:46px;}',
      '.uno-card-lg.ring-red{box-shadow:0 0 0 4px #ff4d6d,0 16px 34px rgba(239,68,68,0.5);}',
      '.uno-card-lg.ring-blue{box-shadow:0 0 0 4px #38bdf8,0 16px 34px rgba(37,99,235,0.5);}',
      '.uno-card-lg.ring-green{box-shadow:0 0 0 4px #34d399,0 16px 34px rgba(16,185,129,0.5);}',
      '.uno-card-lg.ring-yellow{box-shadow:0 0 0 4px #facc15,0 16px 34px rgba(245,158,11,0.5);}',

      /* ── Колода добора ── */
      '.uno-draw-btn{position:relative;padding:0;background:none;border:none;cursor:default;display:inline-flex;flex-direction:column;align-items:center;}',
      '.uno-draw-btn.can-draw{cursor:pointer;}',
      '.uno-draw-back{position:relative;width:110px;height:164px;border-radius:17px;border:4px solid rgba(255,255,255,0.9);background:linear-gradient(155deg,#1f2937 0%,#0f172a 60%,#020617 100%);display:flex;align-items:center;justify-content:center;box-shadow:-4px 4px 0 rgba(255,255,255,0.18),-8px 8px 0 rgba(255,255,255,0.08),0 14px 28px rgba(0,0,0,0.55);transition:transform 0.16s,box-shadow 0.16s,border-color 0.16s;overflow:hidden;}',
      '.uno-draw-oval{width:84%;height:62%;border-radius:50%;transform:rotate(-24deg);background:linear-gradient(135deg,#ef4444,#b91c1c);border:3px solid rgba(255,255,255,0.85);display:flex;align-items:center;justify-content:center;box-shadow:inset 0 0 18px rgba(0,0,0,0.35);}',
      '.uno-draw-logo{font-family:var(--display);font-size:24px;font-weight:800;color:#fde047;letter-spacing:0.03em;text-shadow:0 3px 0 #7f1d1d,0 5px 12px rgba(0,0,0,0.6);transform:rotate(6deg);}',
      '.uno-draw-btn.can-draw:hover .uno-draw-back{transform:translateY(-6px) scale(1.03);border-color:#fde047;box-shadow:-4px 8px 0 rgba(250,204,21,0.22),0 18px 34px rgba(250,204,21,0.32);}',
      '.uno-draw-btn.stack-alert .uno-draw-back{border-color:#ff4d6d;animation:unoFlash 0.6s infinite alternate;}',
      '.uno-stack-badge{position:absolute;top:-10px;right:-12px;z-index:5;padding:5px 10px;border-radius:999px;background:linear-gradient(135deg,#ff2e55,#f97316);color:#fff;font-family:var(--display);font-size:12px;font-weight:800;border:2px solid #fff;box-shadow:0 6px 18px rgba(244,63,94,0.65);white-space:nowrap;}',

      '.uno-toast-line{width:100%;padding:9px 13px;border-radius:12px;background:rgba(5,22,16,0.76);border:1px solid rgba(255,255,255,0.16);font-size:12px;font-weight:700;color:#ecfdf5;text-align:center;line-height:1.45;}',
      '.uno-turn-banner{padding:8px 14px;border-radius:12px;font-size:13px;font-weight:800;text-align:center;}',
      '.uno-turn-banner.mine{background:linear-gradient(135deg,rgba(250,204,21,0.22),rgba(249,115,22,0.2));border:1.5px solid rgba(250,204,21,0.72);color:#fef08a;}',
      '.uno-turn-banner.wait{background:rgba(255,255,255,0.06);border:1px solid rgba(255,255,255,0.16);color:#d1fae5;}',

      /* ── Веер руки игрока ── */
      '.uno-hand-box{display:flex;flex-direction:column;gap:12px;}',
      '.uno-hand-fan{display:flex;flex-wrap:wrap;justify-content:center;gap:8px;padding:14px 6px 6px;}',
      '.uno-hand-btn{padding:0;border:none;background:none;cursor:default;position:relative;}',
      '.uno-hand-btn.playable{cursor:pointer;}',
      '.uno-hand-btn.playable .uno-card{border-color:#ffffff;box-shadow:0 10px 24px rgba(0,0,0,0.48),0 0 0 2px rgba(255,255,255,0.45),0 0 18px rgba(255,255,255,0.24);}',
      '.uno-hand-btn.playable:hover .uno-card{transform:translateY(-16px) scale(1.07);box-shadow:0 18px 32px rgba(0,0,0,0.58),0 0 0 3px #ffffff,0 0 28px rgba(255,255,255,0.62);z-index:10;}',
      '.uno-hand-btn.playable:active .uno-card{transform:translateY(-8px) scale(1.03);}',
      '.uno-hand-btn.dimmed .uno-card{opacity:0.46;filter:saturate(0.68) brightness(0.84);}',
      '.uno-hand-btn.idle .uno-card{opacity:0.86;}',

      '.uno-call-btn{padding:10px 18px;border-radius:13px;border:2px solid #fef08a;background:linear-gradient(135deg,#f97316,#dc2626);color:#fff;font-family:var(--display);font-size:14px;font-weight:800;cursor:pointer;box-shadow:0 0 24px rgba(249,115,22,0.62);animation:unoPulseBtn 0.65s ease-in-out infinite alternate;}',
      '.uno-call-btn:hover{filter:brightness(1.1);transform:scale(1.04);}',
      '@keyframes unoPulseBtn{from{transform:scale(1);box-shadow:0 0 14px rgba(249,115,22,0.55);}to{transform:scale(1.06);box-shadow:0 0 28px rgba(250,204,21,0.85);}}',

      /* ── Оверлей выбора цвета дикой карты ── */
      '.uno-wild-overlay{position:fixed;inset:0;z-index:90;background:rgba(4,20,15,0.78);backdrop-filter:blur(10px);display:flex;align-items:center;justify-content:center;padding:16px;animation:unoFadeIn 0.16s ease;}',
      '@keyframes unoFadeIn{from{opacity:0;}to{opacity:1;}}',
      '.uno-wild-modal{width:min(420px,100%);padding:20px;border-radius:20px;background:#0a3026;border:2.5px solid rgba(255,255,255,0.82);box-shadow:0 24px 60px rgba(0,0,0,0.65);display:flex;flex-direction:column;gap:14px;text-align:center;}',
      '.uno-wild-grid{display:grid;grid-template-columns:1fr 1fr;gap:10px;}',
      '.uno-wild-pick{padding:18px 12px;border-radius:15px;border:2px solid rgba(255,255,255,0.4);font-family:var(--display);font-size:14px;font-weight:800;cursor:pointer;transition:transform 0.12s,filter 0.14s,box-shadow 0.14s;box-shadow:0 8px 20px rgba(0,0,0,0.35);}',
      '.uno-wild-pick:hover{transform:translateY(-3px) scale(1.03);filter:brightness(1.08);border-color:#fff;}',
      '.uno-wild-pick.red{background:linear-gradient(135deg,#ff4b5c,#b91c1c);color:#fff;}',
      '.uno-wild-pick.blue{background:linear-gradient(135deg,#38bdf8,#1d4ed8);color:#fff;}',
      '.uno-wild-pick.green{background:linear-gradient(135deg,#34d399,#047857);color:#fff;}',
      '.uno-wild-pick.yellow{background:linear-gradient(135deg,#fde047,#d97706);color:#1f1102;}',

      /* ── Пьедестал финала ── */
      '.uno-podium{text-align:center;padding:24px 18px;border-radius:20px;border:2.5px solid #fde047;background:radial-gradient(85% 95% at 50% 0%,rgba(250,204,21,0.28),#092b22);box-shadow:0 18px 44px rgba(0,0,0,0.42),0 0 32px rgba(250,204,21,0.2);}',
      '.uno-standings{display:flex;flex-direction:column;gap:8px;}',
      '.uno-st-row{display:flex;align-items:center;gap:10px;padding:10px 13px;border-radius:13px;background:rgba(255,255,255,0.06);border:1px solid rgba(255,255,255,0.16);font-size:13px;font-weight:700;}',
      '.uno-st-row.first{background:rgba(250,204,21,0.16);border-color:rgba(250,204,21,0.68);}',

      '@media (max-width:640px){.uno-card{width:68px;height:102px;border-radius:12px;}.uno-card-mid{font-size:24px;}.uno-card-tl,.uno-card-br{font-size:11px;}.uno-card-lg{width:96px;height:142px;}.uno-card-lg .uno-card-mid{font-size:36px;}.uno-draw-back{width:92px;height:138px;}.uno-draw-logo{font-size:19px;}.uno-opp{min-width:126px;}}'
    ].join(''));
  }

  var COLOR_META = {
    red: { label: '🔴 Красный', cls: 'red' },
    blue: { label: '🔵 Синий', cls: 'blue' },
    green: { label: '🟢 Зелёный', cls: 'green' },
    yellow: { label: '🟡 Жёлтый', cls: 'yellow' }
  };

  var lastSig = null;
  var lastRenderedSnap = null;
  var lastRoot = null;
  var pendingWildCardId = null;
  var prevPhase = null;
  var prevActionTs = 0;
  var keyBound = false;

  function ensureKeyHandler() {
    if (keyBound) return;
    keyBound = true;
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && pendingWildCardId) {
        pendingWildCardId = null;
        if (lastRoot && lastRenderedSnap) renderUno(lastRoot, lastRenderedSnap);
      }
    });
  }

  function cardSymbol(val) {
    if (val === 'skip') return '⊘';
    if (val === 'reverse') return '⇄';
    if (val === 'draw2') return '+2';
    if (val === 'wild') return '🌈';
    if (val === 'wild4') return '+4';
    return String(val == null ? '' : val);
  }

  function renderUnoCardHtml(card, extraCls) {
    var col = card && card.color ? card.color : 'wild';
    var sym = cardSymbol(card && card.value);
    var corner = card && card.value === 'wild' ? '🌈' : sym;
    return '<div class="uno-card c-' + API.esc(col) + (extraCls ? ' ' + extraCls : '') + '">' +
      '<span class="uno-card-oval" aria-hidden="true"></span>' +
      '<span class="uno-card-tl">' + API.esc(corner) + '</span>' +
      '<span class="uno-card-mid">' + API.esc(sym) + '</span>' +
      '<span class="uno-card-br">' + API.esc(corner) + '</span>' +
    '</div>';
  }

  function computeSig(snap) {
    var pSig = (snap.players || []).map(function (p) {
      return p.playerId + '|' + p.name + '|' + p.avatar + '|' + p.color + '|' + (p.isHost ? '1' : '0') + '|' + (p.connected ? '1' : '0');
    }).join(';');
    return (snap.hostId || '') + '##' + pSig + '##' + (pendingWildCardId || '') + '##' + JSON.stringify(snap.game || null);
  }

  function handleTransitions(g) {
    var actTs = g.lastAction && g.lastAction.ts ? g.lastAction.ts : 0;

    if (prevPhase !== null) {
      if (g.phase === 'finished' && prevPhase !== 'finished') {
        API.sfx.fanfare();
      } else if (g.phase === 'playing' && prevPhase !== 'playing') {
        API.sfx.cardFlip();
      } else if (g.phase === 'playing' && actTs && actTs !== prevActionTs) {
        var t = g.lastAction.type;
        if (t === 'uno') API.sfx.day();
        else if (t === 'catch_uno') API.sfx.buzz();
        else if (t === 'draw') API.sfx.cardFlip();
        else if (t === 'play') {
          var v = g.lastAction.card && g.lastAction.card.value;
          if (v === 'draw2' || v === 'wild4' || v === 'skip' || v === 'reverse' || v === 'wild') API.sfx.reveal();
          else API.sfx.cardFlip();
        }
      }
    }

    if (pendingWildCardId) {
      var stillValid = false;
      if (g.phase === 'playing' && g.isMyTurn) {
        var hand = g.myHand || [];
        for (var i = 0; i < hand.length; i++) {
          if (hand[i].id === pendingWildCardId && hand[i].playable && hand[i].color === 'wild') {
            stillValid = true;
            break;
          }
        }
      }
      if (!stillValid) pendingWildCardId = null;
    }

    prevPhase = g.phase;
    prevActionTs = actTs;
  }

  function renderLobby(snap, g, meId, isHost) {
    var players = snap.players || [];
    var cfg = g.config || { stacking: true, startCards: 7 };
    var wins = g.wins || {};
    var canStart = players.length >= 2 && players.length <= 8;

    var seatsHtml = players.map(function (p) {
      var w = wins[p.playerId] || 0;
      return '<div class="uno-seat-chip' + (p.playerId === meId ? ' me' : '') + '">' +
        '<span class="pr-av" style="background:' + API.esc(p.color) + '">' + API.esc(p.avatar) + '</span>' +
        '<span>' + (p.isHost ? '👑 ' : '') + API.esc(p.name) + (p.playerId === meId ? ' (ты)' : '') + '</span>' +
        (w > 0 ? '<span style="color:#fde047">🏆' + w + '</span>' : '') +
      '</div>';
    }).join('');
    var emptyCnt = Math.max(0, Math.min(3, 4 - players.length));
    for (var ei = 0; ei < emptyCnt; ei++) {
      seatsHtml += '<div class="uno-seat-chip empty">+ Свободное место</div>';
    }

    var rulesSummary = (cfg.stacking ? 'Стэкинг +2/+4 ВКЛ' : 'Без стэкинга') + ' · ' + cfg.startCards + ' карт на старте';

    return '<div class="uno-wrap">' +
      API.inviteBarHtml() +
      '<section class="uno-lobby-stage">' +
        '<div>' +
          '<h1 class="p-h1">🃏 UNO · Карточная битва</h1>' +
          '<p class="p-sub">Сбрасывай по цвету или номиналу и успей крикнуть «UNO!» на последней карте</p>' +
        '</div>' +
        '<div class="uno-lobby-seats">' + seatsHtml + '</div>' +
        '<div class="p-row" style="justify-content:center">' +
          (isHost
            ? '<button type="button" class="p-btn p-btn-primary p-btn-lg" data-uno-start="1"' + (!canStart ? ' disabled' : '') + '>🃏 РАЗДАТЬ UNO!</button>'
            : '<span class="p-badge">⏳ Ждём, пока хост раздаст карты (' + players.length + '/8)</span>') +
        '</div>' +
        (isHost && !canStart ? '<span class="p-sub" style="margin:0">' + (players.length < 2 ? 'Пригласи хотя бы ещё 1 друга по ссылке выше.' : 'Максимум 8 игроков за столом.') + '</span>' : '') +
      '</section>' +

      '<details class="p-rules-drawer">' +
        '<summary><span>🃏 ' + API.esc(rulesSummary) + '</span></summary>' +
        '<div class="p-rules-drawer-body">' +
          '<div class="p-grid-2">' +
            '<div>' +
              '<span class="p-label">Стэкинг +2 / +4</span>' +
              '<div class="p-seg">' +
                '<button type="button" class="' + (cfg.stacking ? 'active' : '') + '" data-uno-cfg="stacking" data-val="true"' + (!isHost ? ' disabled' : '') + '>⚡ Вкл</button>' +
                '<button type="button" class="' + (!cfg.stacking ? 'active' : '') + '" data-uno-cfg="stacking" data-val="false"' + (!isHost ? ' disabled' : '') + '>🛡️ Выкл</button>' +
              '</div>' +
            '</div>' +
            '<div>' +
              '<span class="p-label">Карт на старте</span>' +
              '<div class="p-seg">' +
                '<button type="button" class="' + (cfg.startCards === 5 ? 'active' : '') + '" data-uno-cfg="startCards" data-val="5"' + (!isHost ? ' disabled' : '') + '>🃏 5 карт</button>' +
                '<button type="button" class="' + (cfg.startCards === 7 ? 'active' : '') + '" data-uno-cfg="startCards" data-val="7"' + (!isHost ? ' disabled' : '') + '>🃏 7 карт</button>' +
              '</div>' +
            '</div>' +
          '</div>' +
        '</div>' +
      '</details>' +
    '</div>';
  }

  function renderPlaying(snap, g, meId) {
    var players = g.playersState || [];
    var activeCol = COLOR_META[g.activeColor] ? g.activeColor : 'red';
    var colInfo = COLOR_META[activeCol];
    var dirText = g.direction === -1 ? '↺ против часовой' : '↻ по часовой';

    var currentPlayer = null;
    for (var i = 0; i < players.length; i++) {
      if (players[i].playerId === g.currentPlayerId) {
        currentPlayer = players[i];
        break;
      }
    }

    var oppHtml = players.map(function (p) {
      var isMe = p.playerId === meId;
      var cls = 'uno-opp' + (isMe ? ' me' : '') + (p.isCurrentTurn ? ' turn' : '') + (p.isVulnerable ? ' vuln' : '');
      var cntCls = 'uno-cnt-pill' + (p.cardCount === 1 ? ' one' : (p.cardCount === 2 ? ' low' : ''));
      var showCatch = p.isVulnerable && g.canCatchUno && !isMe;
      return '<div class="' + cls + '">' +
        '<div class="uno-opp-top">' +
          '<span class="pr-av" style="background:' + API.esc(p.color) + '">' + API.esc(p.avatar) + '</span>' +
          '<span class="uno-opp-name">' + API.esc(p.name) + (isMe ? ' (ты)' : '') + '</span>' +
          (p.wins > 0 ? '<span style="font-size:10px;color:#fde047;font-weight:800">🏆' + p.wins + '</span>' : '') +
        '</div>' +
        '<div class="uno-opp-meta">' +
          '<span class="' + cntCls + '">🃏 ' + p.cardCount + '</span>' +
          (p.calledUno && p.cardCount <= 2 ? '<span class="uno-badge-uno">🔥 UNO!</span>' : '') +
          (p.isCurrentTurn ? '<span class="uno-turn-dot">● Ходит</span>' : '') +
          (p.isVulnerable && isMe ? '<span style="font-size:10px;font-weight:800;color:#fda4af">⚠️ Крикни UNO!</span>' : '') +
        '</div>' +
        (showCatch ? '<button type="button" class="uno-catch-btn" data-uno-catch="' + API.esc(p.playerId) + '">🚨 Поймать (+2)!</button>' : '') +
      '</div>';
    }).join('');

    var topCard = g.topDiscard;
    var topCardExtra = 'uno-card-lg' + (topCard && topCard.color === 'wild' ? (' ring-' + activeCol) : '');
    var topCardHtml = topCard
      ? renderUnoCardHtml(topCard, topCardExtra)
      : '<div class="uno-card uno-card-lg c-' + activeCol + '"><span class="uno-card-mid">UNO</span></div>';

    var drawBtnCls = 'uno-draw-btn' + (g.canDraw ? ' can-draw' : '') + (g.canDraw && g.pendingDraw > 0 ? ' stack-alert' : '');
    var drawCaption = g.pendingDraw > 0
      ? (g.canDraw ? 'Нажми: взять +' + g.pendingDraw : 'Стек: +' + g.pendingDraw)
      : (g.canDraw ? 'Взять карту (' + g.drawPileCount + ')' : 'Колода: ' + g.drawPileCount);

    var turnBannerHtml = g.isMyTurn
      ? (g.pendingDraw > 0
          ? '<div class="uno-turn-banner mine">🔥 На столе стек +' + g.pendingDraw + '! Перебей картой или возьми +' + g.pendingDraw + ' из колоды</div>'
          : '<div class="uno-turn-banner mine">⚡ Твой ход! Выбери подсвеченную карту или тяни из колоды</div>')
      : '<div class="uno-turn-banner wait">⏳ Сейчас ходит: <b>' + API.esc(currentPlayer ? currentPlayer.name : 'Игрок') + '</b></div>';

    var handSectionHtml = '';
    if (!g.isParticipant) {
      handSectionHtml = '<section class="p-card" style="text-align:center;padding:22px">' +
        '<div style="font-size:14px;font-weight:700;color:#cbd5e1">👀 Партия уже идёт — ты наблюдаешь за столом. Присоединишься в следующем раунде!</div>' +
      '</section>';
    } else {
      var myHand = g.myHand || [];
      var playableCount = 0;
      for (var j = 0; j < myHand.length; j++) {
        if (myHand[j].playable) playableCount++;
      }

      var cardsHtml = myHand.map(function (c) {
        var btnCls = 'uno-hand-btn ' + (c.playable ? 'playable' : (g.isMyTurn ? 'dimmed' : 'idle'));
        return '<button type="button" class="' + btnCls + '" data-uno-card="' + API.esc(c.id) + '" data-uno-color="' + API.esc(c.color) + '" data-uno-playable="' + (c.playable ? '1' : '0') + '"' + (!c.playable ? ' disabled' : '') + '>' +
          renderUnoCardHtml(c, '') +
        '</button>';
      }).join('');

      handSectionHtml = '<section class="p-card uno-hand-box">' +
        '<div class="p-between">' +
          '<div class="p-row">' +
            '<h2 class="p-h2">🃏 Твоя рука (' + myHand.length + ')</h2>' +
            (g.isMyTurn
              ? '<span class="p-badge">' + (playableCount > 0 ? ('Доступно ходов: ' + playableCount) : 'Нет подходящей — бери из колоды') + '</span>'
              : '') +
          '</div>' +
          '<div class="p-row">' +
            (g.canCallUno ? '<button type="button" class="uno-call-btn" data-uno-call="1">🔥 UNO!</button>' : '') +
            (g.canDraw ? '<button type="button" class="p-btn ' + (g.pendingDraw > 0 ? 'p-btn-red' : 'p-btn-ghost') + ' p-btn-sm" data-uno-draw="1">' + (g.pendingDraw > 0 ? ('📥 Взять +' + g.pendingDraw) : '📥 Взять карту') + '</button>' : '') +
          '</div>' +
        '</div>' +
        '<div class="uno-hand-fan">' + cardsHtml + '</div>' +
      '</section>';
    }

    var wildOverlayHtml = '';
    if (pendingWildCardId) {
      var pendingCard = null;
      var mh = g.myHand || [];
      for (var k = 0; k < mh.length; k++) {
        if (mh[k].id === pendingWildCardId) { pendingCard = mh[k]; break; }
      }
      if (pendingCard) {
        wildOverlayHtml = '<div class="uno-wild-overlay" data-uno-wild-bg="1" role="dialog" aria-modal="true">' +
          '<div class="uno-wild-modal">' +
            '<div style="display:flex;justify-content:center">' + renderUnoCardHtml(pendingCard, '') + '</div>' +
            '<h3 class="p-h2">🎨 Выбери новый цвет</h3>' +
            '<div class="uno-wild-grid">' +
              '<button type="button" class="uno-wild-pick red" data-uno-pick-color="red">🔴 Красный</button>' +
              '<button type="button" class="uno-wild-pick blue" data-uno-pick-color="blue">🔵 Синий</button>' +
              '<button type="button" class="uno-wild-pick green" data-uno-pick-color="green">🟢 Зелёный</button>' +
              '<button type="button" class="uno-wild-pick yellow" data-uno-pick-color="yellow">🟡 Жёлтый</button>' +
            '</div>' +
            '<button type="button" class="p-btn p-btn-ghost p-btn-sm" data-uno-wild-cancel="1">Отмена</button>' +
          '</div>' +
        '</div>';
      }
    }

    return '<div class="uno-wrap">' +
      '<div class="uno-opp-bar">' + oppHtml + '</div>' +

      '<section class="uno-table col-' + activeCol + '">' +
        '<div class="uno-table-top">' +
          '<div class="p-row">' +
            '<span class="p-badge">Раунд #' + (g.round || 1) + '</span>' +
            '<span class="uno-dir-pill">' + dirText + '</span>' +
          '</div>' +
          '<span class="uno-color-pill ' + colInfo.cls + '">Цвет: ' + colInfo.label + '</span>' +
        '</div>' +

        turnBannerHtml +

        '<div class="uno-center-row">' +
          '<div class="uno-pile-col">' +
            '<button type="button" class="' + drawBtnCls + '" data-uno-draw="1"' + (!g.canDraw ? ' disabled' : '') + ' title="' + API.esc(drawCaption) + '">' +
              (g.pendingDraw > 0 ? '<span class="uno-stack-badge">Взять +' + g.pendingDraw + '</span>' : '') +
              '<div class="uno-draw-back"><div class="uno-draw-oval"><span class="uno-draw-logo">UNO</span></div></div>' +
            '</button>' +
            '<span class="uno-pile-cap">' + API.esc(drawCaption) + '</span>' +
          '</div>' +

          '<div class="uno-pile-col">' +
            topCardHtml +
            '<span class="uno-pile-cap">Сброс (' + (g.discardCount || 0) + ')</span>' +
          '</div>' +
        '</div>' +

        (g.lastAction && g.lastAction.text
          ? '<div class="uno-toast-line">' + API.esc(g.lastAction.text) + '</div>'
          : '') +
      '</section>' +

      handSectionHtml +
      wildOverlayHtml +
    '</div>';
  }

  function renderFinished(snap, g, meId, isHost) {
    var standings = g.finalStandings || [];
    var wins = g.wins || {};
    var winner = standings[0] || null;
    if (!winner && g.winnerId) {
      var ps = g.playersState || [];
      for (var i = 0; i < ps.length; i++) {
        if (ps[i].playerId === g.winnerId) { winner = ps[i]; break; }
      }
    }

    var medals = ['🥇', '🥈', '🥉'];
    var rowsHtml = standings.map(function (row, idx) {
      var isMe = row.playerId === meId;
      var medal = medals[idx] || ('#' + row.place);
      var totalWins = wins[row.playerId] || 0;
      return '<div class="uno-st-row' + (idx === 0 ? ' first' : '') + '">' +
        '<span style="font-size:18px;width:28px;text-align:center">' + medal + '</span>' +
        '<span class="pr-av" style="background:' + API.esc(row.color) + '">' + API.esc(row.avatar) + '</span>' +
        '<span style="flex:1;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">' + API.esc(row.name) + (isMe ? ' (ты)' : '') + '</span>' +
        '<span class="p-badge">🃏 ' + row.cardCount + ' карт</span>' +
        '<span class="p-badge">' + row.points + ' очк.</span>' +
        '<span class="p-badge" style="color:#fde047;border-color:rgba(250,204,21,0.45)">🏆 ' + totalWins + '</span>' +
      '</div>';
    }).join('');

    return '<div class="uno-wrap">' +
      '<section class="uno-podium">' +
        '<div style="font-size:48px;line-height:1.1">' + (winner ? API.esc(winner.avatar) : '🏆') + '</div>' +
        '<h1 class="p-h1" style="margin-top:8px">🏆 Победа в UNO: ' + API.esc(winner ? winner.name : 'Чемпион') + '!</h1>' +
        '<p class="p-sub">Партия #' + (g.round || 1) + ' завершена' + (g.lastAction && g.lastAction.text ? ' · ' + API.esc(g.lastAction.text) : '') + '</p>' +
        (g.topDiscard ? '<div style="margin-top:14px;display:flex;justify-content:center">' + renderUnoCardHtml(g.topDiscard, '') + '</div>' : '') +
      '</section>' +

      '<section class="p-card">' +
        '<h2 class="p-h2" style="margin-bottom:12px">📊 Итоги и победы в серии</h2>' +
        '<div class="uno-standings">' + rowsHtml + '</div>' +
        '<div class="p-row" style="margin-top:16px">' +
          (isHost
            ? '<button type="button" class="p-btn p-btn-primary p-btn-lg" data-uno-rematch="1">🔄 Реванш!</button>' +
              '<button type="button" class="p-btn p-btn-ghost" data-uno-lobby="1">⚙️ В лобби</button>'
            : '<span class="p-badge">⏳ Ждём, пока хост запустит реванш...</span>') +
        '</div>' +
      '</section>' +
    '</div>';
  }

  function bindEvents(root) {
    root.querySelectorAll('[data-uno-cfg]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var key = btn.getAttribute('data-uno-cfg');
        var raw = btn.getAttribute('data-val');
        var payload = {};
        if (key === 'stacking') payload.stacking = raw === 'true';
        else if (key === 'startCards') payload.startCards = Number(raw);
        API.sfx.click();
        API.act('config', payload).catch(function () {});
      });
    });

    var startBtn = root.querySelector('[data-uno-start]');
    if (startBtn) {
      startBtn.addEventListener('click', function () {
        API.sfx.click();
        API.act('start', {}).catch(function () {});
      });
    }

    var rematchBtn = root.querySelector('[data-uno-rematch]');
    if (rematchBtn) {
      rematchBtn.addEventListener('click', function () {
        API.sfx.click();
        API.act('rematch', {}).catch(function () {});
      });
    }

    var lobbyBtn = root.querySelector('[data-uno-lobby]');
    if (lobbyBtn) {
      lobbyBtn.addEventListener('click', function () {
        API.sfx.click();
        API.act('to_lobby', {}).catch(function () {});
      });
    }

    root.querySelectorAll('[data-uno-draw]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        if (btn.disabled) return;
        pendingWildCardId = null;
        API.sfx.click();
        API.act('draw_card', {}).catch(function () {});
      });
    });

    var callBtn = root.querySelector('[data-uno-call]');
    if (callBtn) {
      callBtn.addEventListener('click', function () {
        API.sfx.day();
        API.act('call_uno', {}).catch(function () {});
      });
    }

    root.querySelectorAll('[data-uno-catch]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var tid = btn.getAttribute('data-uno-catch');
        if (!tid) return;
        API.sfx.pop();
        API.act('catch_uno', { targetId: tid }).catch(function () {});
      });
    });

    root.querySelectorAll('[data-uno-card]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        if (btn.getAttribute('data-uno-playable') !== '1') return;
        var cardId = btn.getAttribute('data-uno-card');
        var color = btn.getAttribute('data-uno-color');
        if (!cardId) return;
        if (color === 'wild') {
          API.sfx.click();
          pendingWildCardId = cardId;
          if (lastRoot && lastRenderedSnap) renderUno(lastRoot, lastRenderedSnap);
          return;
        }
        API.sfx.pop();
        API.act('play_card', { cardId: cardId }).catch(function () {});
      });
    });

    root.querySelectorAll('[data-uno-pick-color]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var col = btn.getAttribute('data-uno-pick-color');
        var cid = pendingWildCardId;
        if (!col || !cid) return;
        pendingWildCardId = null;
        API.sfx.reveal();
        if (lastRoot && lastRenderedSnap) renderUno(lastRoot, lastRenderedSnap);
        API.act('play_card', { cardId: cid, chosenColor: col }).catch(function () {});
      });
    });

    var cancelWild = root.querySelector('[data-uno-wild-cancel]');
    if (cancelWild) {
      cancelWild.addEventListener('click', function () {
        API.sfx.click();
        pendingWildCardId = null;
        if (lastRoot && lastRenderedSnap) renderUno(lastRoot, lastRenderedSnap);
      });
    }

    var wildBg = root.querySelector('[data-uno-wild-bg]');
    if (wildBg) {
      wildBg.addEventListener('click', function (e) {
        if (e.target === wildBg) {
          pendingWildCardId = null;
          if (lastRoot && lastRenderedSnap) renderUno(lastRoot, lastRenderedSnap);
        }
      });
    }
  }

  function renderUno(root, snap) {
    ensureStyle();
    ensureKeyHandler();
    if (!root || !snap || !snap.game) return;
    lastRoot = root;
    lastRenderedSnap = snap;

    var g = snap.game;
    handleTransitions(g);

    var sig = computeSig(snap);
    if (sig === lastSig) return;
    lastSig = sig;

    var meId = API.me().playerId;
    var isHost = snap.hostId === meId;

    if (g.phase === 'lobby') {
      root.innerHTML = renderLobby(snap, g, meId, isHost);
    } else if (g.phase === 'playing') {
      root.innerHTML = renderPlaying(snap, g, meId);
    } else {
      root.innerHTML = renderFinished(snap, g, meId, isHost);
    }

    bindEvents(root);
  }

  API.registerRenderer('uno', {
    render: renderUno
  });
})();
`;

export const DURAK_CLIENT_SCRIPT = String.raw`(function () {
  var API = window.PARTY_API;
  if (!API) return;

  function ensureStyle() {
    API.injectStyle('durakClientStyle', [
      '.drk-wrap{display:flex;flex-direction:column;gap:14px;}',

      /* ── Лобби Дурака: суконный стол + винтажная эмблема + 2 карточные плашки ── */
      '.drk-lobby-felt{display:flex;flex-direction:column;align-items:center;gap:16px;text-align:center;padding:24px 18px 22px;border-radius:26px;background:radial-gradient(ellipse at 50% 35%,#176840 0%,#0b3e24 62%,#062415 100%);border:2.5px solid #d4af37;box-shadow:inset 0 0 0 5px rgba(44,16,8,0.52),inset 0 0 54px rgba(0,0,0,0.48),0 20px 48px rgba(0,0,0,0.5);}',
      '.drk-lobby-crest{display:inline-flex;flex-direction:column;align-items:center;gap:4px;}',
      '.drk-lobby-svg{width:min(310px,92%);height:auto;filter:drop-shadow(0 6px 16px rgba(0,0,0,0.5));}',
      '.drk-lobby-sub{margin:0;font-size:13px;color:#d6e9dc;max-width:460px;}',
      '.drk-lobby-seats{display:flex;flex-wrap:wrap;justify-content:center;gap:9px;max-width:640px;}',
      '.drk-lobby-seat{display:inline-flex;align-items:center;gap:8px;padding:7px 12px 7px 8px;border-radius:999px;background:linear-gradient(180deg,#3a190e,#220d07);border:1.5px solid rgba(212,175,55,0.62);color:#f9e6b3;font-size:12px;font-weight:800;box-shadow:0 5px 14px rgba(0,0,0,0.42);}',
      '.drk-lobby-seat.me{border-color:#fde047;box-shadow:0 0 0 2px rgba(250,204,21,0.28),0 6px 16px rgba(0,0,0,0.46);}',
      '.drk-lobby-seat.empty{background:rgba(5,28,16,0.46);border:1.5px dashed rgba(212,175,55,0.34);color:rgba(249,230,179,0.58);font-weight:700;padding:8px 14px;box-shadow:none;}',
      '.drk-mode-cards{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:12px;width:100%;max-width:520px;}',
      '.drk-mode-card{display:flex;flex-direction:column;align-items:center;gap:4px;padding:13px 14px;border-radius:14px;cursor:pointer;background:rgba(6,28,17,0.72);border:2px solid rgba(212,175,55,0.34);color:#e6f2ea;transition:transform 0.14s,border-color 0.16s,background 0.16s,box-shadow 0.16s;}',
      '.drk-mode-card:hover:not(:disabled){transform:translateY(-2px);border-color:#e5c158;}',
      '.drk-mode-card.active{background:linear-gradient(160deg,rgba(212,175,55,0.28),rgba(44,16,8,0.88));border-color:#fde047;color:#fef9c3;box-shadow:0 0 0 2px rgba(250,204,21,0.3),0 8px 22px rgba(0,0,0,0.42);}',
      '.drk-mode-card:disabled{opacity:0.65;cursor:default;}',
      '.drk-mode-card b{font-family:var(--display);font-size:14px;}',
      '.drk-mode-card small{font-size:11px;opacity:0.82;}',

      /* ── Полоса соперников ── */
      '.drk-opp-strip{display:flex;flex-wrap:wrap;gap:9px;}',
      '.drk-opp{flex:1 1 150px;min-width:142px;max-width:250px;padding:10px 12px;border-radius:14px;background:rgba(7,34,20,0.92);border:1.5px solid rgba(212,175,55,0.34);display:flex;flex-direction:column;gap:7px;transition:transform 0.16s,border-color 0.2s,box-shadow 0.2s;}',
      '.drk-opp.me{border-color:rgba(212,175,55,0.72);background:rgba(12,50,30,0.94);}',
      '.drk-opp.atk{border-color:#fb923c;box-shadow:0 0 20px rgba(251,146,60,0.28);}',
      '.drk-opp.def{border-color:#38bdf8;box-shadow:0 0 20px rgba(56,189,248,0.32);}',
      '.drk-opp.out{opacity:0.74;border-color:rgba(52,211,153,0.52);background:rgba(6,44,32,0.55);}',
      '.drk-opp-top{display:flex;align-items:center;gap:8px;min-width:0;}',
      '.drk-opp-name{font-size:12px;font-weight:800;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;flex:1;}',
      '.drk-opp-meta{display:flex;align-items:center;justify-content:space-between;gap:6px;flex-wrap:wrap;}',
      '.drk-role-pill{display:inline-flex;align-items:center;gap:4px;padding:2px 8px;border-radius:999px;font-size:10px;font-weight:800;}',
      '.drk-role-pill.atk{background:rgba(251,146,60,0.22);border:1px solid rgba(251,146,60,0.65);color:#fed7aa;}',
      '.drk-role-pill.def{background:rgba(56,189,248,0.22);border:1px solid rgba(56,189,248,0.65);color:#bae6fd;}',
      '.drk-role-pill.out{background:rgba(52,211,153,0.22);border:1px solid rgba(52,211,153,0.65);color:#bbf7d0;}',
      '.drk-cnt{font-family:var(--mono);font-size:11px;font-weight:800;padding:2px 8px;border-radius:999px;background:rgba(255,255,255,0.08);border:1px solid rgba(212,175,55,0.24);}',

      /* ── Изумрудно-бархатный карточный стол ── */
      '.drk-felt{position:relative;border-radius:24px;padding:18px;border:3px solid rgba(217,172,72,0.52);background:radial-gradient(ellipse at 50% 42%,#16653e 0%,#0c4329 58%,#062617 100%);box-shadow:inset 0 0 60px rgba(0,0,0,0.52),inset 0 0 0 1px rgba(250,204,21,0.24),0 18px 42px rgba(0,0,0,0.48);display:flex;flex-direction:column;gap:16px;}',
      '.drk-felt::before{content:"";position:absolute;inset:8px;border-radius:17px;border:1px dashed rgba(250,204,21,0.2);pointer-events:none;}',
      '.drk-felt-head{position:relative;z-index:2;display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap;}',
      '.drk-felt-body{position:relative;z-index:2;display:grid;grid-template-columns:168px minmax(0,1fr);gap:18px;align-items:center;min-height:220px;}',

      /* ── Колода и козырь (левый угол) ── */
      '.drk-deck-zone{display:flex;flex-direction:column;align-items:center;gap:10px;padding:12px 10px;border-radius:16px;background:rgba(3,18,11,0.45);border:1px solid rgba(212,175,55,0.24);}',
      '.drk-deck-stage{position:relative;width:128px;height:118px;display:flex;align-items:center;justify-content:center;}',
      '.drk-trump-peek{position:absolute;left:50%;top:50%;transform:translate(-18%,-50%) rotate(90deg);z-index:1;filter:drop-shadow(0 6px 12px rgba(0,0,0,0.5));transition:transform 0.22s ease;}',
      '.drk-deck-stage:hover .drk-trump-peek{transform:translate(-10%,-50%) rotate(95deg);}',
      '.drk-deck-stack{position:absolute;left:10px;top:50%;transform:translateY(-50%);z-index:2;width:68px;height:98px;border-radius:10px;border:2.5px solid #f8fafc;background:repeating-linear-gradient(45deg,#7f1d1d 0,#7f1d1d 5px,#991b1b 5px,#991b1b 10px);box-shadow:-3px 3px 0 #e2e8f0,-6px 6px 0 rgba(15,23,42,0.7),0 10px 20px rgba(0,0,0,0.5);display:flex;flex-direction:column;align-items:center;justify-content:center;gap:2px;}',
      '.drk-deck-stack b{font-family:var(--display);font-size:18px;color:#fff;text-shadow:0 2px 6px rgba(0,0,0,0.8);}',
      '.drk-deck-stack small{font-family:var(--mono);font-size:9px;font-weight:700;color:#fef3c7;text-transform:uppercase;}',
      '.drk-deck-empty{width:78px;height:106px;border-radius:12px;border:2px dashed rgba(212,175,55,0.34);background:rgba(0,0,0,0.2);display:flex;flex-direction:column;align-items:center;justify-content:center;gap:2px;}',
      '.drk-trump-pill{display:inline-flex;align-items:center;gap:6px;padding:4px 10px;border-radius:999px;background:rgba(7,15,12,0.72);border:1px solid rgba(250,204,21,0.52);font-size:12px;font-weight:800;color:#fef08a;}',
      '.drk-suit-red{color:#ef4444;}',
      '.drk-suit-dark{color:#e2e8f0;}',
      '.drk-card .drk-suit-dark{color:#0f172a;}',

      /* ── 6 слотов боя на столе + шлепок карты ── */
      '.drk-bouts{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:14px;align-items:center;justify-items:center;padding:6px 4px;}',
      '.drk-bout{position:relative;width:112px;height:132px;border-radius:14px;display:flex;align-items:center;justify-content:center;transition:transform 0.14s,box-shadow 0.16s,border-color 0.16s;}',
      '.drk-bout.empty{border:2px dashed rgba(255,255,255,0.14);background:rgba(0,0,0,0.12);}',
      '.drk-bout.empty.invite{border-color:rgba(250,204,21,0.45);background:rgba(250,204,21,0.06);}',
      '.drk-bout.targetable{cursor:pointer;}',
      '.drk-bout.targetable:hover{transform:translateY(-2px);}',
      '.drk-bout.selected-target{box-shadow:0 0 0 3px #facc15,0 0 26px rgba(250,204,21,0.55);background:rgba(250,204,21,0.12);}',
      '.drk-bout-atk{position:relative;z-index:1;transform:translate(-8px,-6px) rotate(-2deg);}',
      '.drk-bout-def{position:absolute;z-index:2;transform:translate(14px,14px) rotate(7deg);}',
      '.drk-slap{animation:drkSlapIn 0.24s cubic-bezier(0.22,1,0.36,1) both;}',
      '@keyframes drkSlapIn{0%{transform:translateY(-28px) scale(1.18) rotate(-10deg);opacity:0.25;}70%{transform:translateY(2px) scale(0.97) rotate(2deg);opacity:1;}100%{transform:none;opacity:1;}}',
      '.drk-bout-tag{position:absolute;bottom:-9px;left:50%;transform:translateX(-50%);z-index:4;padding:2px 8px;border-radius:999px;font-family:var(--mono);font-size:9px;font-weight:800;white-space:nowrap;background:#facc15;color:#1f1102;box-shadow:0 4px 10px rgba(0,0,0,0.45);}',

      /* ── Классическая белая игральная карта + золотое тиснение козырей ── */
      '.drk-card{position:relative;width:78px;height:112px;border-radius:11px;border:1.5px solid #cbd5e1;background:linear-gradient(165deg,#ffffff 0%,#f8fafc 60%,#e2e8f0 100%);color:#0f172a;box-shadow:0 8px 18px rgba(0,0,0,0.46),inset 0 1px 0 #ffffff;display:flex;align-items:center;justify-content:center;user-select:none;transition:transform 0.16s cubic-bezier(0.22,1,0.36,1),box-shadow 0.16s,border-color 0.16s,opacity 0.16s;overflow:hidden;}',
      '.drk-card.sm{width:66px;height:94px;border-radius:9px;}',
      '.drk-card.red{color:#dc2626;}',
      '.drk-card.trump{border:2px solid #d4af37;box-shadow:0 8px 18px rgba(0,0,0,0.46),0 0 16px rgba(250,204,21,0.4),inset 0 0 0 1px rgba(250,204,21,0.52);background:linear-gradient(165deg,#fffef5 0%,#fef9c3 20%,#ffffff 55%,#fef08a 100%);}',
      '.drk-card.trump::after{content:"";position:absolute;inset:-40% -20%;background:linear-gradient(115deg,transparent 35%,rgba(255,244,180,0.55) 50%,transparent 65%);transform:translateX(-60%);pointer-events:none;transition:transform 0.45s ease;}',
      '.drk-hand-btn:hover .drk-card.trump::after{transform:translateX(60%);}',
      '.drk-card-tl,.drk-card-br{position:absolute;display:flex;flex-direction:column;align-items:center;line-height:0.95;font-weight:800;}',
      '.drk-card-tl{top:5px;left:6px;}',
      '.drk-card-br{bottom:5px;right:6px;transform:rotate(180deg);}',
      '.drk-card-rk{font-family:var(--display);font-size:13px;letter-spacing:-0.04em;}',
      '.drk-card.sm .drk-card-rk{font-size:11px;}',
      '.drk-card-su{font-size:13px;}',
      '.drk-card.sm .drk-card-su{font-size:11px;}',
      '.drk-card-mid{font-size:32px;line-height:1;filter:drop-shadow(0 1px 1px rgba(0,0,0,0.12));}',
      '.drk-card.sm .drk-card-mid{font-size:26px;}',
      '.drk-card-star{position:absolute;top:4px;right:5px;font-size:11px;line-height:1;color:#d97706;text-shadow:0 1px 3px rgba(250,204,21,0.65);}',
      '.drk-card-xfer-tag{position:absolute;bottom:4px;left:5px;font-size:10px;line-height:1;padding:2px 4px;border-radius:5px;background:#0284c7;color:#fff;font-weight:800;}',

      /* ── Панель действий под столом ── */
      '.drk-action-bar{display:flex;flex-direction:column;gap:10px;}',
      '.drk-hint{padding:10px 14px;border-radius:13px;font-size:13px;font-weight:800;display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap;}',
      '.drk-hint.active{background:linear-gradient(135deg,rgba(52,211,153,0.2),rgba(212,175,55,0.18));border:1.5px solid rgba(52,211,153,0.62);color:#ecfdf5;}',
      '.drk-hint.defend{background:linear-gradient(135deg,rgba(56,189,248,0.24),rgba(99,102,241,0.2));border:1.5px solid rgba(56,189,248,0.7);color:#e0f2fe;}',
      '.drk-hint.wait{background:rgba(255,255,255,0.05);border:1px solid rgba(212,175,55,0.22);color:#d6e9dc;}',
      '.drk-btns-row{display:flex;align-items:center;gap:10px;flex-wrap:wrap;}',
      '.drk-xfer-ribbon{display:flex;align-items:center;gap:8px;flex-wrap:wrap;padding:10px 12px;border-radius:13px;background:linear-gradient(135deg,rgba(14,165,233,0.2),rgba(168,85,247,0.18));border:1.5px solid rgba(56,189,248,0.65);}',
      '.drk-last-line{font-size:12px;color:#d6e9dc;background:rgba(3,18,11,0.52);border:1px solid rgba(212,175,55,0.24);padding:7px 12px;border-radius:10px;text-align:center;}',

      /* ── Безрамочный дуговой веер карт в руке ── */
      '.drk-hand-stage{display:flex;flex-direction:column;gap:4px;padding:4px 0 8px;}',
      '.drk-hand-meta{display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;padding:0 6px;}',
      '.drk-hand-fan{display:flex;flex-wrap:nowrap;justify-content:center;align-items:flex-end;padding:34px 24px 16px;min-height:164px;overflow-x:auto;overflow-y:visible;}',
      '.drk-hand-btn{padding:0;border:none;background:none;cursor:default;position:relative;flex:0 0 auto;margin-left:-18px;transform:translateY(var(--fan-y,0px)) rotate(var(--fan-rot,0deg));transform-origin:center bottom;transition:transform 0.18s cubic-bezier(0.22,1,0.36,1),filter 0.16s;z-index:1;}',
      '.drk-hand-btn:first-child{margin-left:0;}',
      '.drk-hand-btn.clickable{cursor:pointer;}',
      '.drk-hand-btn.clickable .drk-card{box-shadow:0 10px 20px rgba(0,0,0,0.48),0 0 0 2px rgba(52,211,153,0.78);}',
      '.drk-hand-btn:hover{transform:translateY(-22px) rotate(0deg) scale(1.08);z-index:24;}',
      '.drk-hand-btn.clickable:hover .drk-card{box-shadow:0 20px 34px rgba(0,0,0,0.62),0 0 0 3px #34d399,0 0 24px rgba(52,211,153,0.55);}',
      '.drk-hand-btn.xfer-ready .drk-card{box-shadow:0 10px 20px rgba(0,0,0,0.48),0 0 0 2.5px #38bdf8,0 0 18px rgba(56,189,248,0.45);}',
      '.drk-hand-btn.xfer-selected{transform:translateY(-22px) rotate(0deg) scale(1.08);z-index:20;}',
      '.drk-hand-btn.xfer-selected .drk-card{box-shadow:0 18px 30px rgba(0,0,0,0.6),0 0 0 3px #facc15,0 0 26px rgba(250,204,21,0.64);}',
      '.drk-hand-btn.dimmed .drk-card{opacity:0.58;filter:saturate(0.75);}',

      /* ── Финальный экран ДУРАК ── */
      '.drk-finish-banner{text-align:center;padding:26px 18px;border-radius:20px;border:2px solid transparent;}',
      '.drk-finish-banner.loser{background:radial-gradient(85% 95% at 50% 0%,rgba(244,63,94,0.34),rgba(14,26,18,0.96));border-color:#ff4d6d;box-shadow:0 18px 46px rgba(225,29,72,0.28);}',
      '.drk-finish-banner.draw{background:radial-gradient(85% 95% at 50% 0%,rgba(52,211,153,0.28),rgba(8,36,21,0.96));border-color:#34d399;box-shadow:0 18px 46px rgba(16,185,129,0.24);}',
      '.drk-rank-row{display:flex;align-items:center;gap:10px;padding:10px 13px;border-radius:13px;background:rgba(255,255,255,0.05);border:1px solid rgba(212,175,55,0.22);font-size:13px;font-weight:700;}',
      '.drk-rank-row.durak{background:rgba(244,63,94,0.16);border-color:rgba(255,77,109,0.62);}',
      '.drk-rank-row.first{background:rgba(250,204,21,0.14);border-color:rgba(250,204,21,0.52);}',

      '@media (max-width:760px){.drk-mode-cards{grid-template-columns:1fr;}.drk-felt-body{grid-template-columns:1fr;gap:12px;}.drk-deck-zone{flex-direction:row;justify-content:center;}.drk-bouts{grid-template-columns:repeat(2,minmax(0,1fr));gap:10px;}.drk-bout{width:100px;height:118px;}.drk-card{width:66px;height:96px;}.drk-card-mid{font-size:26px;}.drk-hand-btn{margin-left:-20px;}}'
    ].join(''));
  }

  var SUITS = {
    spades: { sym: '♠', name: 'Пики', red: false },
    hearts: { sym: '♥', name: 'Червы', red: true },
    clubs: { sym: '♣', name: 'Трефы', red: false },
    diamonds: { sym: '♦', name: 'Бубны', red: true }
  };

  var RANKS = {
    6: '6', 7: '7', 8: '8', 9: '9', 10: '10',
    11: 'J', 12: 'Q', 13: 'K', 14: 'A'
  };

  var lastSig = null;
  var lastRenderedSnap = null;
  var lastRoot = null;
  var selectedBoutIndex = null;
  var transferMode = false;
  var selectedTransferCardId = null;
  var prevPhase = null;
  var prevActionTs = 0;
  var lastHoverFlipTs = 0;

  function suitInfo(suit) {
    return SUITS[suit] || { sym: '♠', name: 'Пики', red: false };
  }

  function rankLabel(rank) {
    return RANKS[rank] || String(rank || '');
  }

  function formatCardShort(card) {
    if (!card) return '';
    return rankLabel(card.rank) + suitInfo(card.suit).sym;
  }

  function canBeat(attackCard, defenseCard, trumpSuit) {
    if (!attackCard || !defenseCard) return false;
    if (defenseCard.suit === attackCard.suit) {
      return defenseCard.rank > attackCard.rank;
    }
    if (trumpSuit && defenseCard.suit === trumpSuit && attackCard.suit !== trumpSuit) {
      return true;
    }
    return false;
  }

  function renderPlayingCardHtml(card, trumpSuit, opts) {
    opts = opts || {};
    var si = suitInfo(card.suit);
    var rk = rankLabel(card.rank);
    var isTrump = Boolean(trumpSuit && card.suit === trumpSuit);
    var cls = 'drk-card' + (opts.sm ? ' sm' : '') + (si.red ? ' red' : '') + (isTrump ? ' trump' : '');
    var midContent = card.rank >= 11 ? (rk + '<span style="font-size:0.62em">' + si.sym + '</span>') : si.sym;
    return '<div class="' + cls + '">' +
      '<div class="drk-card-tl"><span class="drk-card-rk">' + API.esc(rk) + '</span><span class="drk-card-su">' + si.sym + '</span></div>' +
      (isTrump ? '<span class="drk-card-star" title="Козырь">★</span>' : '') +
      '<div class="drk-card-mid">' + midContent + '</div>' +
      (opts.transferBadge ? '<span class="drk-card-xfer-tag" title="Можно перевести">🔁</span>' : '') +
      '<div class="drk-card-br"><span class="drk-card-rk">' + API.esc(rk) + '</span><span class="drk-card-su">' + si.sym + '</span></div>' +
    '</div>';
  }

  function findUndefendedIndices(table) {
    var out = [];
    for (var i = 0; i < (table || []).length; i++) {
      if (!table[i].defense) out.push(i);
    }
    return out;
  }

  function syncLocalUiState(g, meId) {
    var isDef = g.phase === 'playing' && g.defenderId === meId;
    var undef = findUndefendedIndices(g.table || []);
    if (!isDef || undef.length === 0) {
      selectedBoutIndex = null;
    } else if (selectedBoutIndex === null || !g.table[selectedBoutIndex] || g.table[selectedBoutIndex].defense) {
      selectedBoutIndex = undef[0];
    }

    var xferIds = g.transferableCardIds || [];
    if (!isDef || !g.canTransfer || xferIds.length === 0) {
      transferMode = false;
      selectedTransferCardId = null;
    } else if (selectedTransferCardId && xferIds.indexOf(selectedTransferCardId) < 0) {
      selectedTransferCardId = null;
    }
  }

  function handleTransitions(g) {
    var actTs = g.lastAction && g.lastAction.ts ? g.lastAction.ts : 0;
    if (prevPhase !== null) {
      if (g.phase === 'finished' && prevPhase !== 'finished') {
        if (g.loserId === API.me().playerId) API.sfx.buzz();
        else API.sfx.fanfare();
      } else if (g.phase === 'playing' && prevPhase !== 'playing') {
        API.sfx.cardFlip();
      } else if (g.phase === 'playing' && actTs && actTs !== prevActionTs) {
        var t = g.lastAction.type;
        if (t === 'bito') API.sfx.day();
        else if (t === 'take') API.sfx.buzz();
        else if (t === 'transfer') API.sfx.reveal();
        else if (t === 'defend' || t === 'attack') API.sfx.cardFlip();
      }
    }
    prevPhase = g.phase;
    prevActionTs = actTs;
  }

  function computeSig(snap) {
    var pSig = (snap.players || []).map(function (p) {
      return p.playerId + '|' + p.name + '|' + p.avatar + '|' + p.color + '|' + (p.isHost ? '1' : '0') + '|' + (p.connected ? '1' : '0');
    }).join(';');
    var uiSig = String(selectedBoutIndex) + '|' + (transferMode ? '1' : '0') + '|' + (selectedTransferCardId || '');
    return (snap.hostId || '') + '##' + pSig + '##' + uiSig + '##' + JSON.stringify(snap.game || null);
  }

  function findPlayerName(playersState, pid) {
    for (var i = 0; i < (playersState || []).length; i++) {
      if (playersState[i].playerId === pid) return playersState[i].name;
    }
    return 'Игрок';
  }

  function renderLobby(snap, g, meId, isHost) {
    var players = snap.players || [];
    var cfg = g.config || { transferable: true };
    var canStart = players.length >= 2 && players.length <= 6;

    var durakMap = {};
    (g.playersState || []).forEach(function (ps) {
      durakMap[ps.playerId] = ps.durakCount || 0;
    });

    var seatsHtml = players.map(function (p) {
      var dc = durakMap[p.playerId] || 0;
      return '<div class="drk-lobby-seat' + (p.playerId === meId ? ' me' : '') + '">' +
        '<span class="pr-av" style="background:' + API.esc(p.color) + '">' + API.esc(p.avatar) + '</span>' +
        '<span>' + (p.isHost ? '👑 ' : '') + API.esc(p.name) + (p.playerId === meId ? ' (ты)' : '') + '</span>' +
        (dc > 0 ? '<span style="color:#fda4af">🃏' + dc + '</span>' : '') +
      '</div>';
    }).join('');
    var emptySlots = Math.max(0, Math.min(3, 4 - players.length));
    for (var ei = 0; ei < emptySlots; ei++) {
      seatsHtml += '<div class="drk-lobby-seat empty">+ Свободное место</div>';
    }

    return '<div class="drk-wrap">' +
      API.inviteBarHtml() +
      '<section class="drk-lobby-felt">' +
        '<div class="drk-lobby-crest">' +
          '<svg class="drk-lobby-svg" viewBox="0 0 320 68" fill="none" aria-hidden="true">' +
            '<rect x="6" y="6" width="308" height="56" rx="28" fill="#2c1008" stroke="#d4af37" stroke-width="2.5"/>' +
            '<rect x="12" y="12" width="296" height="44" rx="22" stroke="rgba(212,175,55,0.36)" stroke-dasharray="4 4" stroke-width="1.2"/>' +
            '<text x="36" y="42" fill="#f9e6b3" font-size="22" font-family="Georgia,serif">♣</text>' +
            '<text x="160" y="34" text-anchor="middle" fill="#f9e6b3" font-size="22" font-weight="800" letter-spacing="4" font-family="Playfair Display,Georgia,serif">ДУРАК</text>' +
            '<text x="160" y="49" text-anchor="middle" fill="#d4af37" font-size="9.5" font-weight="700" letter-spacing="3" font-family="JetBrains Mono,monospace">36 КАРТ · КОЗЫРНОЙ СТОЛ</text>' +
            '<text x="284" y="42" text-anchor="end" fill="#f87171" font-size="22" font-family="Georgia,serif">♥</text>' +
          '</svg>' +
          '<p class="drk-lobby-sub">Козыри, подкидывание и переводной режим на 2–6 игроков</p>' +
        '</div>' +

        '<div class="drk-lobby-seats">' + seatsHtml + '</div>' +

        '<div class="drk-mode-cards">' +
          '<button type="button" class="drk-mode-card' + (cfg.transferable ? ' active' : '') + '" data-drk-cfg="transferable" data-val="true"' + (!isHost ? ' disabled' : '') + '>' +
            '<b>🔁 Переводной</b>' +
            '<small>Перекидывай атаку картой того же номинала</small>' +
          '</button>' +
          '<button type="button" class="drk-mode-card' + (!cfg.transferable ? ' active' : '') + '" data-drk-cfg="transferable" data-val="false"' + (!isHost ? ' disabled' : '') + '>' +
            '<b>⚔️ Подкидной</b>' +
            '<small>Классические правила без перевода</small>' +
          '</button>' +
        '</div>' +

        '<div class="p-row" style="justify-content:center;margin-top:2px">' +
          (isHost
            ? '<button type="button" class="p-btn p-btn-primary p-btn-lg" data-drk-start="1"' + (!canStart ? ' disabled' : '') + '>♣️ РАЗДАТЬ КАРТЫ!</button>'
            : '<span class="p-badge">⏳ Ждём, пока хост раздаст карты (' + players.length + '/6)</span>') +
        '</div>' +
        (isHost && !canStart ? '<span class="p-sub" style="margin:0">' + (players.length < 2 ? 'Пригласи хотя бы ещё 1 друга по ссылке выше.' : 'Максимум 6 игроков за столом.') + '</span>' : '') +
      '</section>' +
    '</div>';
  }

  function renderPlaying(snap, g, meId) {
    var players = g.playersState || [];
    var isDefender = g.defenderId === meId;
    var isAttacker = g.attackerId === meId;
    var table = g.table || [];
    var undefIndices = findUndefendedIndices(table);
    var allDefended = table.length > 0 && undefIndices.length === 0;
    var trSuit = g.trumpSuit;
    var trInfo = suitInfo(trSuit);

    var myPub = null;
    for (var i = 0; i < players.length; i++) {
      if (players[i].playerId === meId) { myPub = players[i]; break; }
    }

    // 1. Полоса игроков
    var oppHtml = players.map(function (p) {
      var isMe = p.playerId === meId;
      var cls = 'drk-opp' + (isMe ? ' me' : '') + (p.outPlace ? ' out' : (p.isAttacker ? ' atk' : (p.isDefender ? ' def' : '')));
      var badge = '';
      if (p.outPlace) badge = '<span class="drk-role-pill out">🏆 Вышел #' + p.outPlace + '</span>';
      else if (p.isAttacker) badge = '<span class="drk-role-pill atk">⚔️ Атакует</span>';
      else if (p.isDefender) badge = '<span class="drk-role-pill def">🛡️ Отбивается</span>';
      return '<div class="' + cls + '">' +
        '<div class="drk-opp-top">' +
          '<span class="pr-av" style="background:' + API.esc(p.color) + '">' + API.esc(p.avatar) + '</span>' +
          '<span class="drk-opp-name">' + API.esc(p.name) + (isMe ? ' (ты)' : '') + '</span>' +
        '</div>' +
        '<div class="drk-opp-meta">' +
          '<span class="drk-cnt">🃏 ' + p.cardCount + '</span>' +
          badge +
        '</div>' +
      '</div>';
    }).join('');

    // 2. Колода и козырь
    var deckStageHtml = '';
    if (g.deckCount > 1 && g.trumpCard) {
      deckStageHtml = '<div class="drk-deck-stage">' +
        '<div class="drk-trump-peek">' + renderPlayingCardHtml(g.trumpCard, trSuit, { sm: true }) + '</div>' +
        '<div class="drk-deck-stack"><b>' + g.deckCount + '</b><small>карт</small></div>' +
      '</div>';
    } else if (g.deckCount === 1 && g.trumpCard) {
      deckStageHtml = '<div class="drk-deck-stage">' +
        '<div>' + renderPlayingCardHtml(g.trumpCard, trSuit, { sm: true }) + '</div>' +
      '</div>';
    } else {
      deckStageHtml = '<div class="drk-deck-stage">' +
        '<div class="drk-deck-empty">' +
          '<span class="' + (trInfo.red ? 'drk-suit-red' : 'drk-suit-dark') + '" style="font-size:36px;line-height:1">' + trInfo.sym + '</span>' +
          '<span style="font-size:10px;color:#94a3b8;font-weight:700">Пусто</span>' +
        '</div>' +
      '</div>';
    }

    // 3. 6 слотов боя на столе
    var totalSlots = Math.max(table.length, Math.min(6, g.maxBoutsThisTurn || 6));
    if (totalSlots < 1) totalSlots = 6;
    var boutsHtml = '';
    for (var s = 0; s < totalSlots; s++) {
      var bout = table[s];
      if (!bout) {
        var invite = s === 0 && table.length === 0 && g.canAttack;
        boutsHtml += '<div class="drk-bout empty' + (invite ? ' invite' : '') + '">' +
          (invite ? '<span style="font-size:11px;font-weight:800;color:#fde047;text-align:center;padding:6px">⚔️ Твой<br>ход!</span>' : '') +
        '</div>';
      } else {
        var isTargetable = isDefender && !bout.defense;
        var isSelectedTarget = isTargetable && selectedBoutIndex === s;
        var bCls = 'drk-bout' + (isTargetable ? ' targetable' : '') + (isSelectedTarget ? ' selected-target' : '');
        boutsHtml += '<div class="' + bCls + '"' + (isTargetable ? (' data-drk-bout="' + s + '"') : '') + '>' +
          '<div class="drk-bout-atk"><div class="drk-slap">' + renderPlayingCardHtml(bout.attack, trSuit, { sm: true }) + '</div></div>' +
          (bout.defense ? '<div class="drk-bout-def"><div class="drk-slap">' + renderPlayingCardHtml(bout.defense, trSuit, { sm: true }) + '</div></div>' : '') +
          (isSelectedTarget ? '<span class="drk-bout-tag">🎯 Отбей</span>' : '') +
        '</div>';
      }
    }

    // 4. Подсказка хода + панель действий
    var atkName = findPlayerName(players, g.attackerId);
    var defName = findPlayerName(players, g.defenderId);
    var hintText = '';
    var hintCls = 'wait';

    if (!g.isParticipant) {
      hintText = '👀 Ты зритель — присоединишься в следующей партии';
    } else if (myPub && myPub.outPlace) {
      hintText = '🏆 Ты уже вышел (#' + myPub.outPlace + ') — наблюдай за развязкой!';
      hintCls = 'active';
    } else if (isDefender) {
      if (undefIndices.length > 0) {
        hintCls = 'defend';
        hintText = g.canTransfer
          ? '🛡️ Отбей карту на столе, переведи атаку или нажми «Взять карты»'
          : '🛡️ Отбей карту на столе или нажми «Взять карты»';
      } else if (table.length > 0) {
        hintCls = 'active';
        hintText = '✅ Всё отбито! Ждём подкидывания или «Бито» от ' + atkName;
      } else {
        hintText = '🛡️ Ты отбиваешься — ждём атаку от ' + atkName;
      }
    } else {
      if (table.length === 0) {
        if (isAttacker) {
          hintCls = 'active';
          hintText = '⚔️ Твой ход: атакуй — выбери любую карту из руки!';
        } else {
          hintText = '⏳ Ждём первую атаку от ' + atkName;
        }
      } else if (allDefended) {
        if (g.canBito && g.canAttack) {
          hintCls = 'active';
          hintText = '⚔️ Подкидывай карты или жми «Бито»';
        } else if (g.canBito) {
          hintCls = 'active';
          hintText = '✅ Все карты отбиты — жми «Бито»!';
        } else if (g.canAttack) {
          hintCls = 'active';
          hintText = '➕ Можешь подкинуть карту того же номинала';
        } else {
          hintText = '⏳ Ждём «Бито» от ' + atkName;
        }
      } else {
        if (g.canAttack) {
          hintCls = 'active';
          hintText = '➕ Можешь подкинуть ещё, пока ' + defName + ' отбивается';
        } else {
          hintText = '⏳ ' + defName + ' отбивается...';
        }
      }
    }

    // Блок перевода для защищающегося
    var myHand = g.myHand || [];
    var xferSet = {};
    (g.transferableCardIds || []).forEach(function (id) { xferSet[id] = true; });
    var atkSet = {};
    (g.attackableCardIds || []).forEach(function (id) { atkSet[id] = true; });

    var transferRibbonHtml = '';
    if (isDefender && g.canTransfer && (g.transferableCardIds || []).length > 0) {
      var xferCards = myHand.filter(function (c) { return Boolean(xferSet[c.id]); });
      var pickedCard = null;
      if (selectedTransferCardId) {
        for (var x = 0; x < xferCards.length; x++) {
          if (xferCards[x].id === selectedTransferCardId) { pickedCard = xferCards[x]; break; }
        }
      }
      var directBtns = xferCards.map(function (c) {
        var isPicked = pickedCard && pickedCard.id === c.id;
        return '<button type="button" class="p-btn ' + (isPicked ? 'p-btn-gold' : 'p-btn-blue') + ' p-btn-sm" data-drk-transfer="' + API.esc(c.id) + '">🔁 Перевести ' + API.esc(formatCardShort(c)) + '</button>';
      }).join('');

      transferRibbonHtml = '<div class="drk-xfer-ribbon">' +
        '<button type="button" class="p-btn ' + (transferMode ? 'p-btn-gold' : 'p-btn-ghost') + ' p-btn-sm" data-drk-xfer-toggle="1">' +
          (transferMode ? '🔁 Перевести эту карту! (ВКЛ)' : '🔁 Перевести эту карту!') +
        '</button>' +
        directBtns +
      '</div>';
    }

    // 5. Моя рука
    var handHtml = '';
    if (!g.isParticipant) {
      handHtml = '<section class="p-card" style="text-align:center;padding:20px">' +
        '<div style="font-size:14px;font-weight:700;color:#cbd5e1">👀 Партия уже идёт — ты зритель. Присоединишься в следующем раунде!</div>' +
      '</section>';
    } else if (myPub && myPub.outPlace) {
      handHtml = '<section class="p-card" style="text-align:center;padding:20px">' +
        '<div style="font-size:15px;font-weight:800;color:#86efac">🏆 Ты уже сбросил все карты и вышел #' + myPub.outPlace + '!</div>' +
      '</section>';
    } else {
      var targetBout = selectedBoutIndex !== null ? table[selectedBoutIndex] : null;
      var fanTotal = myHand.length;
      var fanMid = (fanTotal - 1) / 2;
      var fanStep = fanTotal > 9 ? 2.1 : (fanTotal > 6 ? 3.2 : 4.4);
      var cardsHtml = myHand.map(function (c, cIdx) {
        var isAtkCard = !isDefender && Boolean(atkSet[c.id]);
        var isXferCard = isDefender && Boolean(xferSet[c.id]);
        var canBeatTarget = isDefender && targetBout && !targetBout.defense && canBeat(targetBout.attack, c, trSuit);
        var canBeatAny = false;
        if (isDefender && undefIndices.length > 0) {
          for (var u = 0; u < undefIndices.length; u++) {
            if (canBeat(table[undefIndices[u]].attack, c, trSuit)) { canBeatAny = true; break; }
          }
        }

        var clickable = false;
        var extraCls = '';
        if (isDefender) {
          if (transferMode) {
            clickable = isXferCard;
            extraCls = isXferCard ? ' clickable xfer-ready' : ' dimmed';
          } else if (canBeatTarget || canBeatAny) {
            clickable = true;
            extraCls = ' clickable';
          } else if (isXferCard) {
            clickable = true;
            extraCls = selectedTransferCardId === c.id ? ' clickable xfer-selected' : ' clickable xfer-ready';
          } else if (undefIndices.length > 0) {
            extraCls = ' dimmed';
          }
        } else {
          if (isAtkCard) {
            clickable = true;
            extraCls = ' clickable';
          } else if (g.canAttack) {
            extraCls = ' dimmed';
          }
        }

        var off = cIdx - fanMid;
        var rot = Math.max(-20, Math.min(20, off * fanStep));
        var liftY = Math.min(26, off * off * (fanTotal > 8 ? 0.85 : 1.7));
        var fanStyle = '--fan-rot:' + rot.toFixed(1) + 'deg;--fan-y:' + liftY.toFixed(1) + 'px';

        return '<button type="button" class="drk-hand-btn' + extraCls + '" style="' + fanStyle + '" data-drk-card="' + API.esc(c.id) + '" data-drk-clickable="' + (clickable ? '1' : '0') + '">' +
          renderPlayingCardHtml(c, trSuit, { transferBadge: isXferCard }) +
        '</button>';
      }).join('');

      handHtml = '<section class="drk-hand-stage">' +
        '<div class="drk-hand-meta">' +
          '<div class="p-row">' +
            '<h2 class="p-h2">🃏 Твои карты (' + myHand.length + ')</h2>' +
            '<span class="p-badge">★ Козырь: <b class="' + (trInfo.red ? 'drk-suit-red' : 'drk-suit-dark') + '">' + trInfo.sym + ' ' + trInfo.name + '</b></span>' +
          '</div>' +
          (isDefender && undefIndices.length > 1
            ? '<span class="p-badge">Кликни по карте на столе, чтобы выбрать цель</span>'
            : '') +
        '</div>' +
        '<div class="drk-hand-fan">' + (cardsHtml || '<span class="p-sub">На руках нет карт</span>') + '</div>' +
      '</section>';
    }

    return '<div class="drk-wrap">' +
      '<div class="drk-opp-strip">' + oppHtml + '</div>' +

      '<section class="drk-felt">' +
        '<div class="drk-felt-head">' +
          '<div class="p-row">' +
            '<span class="p-badge" style="background:rgba(3,18,11,0.6)">Раунд #' + (g.round || 1) + '</span>' +
            '<span class="p-badge" style="background:rgba(3,18,11,0.6)">' + (g.config && g.config.transferable ? '🔁 Переводной' : '⚔️ Подкидной') + '</span>' +
          '</div>' +
          '<span class="p-badge" style="background:rgba(3,18,11,0.6)">Отбой: ' + (g.discardCount || 0) + '</span>' +
        '</div>' +

        '<div class="drk-felt-body">' +
          '<div class="drk-deck-zone">' +
            deckStageHtml +
            '<span class="drk-trump-pill">Козырь: <span class="' + (trInfo.red ? 'drk-suit-red' : 'drk-suit-dark') + '" style="font-size:15px">' + trInfo.sym + '</span> ' + trInfo.name + '</span>' +
            '<span style="font-family:var(--mono);font-size:11px;color:#bbf7d0;font-weight:700">В колоде: ' + (g.deckCount || 0) + '</span>' +
          '</div>' +

          '<div class="drk-bouts">' + boutsHtml + '</div>' +
        '</div>' +

        (g.lastAction && g.lastAction.text
          ? '<div class="drk-last-line">' + API.esc(g.lastAction.text) + '</div>'
          : '') +
      '</section>' +

      '<section class="p-card drk-action-bar">' +
        '<div class="drk-hint ' + hintCls + '">' +
          '<span>' + API.esc(hintText) + '</span>' +
          '<div class="drk-btns-row">' +
            '<button type="button" class="p-btn p-btn-green" data-drk-action="bito"' + (!g.canBito ? ' disabled' : '') + '>✅ Бито</button>' +
            '<button type="button" class="p-btn p-btn-red" data-drk-action="take"' + (!g.canTake ? ' disabled' : '') + '>📥 Взять карты</button>' +
          '</div>' +
        '</div>' +
        transferRibbonHtml +
      '</section>' +

      handHtml +
    '</div>';
  }

  function renderFinished(snap, g, meId, isHost) {
    var players = g.playersState || [];
    var byId = {};
    players.forEach(function (p) { byId[p.playerId] = p; });

    var loser = g.loserId ? byId[g.loserId] : null;
    var winners = g.winners || [];
    var medals = ['🥇', '🥈', '🥉'];

    var orderedRows = [];
    winners.forEach(function (pid, idx) {
      var p = byId[pid];
      if (!p) return;
      orderedRows.push({
        p: p,
        medal: medals[idx] || ('#' + (idx + 1)),
        status: 'Вышел #' + (idx + 1),
        cls: idx === 0 ? 'first' : ''
      });
    });
    if (loser) {
      orderedRows.push({
        p: loser,
        medal: '🃏',
        status: 'ДУРАК (' + loser.cardCount + ' карт)',
        cls: 'durak'
      });
    }
    // Если кто-то не попал (на всякий случай)
    players.forEach(function (p) {
      var seen = false;
      for (var i = 0; i < orderedRows.length; i++) {
        if (orderedRows[i].p.playerId === p.playerId) { seen = true; break; }
      }
      if (!seen) {
        orderedRows.push({ p: p, medal: '•', status: p.cardCount + ' карт', cls: '' });
      }
    });

    var rowsHtml = orderedRows.map(function (item) {
      var p = item.p;
      var isMe = p.playerId === meId;
      return '<div class="drk-rank-row ' + item.cls + '">' +
        '<span style="font-size:18px;width:28px;text-align:center">' + item.medal + '</span>' +
        '<span class="pr-av" style="background:' + API.esc(p.color) + '">' + API.esc(p.avatar) + '</span>' +
        '<span style="flex:1;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">' + API.esc(p.name) + (isMe ? ' (ты)' : '') + '</span>' +
        '<span class="p-badge">' + API.esc(item.status) + '</span>' +
        '<span class="p-badge" style="color:#fda4af;border-color:rgba(255,77,109,0.4)">🃏 Дурак: ' + (p.durakCount || 0) + '</span>' +
      '</div>';
    }).join('');

    var bannerHtml = loser
      ? '<section class="drk-finish-banner loser">' +
          '<div style="font-size:52px;line-height:1.1">' + API.esc(loser.avatar) + '</div>' +
          '<h1 class="p-h1" style="margin-top:8px">🃏 ДУРАК: ' + API.esc(loser.name) + '!</h1>' +
          '<p class="p-sub">Партия #' + (g.round || 1) + ' окончена · Осталось карт на руках: ' + loser.cardCount + '</p>' +
        '</section>'
      : '<section class="drk-finish-banner draw">' +
          '<div style="font-size:52px;line-height:1.1">🤝</div>' +
          '<h1 class="p-h1" style="margin-top:8px">🤝 НИЧЬЯ!</h1>' +
          '<p class="p-sub">Партия #' + (g.round || 1) + ' окончена — все игроки вышли одновременно без карт!</p>' +
        '</section>';

    return '<div class="drk-wrap">' +
      bannerHtml +
      '<section class="p-card">' +
        '<h2 class="p-h2" style="margin-bottom:12px">🏆 Порядок выхода и счётчик «Дураков»</h2>' +
        '<div style="display:flex;flex-direction:column;gap:8px">' + rowsHtml + '</div>' +
        '<div class="p-row" style="margin-top:16px">' +
          (isHost
            ? '<button type="button" class="p-btn p-btn-green p-btn-lg" data-drk-rematch="1">🔄 Реванш!</button>' +
              '<button type="button" class="p-btn p-btn-ghost" data-drk-lobby="1">⚙️ В лобби</button>'
            : '<span class="p-badge">⏳ Ждём, пока хост начнёт новую партию...</span>') +
        '</div>' +
      '</section>' +
    '</div>';
  }

  function handleHandCardClick(cardId) {
    if (!lastRenderedSnap || !lastRenderedSnap.game) return;
    var g = lastRenderedSnap.game;
    if (g.phase !== 'playing') return;

    var meId = API.me().playerId;
    var isDefender = g.defenderId === meId;
    var myHand = g.myHand || [];
    var card = null;
    for (var i = 0; i < myHand.length; i++) {
      if (myHand[i].id === cardId) { card = myHand[i]; break; }
    }
    if (!card) return;

    if (!isDefender) {
      if ((g.attackableCardIds || []).indexOf(cardId) >= 0) {
        API.sfx.cardFlip();
        API.act('attack', { cardId: cardId }).catch(function () {});
      } else {
        API.sfx.buzz();
        API.toast((g.table || []).length === 0 ? 'Сейчас атакует другой игрок!' : 'Эту карту сейчас нельзя подкинуть.');
      }
      return;
    }

    var isXfer = (g.transferableCardIds || []).indexOf(cardId) >= 0;
    if (transferMode && g.canTransfer) {
      if (isXfer) {
        transferMode = false;
        selectedTransferCardId = null;
        API.sfx.reveal();
        API.act('transfer', { cardId: cardId }).catch(function () {});
      } else {
        API.sfx.buzz();
        API.toast('Для перевода нужна карта того же номинала, что на столе!');
      }
      return;
    }

    var table = g.table || [];
    var undef = findUndefendedIndices(table);
    if (undef.length === 0) {
      API.toast('На столе нет неотбитых карт.');
      return;
    }

    var targetIdx = (selectedBoutIndex !== null && table[selectedBoutIndex] && !table[selectedBoutIndex].defense)
      ? selectedBoutIndex
      : undef[0];

    if (canBeat(table[targetIdx].attack, card, g.trumpSuit)) {
      selectedTransferCardId = null;
      API.sfx.cardFlip();
      API.act('defend', { attackIndex: targetIdx, cardId: cardId }).catch(function () {});
      return;
    }

    // Если карта не бьёт выбранный слот, но бьёт другой неотбитый слот — защищаем его
    for (var u = 0; u < undef.length; u++) {
      var idx = undef[u];
      if (canBeat(table[idx].attack, card, g.trumpSuit)) {
        selectedBoutIndex = idx;
        selectedTransferCardId = null;
        API.sfx.cardFlip();
        API.act('defend', { attackIndex: idx, cardId: cardId }).catch(function () {});
        return;
      }
    }

    // Карта не может отбить, но может перевести атаку
    if (g.canTransfer && isXfer) {
      if (selectedTransferCardId === cardId) {
        selectedTransferCardId = null;
        API.sfx.reveal();
        API.act('transfer', { cardId: cardId }).catch(function () {});
      } else {
        selectedTransferCardId = cardId;
        API.sfx.click();
        API.toast('Нажми «🔁 Перевести ' + formatCardShort(card) + '» или кликни карту ещё раз для перевода!');
        if (lastRoot && lastRenderedSnap) renderDurak(lastRoot, lastRenderedSnap);
      }
      return;
    }

    API.sfx.buzz();
    API.toast(formatCardShort(card) + ' не бьёт ' + formatCardShort(table[targetIdx].attack) + '!');
  }

  function bindEvents(root) {
    root.querySelectorAll('[data-drk-cfg]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var raw = btn.getAttribute('data-val');
        API.sfx.click();
        API.act('config', { transferable: raw === 'true' }).catch(function () {});
      });
    });

    var startBtn = root.querySelector('[data-drk-start]');
    if (startBtn) {
      startBtn.addEventListener('click', function () {
        API.sfx.click();
        API.act('start', {}).catch(function () {});
      });
    }

    var rematchBtn = root.querySelector('[data-drk-rematch]');
    if (rematchBtn) {
      rematchBtn.addEventListener('click', function () {
        API.sfx.click();
        API.act('rematch', {}).catch(function () {});
      });
    }

    var lobbyBtn = root.querySelector('[data-drk-lobby]');
    if (lobbyBtn) {
      lobbyBtn.addEventListener('click', function () {
        API.sfx.click();
        API.act('to_lobby', {}).catch(function () {});
      });
    }

    root.querySelectorAll('[data-drk-action]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        if (btn.disabled) return;
        var actName = btn.getAttribute('data-drk-action');
        if (!actName) return;
        transferMode = false;
        selectedTransferCardId = null;
        API.sfx.click();
        API.act(actName, {}).catch(function () {});
      });
    });

    root.querySelectorAll('[data-drk-bout]').forEach(function (el) {
      el.addEventListener('click', function () {
        var idx = Number(el.getAttribute('data-drk-bout'));
        if (!isNaN(idx)) {
          API.sfx.click();
          selectedBoutIndex = idx;
          if (lastRoot && lastRenderedSnap) renderDurak(lastRoot, lastRenderedSnap);
        }
      });
    });

    var xferToggle = root.querySelector('[data-drk-xfer-toggle]');
    if (xferToggle) {
      xferToggle.addEventListener('click', function () {
        API.sfx.click();
        transferMode = !transferMode;
        selectedTransferCardId = null;
        if (lastRoot && lastRenderedSnap) renderDurak(lastRoot, lastRenderedSnap);
      });
    }

    root.querySelectorAll('[data-drk-transfer]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var cid = btn.getAttribute('data-drk-transfer');
        if (!cid) return;
        transferMode = false;
        selectedTransferCardId = null;
        API.sfx.reveal();
        API.act('transfer', { cardId: cid }).catch(function () {});
      });
    });

    root.querySelectorAll('[data-drk-card]').forEach(function (btn) {
      btn.addEventListener('mouseenter', function () {
        var now = Date.now();
        if (now - lastHoverFlipTs > 110) {
          lastHoverFlipTs = now;
          API.sfx.cardFlip();
        }
      });
      btn.addEventListener('click', function () {
        var cid = btn.getAttribute('data-drk-card');
        if (!cid) return;
        handleHandCardClick(cid);
      });
    });
  }

  function renderDurak(root, snap) {
    ensureStyle();
    if (!root || !snap || !snap.game) return;
    lastRoot = root;
    lastRenderedSnap = snap;

    var g = snap.game;
    var meId = API.me().playerId;
    handleTransitions(g);
    syncLocalUiState(g, meId);

    var sig = computeSig(snap);
    if (sig === lastSig) return;
    lastSig = sig;

    var isHost = snap.hostId === meId;
    if (g.phase === 'lobby') {
      root.innerHTML = renderLobby(snap, g, meId, isHost);
    } else if (g.phase === 'playing') {
      root.innerHTML = renderPlaying(snap, g, meId);
    } else {
      root.innerHTML = renderFinished(snap, g, meId, isHost);
    }

    bindEvents(root);
  }

  API.registerRenderer('durak', {
    render: renderDurak
  });
})();
`;
