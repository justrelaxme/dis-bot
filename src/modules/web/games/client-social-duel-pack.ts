/**
 * Клиентские рендереры для 5 социальных и дуэльных игр хаба `/games`:
 * 1. `AVALON_CLIENT_SCRIPT` — Авалон (тайные роли, 5 миссий, ассасин)
 * 2. `WHOAMI_CLIENT_SCRIPT` — Кто я? (стикеры на лбу, заметки, угадывание)
 * 3. `ALIAS_CLIENT_SCRIPT` — Алиас (командное объяснение слов на время)
 * 4. `WORDLE_CLIENT_SCRIPT` — Wordle-Дуэль (6×5, RU-клавиатура, мини-сетки соперников)
 * 5. `BATTLESHIP_CLIENT_SCRIPT` — Морской бой (10×10 флот, живые залпы)
 *
 * Все скрипты: чистый ES2020 vanilla JS без внешних зависимостей,
 * с `lastSig`-дедупликацией, чтобы сообщения чата никогда не сбрасывали UI и ввод.
 */

export const AVALON_CLIENT_SCRIPT = String.raw`(function () {
  var API = window.PARTY_API;
  if (!API) return;
  var esc = API.esc;

  var ROLE_META = {
    merlin:   { label: 'Мерлин',              emoji: '🧙‍♂️', side: 'good', color: '#38bdf8' },
    percival: { label: 'Персиваль',           emoji: '🔮',   side: 'good', color: '#818cf8' },
    servant:  { label: 'Рыцарь Артура',       emoji: '🛡️',   side: 'good', color: '#34d399' },
    assassin: { label: 'Ассасин',             emoji: '🗡️',   side: 'evil', color: '#f43f5e' },
    morgana:  { label: 'Моргана',             emoji: '🦇',   side: 'evil', color: '#c084fc' },
    mordred:  { label: 'Мордред',             emoji: '👑',   side: 'evil', color: '#fb7185' },
    minion:   { label: 'Приспешник Мордреда', emoji: '⚔️',   side: 'evil', color: '#ef4444' },
  };

  function injectStyles() {
    API.injectStyle(
      'avlUiCss',
      '.avl-stack{display:flex;flex-direction:column;gap:14px}' +
      '.avl-orbs{display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:10px;margin-top:10px}' +
      '.avl-orb{position:relative;border-radius:16px;padding:12px 8px;text-align:center;border:1.5px solid rgba(255,255,255,.14);' +
      'background:rgba(15,23,42,.72);display:flex;flex-direction:column;align-items:center;gap:4px;transition:transform .16s,box-shadow .16s}' +
      '.avl-orb.st-good{border-color:#34d399;background:linear-gradient(180deg,rgba(16,185,129,.28),rgba(6,40,32,.9));box-shadow:0 0 22px rgba(52,211,153,.28)}' +
      '.avl-orb.st-evil{border-color:#f43f5e;background:linear-gradient(180deg,rgba(244,63,94,.28),rgba(55,10,24,.9));box-shadow:0 0 22px rgba(244,63,94,.28)}' +
      '.avl-orb.st-current{border-color:#facc15;background:linear-gradient(180deg,rgba(250,204,21,.22),rgba(30,24,10,.9));box-shadow:0 0 26px rgba(250,204,21,.34);animation:avlGlow 1.6s ease-in-out infinite alternate}' +
      '@keyframes avlGlow{from{box-shadow:0 0 14px rgba(250,204,21,.25)}to{box-shadow:0 0 28px rgba(250,204,21,.55)}}' +
      '.avl-orb-num{font-family:var(--mono);font-size:10px;font-weight:800;letter-spacing:.08em;color:#94a3b8;text-transform:uppercase}' +
      '.avl-orb-ico{font-size:24px;line-height:1.1}' +
      '.avl-orb-sub{font-size:11px;font-weight:800;color:#e2e8f0}' +
      '.avl-orb-warn{font-size:9px;font-weight:800;padding:2px 6px;border-radius:999px;background:rgba(251,146,60,.25);border:1px solid #fb923c;color:#fed7aa}' +
      '.avl-rejects{display:flex;align-items:center;gap:8px;flex-wrap:wrap;margin-top:12px;padding-top:10px;border-top:1px solid rgba(255,255,255,.08)}' +
      '.avl-pip{width:28px;height:28px;border-radius:50%;display:grid;place-items:center;font-family:var(--mono);font-size:11px;font-weight:800;' +
      'border:1.5px solid rgba(255,255,255,.18);background:rgba(255,255,255,.05);color:#94a3b8}' +
      '.avl-pip.on{border-color:#fb7185;background:linear-gradient(135deg,#f43f5e,#be123c);color:#fff;box-shadow:0 0 12px rgba(244,63,94,.45)}' +
      '.avl-pip.last{border-color:rgba(244,63,94,.55)}' +
      '.avl-role-card{border-width:1.5px;position:relative;overflow:hidden}' +
      '.avl-role-good{border-color:rgba(56,189,248,.55);background:linear-gradient(135deg,rgba(14,50,90,.7),rgba(13,20,39,.92))}' +
      '.avl-role-evil{border-color:rgba(244,63,94,.58);background:linear-gradient(135deg,rgba(88,12,34,.75),rgba(17,15,34,.94))}' +
      '.avl-role-hidden{border-style:dashed;border-color:rgba(148,163,184,.42);background:rgba(10,16,32,.88)}' +
      '.avl-role-em{width:54px;height:54px;border-radius:15px;display:grid;place-items:center;font-size:30px;flex-shrink:0;background:rgba(255,255,255,.08);border:1.5px solid rgba(255,255,255,.18)}' +
      '.avl-know-chip{display:inline-flex;align-items:center;gap:6px;padding:5px 10px;border-radius:10px;font-size:12px;font-weight:800}' +
      '.avl-know-evil{background:rgba(244,63,94,.2);border:1px solid rgba(244,63,94,.6);color:#fecdd3}' +
      '.avl-know-mm{background:rgba(168,85,247,.22);border:1px solid rgba(192,132,252,.65);color:#e9d5ff}' +
      '.avl-toggle-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px;margin-top:8px}' +
      '.avl-toggle{display:flex;align-items:center;justify-content:space-between;gap:10px;padding:11px 13px;border-radius:13px;text-align:left;' +
      'border:1.5px solid var(--line);background:rgba(255,255,255,.04);cursor:pointer;transition:border-color .15s,background .15s}' +
      '.avl-toggle.on{border-color:var(--ac);background:color-mix(in srgb,var(--ac) 16%,transparent)}' +
      '.avl-toggle:disabled{opacity:.65;cursor:default}' +
      '.avl-pgrid{display:grid;grid-template-columns:repeat(auto-fill,minmax(195px,1fr));gap:9px;margin-top:12px}' +
      '.avl-pcard{display:flex;flex-direction:column;gap:6px;padding:11px 12px;border-radius:13px;text-align:left;width:100%;' +
      'border:1.5px solid rgba(255,255,255,.14);background:rgba(255,255,255,.04);transition:transform .12s,border-color .15s,background .15s,box-shadow .15s}' +
      '.avl-pcard.clickable{cursor:pointer}' +
      '.avl-pcard.clickable:hover:not(:disabled){transform:translateY(-2px);border-color:#facc15;background:rgba(250,204,21,.1)}' +
      '.avl-pcard.selected{border-color:#34d399;background:rgba(52,211,153,.16);box-shadow:0 0 0 2px rgba(52,211,153,.3)}' +
      '.avl-pcard.kill-pick{border-color:#f43f5e;background:rgba(244,63,94,.22);box-shadow:0 0 0 2px rgba(244,63,94,.4)}' +
      '.avl-pcard:disabled{opacity:.5;cursor:not-allowed}' +
      '.avl-qcards{display:flex;justify-content:center;gap:12px;flex-wrap:wrap;margin:14px 0}' +
      '.avl-qcard{min-width:116px;padding:16px 14px;border-radius:15px;text-align:center;font-weight:800;font-size:14px;border:2px solid}' +
      '.avl-qcard.ok{border-color:#34d399;background:linear-gradient(180deg,rgba(16,185,129,.34),rgba(6,55,40,.92));color:#d1fae5;box-shadow:0 8px 24px rgba(16,185,129,.25)}' +
      '.avl-qcard.fail{border-color:#f43f5e;background:linear-gradient(180deg,rgba(244,63,94,.36),rgba(70,10,28,.94));color:#ffe4e6;box-shadow:0 8px 24px rgba(244,63,94,.3)}' +
      '.avl-big-choice{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:12px;margin-top:14px}' +
      '.avl-choice-btn{padding:18px 14px;border-radius:15px;font-size:15px;font-weight:800;border:2px solid transparent;cursor:pointer;' +
      'display:flex;flex-direction:column;align-items:center;gap:5px;transition:transform .12s,filter .14s,box-shadow .14s}' +
      '.avl-choice-btn:hover:not(:disabled){transform:translateY(-2px);filter:brightness(1.08)}' +
      '.avl-choice-btn:disabled{opacity:.42;cursor:not-allowed}' +
      '.avl-choice-btn.picked{box-shadow:0 0 0 3px #fff}' +
      '.avl-assassin-panel{border:2px solid #f43f5e;background:linear-gradient(135deg,rgba(90,8,28,.86),rgba(14,12,28,.95));box-shadow:0 16px 44px rgba(244,63,94,.26)}' +
      '.avl-win-good{border:2px solid #34d399;background:linear-gradient(135deg,rgba(8,78,66,.78),rgba(13,26,56,.92));text-align:center;padding:24px 18px}' +
      '.avl-win-evil{border:2px solid #f43f5e;background:linear-gradient(135deg,rgba(105,10,36,.82),rgba(20,12,34,.94));text-align:center;padding:24px 18px}' +
      '.avl-vote-row{display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;padding:7px 10px;border-radius:10px;background:rgba(255,255,255,.04);border:1px solid rgba(255,255,255,.08);font-size:12px}' +
      '@media(max-width:680px){.avl-orbs{grid-template-columns:repeat(5,minmax(0,1fr));gap:5px}.avl-orb{padding:8px 3px}.avl-orb-ico{font-size:18px}.avl-toggle-grid,.avl-big-choice{grid-template-columns:1fr}}'
    );
  }

  var lastSig = '';
  var lastPhase = '';
  var lastSnap = null;
  var boundRoot = null;
  var hideRole = false;
  var selectedKillId = '';

  function timerBadgeHtml(endsAtMs) {
    if (!endsAtMs) return '';
    var sec = API.timeLeftSec(endsAtMs);
    var cls = 'p-timer' + (sec <= 5 && sec > 0 ? ' danger' : sec <= 15 && sec > 5 ? ' warn' : '');
    return '<span class="' + cls + '" data-countdown-ms="' + esc(endsAtMs) + '">⏱ ' + esc(API.fmtTimer(sec)) + '</span>';
  }

  function findPart(participants, pid) {
    for (var i = 0; i < participants.length; i++) {
      if (participants[i].playerId === pid) return participants[i];
    }
    return null;
  }

  function roleBadgeHtml(role) {
    var m = ROLE_META[role] || { label: role, emoji: '🎭', side: 'good', color: '#94a3b8' };
    var col = m.side === 'evil' ? '#f43f5e' : '#38bdf8';
    return '<span class="p-badge" style="border-color:' + col + '88;background:' + col + '20;color:#f8fafc">' + m.emoji + ' ' + esc(m.label) + '</span>';
  }

  function knownBadgeHtml(kind, badge) {
    if (!badge) return '';
    var cls = kind === 'merlin_or_morgana' ? 'avl-know-chip avl-know-mm' : 'avl-know-chip avl-know-evil';
    return '<span class="' + cls + '">' + esc(badge) + '</span>';
  }

  function renderLobby(snap, g, isHost) {
    var cfg = g.config || {};
    var pCount = snap.players.length;
    var dis = isHost ? '' : ' disabled';
    var prev = g.setupPreview;

    var togglesHtml =
      '<div class="avl-toggle-grid">' +
        '<button type="button" class="avl-toggle' + (cfg.enablePercivalMorgana ? ' on' : '') + '" data-avl-act="toggle_cfg" data-key="enablePercivalMorgana" data-val="' + (cfg.enablePercivalMorgana ? '0' : '1') + '"' + dis + '>' +
          '<span style="display:flex;align-items:center;gap:9px">' +
            '<span style="font-size:22px">🔮</span>' +
            '<span><b style="display:block;font-size:13px">Персиваль + Моргана</b><small style="font-size:11px;color:var(--muted)">Персиваль видит обоих, Моргана маскируется</small></span>' +
          '</span>' +
          '<span class="p-badge" style="border-color:' + (cfg.enablePercivalMorgana ? '#34d399' : 'rgba(255,255,255,.15)') + ';color:' + (cfg.enablePercivalMorgana ? '#6ee7b7' : '#94a3b8') + '">' + (cfg.enablePercivalMorgana ? 'ВКЛ' : 'ВЫКЛ') + '</span>' +
        '</button>' +
        '<button type="button" class="avl-toggle' + (cfg.enableMordred ? ' on' : '') + '" data-avl-act="toggle_cfg" data-key="enableMordred" data-val="' + (cfg.enableMordred ? '0' : '1') + '"' + dis + '>' +
          '<span style="display:flex;align-items:center;gap:9px">' +
            '<span style="font-size:22px">👑</span>' +
            '<span><b style="display:block;font-size:13px">Мордред</b><small style="font-size:11px;color:var(--muted)">Скрыт от взора Мерлина (от 7 или без Морганы)</small></span>' +
          '</span>' +
          '<span class="p-badge" style="border-color:' + (cfg.enableMordred ? '#34d399' : 'rgba(255,255,255,.15)') + ';color:' + (cfg.enableMordred ? '#6ee7b7' : '#94a3b8') + '">' + (cfg.enableMordred ? 'ВКЛ' : 'ВЫКЛ') + '</span>' +
        '</button>' +
      '</div>';

    var previewHtml = '';
    if (prev) {
      var counts = {};
      var order = ['merlin', 'percival', 'servant', 'assassin', 'morgana', 'mordred', 'minion'];
      for (var i = 0; i < prev.roles.length; i++) {
        counts[prev.roles[i]] = (counts[prev.roles[i]] || 0) + 1;
      }
      var roleChips = order.filter(function (r) { return counts[r] > 0; }).map(function (r) {
        var m = ROLE_META[r];
        var col = m.side === 'evil' ? '#f43f5e' : '#38bdf8';
        return '<span class="p-badge" style="border-color:' + col + '88;background:' + col + '1e;color:#f8fafc">' + m.emoji + ' ' + esc(m.label) + ' × ' + counts[r] + '</span>';
      }).join('');
      var sizesStr = prev.teamSizes.map(function (sz, idx) {
        var two = prev.failsRequired[idx] > 1 ? '*' : '';
        return 'М' + (idx + 1) + ': ' + sz + two;
      }).join(' · ');
      previewHtml =
        '<div style="margin-top:14px;padding:12px 14px;border-radius:13px;background:rgba(255,255,255,.04);border:1px solid rgba(255,255,255,.1)">' +
          '<div class="p-between" style="margin-bottom:8px">' +
            '<span class="p-label" style="margin:0">⚖️ Баланс партии на ' + prev.playerCount + ' игроков</span>' +
            '<span class="p-row" style="gap:6px"><span class="p-badge" style="border-color:#38bdf8;color:#bae6fd">🛡️ Добро: ' + prev.goodCount + '</span><span class="p-badge" style="border-color:#f43f5e;color:#fecdd3">😈 Зло: ' + prev.evilCount + '</span></span>' +
          '</div>' +
          '<div class="p-row" style="gap:7px">' + roleChips + '</div>' +
          '<div style="margin-top:8px;font-size:11px;color:var(--muted);font-family:var(--mono)">Отряды по миссиям: ' + esc(sizesStr) + (prev.failsRequired[3] > 1 ? ' (*2 провала в 4-й)' : '') + '</div>' +
        '</div>';
    } else {
      previewHtml =
        '<div style="margin-top:14px;padding:12px 14px;border-radius:13px;background:rgba(255,255,255,.04);border:1px dashed rgba(255,255,255,.18);font-size:12px;color:var(--muted)">' +
          '⚖️ Для старта «Авалона» нужно от <b>' + g.minPlayers + '</b> до <b>' + g.maxPlayers + '</b> игроков (сейчас в комнате: <b>' + pCount + '</b>). Пригласи друзей по ссылке выше!' +
        '</div>';
    }

    var canStart = pCount >= g.minPlayers && pCount <= g.maxPlayers;
    var startArea = isHost
      ? '<button type="button" class="p-btn p-btn-primary p-btn-lg" data-avl-act="start"' + (canStart ? '' : ' disabled') + '>⚔️ Начать поход Камелота</button>' +
        (!canStart ? '<span style="font-size:12px;color:#fda4af">Нужно ' + g.minPlayers + '–' + g.maxPlayers + ' игроков (сейчас ' + pCount + ')</span>' : '')
      : '<div class="p-badge" style="padding:9px 14px;font-size:12px">⏳ Ждём, пока хост запустит партию (' + pCount + '/' + g.minPlayers + '+)</div>';

    return '<div class="avl-stack">' +
      API.inviteBarHtml() +
      '<section class="p-card p-card-glow">' +
        '<div class="p-between">' +
          '<div><h1 class="p-h1">🛡️ Авалон · Лобби</h1><p class="p-sub">Социальная дедукция: собирайте отряды в 5 миссий, вычисляйте слуг Мордреда и защищайте тайну Мерлина.</p></div>' +
          '<span class="p-badge">👥 ' + pCount + ' / ' + g.maxPlayers + '</span>' +
        '</div>' +
        '<div style="margin-top:14px">' +
          '<span class="p-label">Особые роли ' + (isHost ? '(нажми, чтобы переключить)' : '(выбирает хост)') + '</span>' +
          togglesHtml +
        '</div>' +
        previewHtml +
        '<div class="p-row" style="margin-top:16px">' + startArea + '</div>' +
      '</section>' +
    '</div>';
  }

  function renderMissionBoard(g, isHost) {
    var orbsHtml = (g.missions || []).map(function (m) {
      var stCls = 'st-' + m.status;
      var ico = '⚪';
      var label = m.teamSize + ' чел';
      if (m.status === 'good') { ico = '✅'; label = 'Успех'; }
      else if (m.status === 'evil') { ico = '💀'; label = 'Провал' + (m.failCount ? ' (' + m.failCount + ')' : ''); }
      else if (m.status === 'current') { ico = '⚔️'; label = 'Текущая (' + m.teamSize + ' чел)'; }
      return '<div class="avl-orb ' + stCls + '">' +
        '<span class="avl-orb-num">Миссия ' + m.missionNumber + '</span>' +
        '<span class="avl-orb-ico">' + ico + '</span>' +
        '<span class="avl-orb-sub">' + esc(label) + '</span>' +
        (m.failsRequired > 1 ? '<span class="avl-orb-warn">2 провала</span>' : '') +
      '</div>';
    }).join('');

    var pips = '';
    var maxRej = g.maxRejects || 5;
    for (var i = 1; i <= maxRej; i++) {
      var filled = i <= (g.rejectTrack || 0);
      pips += '<span class="avl-pip' + (filled ? ' on' : '') + (i === maxRej ? ' last' : '') + '">' + i + '</span>';
    }

    return '<section class="p-card">' +
      '<div class="p-between">' +
        '<div class="p-row" style="gap:8px">' +
          '<span class="p-badge" style="border-color:#34d399;color:#a7f3d0">🛡️ Добро: ' + g.goodWins + ' / 3</span>' +
          '<span class="p-badge" style="border-color:#f43f5e;color:#fecdd3">😈 Зло: ' + g.evilWins + ' / 3</span>' +
          '<span class="p-badge">Партия #' + g.round + '</span>' +
        '</div>' +
        '<div class="p-row">' +
          timerBadgeHtml(g.phaseEndsAtMs) +
          (isHost && g.phase !== 'finished' ? '<button type="button" class="p-btn p-btn-ghost p-btn-sm" data-avl-act="to_lobby">⚙️ Лобби</button>' : '') +
        '</div>' +
      '</div>' +
      '<div class="avl-orbs">' + orbsHtml + '</div>' +
      '<div class="avl-rejects">' +
        '<span class="p-label" style="margin:0">Трек отклонений отряда:</span>' +
        '<div class="p-row" style="gap:6px">' + pips + '</div>' +
        '<span style="font-size:11px;color:' + (g.rejectTrack >= 4 ? '#fda4af;font-weight:800' : 'var(--muted)') + '">' +
          (g.rejectTrack >= 4 ? '⚠️ Следующее отклонение = мгновенная победа Зла!' : (g.rejectTrack + ' из ' + maxRej)) +
        '</span>' +
      '</div>' +
    '</section>';
  }

  function renderRoleCard(g) {
    if (!g.isParticipant || !g.myRoleMeta) {
      return '<section class="p-card">' +
        '<div class="p-between">' +
          '<div><h2 class="p-h2">👀 Режим наблюдателя</h2><p class="p-sub">Партия уже идёт — роли скрыты до финала.</p></div>' +
          '<span class="p-badge">Наблюдатель</span>' +
        '</div>' +
      '</section>';
    }

    if (hideRole) {
      return '<section class="p-card avl-role-card avl-role-hidden">' +
        '<div class="p-between">' +
          '<div class="p-row"><span style="font-size:24px">🙈</span><div><h2 class="p-h2">Роль и тайные знания скрыты</h2><p class="p-sub">Безопасно для демонстрации экрана — нажми, чтобы подсмотреть.</p></div></div>' +
          '<button type="button" class="p-btn p-btn-ghost p-btn-sm" data-avl-act="toggle_hide">👁️ Показать роль</button>' +
        '</div>' +
      '</section>';
    }

    var meta = g.myRoleMeta;
    var sideCls = g.mySide === 'evil' ? 'avl-role-evil' : 'avl-role-good';
    var sideText = g.mySide === 'evil' ? '😈 Сторона Зла' : '🛡️ Сторона Добра';
    var knownHtml = '';
    if (g.knownPlayers && g.knownPlayers.length) {
      knownHtml = '<div style="margin-top:11px;padding-top:10px;border-top:1px solid rgba(255,255,255,.1)">' +
        '<span class="p-label">Твоё тайное знание</span>' +
        '<div class="p-row" style="gap:7px">' +
          g.knownPlayers.map(function (kp) {
            var cls = kp.kind === 'merlin_or_morgana' ? 'avl-know-chip avl-know-mm' : 'avl-know-chip avl-know-evil';
            return '<span class="' + cls + '">' + esc(kp.avatar) + ' ' + esc(kp.name) + ' · ' + esc(kp.badge) + '</span>';
          }).join('') +
        '</div>' +
      '</div>';
    } else if (g.phase !== 'finished') {
      knownHtml = '<div style="margin-top:9px;font-size:12px;color:var(--muted)">Ты не видишь чужих ролей — ориентируйся по голосованиям и результатам походов.</div>';
    }

    return '<section class="p-card avl-role-card ' + sideCls + '">' +
      '<div class="p-between" style="align-items:flex-start">' +
        '<div class="p-row" style="align-items:center">' +
          '<div class="avl-role-em">' + esc(meta.emoji) + '</div>' +
          '<div>' +
            '<div class="p-row" style="gap:7px"><h2 class="p-h2">' + esc(meta.label) + '</h2><span class="p-badge">' + sideText + '</span></div>' +
            '<p class="p-sub">' + esc(meta.description) + '</p>' +
          '</div>' +
        '</div>' +
        '<button type="button" class="p-btn p-btn-ghost p-btn-sm" data-avl-act="toggle_hide">🙈 Скрыть роль</button>' +
      '</div>' +
      knownHtml +
    '</section>';
  }

  function renderLastVoteNote(g) {
    var lv = g.lastTeamVote;
    if (!lv) return '';
    var votersHtml = (g.participants || []).map(function (p) {
      var v = lv.votes ? lv.votes[p.playerId] : undefined;
      if (v === undefined) return '';
      return '<span class="p-badge" style="border-color:' + (v ? '#34d399' : '#f43f5e') + ';color:' + (v ? '#bbf7d0' : '#fecdd3') + '">' +
        (v ? '✅ ' : '❌ ') + esc(p.name) +
      '</span>';
    }).join('');
    return '<div style="margin-top:12px;padding:10px 12px;border-radius:12px;background:rgba(255,255,255,.04);border:1px solid rgba(255,255,255,.09)">' +
      '<div class="p-between" style="margin-bottom:6px">' +
        '<span style="font-size:12px;font-weight:800">' + (lv.approved ? '✅ Прошлый отряд одобрен' : '❌ Прошлый отряд отклонён') + ' (Миссия ' + lv.missionNumber + ', лидер ' + esc(lv.leaderName) + ')</span>' +
        '<span style="font-family:var(--mono);font-size:11px;color:var(--muted)">' + lv.approveCount + ' за / ' + lv.rejectCount + ' против</span>' +
      '</div>' +
      '<div class="p-row" style="gap:5px">' + votersHtml + '</div>' +
    '</div>';
  }

  function renderActivePhase(g, meId, isHost) {
    var mission = g.currentMission;
    var leader = findPart(g.participants || [], g.leaderId);

    if (g.phase === 'team_select') {
      var need = mission ? mission.teamSize : 2;
      var pickedCount = (g.proposedTeamIds || []).length;
      var cards = (g.participants || []).map(function (p) {
        var sel = p.onProposedTeam;
        var know = (!hideRole && p.knownBadge) ? knownBadgeHtml(p.knownKind, p.knownBadge) : '';
        var tag = p.isLeader ? '<span class="p-badge" style="border-color:#facc15;color:#fef08a">👑 Лидер</span>' : '';
        var selTag = sel ? '<span class="p-badge" style="border-color:#34d399;color:#a7f3d0">⚔️ В отряде</span>' : '';
        if (g.isLeader) {
          return '<button type="button" class="avl-pcard clickable' + (sel ? ' selected' : '') + '" data-avl-act="toggle_member" data-id="' + esc(p.playerId) + '">' +
            '<div class="p-between" style="width:100%">' +
              '<span class="p-row" style="gap:7px"><span class="pr-av" style="background:' + esc(p.color) + '">' + esc(p.avatar) + '</span><b style="font-size:13px">' + esc(p.name) + (p.playerId === meId ? ' (ты)' : '') + '</b></span>' +
              (sel ? '<span style="font-size:16px">✅</span>' : '') +
            '</div>' +
            '<div class="p-row" style="gap:5px">' + tag + selTag + know + '</div>' +
          '</button>';
        }
        return '<div class="avl-pcard' + (sel ? ' selected' : '') + '">' +
          '<div class="p-between" style="width:100%">' +
            '<span class="p-row" style="gap:7px"><span class="pr-av" style="background:' + esc(p.color) + '">' + esc(p.avatar) + '</span><b style="font-size:13px">' + esc(p.name) + (p.playerId === meId ? ' (ты)' : '') + '</b></span>' +
            (sel ? '<span style="font-size:15px">⚔️</span>' : '') +
          '</div>' +
          '<div class="p-row" style="gap:5px">' + tag + selTag + know + '</div>' +
        '</div>';
      }).join('');

      var footer = g.isLeader
        ? '<div class="p-between" style="margin-top:14px">' +
            '<span class="p-badge">Выбрано: ' + pickedCount + ' / ' + need + '</span>' +
            '<button type="button" class="p-btn p-btn-gold p-btn-lg" data-avl-act="propose_team"' + (pickedCount === need ? '' : ' disabled') + '>📜 Выдвинуть отряд на голосование</button>' +
          '</div>'
        : '<div style="margin-top:12px" class="p-badge">⏳ Лидер ' + esc(leader ? leader.name : 'Игрок') + ' собирает отряд (' + pickedCount + '/' + need + ')...</div>';

      return '<section class="p-card p-card-glow">' +
        '<div class="p-between">' +
          '<div><h2 class="p-h2">👑 Сбор отряда · Миссия ' + (mission ? mission.missionNumber : 1) + '</h2>' +
          '<p class="p-sub">' + (g.isLeader ? ('Ты — лидер! Выбери ровно ' + need + ' участников для похода.') : ('Лидер ' + esc(leader ? leader.name : 'Игрок') + ' выбирает ' + need + ' участников для похода.')) + '</p></div>' +
          '<span class="p-badge">Нужно: ' + need + ' чел.</span>' +
        '</div>' +
        '<div class="avl-pgrid">' + cards + '</div>' +
        footer +
        renderLastVoteNote(g) +
      '</section>';
    }

    if (g.phase === 'team_vote') {
      var teamHtml = (g.proposedTeamIds || []).map(function (pid) {
        var p = findPart(g.participants || [], pid);
        if (!p) return '';
        var know = (!hideRole && p.knownBadge) ? ' ' + knownBadgeHtml(p.knownKind, p.knownBadge) : '';
        return '<span class="p-badge" style="padding:7px 11px;font-size:13px;border-color:#facc15;background:rgba(250,204,21,.15)">' + esc(p.avatar) + ' ' + esc(p.name) + know + '</span>';
      }).join('');

      var votedList = (g.participants || []).map(function (p) {
        return '<span class="p-badge" style="border-color:' + (p.hasVotedTeam ? '#34d399' : 'rgba(255,255,255,.14)') + ';color:' + (p.hasVotedTeam ? '#a7f3d0' : '#94a3b8') + '">' +
          (p.hasVotedTeam ? '🗳️ ' : '⏳ ') + esc(p.name) +
        '</span>';
      }).join('');

      var voteBtns = g.isParticipant
        ? '<div class="avl-big-choice">' +
            '<button type="button" class="avl-choice-btn p-btn-green' + (g.myTeamVote === true ? ' picked' : '') + '" data-avl-act="vote_team" data-approve="1">' +
              '<span style="font-size:24px">✅</span><span>Одобрить поход</span><small style="font-weight:600;opacity:.85">' + (g.myTeamVote === true ? 'Твой голос учтён' : 'Отправить этот отряд') + '</small>' +
            '</button>' +
            '<button type="button" class="avl-choice-btn p-btn-red' + (g.myTeamVote === false ? ' picked' : '') + '" data-avl-act="vote_team" data-approve="0">' +
              '<span style="font-size:24px">❌</span><span>Отклонить</span><small style="font-weight:600;opacity:.85">' + (g.myTeamVote === false ? 'Твой голос учтён' : 'Сменить лидера (+1 трек)') + '</small>' +
            '</button>' +
          '</div>'
        : '<div style="margin-top:12px" class="p-badge">👀 Идёт тайное голосование участников...</div>';

      return '<section class="p-card p-card-glow">' +
        '<div class="p-between">' +
          '<div><h2 class="p-h2">⚖️ Голосование за отряд</h2><p class="p-sub">Лидер ' + esc(leader ? leader.name : 'Игрок') + ' предлагает отправить в миссию ' + (mission ? mission.missionNumber : 1) + ' следующих рыцарей:</p></div>' +
          '<span class="p-badge">Голосов: ' + (g.votedPlayerIds || []).length + ' / ' + (g.participants || []).length + '</span>' +
        '</div>' +
        '<div class="p-row" style="margin-top:12px;gap:8px">' + teamHtml + '</div>' +
        voteBtns +
        '<div style="margin-top:14px"><span class="p-label">Статус голосования (голоса вскроются одновременно)</span><div class="p-row" style="gap:6px">' + votedList + '</div></div>' +
      '</section>';
    }

    if (g.phase === 'quest') {
      var teamStatus = (g.proposedTeamIds || []).map(function (pid) {
        var p = findPart(g.participants || [], pid);
        if (!p) return '';
        return '<span class="p-badge" style="padding:7px 11px;border-color:' + (p.hasSubmittedQuest ? '#34d399' : '#facc15') + '">' +
          (p.hasSubmittedQuest ? '🔒 ' : '⏳ ') + esc(p.avatar) + ' ' + esc(p.name) +
        '</span>';
      }).join('');

      var questBody = '';
      if (g.canSubmitQuest) {
        questBody = '<div class="avl-big-choice">' +
          '<button type="button" class="avl-choice-btn p-btn-green" data-avl-act="quest_card" data-success="1">' +
            '<span style="font-size:28px">✅</span><span>Успех</span><small style="font-weight:600;opacity:.85">Поддержать миссию Камелота</small>' +
          '</button>' +
          '<button type="button" class="avl-choice-btn p-btn-red" data-avl-act="quest_card" data-success="0"' + (g.canPlayFail ? '' : ' disabled') + '>' +
            '<span style="font-size:28px">💀</span><span>Провал</span><small style="font-weight:600;opacity:.85">' + (g.canPlayFail ? 'Тайно саботировать поход!' : 'Добро не может проваливать миссии') + '</small>' +
          '</button>' +
        '</div>';
      } else if (g.myQuestSubmitted) {
        questBody = '<div style="margin-top:14px;padding:14px;border-radius:13px;background:rgba(52,211,153,.14);border:1px solid #34d399;font-weight:800;text-align:center">🔒 Твоя тайная карта миссии принята! Ждём остальных участников отряда...</div>';
      } else {
        questBody = '<div style="margin-top:14px;padding:14px;border-radius:13px;background:rgba(255,255,255,.04);border:1px solid var(--line);text-align:center;color:var(--muted)">⚔️ Отряд ушёл в поход. Участники тайно кладут карты «Успех» или «Провал»...</div>';
      }

      return '<section class="p-card p-card-glow">' +
        '<div class="p-between">' +
          '<div><h2 class="p-h2">⚔️ Миссия ' + (mission ? mission.missionNumber : 1) + ' в разгаре</h2>' +
          '<p class="p-sub">Карты будут перемешаны — никто не узнает, кто именно сыграл какую карту.' + (mission && mission.failsRequired > 1 ? ' ⚠️ Для провала этой миссии нужно 2 карты Провала!' : '') + '</p></div>' +
          '<span class="p-badge">Карт: ' + (g.questSubmittedIds || []).length + ' / ' + (g.proposedTeamIds || []).length + '</span>' +
        '</div>' +
        '<div class="p-row" style="margin-top:12px;gap:8px">' + teamStatus + '</div>' +
        questBody +
      '</section>';
    }

    if (g.phase === 'quest_result') {
      var qr = g.lastQuestResult;
      var ok = qr && qr.outcome === 'good';
      var cardsHtml = qr ? qr.cardsShuffled.map(function (c) {
        return '<div class="avl-qcard ' + (c === 'success' ? 'ok' : 'fail') + '">' +
          '<div style="font-size:28px;margin-bottom:4px">' + (c === 'success' ? '✅' : '💀') + '</div>' +
          '<div>' + (c === 'success' ? 'УСПЕХ' : 'ПРОВАЛ') + '</div>' +
        '</div>';
      }).join('') : '';

      return '<section class="p-card ' + (ok ? 'avl-win-good' : 'avl-win-evil') + '">' +
        '<h1 class="p-h1">' + (ok ? '🏆 МИССИЯ ' + (qr ? qr.missionNumber : '') + ' — УСПЕХ!' : '💀 МИССИЯ ' + (qr ? qr.missionNumber : '') + ' — ПРОВАЛ!') + '</h1>' +
        '<p class="p-sub" style="color:#e2e8f0;margin-top:6px">Успехов: <b>' + (qr ? qr.successCount : 0) + '</b> · Провалов: <b>' + (qr ? qr.failCount : 0) + '</b>' + (qr && qr.failsRequired > 1 ? ' (порог провала: ' + qr.failsRequired + ')' : '') + '</p>' +
        '<div class="avl-qcards">' + cardsHtml + '</div>' +
        '<div class="p-row" style="justify-content:center;margin-top:10px">' +
          timerBadgeHtml(g.phaseEndsAtMs) +
          (isHost ? '<button type="button" class="p-btn p-btn-gold" data-avl-act="next">Дальше →</button>' : '') +
        '</div>' +
      '</section>';
    }

    if (g.phase === 'assassinate') {
      var assassin = findPart(g.participants || [], g.assassinId);
      var targetsHtml = (g.participants || []).map(function (p) {
        var isEvilKnown = p.playerId === meId || p.knownKind === 'evil';
        var picked = selectedKillId === p.playerId;
        var know = (!hideRole && p.knownBadge) ? knownBadgeHtml(p.knownKind, p.knownBadge) : '';
        if (g.canAssassinate) {
          return '<button type="button" class="avl-pcard clickable' + (picked ? ' kill-pick' : '') + '" data-avl-act="pick_kill" data-id="' + esc(p.playerId) + '"' + (isEvilKnown ? ' disabled' : '') + '>' +
            '<div class="p-between" style="width:100%">' +
              '<span class="p-row" style="gap:7px"><span class="pr-av" style="background:' + esc(p.color) + '">' + esc(p.avatar) + '</span><b style="font-size:13px">' + esc(p.name) + '</b></span>' +
              (picked ? '<span style="font-size:18px">🎯</span>' : '') +
            '</div>' +
            '<div class="p-row" style="gap:5px">' + know + (!hideRole && isEvilKnown ? '<span class="p-badge">Союзник</span>' : (!isEvilKnown ? '<span class="p-badge">Подозреваемый</span>' : '')) + '</div>' +
          '</button>';
        }
        return '<div class="avl-pcard">' +
          '<span class="p-row" style="gap:7px"><span class="pr-av" style="background:' + esc(p.color) + '">' + esc(p.avatar) + '</span><b style="font-size:13px">' + esc(p.name) + (p.playerId === g.assassinId ? ' 🗡️' : '') + '</b></span>' +
          (know ? '<div class="p-row">' + know + '</div>' : '') +
        '</div>';
      }).join('');

      var pickedTarget = findPart(g.participants || [], selectedKillId);
      var actionBar = g.canAssassinate
        ? '<div class="p-between" style="margin-top:16px">' +
            '<span style="font-size:13px;color:#fecdd3;font-weight:700">' + (pickedTarget ? ('Цель на прицеле: ' + esc(pickedTarget.avatar) + ' ' + esc(pickedTarget.name)) : 'Выбери игрока Добра, которого подозреваешь в роли Мерлина') + '</span>' +
            '<button type="button" class="p-btn p-btn-red p-btn-lg" data-avl-act="assassinate"' + (selectedKillId ? '' : ' disabled') + '>🗡️ Убить Мерлина!</button>' +
          '</div>'
        : '<div style="margin-top:14px;text-align:center;font-size:13px;font-weight:800;color:#fecdd3">⏳ Ассасин ' + esc(assassin ? (assassin.avatar + ' ' + assassin.name) : '') + ' прицеливается для последнего удара...</div>';

      return '<section class="p-card avl-assassin-panel">' +
        '<div style="text-align:center">' +
          '<div style="font-size:42px;line-height:1">🗡️</div>' +
          '<h1 class="p-h1" style="margin-top:6px;color:#ffe4e6">ПОСЛЕДНИЙ ШАНС АССАСИНА!</h1>' +
          '<p class="p-sub" style="color:#fecdd3">Добро выиграло 3 миссии, но если Ассасин (' + esc(assassin ? assassin.name : 'Ассасин') + ') вычислит Мерлина — победа достанется Злу!</p>' +
        '</div>' +
        '<div class="avl-pgrid">' + targetsHtml + '</div>' +
        actionBar +
      '</section>';
    }

    return '';
  }

  function renderFinished(g, isHost) {
    var goodWon = g.winner === 'good';
    var assHtml = '';
    if (g.assassination) {
      var a = g.assassination;
      assHtml = '<div style="margin-top:12px;padding:10px 14px;border-radius:12px;background:rgba(0,0,0,.32);display:inline-block;font-size:13px;font-weight:700">' +
        '🗡️ Выстрел Ассасина (' + esc(a.assassinName) + '): цель <b>' + esc(a.targetName) + '</b> (' + roleBadgeHtml(a.targetRole) + ') — ' + (a.hitMerlin ? '💀 В МЕРЛИНА!' : '🛡️ ПРОМАХ!') +
      '</div>';
    }

    var revealCards = (g.participants || []).map(function (p) {
      var m = p.revealedRoleMeta;
      var evil = m && m.side === 'evil';
      return '<div class="avl-pcard" style="border-color:' + (evil ? 'rgba(244,63,94,.55)' : 'rgba(56,189,248,.48)') + ';background:' + (evil ? 'rgba(244,63,94,.12)' : 'rgba(56,189,248,.1)') + '">' +
        '<span class="p-row" style="gap:8px"><span class="pr-av" style="background:' + esc(p.color) + '">' + esc(p.avatar) + '</span><b>' + esc(p.name) + '</b></span>' +
        (m ? roleBadgeHtml(m.role) : '') +
      '</div>';
    }).join('');

    var hostBtns = isHost
      ? '<div class="p-row" style="justify-content:center;margin-top:16px">' +
          '<button type="button" class="p-btn p-btn-primary p-btn-lg" data-avl-act="rematch">🔄 Реванш</button>' +
          '<button type="button" class="p-btn p-btn-ghost p-btn-lg" data-avl-act="to_lobby">⚙️ В лобби</button>' +
        '</div>'
      : '<div style="margin-top:14px;font-size:12px;color:#cbd5e1">⏳ Хост может запустить реванш или вернуть комнату в лобби</div>';

    var histHtml = '';
    if (g.voteHistory && g.voteHistory.length) {
      var rows = g.voteHistory.slice(-8).reverse().map(function (vh) {
        return '<div class="avl-vote-row">' +
          '<span><b>М' + vh.missionNumber + '.' + vh.attempt + '</b> · лидер ' + esc(vh.leaderName) + '</span>' +
          '<span style="color:' + (vh.approved ? '#6ee7b7' : '#fda4af') + ';font-weight:800">' + (vh.approved ? '✅ Одобрено' : '❌ Отклонено') + ' (' + vh.approveCount + '/' + vh.rejectCount + ')</span>' +
        '</div>';
      }).join('');
      histHtml = '<section class="p-card"><span class="p-label">📜 Последние голосования</span><div style="display:flex;flex-direction:column;gap:6px">' + rows + '</div></section>';
    }

    return '<div class="avl-stack">' +
      '<section class="p-card ' + (goodWon ? 'avl-win-good' : 'avl-win-evil') + '">' +
        '<div style="font-size:44px;line-height:1">' + (goodWon ? '👑' : '😈') + '</div>' +
        '<h1 class="p-h1" style="margin-top:8px">' + (goodWon ? 'ПОБЕДА ДОБРА!' : 'ПОБЕДА ЗЛА!') + '</h1>' +
        '<p class="p-sub" style="color:#e2e8f0;margin-top:6px;max-width:620px;margin-inline:auto">' + esc(g.winReason || '') + '</p>' +
        assHtml +
        hostBtns +
      '</section>' +
      renderMissionBoard(g, isHost) +
      '<section class="p-card">' +
        '<span class="p-label">🎭 Вскрытие всех ролей</span>' +
        '<div class="avl-pgrid">' + revealCards + '</div>' +
      '</section>' +
      histHtml +
    '</div>';
  }

  function bindEvents(root) {
    if (boundRoot === root) return;
    boundRoot = root;
    root.addEventListener('click', function (e) {
      var btn = e.target.closest('[data-avl-act]');
      if (!btn || btn.disabled) return;
      var a = btn.getAttribute('data-avl-act');
      if (a === 'toggle_hide') {
        API.sfx.click();
        hideRole = !hideRole;
        if (lastSnap) render(root, lastSnap, true);
        return;
      }
      if (a === 'pick_kill') {
        API.sfx.click();
        selectedKillId = btn.getAttribute('data-id') || '';
        if (lastSnap) render(root, lastSnap, true);
        return;
      }
      if (a === 'toggle_cfg') {
        API.sfx.click();
        var key = btn.getAttribute('data-key');
        var val = btn.getAttribute('data-val') === '1';
        var p = {};
        p[key] = val;
        API.act('set_config', p);
        return;
      }
      if (a === 'start' || a === 'rematch' || a === 'to_lobby' || a === 'propose_team' || a === 'next') {
        API.sfx.pop();
        API.act(a, {});
        return;
      }
      if (a === 'toggle_member') {
        API.sfx.click();
        API.act('toggle_member', { targetId: btn.getAttribute('data-id') });
        return;
      }
      if (a === 'vote_team') {
        API.sfx.pop();
        API.act('vote_team', { approve: btn.getAttribute('data-approve') === '1' });
        return;
      }
      if (a === 'quest_card') {
        API.sfx.reveal();
        API.act('quest_card', { success: btn.getAttribute('data-success') === '1' });
        return;
      }
      if (a === 'assassinate') {
        if (!selectedKillId) return;
        API.sfx.reveal();
        API.act('assassinate', { targetId: selectedKillId });
      }
    });
  }

  function render(root, snap, force) {
    injectStyles();
    bindEvents(root);
    lastSnap = snap;
    var g = snap.game || {};
    var meId = API.me().playerId;
    var isHost = snap.hostId === meId;

    var sig = JSON.stringify({
      hostId: snap.hostId,
      p: (snap.players || []).map(function (x) { return [x.playerId, x.name, x.avatar, x.color]; }),
      g: g,
      h: hideRole,
      k: selectedKillId,
    });
    if (!force && sig === lastSig) return;
    lastSig = sig;

    if (lastPhase && lastPhase !== g.phase) {
      if (g.phase === 'assassinate') API.sfx.night();
      else if (g.phase === 'finished') API.sfx.win();
      else if (g.phase === 'quest_result') API.sfx.reveal();
      else API.sfx.pop();
      if (g.phase !== 'assassinate') selectedKillId = '';
    }
    lastPhase = g.phase;

    if (g.phase === 'lobby') {
      root.innerHTML = renderLobby(snap, g, isHost);
      return;
    }
    if (g.phase === 'finished') {
      root.innerHTML = renderFinished(g, isHost);
      return;
    }

    root.innerHTML = '<div class="avl-stack">' +
      renderMissionBoard(g, isHost) +
      renderRoleCard(g) +
      renderActivePhase(g, meId, isHost) +
    '</div>';
  }

  API.registerRenderer('avalon', { render: function (root, snap) { render(root, snap, false); } });
})();
`;

export const WHOAMI_CLIENT_SCRIPT = String.raw`(function () {
  var API = window.PARTY_API;
  if (!API) return;
  var esc = API.esc;

  var PACK_OPTS = [
    { id: 'all',     label: '🎲 Все подряд' },
    { id: 'gamer',   label: '🎮 Игры' },
    { id: 'culture', label: '🎬 Кино-Аниме' },
    { id: 'fun',     label: '🤪 Угар' },
  ];
  var MODE_OPTS = [
    { id: 'auto',    label: '⚡ Авто-раздача' },
    { id: 'friends', label: '✍️ Загадываем соседу' },
  ];

  function injectStyles() {
    API.injectStyle(
      'whoUiCss',
      '.who-stack{display:flex;flex-direction:column;gap:14px}' +
      '.who-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(230px,1fr));gap:14px}' +
      '.who-card{position:relative;border-radius:8px;padding:13px;background:#fffdf0;border:1.5px solid #d4b46a;color:#261a0d;' +
      'box-shadow:3px 6px 14px rgba(74,44,16,0.16);display:flex;flex-direction:column;gap:10px;transition:transform .15s,border-color .15s,box-shadow .15s}' +
      '.who-card.turn{border-color:#dc2626;box-shadow:0 0 0 3px rgba(220,38,38,.22),3px 6px 16px rgba(74,44,16,.2)}' +
      '.who-card.guessed{border-color:#16a34a;background:#dcfce7}' +
      '.who-card.me{border-color:#9333ea}' +
      '.who-sticky{position:relative;min-height:76px;padding:14px 12px;border-radius:4px 14px 14px 14px;display:flex;align-items:center;justify-content:center;text-align:center;' +
      'font-family:var(--display);font-size:15px;font-weight:800;line-height:1.25;word-break:break-word;box-shadow:0 8px 18px rgba(60,35,10,.22)}' +
      '.who-sticky.yellow{background:linear-gradient(155deg,#fef08a 0%,#facc15 68%,#eab308 100%);color:#1c1917;transform:rotate(-1deg);border:1.5px solid #ca8a04}' +
      '.who-sticky.yellow.alt{background:linear-gradient(155deg,#fde68a 0%,#fbbf24 72%,#f59e0b 100%);transform:rotate(1deg)}' +
      '.who-sticky.yellow::before{content:"";position:absolute;top:-7px;left:50%;transform:translateX(-50%);width:48px;height:14px;border-radius:3px;background:rgba(255,255,255,.55);border:1px solid rgba(107,68,35,.22)}' +
      '.who-sticky.secret{background:linear-gradient(135deg,#fff7ed 0%,#fde68a 100%);color:#9a3412;border:2px dashed #dc2626;letter-spacing:.06em;font-size:18px}' +
      '.who-sticky.revealed{background:linear-gradient(135deg,#bbf7d0,#86efac);color:#052e16;border:2px solid #16a34a}' +
      '.who-sticky.locked{background:#f5ecd6;color:#5c452b;border:1.5px dashed #b58d47;font-size:12px;font-family:var(--body)}' +
      '.who-notes-list{display:flex;flex-wrap:wrap;gap:7px;margin-top:10px}' +
      '.who-note-chip{display:inline-flex;align-items:center;gap:6px;padding:6px 10px;border-radius:8px;background:#fef08a;border:1.5px solid #ca8a04;font-size:12px;font-weight:800;color:#422006}' +
      '.who-note-del{background:none;border:none;color:#b91c1c;cursor:pointer;font-weight:900;padding:0 2px;font-size:13px;line-height:1}' +
      '.who-log{display:flex;flex-direction:column;gap:6px;max-height:170px;overflow-y:auto;margin-top:8px}' +
      '.who-log-item{font-size:12px;padding:6px 10px;border-radius:8px;background:#fffaf0;border-left:3px solid #b45309;color:#261a0d}' +
      '.who-log-item.ok{border-left-color:#16a34a;background:#dcfce7;color:#14532d;font-weight:700}' +
      '.who-podium-row{display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap;padding:10px 13px;border-radius:10px;background:#fffdf0;border:1.5px solid #d4b46a;color:#261a0d}'
    );
  }

  var lastSig = '';
  var lastPhase = '';
  var boundRoot = null;
  var draftAssign = '';
  var draftNote = '';
  var draftGuess = '';

  function findPart(parts, pid) {
    for (var i = 0; i < parts.length; i++) {
      if (parts[i].playerId === pid) return parts[i];
    }
    return null;
  }

  function renderLobby(snap, g, isHost) {
    var cfg = g.config || {};
    var pCount = snap.players.length;
    var dis = isHost ? '' : ' disabled';

    var packBtns = PACK_OPTS.map(function (o) {
      return '<button type="button" class="' + (cfg.pack === o.id ? 'active' : '') + '" data-who-act="set_cfg" data-key="pack" data-val="' + o.id + '"' + dis + '>' + esc(o.label) + '</button>';
    }).join('');
    var modeBtns = MODE_OPTS.map(function (o) {
      return '<button type="button" class="' + (cfg.assignMode === o.id ? 'active' : '') + '" data-who-act="set_cfg" data-key="assignMode" data-val="' + o.id + '"' + dis + '>' + esc(o.label) + '</button>';
    }).join('');

    var canStart = pCount >= g.minPlayers && pCount <= g.maxPlayers;
    var startHtml = isHost
      ? '<button type="button" class="p-btn p-btn-primary p-btn-lg" data-who-act="start"' + (canStart ? '' : ' disabled') + '>🏷️ Наклеить стикеры!</button>' +
        (!canStart ? '<span style="font-size:12px;color:#b91c1c;font-weight:700">Нужно минимум ' + g.minPlayers + ' игрока (сейчас ' + pCount + ')</span>' : '')
      : '<div class="p-badge" style="padding:9px 14px;font-size:12px">⏳ Ждём старта от хоста (' + pCount + ' в комнате)</div>';

    var packLbl = 'Все подряд';
    for (var pi = 0; pi < PACK_OPTS.length; pi++) {
      if (PACK_OPTS[pi].id === cfg.pack) { packLbl = PACK_OPTS[pi].label; break; }
    }
    var modeLbl = cfg.assignMode === 'friends' ? 'Загадываем соседу' : 'Авто-раздача';

    return '<div class="who-stack">' +
      API.inviteBarHtml() +
      '<section class="p-card p-card-glow" style="text-align:center">' +
        '<h1 class="p-h1">🏷️ Кто я? · Стикер на лбу</h1>' +
        '<p class="p-sub" style="max-width:480px;margin:6px auto 0">Ты видишь стикеры всех друзей, кроме своего — задавай «Да/Нет» вопросы и угадай себя!</p>' +
        '<div class="p-row" style="justify-content:center;margin-top:16px">' + startHtml + '</div>' +
      '</section>' +
      '<details class="p-rules-drawer">' +
        '<summary><span>📌 ' + esc(packLbl) + ' · ' + esc(modeLbl) + ' · 👥 ' + pCount + '/' + g.maxPlayers + '</span></summary>' +
        '<div class="p-rules-drawer-body">' +
          '<div class="p-grid-2">' +
            '<div><span class="p-label">📚 Набор персонажей</span><div class="p-seg">' + packBtns + '</div></div>' +
            '<div><span class="p-label">🎯 Режим раздачи</span><div class="p-seg">' + modeBtns + '</div></div>' +
          '</div>' +
        '</div>' +
      '</details>' +
    '</div>';
  }

  function renderAssign(g, isHost) {
    var total = (g.participants || []).length;
    var done = (g.assignedAuthorIds || []).length;
    var target = g.myAssignTarget;

    var statusChips = (g.participants || []).map(function (p) {
      return '<span class="p-badge" style="border-color:' + (p.hasAssignedSticker ? '#16a34a' : '#b58d47') + ';background:' + (p.hasAssignedSticker ? '#dcfce7' : '#fffdf0') + ';color:' + (p.hasAssignedSticker ? '#14532d' : '#5c452b') + '">' +
        (p.hasAssignedSticker ? '✅ ' : '✍️ ') + esc(p.avatar) + ' ' + esc(p.name) +
      '</span>';
    }).join('');

    var formHtml = target
      ? '<form id="whoAssignForm" style="margin-top:14px;display:flex;flex-direction:column;gap:10px">' +
          '<div class="p-row" style="padding:12px 14px;border-radius:10px;background:#fef08a;border:1.5px solid #ca8a04;color:#261a0d">' +
            '<span class="pr-av" style="width:36px;height:36px;font-size:20px;background:' + esc(target.color) + '">' + esc(target.avatar) + '</span>' +
            '<div><div style="font-weight:800;font-size:15px;color:#261a0d">Придумай персонажа на лоб для ' + esc(target.name) + '!</div>' +
            '<div style="font-size:12px;color:#78350f;font-weight:700">' + (g.hasAssigned ? ('Сейчас записано: «' + esc(g.myAssignedText) + '» (можешь поменять до старта)') : 'Любой герой, мем, знаменитость или предмет — ' + esc(target.name) + ' его не увидит!') + '</div></div>' +
          '</div>' +
          '<div class="p-row">' +
            '<input class="p-input" id="whoAssignInp" style="flex:1" maxlength="48" placeholder="Например: Шрек, Пудж, Гослинг, Пылесос..." autocomplete="off" value="' + esc(draftAssign || g.myAssignedText || '') + '">' +
            '<button type="submit" class="p-btn p-btn-gold">' + (g.hasAssigned ? '💾 Обновить' : '🏷️ Наклеить!') + '</button>' +
          '</div>' +
        '</form>'
      : '<div style="margin-top:14px" class="p-badge">👀 Игроки придумывают персонажей друг другу...</div>';

    var hostBtns = isHost
      ? '<div class="p-row" style="margin-top:14px">' +
          '<button type="button" class="p-btn p-btn-primary" data-who-act="fill_random">🎲 Дозаполнить случайно и начать</button>' +
          '<button type="button" class="p-btn p-btn-ghost p-btn-sm" data-who-act="to_lobby">⚙️ В лобби</button>' +
        '</div>'
      : '';

    return '<div class="who-stack">' +
      '<section class="p-card p-card-glow">' +
        '<div class="p-between">' +
          '<div><h1 class="p-h1">✍️ Загадываем персонажей соседу</h1><p class="p-sub">Раунд #' + g.round + ' · Как только все впишут стикеры, начнётся игра!</p></div>' +
          '<span class="p-badge">Готово: ' + done + ' / ' + total + '</span>' +
        '</div>' +
        formHtml +
        '<div style="margin-top:14px"><span class="p-label">Статус участников</span><div class="p-row" style="gap:6px">' + statusChips + '</div></div>' +
        hostBtns +
      '</section>' +
    '</div>';
  }

  function renderPlaying(g, meId, isHost) {
    var cur = findPart(g.participants || [], g.currentTurnPlayerId);
    var canPassTurn = g.isMyTurn || isHost;

    var cardsHtml = (g.participants || []).map(function (p, idx) {
      var isMe = p.playerId === meId;
      var cardCls = 'who-card' + (p.isCurrentTurn ? ' turn' : '') + (p.guessed ? ' guessed' : '') + (isMe ? ' me' : '');

      var stickerHtml = '';
      if (isMe && !p.guessed) {
        stickerHtml = '<div class="who-sticky secret">❓ КТО Я?</div>';
      } else if (p.sticker) {
        var stCls = p.guessed ? 'who-sticky revealed' : ('who-sticky yellow' + (idx % 2 === 1 ? ' alt' : ''));
        stickerHtml = '<div class="' + stCls + '">' + esc(p.sticker) + '</div>';
      } else {
        stickerHtml = '<div class="who-sticky locked">🔒 Стикер скрыт</div>';
      }

      var statusBadge = p.guessed
        ? '<span class="p-badge" style="border-color:#16a34a;background:#dcfce7;color:#14532d">🏆 Угадал #' + (p.guessedOrder || '') + '</span>'
        : (p.isCurrentTurn ? '<span class="p-badge" style="border-color:#dc2626;background:#fee2e2;color:#991b1b">🎤 Задаёт вопросы</span>' : '<span class="p-badge" style="opacity:.85">Заметок: ' + p.notesCount + '</span>');

      var confirmBtn = (!isMe && !p.guessed && (g.isParticipant || isHost))
        ? '<button type="button" class="p-btn p-btn-green p-btn-sm" style="width:100%" data-who-act="confirm_guessed" data-id="' + esc(p.playerId) + '">✅ Угадал в голосе!</button>'
        : '';

      return '<div class="' + cardCls + '">' +
        '<div class="p-between">' +
          '<span class="p-row" style="gap:7px;min-width:0"><span class="pr-av" style="background:' + esc(p.color) + '">' + esc(p.avatar) + '</span><b style="font-size:13px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">' + esc(p.name) + (isMe ? ' (ты)' : '') + '</b></span>' +
          statusBadge +
        '</div>' +
        stickerHtml +
        confirmBtn +
      '</div>';
    }).join('');

    var selfPanel = '';
    if (g.isParticipant) {
      var guessArea = g.amGuessed
        ? '<div style="padding:12px 14px;border-radius:10px;background:#dcfce7;border:1.5px solid #16a34a;font-weight:800;color:#14532d">' +
            '🎉 Поздравляем! Ты угадал себя — это «' + esc(g.mySticker || '') + '» (место #' + (g.myGuessedOrder || '') + ')! Помогай остальным ответами «Да / Нет».' +
          '</div>'
        : '<form id="whoGuessForm" class="p-row">' +
            '<input class="p-input" id="whoGuessInp" style="flex:1" maxlength="48" placeholder="Догадался кто ты? Впиши имя персонажа..." autocomplete="off" value="' + esc(draftGuess) + '">' +
            '<button type="submit" class="p-btn p-btn-gold">🎯 Проверить себя</button>' +
          '</form>';

      var notesChips = (g.myNotes || []).length
        ? (g.myNotes || []).map(function (txt, idx) {
            return '<span class="who-note-chip">' + esc(txt) +
              '<button type="button" class="who-note-del" title="Удалить заметку" data-who-act="remove_note" data-idx="' + idx + '">✕</button>' +
            '</span>';
          }).join('')
        : '<span style="font-size:12px;color:var(--muted)">Записывай сюда подсказки: «я человек», «я из игры», «живу в космосе»...</span>';

      selfPanel = '<section class="p-card">' +
        '<span class="p-label">🎯 Твоя догадка и личный блокнот (видишь только ты)</span>' +
        guessArea +
        '<form id="whoNoteForm" class="p-row" style="margin-top:12px">' +
          '<input class="p-input" id="whoNoteInp" style="flex:1" maxlength="80" placeholder="Добавить личную заметку..." autocomplete="off" value="' + esc(draftNote) + '">' +
          '<button type="submit" class="p-btn p-btn-ghost">+ Заметка</button>' +
        '</form>' +
        '<div class="who-notes-list">' + notesChips + '</div>' +
      '</section>';
    }

    var logHtml = '';
    if (g.guessLog && g.guessLog.length) {
      var items = g.guessLog.slice(-10).reverse().map(function (entry) {
        return '<div class="who-log-item' + (entry.correct ? ' ok' : '') + '">' +
          (entry.correct ? '🎉 ' : '❌ ') + '<b>' + esc(entry.playerName) + '</b>: «' + esc(entry.text) + '» — ' + (entry.correct ? 'УГАДАЛ!' : 'мимо') +
        '</div>';
      }).join('');
      logHtml = '<section class="p-card"><span class="p-label">📋 Журнал попыток</span><div class="who-log">' + items + '</div></section>';
    }

    return '<div class="who-stack">' +
      '<section class="p-card p-card-glow">' +
        '<div class="p-between">' +
          '<div>' +
            '<h2 class="p-h2">' + (g.isMyTurn ? '🎤 ТВОЙ ХОД! Задавай вопросы «Да / Нет»' : ('🎤 Сейчас спрашивает: ' + esc(cur ? (cur.avatar + ' ' + cur.name) : '—'))) + '</h2>' +
            '<p class="p-sub">Угадали: <b>' + g.guessedCount + '</b> · Осталось: <b>' + g.remainingCount + '</b> · Ход #' + g.turnNumber + '</p>' +
          '</div>' +
          '<div class="p-row">' +
            (canPassTurn ? '<button type="button" class="p-btn p-btn-primary" data-who-act="next_turn">➡️ Следующий ход</button>' : '') +
            (isHost ? '<button type="button" class="p-btn p-btn-ghost p-btn-sm" data-who-act="finish">🏁 Завершить</button>' : '') +
          '</div>' +
        '</div>' +
      '</section>' +
      '<div class="who-grid">' + cardsHtml + '</div>' +
      selfPanel +
      logHtml +
    '</div>';
  }

  function renderFinished(g, isHost) {
    var parts = (g.participants || []).slice().sort(function (a, b) {
      if (a.guessed && !b.guessed) return -1;
      if (!a.guessed && b.guessed) return 1;
      return (a.guessedOrder || 999) - (b.guessedOrder || 999);
    });

    var rowsHtml = parts.map(function (p) {
      var author = p.assignedById ? findPart(g.participants || [], p.assignedById) : null;
      var medal = p.guessedOrder === 1 ? '🥇' : (p.guessedOrder === 2 ? '🥈' : (p.guessedOrder === 3 ? '🥉' : (p.guessed ? ('#' + p.guessedOrder) : '❓')));
      return '<div class="who-podium-row">' +
        '<span class="p-row" style="gap:9px">' +
          '<span style="font-size:20px;min-width:26px;text-align:center">' + medal + '</span>' +
          '<span class="pr-av" style="background:' + esc(p.color) + '">' + esc(p.avatar) + '</span>' +
          '<span><b>' + esc(p.name) + '</b>' + (author ? '<small style="display:block;font-size:11px;color:var(--muted)">загадал: ' + esc(author.name) + '</small>' : '') + '</span>' +
        '</span>' +
        '<span class="p-badge" style="font-size:13px;padding:6px 12px;border-color:#ca8a04;background:#fef08a;color:#422006">🏷️ ' + esc(p.sticker || '—') + '</span>' +
      '</div>';
    }).join('');

    var hostBtns = isHost
      ? '<div class="p-row" style="justify-content:center;margin-top:16px">' +
          '<button type="button" class="p-btn p-btn-primary p-btn-lg" data-who-act="rematch">🔄 Новый раунд</button>' +
          '<button type="button" class="p-btn p-btn-ghost p-btn-lg" data-who-act="to_lobby">⚙️ В лобби</button>' +
        '</div>'
      : '<div style="margin-top:14px;font-size:12px;color:var(--muted)">⏳ Хост может раздать новые стикеры или вернуться в лобби</div>';

    return '<div class="who-stack">' +
      '<section class="p-card p-card-glow" style="text-align:center">' +
        '<div style="font-size:44px;line-height:1">🏆</div>' +
        '<h1 class="p-h1" style="margin-top:8px">Все стикеры открыты!</h1>' +
        '<p class="p-sub" style="margin-top:6px">' + esc(g.finishReason || 'Раунд завершён!') + '</p>' +
        hostBtns +
      '</section>' +
      '<section class="p-card">' +
        '<span class="p-label">🏷️ Итоги раунда #' + g.round + '</span>' +
        '<div style="display:flex;flex-direction:column;gap:8px">' + rowsHtml + '</div>' +
      '</section>' +
    '</div>';
  }

  function bindEvents(root) {
    if (boundRoot === root) return;
    boundRoot = root;

    root.addEventListener('input', function (e) {
      var t = e.target;
      if (!t) return;
      if (t.id === 'whoAssignInp') draftAssign = t.value;
      else if (t.id === 'whoNoteInp') draftNote = t.value;
      else if (t.id === 'whoGuessInp') draftGuess = t.value;
    });

    root.addEventListener('click', function (e) {
      var btn = e.target.closest('[data-who-act]');
      if (!btn || btn.disabled) return;
      var a = btn.getAttribute('data-who-act');
      if (a === 'set_cfg') {
        API.sfx.click();
        var p = {};
        p[btn.getAttribute('data-key')] = btn.getAttribute('data-val');
        API.act('set_config', p);
        return;
      }
      if (a === 'start' || a === 'rematch' || a === 'to_lobby' || a === 'fill_random' || a === 'next_turn' || a === 'finish') {
        API.sfx.pop();
        API.act(a, {});
        return;
      }
      if (a === 'confirm_guessed') {
        API.sfx.win();
        API.act('confirm_guessed', { targetId: btn.getAttribute('data-id') });
        return;
      }
      if (a === 'remove_note') {
        API.sfx.click();
        API.act('remove_note', { index: Number(btn.getAttribute('data-idx')) });
      }
    });

    root.addEventListener('submit', function (e) {
      var form = e.target;
      if (!form) return;
      if (form.id === 'whoAssignForm') {
        e.preventDefault();
        var inp = document.getElementById('whoAssignInp');
        var val = (inp ? inp.value : draftAssign).trim();
        if (!val) { API.toast('Впиши имя персонажа!'); return; }
        API.sfx.pop();
        API.act('assign_sticker', { text: val }).then(function () { draftAssign = ''; }).catch(function () {});
        return;
      }
      if (form.id === 'whoNoteForm') {
        e.preventDefault();
        var nInp = document.getElementById('whoNoteInp');
        var nVal = (nInp ? nInp.value : draftNote).trim();
        if (!nVal) return;
        API.sfx.click();
        draftNote = '';
        if (nInp) nInp.value = '';
        API.act('add_note', { text: nVal }).catch(function () {});
        return;
      }
      if (form.id === 'whoGuessForm') {
        e.preventDefault();
        var gInp = document.getElementById('whoGuessInp');
        var gVal = (gInp ? gInp.value : draftGuess).trim();
        if (!gVal) { API.toast('Введи свою догадку!'); return; }
        API.sfx.reveal();
        draftGuess = '';
        if (gInp) gInp.value = '';
        API.act('guess_self', { text: gVal }).catch(function () {});
      }
    });
  }

  function render(root, snap) {
    injectStyles();
    bindEvents(root);
    var g = snap.game || {};
    var meId = API.me().playerId;
    var isHost = snap.hostId === meId;

    var sig = JSON.stringify({
      hostId: snap.hostId,
      p: (snap.players || []).map(function (x) { return [x.playerId, x.name, x.avatar, x.color]; }),
      g: g,
    });
    if (sig === lastSig) return;
    lastSig = sig;

    if (lastPhase && lastPhase !== g.phase) {
      if (g.phase === 'finished') API.sfx.win();
      else API.sfx.pop();
      if (g.phase !== 'assign') draftAssign = '';
      if (g.phase !== 'playing') { draftNote = ''; draftGuess = ''; }
    }
    lastPhase = g.phase;

    var activeId = document.activeElement ? document.activeElement.id : '';
    var selStart = (document.activeElement && typeof document.activeElement.selectionStart === 'number') ? document.activeElement.selectionStart : null;

    if (g.phase === 'lobby') root.innerHTML = renderLobby(snap, g, isHost);
    else if (g.phase === 'assign') root.innerHTML = renderAssign(g, isHost);
    else if (g.phase === 'finished') root.innerHTML = renderFinished(g, isHost);
    else root.innerHTML = renderPlaying(g, meId, isHost);

    if (activeId && (activeId === 'whoAssignInp' || activeId === 'whoNoteInp' || activeId === 'whoGuessInp')) {
      var restored = document.getElementById(activeId);
      if (restored) {
        restored.focus();
        if (selStart !== null) {
          try { restored.setSelectionRange(selStart, selStart); } catch (err) {}
        }
      }
    }
  }

  API.registerRenderer('whoami', { render: render });
})();
`;

export const ALIAS_CLIENT_SCRIPT = String.raw`(function () {
  var API = window.PARTY_API;
  if (!API) return;
  var esc = API.esc;

  var PACKS = [
    { id: 'classic', label: '📚 Классика' },
    { id: 'gamer',   label: '🎮 Игры' },
    { id: 'hard',    label: '🔥 Сложный' },
  ];

  function injectStyles() {
    API.injectStyle(
      'alsUiCss',
      '.als-stack{display:flex;flex-direction:column;gap:14px}' +
      '.als-teams{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:12px}' +
      '.als-team-box{border-radius:16px;padding:14px;border:2px solid;display:flex;flex-direction:column;gap:10px;color:#1c1917}' +
      '.als-team-box.red{border-color:#f43f5e;background:#fff1f2}' +
      '.als-team-box.blue{border-color:#0d9488;background:#f0fdfa}' +
      '.als-scoreboard{display:grid;grid-template-columns:1fr auto 1fr;gap:12px;align-items:center}' +
      '.als-sc-side{padding:12px 14px;border-radius:14px;border:2px solid}' +
      '.als-sc-side.red{border-color:#f43f5e;background:#ffe4e6;color:#881337}' +
      '.als-sc-side.blue{border-color:#0d9488;background:#ccfbf1;color:#134e4a;text-align:right}' +
      '.als-sc-side.active{box-shadow:0 0 0 3px rgba(249,115,22,.32);border-color:#f97316}' +
      '.als-sc-val{font-family:var(--display);font-size:clamp(24px,4vw,36px);font-weight:800;line-height:1}' +
      '.als-bar{height:7px;border-radius:999px;background:rgba(28,25,23,.12);overflow:hidden;margin-top:8px}' +
      '.als-bar-fill{height:100%;border-radius:999px;transition:width .25s ease}' +
      '.als-word-stage{padding:clamp(26px,4.5vw,44px) 18px;border-radius:20px;text-align:center;border:3px solid #f97316;' +
      'background:linear-gradient(180deg,#ffffff,#fff7ed);box-shadow:0 10px 0 rgba(249,115,22,.2),0 16px 32px rgba(28,25,23,.1)}' +
      '.als-word-big{font-family:var(--display);font-size:clamp(28px,5.2vw,52px);font-weight:800;letter-spacing:.02em;color:#1c1917;word-break:break-word;text-shadow:none}' +
      '.als-tactile{display:grid;grid-template-columns:1.25fr 1fr;gap:12px;margin-top:16px}' +
      '.als-act-btn{padding:22px 16px;border-radius:16px;border:2px solid rgba(28,25,23,.24);font-family:var(--display);font-size:clamp(15px,2.2vw,19px);font-weight:800;cursor:pointer;' +
      'display:flex;flex-direction:column;align-items:center;gap:4px;transition:transform .08s,filter .12s;user-select:none}' +
      '.als-act-btn:active{transform:translateY(3px)}' +
      '.als-act-hit{background:linear-gradient(135deg,#22c55e,#15803d);color:#ffffff;box-shadow:0 5px 0 #14532d}' +
      '.als-act-skip{background:linear-gradient(135deg,#64748b,#475569);color:#ffffff;box-shadow:0 5px 0 #1e293b}' +
      '.als-live-counter{display:flex;justify-content:center;gap:16px;flex-wrap:wrap;margin:18px 0}' +
      '.als-counter-box{min-width:130px;padding:16px 20px;border-radius:16px;background:#fff7ed;border:2px solid #fdba74;color:#1c1917;text-align:center}' +
      '.als-counter-num{font-family:var(--display);font-size:38px;font-weight:800;line-height:1}' +
      '.als-sum-list{display:grid;grid-template-columns:repeat(auto-fill,minmax(205px,1fr));gap:8px;margin-top:12px}' +
      '.als-sum-item{display:flex;align-items:center;justify-content:space-between;gap:8px;padding:10px 12px;border-radius:12px;font-size:13px;font-weight:800;border:2px solid;text-align:left;width:100%;transition:transform .1s,filter .12s}' +
      '.als-sum-item.hit{border-color:#16a34a;background:#dcfce7;color:#14532d}' +
      '.als-sum-item.skip{border-color:#ef4444;background:#fee2e2;color:#991b1b}' +
      '.als-sum-item.clickable{cursor:pointer}' +
      '.als-sum-item.clickable:hover{transform:translateY(-1px);filter:brightness(0.97)}' +
      '.als-podium{text-align:center;padding:26px 18px;border-width:2.5px;color:#ffffff}' +
      '.als-podium.red{border-color:#fda4af;background:linear-gradient(135deg,#e11d48,#9f1239)}' +
      '.als-podium.blue{border-color:#5eead4;background:linear-gradient(135deg,#0d9488,#115e59)}' +
      '@media(max-width:680px){.als-teams,.als-tactile{grid-template-columns:1fr}.als-scoreboard{grid-template-columns:1fr;text-align:center}.als-sc-side.blue{text-align:left}}'
    );
  }

  var lastSig = '';
  var lastPhase = '';
  var boundRoot = null;

  function timerBadgeHtml(endsAtMs) {
    if (!endsAtMs) return '';
    var sec = API.timeLeftSec(endsAtMs);
    var cls = 'p-timer' + (sec <= 5 && sec > 0 ? ' danger' : sec <= 15 && sec > 5 ? ' warn' : '');
    return '<span class="' + cls + '" data-countdown-ms="' + esc(endsAtMs) + '">⏱ ' + esc(API.fmtTimer(sec)) + '</span>';
  }

  function findPlayer(snap, pid) {
    var list = snap.players || [];
    for (var i = 0; i < list.length; i++) {
      if (list[i].playerId === pid) return list[i];
    }
    return null;
  }

  function renderTeamList(snap, ids, meId) {
    if (!ids || !ids.length) {
      return '<div style="font-size:12px;color:var(--muted);padding:6px 0">Пока никого нет</div>';
    }
    return ids.map(function (pid) {
      var p = findPlayer(snap, pid);
      if (!p) return '';
      return '<div class="p-row" style="gap:7px;padding:6px 8px;border-radius:10px;background:rgba(255,255,255,.78);border:1px solid rgba(28,25,23,.12);color:#1c1917">' +
        '<span class="pr-av" style="background:' + esc(p.color) + '">' + esc(p.avatar) + '</span>' +
        '<b style="font-size:13px">' + esc(p.name) + (pid === meId ? ' (ты)' : '') + '</b>' +
      '</div>';
    }).join('');
  }

  function renderScoreboard(g, isHost) {
    var target = (g.config && g.config.targetScore) || 40;
    var rScore = (g.scores && g.scores.red) || 0;
    var bScore = (g.scores && g.scores.blue) || 0;
    var rPct = Math.min(100, Math.round((rScore / target) * 100));
    var bPct = Math.min(100, Math.round((bScore / target) * 100));

    return '<section class="p-card">' +
      '<div class="als-scoreboard">' +
        '<div class="als-sc-side red' + (g.currentTeam === 'red' && g.phase !== 'finished' ? ' active' : '') + '">' +
          '<div style="font-size:12px;font-weight:800;color:#be123c">🔴 КРАСНЫЕ</div>' +
          '<div class="als-sc-val">' + rScore + ' <span style="font-size:13px;color:var(--muted)">/ ' + target + '</span></div>' +
          '<div class="als-bar"><div class="als-bar-fill" style="width:' + rPct + '%;background:linear-gradient(90deg,#fb7185,#e11d48)"></div></div>' +
        '</div>' +
        '<div style="text-align:center;display:flex;flex-direction:column;align-items:center;gap:6px">' +
          '<span class="p-badge">Ход #' + g.turnNumber + '</span>' +
          timerBadgeHtml(g.turnEndsAtMs) +
          (isHost && g.phase !== 'finished' ? '<button type="button" class="p-btn p-btn-ghost p-btn-sm" data-als-act="to_lobby">⚙️ Лобби</button>' : '') +
        '</div>' +
        '<div class="als-sc-side blue' + (g.currentTeam === 'blue' && g.phase !== 'finished' ? ' active' : '') + '">' +
          '<div style="font-size:12px;font-weight:800;color:#0f766e">🔵 СИНИЕ</div>' +
          '<div class="als-sc-val">' + bScore + ' <span style="font-size:13px;color:var(--muted)">/ ' + target + '</span></div>' +
          '<div class="als-bar"><div class="als-bar-fill" style="width:' + bPct + '%;background:linear-gradient(90deg,#14b8a6,#0f766e)"></div></div>' +
        '</div>' +
      '</div>' +
    '</section>';
  }

  function renderLobby(snap, g, meId, isHost) {
    var cfg = g.config || {};
    var pCount = snap.players.length;
    var dis = isHost ? '' : ' disabled';
    var redIds = (g.teams && g.teams.red && g.teams.red.playerIds) || [];
    var blueIds = (g.teams && g.teams.blue && g.teams.blue.playerIds) || [];

    var packBtns = PACKS.map(function (o) {
      return '<button type="button" class="' + (cfg.pack === o.id ? 'active' : '') + '" data-als-act="set_cfg" data-key="pack" data-val="' + o.id + '"' + dis + '>' + esc(o.label) + '</button>';
    }).join('');
    var secBtns = [45, 60, 90].map(function (v) {
      return '<button type="button" class="' + (cfg.roundSeconds === v ? 'active' : '') + '" data-als-act="set_num" data-key="roundSeconds" data-val="' + v + '"' + dis + '>' + v + 'с</button>';
    }).join('');
    var goalBtns = [25, 40, 60].map(function (v) {
      return '<button type="button" class="' + (cfg.targetScore === v ? 'active' : '') + '" data-als-act="set_num" data-key="targetScore" data-val="' + v + '"' + dis + '>' + v + '</button>';
    }).join('');
    var penBtns =
      '<button type="button" class="' + (cfg.skipPenalty ? 'active' : '') + '" data-als-act="set_bool" data-key="skipPenalty" data-val="1"' + dis + '>−1 очко</button>' +
      '<button type="button" class="' + (!cfg.skipPenalty ? 'active' : '') + '" data-als-act="set_bool" data-key="skipPenalty" data-val="0"' + dis + '>Без штрафа</button>';

    var canStart = pCount >= g.minPlayers && pCount <= g.maxPlayers;
    var startArea = isHost
      ? '<button type="button" class="p-btn p-btn-primary p-btn-lg" data-als-act="start"' + (canStart ? '' : ' disabled') + '>🗣️ Начать Алиас!</button>' +
        '<button type="button" class="p-btn p-btn-ghost" data-als-act="randomize_teams">🎲 Перемешать команды</button>' +
        (!canStart ? '<span style="font-size:12px;color:#be123c;font-weight:700">Нужно минимум ' + g.minPlayers + ' игрока</span>' : '')
      : '<div class="p-badge" style="padding:9px 14px;font-size:12px">⏳ Выбери команду и жди старта от хоста</div>';

    var packLbl = 'Классика';
    for (var pi = 0; pi < PACKS.length; pi++) {
      if (PACKS[pi].id === cfg.pack) { packLbl = PACKS[pi].label; break; }
    }
    var rulesSummary = packLbl + ' · ' + (cfg.roundSeconds || 60) + 'с · До ' + (cfg.targetScore || 40) + ' очк. · ' + (cfg.skipPenalty ? 'Штраф −1' : 'Без штрафа');

    return '<div class="als-stack">' +
      API.inviteBarHtml() +
      '<section class="p-card p-card-glow">' +
        '<div class="p-between">' +
          '<div><h1 class="p-h1">🗣️ Алиас · Командная игра</h1><p class="p-sub">Объясняй слова своей команде без однокоренных, пока тикает таймер!</p></div>' +
          '<span class="p-badge">👥 ' + pCount + '</span>' +
        '</div>' +
        '<div class="als-teams" style="margin-top:14px">' +
          '<div class="als-team-box red">' +
            '<div class="p-between"><b style="color:#be123c;font-family:var(--display)">🔴 Красные (' + redIds.length + ')</b>' +
              '<button type="button" class="p-btn p-btn-red p-btn-sm" data-als-act="join_team" data-team="red"' + (g.viewerTeam === 'red' ? ' disabled' : '') + '>' + (g.viewerTeam === 'red' ? '✓ Ты тут' : 'Вступить') + '</button>' +
            '</div>' +
            '<div style="display:flex;flex-direction:column;gap:6px">' + renderTeamList(snap, redIds, meId) + '</div>' +
          '</div>' +
          '<div class="als-team-box blue">' +
            '<div class="p-between"><b style="color:#0f766e;font-family:var(--display)">🔵 Синие (' + blueIds.length + ')</b>' +
              '<button type="button" class="p-btn p-btn-blue p-btn-sm" data-als-act="join_team" data-team="blue"' + (g.viewerTeam === 'blue' ? ' disabled' : '') + '>' + (g.viewerTeam === 'blue' ? '✓ Ты тут' : 'Вступить') + '</button>' +
            '</div>' +
            '<div style="display:flex;flex-direction:column;gap:6px">' + renderTeamList(snap, blueIds, meId) + '</div>' +
          '</div>' +
        '</div>' +
        '<div class="p-row" style="margin-top:16px;justify-content:center">' + startArea + '</div>' +
      '</section>' +
      '<details class="p-rules-drawer">' +
        '<summary><span>⏳ ' + esc(rulesSummary) + '</span></summary>' +
        '<div class="p-rules-drawer-body">' +
          '<div class="p-grid-2">' +
            '<div><span class="p-label">📚 Пак слов</span><div class="p-seg">' + packBtns + '</div></div>' +
            '<div><span class="p-label">⏱️ Таймер хода</span><div class="p-seg">' + secBtns + '</div></div>' +
            '<div><span class="p-label">🏆 Цель очков</span><div class="p-seg">' + goalBtns + '</div></div>' +
            '<div><span class="p-label">⏭️ Штраф за пропуск</span><div class="p-seg">' + penBtns + '</div></div>' +
          '</div>' +
        '</div>' +
      '</details>' +
    '</div>';
  }

  function renderReady(snap, g, isHost) {
    var exp = findPlayer(snap, g.explainerId);
    var teamLbl = g.currentTeam === 'red' ? '🔴 Красных' : '🔵 Синих';
    var teamCount = ((g.teams && g.teams[g.currentTeam] && g.teams[g.currentTeam].playerIds) || []).length;

    var mainCta = g.canStartTurn
      ? '<button type="button" class="p-btn p-btn-gold p-btn-lg" style="font-size:17px;padding:16px 30px;margin-top:16px" data-als-act="start_turn">🚀 НАЧАТЬ РАУНД!</button>'
      : '<div class="p-badge" style="margin-top:16px;padding:10px 16px">⏳ Ждём, пока ' + esc(g.explainerName || 'объясняющий') + ' нажмёт «Начать раунд»...</div>';

    return '<div class="als-stack">' +
      renderScoreboard(g, isHost) +
      '<section class="p-card p-card-glow" style="text-align:center;padding:28px 18px">' +
        '<span class="p-badge" style="font-size:12px">Очередь команды ' + teamLbl + '</span>' +
        '<div style="font-size:46px;margin-top:10px">' + esc(exp ? exp.avatar : '🗣️') + '</div>' +
        '<h1 class="p-h1" style="margin-top:6px">Объясняет: ' + esc(g.explainerName || 'Игрок') + '</h1>' +
        '<p class="p-sub" style="margin-top:6px">' +
          (g.isExplainer
            ? ('Ты объясняешь слова ' + ((g.config && g.config.roundSeconds) || 60) + ' секунд! Не называй однокоренные слова.')
            : (g.viewerTeam === g.currentTeam ? '🔥 Приготовься угадывать слова в голосе или чате!' : '👀 Следи за чистотой объяснений соперников!')) +
        '</p>' +
        mainCta +
        (isHost && teamCount > 1 ? '<div style="margin-top:12px"><button type="button" class="p-btn p-btn-ghost p-btn-sm" data-als-act="skip_explainer">🔄 Сменить объясняющего</button></div>' : '') +
      '</section>' +
    '</div>';
  }

  function renderExplaining(g, isHost) {
    var skipSub = (g.config && g.config.skipPenalty) ? 'Штраф −1 очко' : 'Без штрафа';

    if (g.canMarkWord) {
      return '<div class="als-stack">' +
        renderScoreboard(g, isHost) +
        '<section class="p-card p-card-glow">' +
          '<div class="p-between" style="margin-bottom:12px">' +
            '<span class="p-badge" style="border-color:#16a34a;background:#dcfce7;color:#14532d">✅ Угадано: ' + g.turnHits + '</span>' +
            '<span class="p-badge" style="border-color:#ef4444;background:#fee2e2;color:#991b1b">⏭️ Пропуски: ' + g.turnSkips + '</span>' +
            '<button type="button" class="p-btn p-btn-ghost p-btn-sm" data-als-act="end_turn">⏹️ Завершить ход</button>' +
          '</div>' +
          '<div class="als-word-stage">' +
            '<span class="p-label" style="color:#c2410c">ОБЪЯСНИ ЭТО СЛОВО (ВИДИШЬ ТОЛЬКО ТЫ)</span>' +
            '<div class="als-word-big">' + esc(g.currentWord || '...') + '</div>' +
          '</div>' +
          '<div class="als-tactile">' +
            '<button type="button" class="als-act-btn als-act-hit" data-als-act="mark_word" data-res="hit">' +
              '<span>✅ УГАДАЛИ (+1)</span><small style="font-family:var(--body);font-size:12px;font-weight:700;opacity:.8">Следующее слово!</small>' +
            '</button>' +
            '<button type="button" class="als-act-btn als-act-skip" data-als-act="mark_word" data-res="skip">' +
              '<span>⏭️ ПРОПУСК</span><small style="font-family:var(--body);font-size:12px;font-weight:700;opacity:.8">' + skipSub + '</small>' +
            '</button>' +
          '</div>' +
        '</section>' +
      '</div>';
    }

    var isMyTeam = g.viewerTeam === g.currentTeam;
    return '<div class="als-stack">' +
      renderScoreboard(g, isHost) +
      '<section class="p-card p-card-glow" style="text-align:center;padding:28px 18px">' +
        '<span class="p-badge" style="border-color:' + (isMyTeam ? '#34d399' : '#facc15') + '">' + (isMyTeam ? '🔥 ТВОЯ КОМАНДА УГАДЫВАЕТ!' : '👀 ХОД СОПЕРНИКОВ') + '</span>' +
        '<h1 class="p-h1" style="margin-top:10px">🗣️ ' + esc(g.explainerName || 'Игрок') + ' объясняет слова!</h1>' +
        '<p class="p-sub">Слово скрыто от всех, кроме ведущего хода — кричи догадки в голос!</p>' +
        '<div class="als-live-counter">' +
          '<div class="als-counter-box" style="border-color:#16a34a;background:#dcfce7"><div class="als-counter-num" style="color:#15803d">' + g.turnHits + '</div><div style="font-size:12px;color:#14532d;margin-top:4px;font-weight:700">Угадано</div></div>' +
          '<div class="als-counter-box" style="border-color:#ef4444;background:#fee2e2"><div class="als-counter-num" style="color:#dc2626">' + g.turnSkips + '</div><div style="font-size:12px;color:#991b1b;margin-top:4px;font-weight:700">Пропущено</div></div>' +
        '</div>' +
        (isHost ? '<button type="button" class="p-btn p-btn-ghost p-btn-sm" data-als-act="end_turn">⏹️ Остановить ход (хост)</button>' : '') +
      '</section>' +
    '</div>';
  }

  function renderTurnSummary(g, isHost) {
    var canEdit = g.canManageSummary || isHost;
    var deltaStr = g.turnDelta >= 0 ? ('+' + g.turnDelta) : String(g.turnDelta);

    var wordsHtml = (g.turnWords && g.turnWords.length)
      ? g.turnWords.map(function (w) {
          var isHit = w.result === 'hit';
          var inner = '<span>' + esc(w.word) + '</span><span>' + (isHit ? '✅ +1' : ((g.config && g.config.skipPenalty) ? '⏭️ −1' : '⏭️ 0')) + '</span>';
          if (canEdit) {
            return '<button type="button" class="als-sum-item clickable ' + (isHit ? 'hit' : 'skip') + '" data-als-act="toggle_word" data-idx="' + w.index + '">' + inner + '</button>';
          }
          return '<div class="als-sum-item ' + (isHit ? 'hit' : 'skip') + '">' + inner + '</div>';
        }).join('')
      : '<div style="font-size:13px;color:var(--muted);padding:10px 0">За этот ход не было отмечено ни одного слова.</div>';

    var nextBtn = canEdit
      ? '<button type="button" class="p-btn p-btn-primary p-btn-lg" data-als-act="next_turn">Следующий ход →</button>'
      : '<span class="p-badge">⏳ Ждём подтверждения итогов от ' + esc(g.explainerName || 'игрока') + '...</span>';

    return '<div class="als-stack">' +
      renderScoreboard(g, isHost) +
      '<section class="p-card p-card-glow">' +
        '<div class="p-between">' +
          '<div><h2 class="p-h2">📋 Итоги хода: ' + esc(g.explainerName || 'Игрок') + '</h2>' +
          '<p class="p-sub">' + (canEdit ? 'Нажми на любое спорное слово, чтобы переключить «Угадано ↔ Пропуск».' : 'Проверяем спорные слова хода.') + '</p></div>' +
          '<span class="p-badge" style="font-size:14px;border-color:#f97316;background:#ffedd5;color:#9a3412">Итог: ' + deltaStr + '</span>' +
        '</div>' +
        '<div class="als-sum-list">' + wordsHtml + '</div>' +
        '<div class="p-between" style="margin-top:16px">' +
          '<span style="font-size:12px;color:var(--muted)">Угадано: <b>' + g.turnHits + '</b> · Пропусков: <b>' + g.turnSkips + '</b></span>' +
          nextBtn +
        '</div>' +
      '</section>' +
    '</div>';
  }

  function renderFinished(g, isHost) {
    var winRed = g.winner === 'red';
    var hostBtns = isHost
      ? '<div class="p-row" style="justify-content:center;margin-top:16px">' +
          '<button type="button" class="p-btn p-btn-primary p-btn-lg" data-als-act="rematch">🔄 Реванш</button>' +
          '<button type="button" class="p-btn p-btn-ghost p-btn-lg" data-als-act="to_lobby">⚙️ В лобби</button>' +
        '</div>'
      : '<div style="margin-top:14px;font-size:12px;color:#cbd5e1">⏳ Хост может запустить реванш или сменить составы в лобби</div>';

    var histHtml = '';
    if (g.turnHistory && g.turnHistory.length) {
      var rows = g.turnHistory.slice(-8).reverse().map(function (h) {
        var d = h.delta >= 0 ? ('+' + h.delta) : String(h.delta);
        return '<div class="p-between" style="padding:7px 10px;border-radius:10px;background:#fff7ed;border:1px solid #fed7aa;color:#1c1917;font-size:12px">' +
          '<span>' + (h.team === 'red' ? '🔴 ' : '🔵 ') + '<b>' + esc(h.explainerName) + '</b> (ход #' + h.turnNumber + ')</span>' +
          '<span style="font-family:var(--mono);font-weight:800">✅ ' + h.hits + ' · ⏭️ ' + h.skips + ' (' + d + ')</span>' +
        '</div>';
      }).join('');
      histHtml = '<section class="p-card"><span class="p-label">📜 Хроника партии</span><div style="display:flex;flex-direction:column;gap:6px">' + rows + '</div></section>';
    }

    return '<div class="als-stack">' +
      '<section class="p-card als-podium ' + (winRed ? 'red' : 'blue') + '">' +
        '<div style="font-size:48px;line-height:1">🏆</div>' +
        '<h1 class="p-h1" style="margin-top:8px">' + (winRed ? 'ПОБЕДА КРАСНЫХ!' : 'ПОБЕДА СИНИХ!') + '</h1>' +
        '<p class="p-sub" style="color:#e2e8f0;margin-top:6px">' + esc(g.winReason || '') + '</p>' +
        '<div style="margin-top:12px;font-family:var(--display);font-size:28px;font-weight:800">🔴 ' + ((g.scores && g.scores.red) || 0) + ' : ' + ((g.scores && g.scores.blue) || 0) + ' 🔵</div>' +
        hostBtns +
      '</section>' +
      histHtml +
    '</div>';
  }

  function bindEvents(root) {
    if (boundRoot === root) return;
    boundRoot = root;
    root.addEventListener('click', function (e) {
      var btn = e.target.closest('[data-als-act]');
      if (!btn || btn.disabled) return;
      var a = btn.getAttribute('data-als-act');
      if (a === 'set_cfg') {
        API.sfx.click();
        var p = {};
        p[btn.getAttribute('data-key')] = btn.getAttribute('data-val');
        API.act('set_config', p);
        return;
      }
      if (a === 'set_num') {
        API.sfx.click();
        var pn = {};
        pn[btn.getAttribute('data-key')] = Number(btn.getAttribute('data-val'));
        API.act('set_config', pn);
        return;
      }
      if (a === 'set_bool') {
        API.sfx.click();
        var pb = {};
        pb[btn.getAttribute('data-key')] = btn.getAttribute('data-val') === '1';
        API.act('set_config', pb);
        return;
      }
      if (a === 'join_team') {
        API.sfx.click();
        API.act('join_team', { team: btn.getAttribute('data-team') });
        return;
      }
      if (a === 'mark_word') {
        var res = btn.getAttribute('data-res');
        if (res === 'hit') API.sfx.pop(); else API.sfx.click();
        API.act('mark_word', { result: res });
        return;
      }
      if (a === 'toggle_word') {
        API.sfx.click();
        API.act('toggle_word', { index: Number(btn.getAttribute('data-idx')) });
        return;
      }
      if (a === 'start' || a === 'rematch' || a === 'to_lobby' || a === 'randomize_teams' || a === 'skip_explainer' || a === 'start_turn' || a === 'end_turn' || a === 'next_turn') {
        API.sfx.pop();
        API.act(a, {});
      }
    });
  }

  function render(root, snap) {
    injectStyles();
    bindEvents(root);
    var g = snap.game || {};
    var meId = API.me().playerId;
    var isHost = snap.hostId === meId;

    var sig = JSON.stringify({
      hostId: snap.hostId,
      p: (snap.players || []).map(function (x) { return [x.playerId, x.name, x.avatar, x.color]; }),
      g: g,
    });
    if (sig === lastSig) return;
    lastSig = sig;

    if (lastPhase && lastPhase !== g.phase) {
      if (g.phase === 'finished') API.sfx.win();
      else if (g.phase === 'turn_summary') API.sfx.buzz();
      else if (g.phase === 'explaining') API.sfx.day();
      else API.sfx.pop();
    }
    lastPhase = g.phase;

    if (g.phase === 'lobby') root.innerHTML = renderLobby(snap, g, meId, isHost);
    else if (g.phase === 'ready') root.innerHTML = renderReady(snap, g, isHost);
    else if (g.phase === 'explaining') root.innerHTML = renderExplaining(g, isHost);
    else if (g.phase === 'turn_summary') root.innerHTML = renderTurnSummary(g, isHost);
    else root.innerHTML = renderFinished(g, isHost);
  }

  API.registerRenderer('alias', { render: render });
})();
`;

export const WORDLE_CLIENT_SCRIPT = String.raw`(function () {
  var API = window.PARTY_API;
  if (!API) return;
  var esc = API.esc;

  var KB_ROWS = [
    ['Й', 'Ц', 'У', 'К', 'Е', 'Н', 'Г', 'Ш', 'Щ', 'З', 'Х', 'Ъ'],
    ['Ф', 'Ы', 'В', 'А', 'П', 'Р', 'О', 'Л', 'Д', 'Ж', 'Э'],
    ['ENTER', 'Я', 'Ч', 'С', 'М', 'И', 'Т', 'Ь', 'Б', 'Ю', 'BACK'],
  ];

  var LAT_TO_RU = {
    q: 'Й', w: 'Ц', e: 'У', r: 'К', t: 'Е', y: 'Н', u: 'Г', i: 'Ш', o: 'Щ', p: 'З', '[': 'Х', ']': 'Ъ',
    a: 'Ф', s: 'Ы', d: 'В', f: 'А', g: 'П', h: 'Р', j: 'О', k: 'Л', l: 'Д', ';': 'Ж', "'": 'Э',
    z: 'Я', x: 'Ч', c: 'С', v: 'М', b: 'И', n: 'Т', m: 'Ь', ',': 'Б', '.': 'Ю',
  };

  function injectStyles() {
    API.injectStyle(
      'wrdUiCss',
      '.wrd-stack{display:flex;flex-direction:column;gap:14px}' +
      '.wrd-arena{display:grid;grid-template-columns:minmax(0,1fr) 260px;gap:14px;align-items:start}' +
      '.wrd-board{display:grid;grid-template-rows:repeat(6,1fr);gap:7px;width:min(330px,100%);margin:0 auto}' +
      '.wrd-row{display:grid;grid-template-columns:repeat(5,1fr);gap:7px}' +
      '.wrd-tile{aspect-ratio:1/1;border-radius:2px;border:2px solid #d3d6da;background:#ffffff;' +
      'display:grid;place-items:center;font-family:var(--body);font-size:clamp(20px,3vw,28px);font-weight:800;color:#111111;user-select:none;transition:transform .12s,border-color .14s,background .18s}' +
      '.wrd-tile.filled{border-color:#878a8c;color:#111111;transform:scale(1.03)}' +
      '.wrd-tile.st-correct{background:#6aaa64;border-color:#6aaa64;color:#ffffff;box-shadow:none}' +
      '.wrd-tile.st-present{background:#c9b458;border-color:#c9b458;color:#ffffff;box-shadow:none}' +
      '.wrd-tile.st-absent{background:#787c7e;border-color:#787c7e;color:#ffffff}' +
      '.wrd-kb{display:flex;flex-direction:column;gap:6px;margin-top:16px;user-select:none}' +
      '.wrd-kb-row{display:flex;justify-content:center;gap:4px}' +
      '.wrd-key{height:44px;min-width:26px;flex:1;max-width:44px;padding:0 4px;border-radius:4px;border:none;' +
      'background:#d3d6da;color:#111111;font-weight:800;font-size:13px;cursor:pointer;display:grid;place-items:center;transition:transform .08s,background .15s}' +
      '.wrd-key:hover:not(:disabled){filter:brightness(0.94)}' +
      '.wrd-key:active:not(:disabled){transform:scale(.94)}' +
      '.wrd-key:disabled{opacity:.45;cursor:not-allowed}' +
      '.wrd-key.wide{max-width:74px;flex:1.65;font-size:11px;font-family:var(--mono)}' +
      '.wrd-key.enter-key,body[data-game="wordle"] .wrd-key.enter-key{background:#538d4e;color:#ffffff}' +
      '.wrd-key.st-correct{background:#6aaa64;color:#ffffff}' +
      '.wrd-key.st-present{background:#c9b458;color:#ffffff}' +
      '.wrd-key.st-absent{background:#787c7e;color:#ffffff;opacity:1}' +
      '.wrd-opp-list{display:flex;flex-direction:column;gap:9px;max-height:520px;overflow-y:auto}' +
      '.wrd-opp-card{padding:10px;border-radius:2px;background:#faf9f5;border:1px solid #18181b;color:#111111;display:flex;flex-direction:column;gap:6px}' +
      '.wrd-opp-card.solved{border-color:#538d4e;background:#eef6ee}' +
      '.wrd-opp-card.failed{border-color:#dc2626;background:#fef2f2;opacity:.88}' +
      '.wrd-mini-grid{display:grid;grid-template-rows:repeat(6,1fr);gap:3px;width:78px}' +
      '.wrd-mini-row{display:grid;grid-template-columns:repeat(5,1fr);gap:3px}' +
      '.wrd-mini-cell{width:13px;height:13px;border-radius:2px;background:#e2e2dc}' +
      '.wrd-mini-cell.st-correct{background:#6aaa64}' +
      '.wrd-mini-cell.st-present{background:#c9b458}' +
      '.wrd-mini-cell.st-absent{background:#787c7e}' +
      '.wrd-secret-tiles{display:flex;justify-content:center;gap:8px;margin:14px 0}' +
      '.wrd-secret-tile{width:52px;height:52px;border-radius:2px;background:#6aaa64;border:2px solid #538d4e;color:#ffffff;display:grid;place-items:center;font-family:var(--body);font-size:26px;font-weight:800;box-shadow:none}' +
      '.wrd-res-row{display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap;padding:9px 12px;border-radius:2px;background:#faf9f5;border:1px solid #d4d3cc;color:#111111;font-size:13px}' +
      '.wrd-legend-absent,body[data-game="wordle"] .p-badge.wrd-legend-absent{background:#787c7e;border-color:#525252;color:#ffffff}' +
      '@media(max-width:820px){.wrd-arena{grid-template-columns:1fr}.wrd-opp-list{flex-direction:row;flex-wrap:wrap;max-height:none}.wrd-opp-card{min-width:165px;flex:1}}'
    );
  }

  var lastSig = '';
  var lastPhase = '';
  var lastRoundKey = '';
  var lastRowsLen = 0;
  var lastSnap = null;
  var boundRoot = null;
  var keyBound = false;
  var draft = '';
  var submitting = false;

  function timerBadgeHtml(endsAtMs) {
    if (!endsAtMs) return '';
    var sec = API.timeLeftSec(endsAtMs);
    var cls = 'p-timer' + (sec <= 5 && sec > 0 ? ' danger' : sec <= 15 && sec > 5 ? ' warn' : '');
    return '<span class="' + cls + '" data-countdown-ms="' + esc(endsAtMs) + '">⏱ ' + esc(API.fmtTimer(sec)) + '</span>';
  }

  function updateDraftDom() {
    var rowEl = document.getElementById('wrdActiveRow');
    if (!rowEl) return;
    var tiles = rowEl.querySelectorAll('.wrd-tile');
    for (var i = 0; i < tiles.length; i++) {
      var ch = draft[i] || '';
      tiles[i].textContent = ch;
      tiles[i].classList.toggle('filled', ch.length > 0);
    }
  }

  function canTypeNow() {
    if (!lastSnap || lastSnap.gameId !== 'wordle') return false;
    var g = lastSnap.game;
    if (!g || g.phase !== 'playing') return false;
    return !g.mySolved && !g.myFailed && (g.myRows || []).length < (g.maxAttempts || 6);
  }

  function pushLetter(ch) {
    if (!canTypeNow() || submitting) return;
    var norm = ch.toUpperCase().replace(/Ё/g, 'Е');
    if (!/^[А-Я]$/.test(norm)) return;
    var maxLen = (lastSnap && lastSnap.game && lastSnap.game.wordLength) || 5;
    if (draft.length >= maxLen) return;
    draft += norm;
    API.sfx.click();
    updateDraftDom();
  }

  function popLetter() {
    if (!canTypeNow() || submitting || !draft.length) return;
    draft = draft.slice(0, -1);
    API.sfx.click();
    updateDraftDom();
  }

  function submitDraft() {
    if (!canTypeNow() || submitting) return;
    var need = (lastSnap && lastSnap.game && lastSnap.game.wordLength) || 5;
    if (draft.length < need) {
      API.sfx.buzz();
      API.toast('Нужно ровно ' + need + ' русских букв!');
      return;
    }
    var wordToSend = draft;
    submitting = true;
    API.act('guess', { word: wordToSend }).then(function () {
      draft = '';
      submitting = false;
      API.sfx.pop();
      updateDraftDom();
    }).catch(function () {
      submitting = false;
    });
  }

  function bindGlobalKeyboard() {
    if (keyBound) return;
    keyBound = true;
    window.addEventListener('keydown', function (e) {
      if (!canTypeNow()) return;
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      var ae = document.activeElement;
      if (ae) {
        var tag = ae.tagName;
        if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || ae.isContentEditable) return;
      }
      if (e.key === 'Backspace') {
        e.preventDefault();
        popLetter();
        return;
      }
      if (e.key === 'Enter') {
        e.preventDefault();
        submitDraft();
        return;
      }
      if (e.key && e.key.length === 1) {
        var upper = e.key.toUpperCase().replace(/Ё/g, 'Е');
        if (/^[А-Я]$/.test(upper)) {
          e.preventDefault();
          pushLetter(upper);
          return;
        }
        var mapped = LAT_TO_RU[e.key.toLowerCase()];
        if (mapped) {
          e.preventDefault();
          pushLetter(mapped);
        }
      }
    });
  }

  function renderLobby(snap, g, isHost) {
    var cfg = g.config || {};
    var pCount = snap.players.length;
    var dis = isHost ? '' : ' disabled';

    var roundsBtns = [3, 5].map(function (v) {
      return '<button type="button" class="' + (cfg.rounds === v ? 'active' : '') + '" data-wrd-act="cfg" data-key="rounds" data-val="' + v + '"' + dis + '>' + v + (v === 5 ? ' раундов' : ' раунда') + '</button>';
    }).join('');
    var timeBtns = [120, 180].map(function (v) {
      return '<button type="button" class="' + (cfg.roundSeconds === v ? 'active' : '') + '" data-wrd-act="cfg" data-key="roundSeconds" data-val="' + v + '"' + dis + '>' + v + 'с</button>';
    }).join('');

    var startHtml = isHost
      ? '<button type="button" class="p-btn p-btn-primary p-btn-lg" data-wrd-act="start"' + (pCount >= 1 ? '' : ' disabled') + '>🟩 Начать Wordle-Дуэль!</button>'
      : '<div class="p-badge" style="padding:9px 14px;font-size:12px">⏳ Ждём старта от хоста (' + pCount + ' в комнате)</div>';

    return '<div class="wrd-stack">' +
      API.inviteBarHtml() +
      '<section class="p-card p-card-glow" style="text-align:center">' +
        '<h1 class="p-h1">🟩 Wordle-Дуэль</h1>' +
        '<p class="p-sub" style="max-width:480px;margin:6px auto 0">Общее слово из 5 букв, 6 попыток, бонус +300 первому и живые мини-сетки соперников.</p>' +
        '<div class="p-row" style="justify-content:center;margin-top:14px;gap:8px;font-size:12px">' +
          '<span class="p-badge" style="background:#6aaa64;color:#ffffff;border-color:#538d4e">🟩 Буква на месте</span>' +
          '<span class="p-badge" style="background:#c9b458;color:#ffffff;border-color:#b59f3b">🟨 Есть в слове</span>' +
          '<span class="p-badge wrd-legend-absent">⬛ Нет в слове</span>' +
        '</div>' +
        '<div class="p-row" style="justify-content:center;margin-top:18px">' + startHtml + '</div>' +
      '</section>' +
      '<details class="p-rules-drawer">' +
        '<summary><span>📰 ' + (cfg.rounds || 3) + ' раунд. · ' + (cfg.roundSeconds || 120) + 'с на слово · 👥 ' + pCount + '</span></summary>' +
        '<div class="p-rules-drawer-body">' +
          '<div class="p-grid-2">' +
            '<div><span class="p-label">🔁 Раундов</span><div class="p-seg">' + roundsBtns + '</div></div>' +
            '<div><span class="p-label">⏱️ Время на раунд</span><div class="p-seg">' + timeBtns + '</div></div>' +
          '</div>' +
        '</div>' +
      '</details>' +
    '</div>';
  }

  function renderMiniGrid(rows, maxAttempts) {
    var html = '<div class="wrd-mini-grid">';
    for (var r = 0; r < maxAttempts; r++) {
      var row = rows && rows[r];
      html += '<div class="wrd-mini-row">';
      for (var c = 0; c < 5; c++) {
        var st = row && row.statuses ? row.statuses[c] : '';
        html += '<span class="wrd-mini-cell' + (st ? ' st-' + st : '') + '"></span>';
      }
      html += '</div>';
    }
    html += '</div>';
    return html;
  }

  function renderPlaying(g, meId, isHost) {
    var maxAtt = g.maxAttempts || 6;
    var wordLen = g.wordLength || 5;
    var myRows = g.myRows || [];
    var activeRowIdx = (!g.mySolved && !g.myFailed && myRows.length < maxAtt) ? myRows.length : -1;

    var boardHtml = '<div class="wrd-board">';
    for (var r = 0; r < maxAtt; r++) {
      var row = myRows[r];
      var isAct = r === activeRowIdx;
      boardHtml += '<div class="wrd-row"' + (isAct ? ' id="wrdActiveRow"' : '') + '>';
      for (var c = 0; c < wordLen; c++) {
        if (row) {
          boardHtml += '<div class="wrd-tile st-' + esc(row.statuses[c]) + '">' + esc(row.word[c] || '') + '</div>';
        } else if (isAct) {
          var ch = draft[c] || '';
          boardHtml += '<div class="wrd-tile' + (ch ? ' filled' : '') + '">' + esc(ch) + '</div>';
        } else {
          boardHtml += '<div class="wrd-tile"></div>';
        }
      }
      boardHtml += '</div>';
    }
    boardHtml += '</div>';

    var kbStates = g.keyboardStates || {};
    var kbDisabled = activeRowIdx < 0 ? ' disabled' : '';
    var kbHtml = '<div class="wrd-kb">' + KB_ROWS.map(function (row) {
      return '<div class="wrd-kb-row">' + row.map(function (k) {
        if (k === 'ENTER') {
          return '<button type="button" class="wrd-key wide enter-key" data-wrd-key="ENTER"' + kbDisabled + '>ВВОД</button>';
        }
        if (k === 'BACK') {
          return '<button type="button" class="wrd-key wide" data-wrd-key="BACK"' + kbDisabled + '>⌫</button>';
        }
        var st = kbStates[k] || '';
        return '<button type="button" class="wrd-key' + (st ? ' st-' + st : '') + '" data-wrd-key="' + k + '"' + kbDisabled + '>' + k + '</button>';
      }).join('') + '</div>';
    }).join('') + '</div>';

    var statusBanner = '';
    if (g.mySolved) {
      statusBanner = '<div style="margin-top:12px;padding:10px 14px;border-radius:2px;background:#eef6ee;border:1.5px solid #538d4e;text-align:center;font-weight:800;color:#14532d">🎉 Слово разгадано! Ждём остальных игроков или таймер...</div>';
    } else if (g.myFailed) {
      statusBanner = '<div style="margin-top:12px;padding:10px 14px;border-radius:2px;background:#fef2f2;border:1.5px solid #dc2626;text-align:center;font-weight:800;color:#991b1b">⬛ Все 6 попыток исчерпаны! Слово откроется в конце раунда.</div>';
    }

    var scoreMap = {};
    (g.leaderboard || []).forEach(function (lb) { scoreMap[lb.playerId] = lb.score; });

    var oppHtml = (g.boards || []).map(function (b) {
      var stBadge = b.solved
        ? '<span class="p-badge" style="border-color:#538d4e;background:#eef6ee;color:#14532d">' + (b.isFirstSolver ? '⚡ ' : '✅ ') + b.attemptsUsed + '/' + maxAtt + '</span>'
        : (b.failed ? '<span class="p-badge" style="border-color:#dc2626;background:#fef2f2;color:#991b1b">❌ 6/6</span>' : '<span class="p-badge">' + b.attemptsUsed + '/' + maxAtt + '</span>');
      return '<div class="wrd-opp-card' + (b.solved ? ' solved' : (b.failed ? ' failed' : '')) + '">' +
        '<div class="p-between">' +
          '<span class="p-row" style="gap:6px;min-width:0"><span class="pr-av" style="width:22px;height:22px;font-size:12px;background:' + esc(b.color) + '">' + esc(b.avatar) + '</span><b style="font-size:12px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">' + esc(b.name) + (b.playerId === meId ? ' (ты)' : '') + '</b></span>' +
          stBadge +
        '</div>' +
        '<div class="p-between" style="align-items:flex-end">' +
          renderMiniGrid(b.rows, maxAtt) +
          '<span style="font-family:var(--mono);font-size:12px;font-weight:800;color:#111111">' + (scoreMap[b.playerId] || 0) + ' оч.</span>' +
        '</div>' +
      '</div>';
    }).join('');

    return '<div class="wrd-stack">' +
      '<section class="p-card">' +
        '<div class="p-between">' +
          '<div class="p-row"><span class="p-badge" style="border-color:#538d4e;background:#eef6ee;color:#14532d">Раунд ' + g.roundNumber + ' / ' + g.totalRounds + '</span>' +
          '<span class="p-badge">Попыток осталось: ' + g.myAttemptsLeft + '</span></div>' +
          '<div class="p-row">' + timerBadgeHtml(g.phaseEndsAtMs) + (isHost ? '<button type="button" class="p-btn p-btn-ghost p-btn-sm" data-wrd-act="to_lobby">⚙️ Лобби</button>' : '') + '</div>' +
        '</div>' +
      '</section>' +
      '<div class="wrd-arena">' +
        '<section class="p-card p-card-glow">' +
          boardHtml +
          statusBanner +
          kbHtml +
        '</section>' +
        '<section class="p-card" style="padding:13px">' +
          '<span class="p-label">📡 Соперники и счёт (LIVE)</span>' +
          '<div class="wrd-opp-list">' + oppHtml + '</div>' +
        '</section>' +
      '</div>' +
    '</div>';
  }

  function renderSecretWordTiles(word) {
    if (!word) return '';
    return '<div class="wrd-secret-tiles">' + word.split('').map(function (ch) {
      return '<div class="wrd-secret-tile">' + esc(ch) + '</div>';
    }).join('') + '</div>';
  }

  function renderRoundEnd(g, isHost) {
    var rows = (g.roundResults || []).map(function (r, idx) {
      var timeStr = r.solveTimeMs != null ? (' · ' + (r.solveTimeMs / 1000).toFixed(1) + 'с') : '';
      return '<div class="wrd-res-row">' +
        '<span class="p-row" style="gap:8px">' +
          '<span style="font-family:var(--mono);font-weight:800;color:var(--muted)">#' + (idx + 1) + '</span>' +
          '<span class="pr-av" style="background:' + esc(r.color) + '">' + esc(r.avatar) + '</span>' +
          '<b>' + esc(r.name) + '</b>' +
          (r.isFirstSolver ? '<span class="p-badge" style="border-color:#b59f3b;background:#fef3c7;color:#78350f">⚡ Первый</span>' : '') +
        '</span>' +
        '<span class="p-row" style="gap:8px">' +
          '<span class="p-badge" style="border-color:' + (r.solved ? '#538d4e' : '#dc2626') + ';color:' + (r.solved ? '#14532d' : '#991b1b') + '">' + (r.solved ? ('✅ ' + r.attemptsUsed + '/6' + timeStr) : '❌ Не угадал') + '</span>' +
          '<span style="font-family:var(--mono);font-weight:800;color:#15803d">+' + r.delta + '</span>' +
          '<span style="font-family:var(--mono);font-weight:800;color:#111111">' + r.totalScore + '</span>' +
        '</span>' +
      '</div>';
    }).join('');

    var isLast = g.roundNumber >= g.totalRounds;
    return '<div class="wrd-stack">' +
      '<section class="p-card p-card-glow" style="text-align:center">' +
        '<span class="p-badge">Итоги раунда ' + g.roundNumber + ' / ' + g.totalRounds + '</span>' +
        '<h1 class="p-h1" style="margin-top:8px">Загаданное слово:</h1>' +
        renderSecretWordTiles(g.secretWord) +
        '<div class="p-row" style="justify-content:center;margin-top:12px">' +
          timerBadgeHtml(g.phaseEndsAtMs) +
          (isHost ? '<button type="button" class="p-btn p-btn-gold" data-wrd-act="next">' + (isLast ? '🏆 К финалу →' : 'Следующий раунд →') + '</button>' : '') +
        '</div>' +
      '</section>' +
      '<section class="p-card">' +
        '<span class="p-label">📊 Очки за раунд</span>' +
        '<div style="display:flex;flex-direction:column;gap:7px">' + rows + '</div>' +
      '</section>' +
    '</div>';
  }

  function renderFinished(g, isHost) {
    var list = g.podium || g.leaderboard || [];
    var rows = list.map(function (e) {
      var medal = e.rank === 1 ? '🥇' : (e.rank === 2 ? '🥈' : (e.rank === 3 ? '🥉' : ('#' + e.rank)));
      return '<div class="wrd-res-row" style="' + (e.isWinner ? 'border-color:#538d4e;background:#eef6ee' : '') + '">' +
        '<span class="p-row" style="gap:9px">' +
          '<span style="font-size:20px;min-width:26px;text-align:center">' + medal + '</span>' +
          '<span class="pr-av" style="background:' + esc(e.color) + '">' + esc(e.avatar) + '</span>' +
          '<span><b>' + esc(e.name) + '</b><small style="display:block;font-size:11px;color:var(--muted)">Угадано: ' + e.roundsSolved + '/' + g.totalRounds + (e.avgAttempts != null ? (' · ср. попыток: ' + e.avgAttempts) : '') + '</small></span>' +
        '</span>' +
        '<span style="font-family:var(--display);font-size:18px;font-weight:800;color:#111111">' + e.score + '</span>' +
      '</div>';
    }).join('');

    var hostBtns = isHost
      ? '<div class="p-row" style="justify-content:center;margin-top:16px">' +
          '<button type="button" class="p-btn p-btn-primary p-btn-lg" data-wrd-act="rematch">🔄 Реванш</button>' +
          '<button type="button" class="p-btn p-btn-ghost p-btn-lg" data-wrd-act="to_lobby">⚙️ В лобби</button>' +
        '</div>'
      : '<div style="margin-top:14px;font-size:12px;color:var(--muted)">⏳ Хост может начать реванш или вернуться в лобби</div>';

    return '<div class="wrd-stack">' +
      '<section class="p-card p-card-glow" style="text-align:center">' +
        '<div style="font-size:46px;line-height:1">🏆</div>' +
        '<h1 class="p-h1" style="margin-top:8px">Wordle-Дуэль завершена!</h1>' +
        (g.secretWord ? ('<div style="margin-top:6px;font-size:12px;color:var(--muted)">Последнее слово:</div>' + renderSecretWordTiles(g.secretWord)) : '') +
        hostBtns +
      '</section>' +
      '<section class="p-card">' +
        '<span class="p-label">🏅 Итоговая таблица</span>' +
        '<div style="display:flex;flex-direction:column;gap:8px">' + rows + '</div>' +
      '</section>' +
    '</div>';
  }

  function bindEvents(root) {
    if (boundRoot === root) return;
    boundRoot = root;
    bindGlobalKeyboard();

    root.addEventListener('click', function (e) {
      var kBtn = e.target.closest('[data-wrd-key]');
      if (kBtn && !kBtn.disabled) {
        var k = kBtn.getAttribute('data-wrd-key');
        if (k === 'ENTER') submitDraft();
        else if (k === 'BACK') popLetter();
        else pushLetter(k);
        return;
      }
      var btn = e.target.closest('[data-wrd-act]');
      if (!btn || btn.disabled) return;
      var a = btn.getAttribute('data-wrd-act');
      if (a === 'cfg') {
        API.sfx.click();
        var p = {};
        p[btn.getAttribute('data-key')] = Number(btn.getAttribute('data-val'));
        API.act('config', p);
        return;
      }
      if (a === 'start' || a === 'next' || a === 'rematch' || a === 'to_lobby') {
        API.sfx.pop();
        API.act(a, {});
      }
    });
  }

  function render(root, snap) {
    injectStyles();
    bindEvents(root);
    lastSnap = snap;
    var g = snap.game || {};
    var meId = API.me().playerId;
    var isHost = snap.hostId === meId;

    var sig = JSON.stringify({
      hostId: snap.hostId,
      p: (snap.players || []).map(function (x) { return [x.playerId, x.name, x.avatar, x.color]; }),
      g: g,
    });
    if (sig === lastSig) return;
    lastSig = sig;

    var rk = g.phase + ':' + g.roundIndex;
    var rowsLen = (g.myRows || []).length;
    if (rk !== lastRoundKey || rowsLen !== lastRowsLen) {
      draft = '';
      submitting = false;
      lastRoundKey = rk;
      lastRowsLen = rowsLen;
    }

    if (lastPhase && lastPhase !== g.phase) {
      if (g.phase === 'finished') API.sfx.win();
      else if (g.phase === 'round_end') API.sfx.reveal();
      else API.sfx.pop();
    }
    lastPhase = g.phase;

    if (g.phase === 'lobby') root.innerHTML = renderLobby(snap, g, isHost);
    else if (g.phase === 'playing') root.innerHTML = renderPlaying(g, meId, isHost);
    else if (g.phase === 'round_end') root.innerHTML = renderRoundEnd(g, isHost);
    else root.innerHTML = renderFinished(g, isHost);
  }

  API.registerRenderer('wordle', { render: render });
})();
`;

export const BATTLESHIP_CLIENT_SCRIPT = String.raw`(function () {
  var API = window.PARTY_API;
  if (!API) return;
  var esc = API.esc;

  var COLS = ['А', 'Б', 'В', 'Г', 'Д', 'Е', 'Ж', 'З', 'И', 'К'];

  function injectStyles() {
    API.injectStyle(
      'shpUiCss',
      '.shp-stack{display:flex;flex-direction:column;gap:14px}' +
      '.shp-vs{display:grid;grid-template-columns:1fr auto 1fr;gap:12px;align-items:center;margin-top:14px}' +
      '.shp-slot{padding:16px;border-radius:16px;border:1.5px solid var(--line);background:rgba(255,255,255,.04);display:flex;align-items:center;gap:11px}' +
      '.shp-slot.p1{border-color:rgba(56,189,248,.55);background:rgba(56,189,248,.1)}' +
      '.shp-slot.p2{border-color:rgba(255,77,109,.55);background:rgba(255,77,109,.1)}' +
      '.shp-slot.empty{border-style:dashed;opacity:.65}' +
      '.shp-turn-banner{padding:14px 18px;border-radius:16px;border:2px solid;display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap}' +
      '.shp-turn-my{border-color:#fb923c;background:linear-gradient(135deg,rgba(234,88,12,.3),rgba(124,45,18,.45));box-shadow:0 0 28px rgba(251,146,60,.32);animation:shpPulse 1.5s ease-in-out infinite alternate}' +
      '.shp-turn-wait{border-color:rgba(56,189,248,.42);background:rgba(15,23,42,.86)}' +
      '@keyframes shpPulse{from{box-shadow:0 0 14px rgba(251,146,60,.24)}to{box-shadow:0 0 30px rgba(251,146,60,.5)}}' +
      '.shp-boards{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:14px;align-items:start}' +
      '.shp-board-wrap{display:flex;flex-direction:column;gap:10px}' +
      '.shp-grid{display:grid;grid-template-columns:22px repeat(10,minmax(0,1fr));gap:3px;width:100%;max-width:410px;margin:0 auto;user-select:none}' +
      '.shp-hdr{display:grid;place-items:center;font-family:var(--mono);font-size:10px;font-weight:800;color:#7dd3fc;opacity:.8}' +
      '.shp-cell{aspect-ratio:1/1;border-radius:6px;border:1px solid rgba(56,189,248,.22);background:linear-gradient(180deg,#0c2240,#08172d);' +
      'display:grid;place-items:center;font-size:clamp(11px,1.5vw,16px);padding:0;transition:transform .08s,border-color .12s,background .14s;position:relative}' +
      '.shp-cell.ship{background:linear-gradient(135deg,#38bdf8,#0284c7);border-color:#7dd3fc;box-shadow:inset 0 0 8px rgba(255,255,255,.35)}' +
      '.shp-cell.miss{background:rgba(148,163,184,.14);border-color:rgba(148,163,184,.3);color:#94a3b8}' +
      '.shp-cell.hit{background:linear-gradient(135deg,#f97316,#dc2626);border-color:#fdba74;box-shadow:0 0 12px rgba(249,115,22,.5)}' +
      '.shp-cell.sunk{background:linear-gradient(135deg,#7f1d1d,#450a0a);border-color:#fb7185;box-shadow:inset 0 0 10px rgba(244,63,94,.45)}' +
      '.shp-cell.fireable{cursor:crosshair}' +
      '.shp-cell.fireable:hover{border-color:#facc15;background:rgba(250,204,21,.22);transform:scale(1.07);z-index:2}' +
      '.shp-cell.last-shot{box-shadow:0 0 0 2px #facc15,0 0 14px rgba(250,204,21,.65);z-index:3}' +
      '.shp-fleet-strip{display:flex;gap:6px;flex-wrap:wrap;justify-content:center;font-family:var(--mono);font-size:11px}' +
      '.shp-win-card{text-align:center;padding:24px 18px;border:2px solid #facc15;background:linear-gradient(135deg,rgba(250,204,21,.2),rgba(13,20,39,.94))}' +
      '@media(max-width:860px){.shp-boards{grid-template-columns:1fr}.shp-vs{grid-template-columns:1fr;text-align:center}}'
    );
  }

  var lastSig = '';
  var lastPhase = '';
  var lastShotTs = 0;
  var boundRoot = null;

  function findDuelist(g, pid) {
    var ds = g.duelists || [];
    for (var i = 0; i < ds.length; i++) {
      if (ds[i].playerId === pid) return ds[i];
    }
    return null;
  }

  function findBySeat(g, seat) {
    var ds = g.duelists || [];
    for (var i = 0; i < ds.length; i++) {
      if (ds[i].seat === seat) return ds[i];
    }
    return null;
  }

  function formatCoord(x, y) {
    return (COLS[x] || String(x + 1)) + String(y + 1);
  }

  function buildGridFromPublic(board) {
    var size = 10;
    var grid = [];
    for (var y = 0; y < size; y++) {
      var row = [];
      for (var x = 0; x < size; x++) {
        row.push((board && board.shots && board.shots[y] && board.shots[y][x]) || 'empty');
      }
      grid.push(row);
    }
    if (board && board.ships) {
      for (var i = 0; i < board.ships.length; i++) {
        var sh = board.ships[i];
        for (var j = 0; j < sh.cells.length; j++) {
          var c = sh.cells[j];
          if (grid[c.y] && grid[c.y][c.x] === 'empty') {
            grid[c.y][c.x] = 'ship';
          }
        }
      }
    }
    return grid;
  }

  function renderGridHtml(grid, opts) {
    var fireable = !!(opts && opts.fireable);
    var lastShot = opts && opts.lastShot;
    var html = '<div class="shp-grid"><span class="shp-hdr"></span>';
    for (var cx = 0; cx < 10; cx++) {
      html += '<span class="shp-hdr">' + COLS[cx] + '</span>';
    }
    for (var y = 0; y < 10; y++) {
      html += '<span class="shp-hdr">' + (y + 1) + '</span>';
      for (var x = 0; x < 10; x++) {
        var st = (grid && grid[y] && grid[y][x]) || 'empty';
        var isLast = lastShot && lastShot.x === x && lastShot.y === y;
        var mark = st === 'hit' ? '💥' : (st === 'sunk' ? '☠️' : (st === 'miss' ? '💦' : ''));
        var cls = 'shp-cell' + (st !== 'empty' ? ' ' + st : '') + (isLast ? ' last-shot' : '');
        if (fireable && st === 'empty') {
          html += '<button type="button" class="' + cls + ' fireable" data-shp-act="fire" data-x="' + x + '" data-y="' + y + '" title="Огонь по ' + formatCoord(x, y) + '"></button>';
        } else {
          html += '<div class="' + cls + '">' + mark + '</div>';
        }
      }
    }
    html += '</div>';
    return html;
  }

  function renderFleetPills(summary) {
    if (!summary || !summary.remainingBySize) return '';
    var rem = summary.remainingBySize;
    return '<div class="shp-fleet-strip">' +
      '<span class="p-badge">Палуб: ' + summary.cellsRemaining + '/' + summary.cellsTotal + '</span>' +
      '<span class="p-badge">Кораблей: ' + summary.shipsRemaining + '/' + summary.totalShips + '</span>' +
      '<span class="p-badge" style="opacity:.85">4×' + rem[4] + ' · 3×' + rem[3] + ' · 2×' + rem[2] + ' · 1×' + rem[1] + '</span>' +
    '</div>';
  }

  function renderLobby(g, meId, isHost) {
    var d1 = findBySeat(g, 'p1');
    var d2 = findBySeat(g, 'p2');
    var canStart = !!(g.p1Id && g.p2Id);

    function slotHtml(d, label, cls) {
      if (!d) {
        return '<div class="shp-slot empty">' +
          '<span style="font-size:28px">⚓</span>' +
          '<div><b style="display:block">' + label + '</b><small style="color:var(--muted)">Ждём соперника по ссылке...</small></div>' +
        '</div>';
      }
      return '<div class="shp-slot ' + cls + '">' +
        '<span class="pr-av" style="width:40px;height:40px;font-size:22px;background:' + esc(d.color) + '">' + esc(d.avatar) + '</span>' +
        '<div><b style="display:block;font-size:15px">' + esc(d.name) + (d.playerId === meId ? ' (ты)' : '') + '</b>' +
        '<small style="color:var(--muted)">' + label + (d.wins ? (' · 🏆 Побед: ' + d.wins) : '') + '</small></div>' +
      '</div>';
    }

    var startArea = isHost
      ? '<button type="button" class="p-btn p-btn-primary p-btn-lg" data-shp-act="start"' + (canStart ? '' : ' disabled') + '>🚢 Начать расстановку флота!</button>' +
        (!canStart ? '<span style="font-size:12px;color:#fda4af">Нужны 2 капитана в комнате</span>' : '')
      : '<div class="p-badge" style="padding:9px 14px;font-size:12px">' + (canStart ? '⏳ Оба капитана на месте — ждём старт от хоста' : '⏳ Ждём второго игрока...') + '</div>';

    return '<div class="shp-stack">' +
      API.inviteBarHtml() +
      '<section class="p-card p-card-glow">' +
        '<div class="p-between">' +
          '<div><h1 class="p-h1">🚢 Морской бой · Дуэль 1×1</h1><p class="p-sub">Классический флот 10×10 (1×4, 2×3, 3×2, 4×1). Попадание даёт дополнительный выстрел!</p></div>' +
          ((g.spectatorIds && g.spectatorIds.length) ? '<span class="p-badge">👀 Зрителей: ' + g.spectatorIds.length + '</span>' : '') +
        '</div>' +
        '<div class="shp-vs">' +
          slotHtml(d1, 'Игрок 1', 'p1') +
          '<div style="font-family:var(--display);font-size:20px;font-weight:800;color:#facc15;text-align:center">VS</div>' +
          slotHtml(d2, 'Игрок 2', 'p2') +
        '</div>' +
        '<div class="p-row" style="margin-top:18px">' + startArea + '</div>' +
      '</section>' +
    '</div>';
  }

  function renderSetup(g, meId, isHost) {
    var readyStrip = (g.duelists || []).map(function (d) {
      return '<span class="p-badge" style="padding:7px 12px;border-color:' + (d.ready ? '#34d399' : '#facc15') + ';color:' + (d.ready ? '#a7f3d0' : '#fef08a') + '">' +
        (d.ready ? '✅ ' : '⏳ ') + esc(d.avatar) + ' ' + esc(d.name) + (d.ready ? ' — Готов!' : ' — Расставляет...') +
      '</span>';
    }).join('');

    if (g.myRole === 'spectator' || !g.myBoard) {
      return '<div class="shp-stack">' +
        '<section class="p-card p-card-glow" style="text-align:center">' +
          '<h1 class="p-h1">⚓ Расстановка флотов</h1>' +
          '<p class="p-sub">Капитаны тайно размещают корабли на полях 10×10. Как только оба будут готовы — начнётся дуэль!</p>' +
          '<div class="p-row" style="justify-content:center;margin-top:14px">' + readyStrip + '</div>' +
          (isHost ? '<div style="margin-top:14px"><button type="button" class="p-btn p-btn-ghost p-btn-sm" data-shp-act="to_lobby">⚙️ В лобби</button></div>' : '') +
        '</section>' +
      '</div>';
    }

    return '<div class="shp-stack">' +
      '<section class="p-card p-card-glow">' +
        '<div class="p-between">' +
          '<div><h1 class="p-h1">⚓ Расстановка флота · Матч #' + g.matchNumber + '</h1><p class="p-sub">Перемешай корабли, пока расположение не понравится, и жми «Готов к бою!»</p></div>' +
          (isHost ? '<button type="button" class="p-btn p-btn-ghost p-btn-sm" data-shp-act="to_lobby">⚙️ Лобби</button>' : '') +
        '</div>' +
        '<div class="p-row" style="margin-top:10px">' + readyStrip + '</div>' +
        '<div style="margin-top:16px">' + renderGridHtml(g.myBoard.grid, { fireable: false }) + '</div>' +
        '<div style="margin-top:12px">' + renderFleetPills(g.myBoard) + '</div>' +
        '<div class="p-row" style="justify-content:center;margin-top:16px">' +
          '<button type="button" class="p-btn p-btn-ghost p-btn-lg" data-shp-act="randomize_fleet">🎲 Перемешать флот</button>' +
          '<button type="button" class="p-btn ' + (g.myReady ? 'p-btn-gold' : 'p-btn-green') + ' p-btn-lg" data-shp-act="toggle_ready">' + (g.myReady ? '✅ Готов! (нажми чтобы отменить)' : '✅ Готов к бою!') + '</button>' +
        '</div>' +
      '</section>' +
    '</div>';
  }

  function renderLastShotBadge(g) {
    var ls = g.lastShot;
    if (!ls) return '<span class="p-badge">⚓ Первый залп!</span>';
    var shooter = findDuelist(g, ls.shooterId);
    var coord = formatCoord(ls.x, ls.y);
    if (ls.result === 'sunk') {
      return '<span class="p-badge" style="border-color:#f43f5e;color:#fecdd3">☠️ ' + esc(shooter ? shooter.name : 'Капитан') + ' потопил ' + ls.sunkShipSize + '-пал. (' + coord + ')!</span>';
    }
    if (ls.result === 'hit') {
      return '<span class="p-badge" style="border-color:#fb923c;color:#fed7aa">💥 ' + esc(shooter ? shooter.name : 'Капитан') + ' попал по ' + coord + '!</span>';
    }
    return '<span class="p-badge">💦 ' + esc(shooter ? shooter.name : 'Капитан') + ' мимо (' + coord + ')</span>';
  }

  function renderPlaying(g, meId, isHost) {
    var turnD = findDuelist(g, g.turnPlayerId);
    var isSpec = g.myRole === 'spectator';

    var bannerCls = (!isSpec && g.isMyTurn) ? 'shp-turn-banner shp-turn-my' : 'shp-turn-banner shp-turn-wait';
    var bannerTitle = isSpec
      ? ('⚓ Стреляет: ' + esc(turnD ? (turnD.avatar + ' ' + turnD.name) : '—'))
      : (g.isMyTurn ? '🔥 ТВОЙ ВЫСТРЕЛ!' : ('⏳ Ход соперника (' + esc(turnD ? turnD.name : '') + ')...'));
    var bannerSub = isSpec
      ? 'Режим наблюдателя — неповреждённые корабли скрыты до финала'
      : (g.isMyTurn ? 'Кликни по любой пустой клетке на вражеском радаре!' : 'Готовься к залпу противника...');

    var boardsHtml = '';
    if (!isSpec && g.myBoard && g.opponentBoard) {
      var opp = findDuelist(g, g.opponentId);
      var myLast = (g.lastShot && g.lastShot.targetId === meId) ? g.lastShot : null;
      var oppLast = (g.lastShot && g.lastShot.targetId === g.opponentId) ? g.lastShot : null;
      var oppGrid = buildGridFromPublic(g.opponentBoard);

      boardsHtml = '<div class="shp-boards">' +
        '<section class="p-card shp-board-wrap">' +
          '<div class="p-between"><h2 class="p-h2">🛡️ Твой флот</h2><span class="p-badge" style="border-color:#38bdf8;color:#bae6fd">Осталось: ' + g.myBoard.cellsRemaining + ' пал.</span></div>' +
          renderGridHtml(g.myBoard.grid, { fireable: false, lastShot: myLast }) +
          renderFleetPills(g.myBoard) +
        '</section>' +
        '<section class="p-card p-card-glow shp-board-wrap">' +
          '<div class="p-between"><h2 class="p-h2">🎯 Огонь по врагу' + (opp ? (' (' + esc(opp.name) + ')') : '') + '</h2><span class="p-badge" style="border-color:#fb923c;color:#fed7aa">У врага: ' + g.opponentBoard.cellsRemaining + ' пал.</span></div>' +
          renderGridHtml(oppGrid, { fireable: g.isMyTurn, lastShot: oppLast }) +
          renderFleetPills(g.opponentBoard) +
        '</section>' +
      '</div>';
    } else {
      var specCards = (g.duelists || []).map(function (d) {
        var b = g.boards && g.boards[d.playerId];
        var gr = buildGridFromPublic(b);
        var ls = (g.lastShot && g.lastShot.targetId === d.playerId) ? g.lastShot : null;
        return '<section class="p-card shp-board-wrap">' +
          '<div class="p-between"><h2 class="p-h2">' + esc(d.avatar) + ' ' + esc(d.name) + '</h2><span class="p-badge">Осталось: ' + (b ? b.cellsRemaining : 0) + ' пал.</span></div>' +
          renderGridHtml(gr, { fireable: false, lastShot: ls }) +
          renderFleetPills(b) +
        '</section>';
      }).join('');
      boardsHtml = '<div class="shp-boards">' + specCards + '</div>';
    }

    return '<div class="shp-stack">' +
      '<div class="' + bannerCls + '">' +
        '<div><div style="font-family:var(--display);font-size:18px;font-weight:800">' + bannerTitle + '</div><div style="font-size:12px;color:#cbd5e1;margin-top:2px">' + bannerSub + '</div></div>' +
        '<div class="p-row">' +
          renderLastShotBadge(g) +
          (isHost ? '<button type="button" class="p-btn p-btn-ghost p-btn-sm" data-shp-act="to_lobby">⚙️ Лобби</button>' : '') +
        '</div>' +
      '</div>' +
      boardsHtml +
    '</div>';
  }

  function renderFinished(g, meId, isHost) {
    var winD = findDuelist(g, g.winnerId);
    var iWon = g.winnerId === meId;
    var canRematch = isHost || g.myRole === 'p1' || g.myRole === 'p2';

    var title = g.myRole === 'spectator'
      ? ('🏆 Победил ' + esc(winD ? (winD.avatar + ' ' + winD.name) : 'капитан') + '!')
      : (iWon ? '🏆 ПОБЕДА! ФЛОТ ВРАГА ПОТОПЛЕН!' : '💀 ПОРАЖЕНИЕ — ТВОЙ ФЛОТ ПОТОПЛЕН');

    var statsChips = (g.duelists || []).map(function (d) {
      return '<span class="p-badge" style="padding:7px 12px">' + esc(d.avatar) + ' ' + esc(d.name) + ': ' + d.hits + '/' + d.shotsFired + ' (' + d.accuracyPct + '%) · ☠️ ' + d.shipsSunk + ' · 🏆 ' + d.wins + '</span>';
    }).join('');

    var boardsHtml = (g.duelists || []).map(function (d) {
      var b = g.boards && g.boards[d.playerId];
      var gr = buildGridFromPublic(b);
      var isWin = d.playerId === g.winnerId;
      return '<section class="p-card shp-board-wrap" style="' + (isWin ? 'border-color:#facc15' : '') + '">' +
        '<div class="p-between"><h2 class="p-h2">' + (isWin ? '👑 ' : '💀 ') + esc(d.avatar) + ' ' + esc(d.name) + '</h2><span class="p-badge">Выжило палуб: ' + (b ? b.cellsRemaining : 0) + '</span></div>' +
        renderGridHtml(gr, { fireable: false }) +
        renderFleetPills(b) +
      '</section>';
    }).join('');

    return '<div class="shp-stack">' +
      '<section class="p-card shp-win-card">' +
        '<div style="font-size:48px;line-height:1">' + (iWon || g.myRole === 'spectator' ? '🏆' : '⚓') + '</div>' +
        '<h1 class="p-h1" style="margin-top:8px">' + title + '</h1>' +
        '<div class="p-row" style="justify-content:center;margin-top:12px">' + statsChips + '</div>' +
        '<div class="p-row" style="justify-content:center;margin-top:16px">' +
          (canRematch ? '<button type="button" class="p-btn p-btn-primary p-btn-lg" data-shp-act="rematch">🔄 Реванш</button>' : '') +
          (isHost ? '<button type="button" class="p-btn p-btn-ghost p-btn-lg" data-shp-act="to_lobby">⚙️ В лобби</button>' : '') +
        '</div>' +
      '</section>' +
      '<div class="shp-boards">' + boardsHtml + '</div>' +
    '</div>';
  }

  function bindEvents(root) {
    if (boundRoot === root) return;
    boundRoot = root;
    root.addEventListener('click', function (e) {
      var btn = e.target.closest('[data-shp-act]');
      if (!btn || btn.disabled) return;
      var a = btn.getAttribute('data-shp-act');
      if (a === 'fire') {
        var x = Number(btn.getAttribute('data-x'));
        var y = Number(btn.getAttribute('data-y'));
        API.sfx.click();
        API.act('fire', { x: x, y: y });
        return;
      }
      if (a === 'randomize_fleet') {
        API.sfx.click();
        API.act('randomize_fleet', {});
        return;
      }
      if (a === 'toggle_ready' || a === 'start' || a === 'rematch' || a === 'to_lobby') {
        API.sfx.pop();
        API.act(a, {});
      }
    });
  }

  function render(root, snap) {
    injectStyles();
    bindEvents(root);
    var g = snap.game || {};
    var meId = API.me().playerId;
    var isHost = snap.hostId === meId;

    var sig = JSON.stringify({
      hostId: snap.hostId,
      p: (snap.players || []).map(function (x) { return [x.playerId, x.name, x.avatar, x.color]; }),
      g: g,
    });
    if (sig === lastSig) return;
    lastSig = sig;

    if (g.lastShot && g.lastShot.ts && g.lastShot.ts !== lastShotTs) {
      if (lastShotTs !== 0) {
        if (g.lastShot.result === 'sunk') API.sfx.reveal();
        else if (g.lastShot.result === 'hit') API.sfx.pop();
      }
      lastShotTs = g.lastShot.ts;
    }

    if (lastPhase && lastPhase !== g.phase) {
      if (g.phase === 'finished') API.sfx.win();
      else if (g.phase === 'playing') API.sfx.day();
      else API.sfx.pop();
    }
    lastPhase = g.phase;

    if (g.phase === 'lobby') root.innerHTML = renderLobby(g, meId, isHost);
    else if (g.phase === 'setup') root.innerHTML = renderSetup(g, meId, isHost);
    else if (g.phase === 'playing') root.innerHTML = renderPlaying(g, meId, isHost);
    else root.innerHTML = renderFinished(g, meId, isHost);
  }

  API.registerRenderer('battleship', { render: render });
})();
`;
