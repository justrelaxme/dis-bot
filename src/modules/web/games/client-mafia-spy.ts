/**
 * Клиентские рендереры для игр «Мафия» (`mafia`) и «Шпион» (`spy`).
 * Чистый ES2020-совместимый JS без зависимостей, регистрируется через `window.PARTY_API`.
 */

export const MAFIA_CLIENT_SCRIPT = String.raw`(function () {
  var API = window.PARTY_API;
  if (!API) return;
  var esc = API.esc;

  var ROLE_META = {
    civilian: { role: 'civilian', label: 'Мирный житель', emoji: '🧑', team: 'civilians', color: '#38bdf8', description: 'Вычисляй мафию днём и голосуй на городском суде.' },
    mafia:    { role: 'mafia',    label: 'Мафия',         emoji: '🕶️', team: 'mafia',     color: '#fb7185', description: 'Ночью выбирай жертву с командой, днём притворяйся мирным.' },
    don:      { role: 'don',      label: 'Дон мафии',     emoji: '🎩', team: 'mafia',     color: '#f43f5e', description: 'Глава мафии: выбирает жертву и каждую ночь ищет Шерифа.' },
    sheriff:  { role: 'sheriff',  label: 'Шериф',         emoji: '⭐', team: 'civilians', color: '#facc15', description: 'Каждую ночь проверяет игрока на принадлежность к мафии.' },
    doctor:   { role: 'doctor',   label: 'Доктор',        emoji: '🩺', team: 'civilians', color: '#34d399', description: 'Ночью спасает выбранного игрока (себя нельзя лечить 2 ночи подряд).' },
    lover:    { role: 'lover',    label: 'Красотка',      emoji: '💃', team: 'civilians', color: '#f472b6', description: 'Ночью отвлекает выбранного игрока, отменяя его ночное действие.' },
    maniac:   { role: 'maniac',   label: 'Маньяк',        emoji: '🔪', team: 'maniac',    color: '#c084fc', description: 'Одиночка: каждую ночь убивает выбранную цель. Побеждает, оставшись 1 на 1.' },
  };
  var ROLE_ORDER = ['don', 'mafia', 'sheriff', 'doctor', 'lover', 'maniac', 'civilian'];

  function injectStyles() {
    if (document.getElementById('mfUiCss')) return;
    var s = document.createElement('style');
    s.id = 'mfUiCss';
    s.textContent =
      '.mf-stack{display:flex;flex-direction:column;gap:14px}' +
      '.mf-role-card{position:relative;overflow:hidden;border-width:1.5px}' +
      '.mf-team-mafia{border-color:rgba(244,63,94,.55);background:linear-gradient(135deg,rgba(76,12,30,.72),rgba(17,22,42,.9))}' +
      '.mf-team-civilians{border-color:rgba(56,189,248,.48);background:linear-gradient(135deg,rgba(12,42,74,.65),rgba(14,22,44,.9))}' +
      '.mf-team-maniac{border-color:rgba(192,132,252,.58);background:linear-gradient(135deg,rgba(54,14,82,.72),rgba(18,16,40,.9))}' +
      '.mf-role-hidden{border-style:dashed;border-color:rgba(148,163,184,.4);background:rgba(11,16,32,.86)}' +
      '.mf-role-em{width:54px;height:54px;border-radius:15px;display:grid;place-items:center;font-size:30px;flex-shrink:0;background:rgba(255,255,255,.08);border:1.5px solid rgba(255,255,255,.18)}' +
      '.mf-secret-box{margin-top:12px;padding:11px 13px;border-radius:13px;background:rgba(244,63,94,.13);border:1px solid rgba(244,63,94,.42)}' +
      '.mf-notebook{margin-top:12px;padding:11px 13px;border-radius:13px;background:rgba(56,189,248,.09);border:1px solid rgba(56,189,248,.34)}' +
      '.mf-feedback{margin-top:12px;padding:10px 13px;border-radius:12px;background:rgba(250,204,21,.13);border:1px solid rgba(250,204,21,.45);color:#fef08a;font-size:13px;font-weight:700}' +
      '.mf-phase-night{border-color:rgba(168,85,247,.55);background:linear-gradient(135deg,rgba(32,14,64,.82),rgba(11,14,32,.92));box-shadow:0 16px 40px rgba(0,0,0,.45),0 0 32px rgba(168,85,247,.16)}' +
      '.mf-newspaper{border:1.5px solid rgba(251,191,36,.52);background:linear-gradient(180deg,rgba(45,33,15,.84),rgba(17,21,38,.94));box-shadow:0 16px 38px rgba(0,0,0,.4),0 0 28px rgba(251,191,36,.12)}' +
      '.mf-news-rule{height:2px;margin:10px 0;background:linear-gradient(90deg,rgba(251,191,36,.7),rgba(251,191,36,.15),transparent)}' +
      '.mf-phase-day{border-color:rgba(251,191,36,.45);background:linear-gradient(135deg,rgba(48,34,14,.62),rgba(14,24,48,.9))}' +
      '.mf-phase-vote{border-color:rgba(244,63,94,.52);background:linear-gradient(135deg,rgba(58,14,32,.66),rgba(15,21,42,.92))}' +
      '.mf-don-box{margin-top:14px;padding:13px;border-radius:14px;background:rgba(168,85,247,.14);border:1.5px solid rgba(192,132,252,.5)}' +
      '.mf-prog-track{height:7px;border-radius:999px;background:rgba(255,255,255,.08);overflow:hidden;margin-top:8px}' +
      '.mf-prog-fill{height:100%;border-radius:999px;background:linear-gradient(90deg,var(--ac),var(--ac2));transition:width .25s ease}' +
      '.mf-target-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(185px,1fr));gap:9px;margin-top:12px}' +
      '.mf-target-btn{display:flex;align-items:center;gap:9px;width:100%;text-align:left;padding:10px 11px;border-radius:13px;border:1.5px solid rgba(255,255,255,.14);background:rgba(255,255,255,.04);cursor:pointer;transition:transform .12s,border-color .15s,background .15s}' +
      '.mf-target-btn:hover:not(:disabled){transform:translateY(-2px);border-color:var(--ac);background:rgba(168,85,247,.14)}' +
      '.mf-target-btn.picked{border-color:#34d399;background:rgba(52,211,153,.16);box-shadow:0 0 0 2px rgba(52,211,153,.28)}' +
      '.mf-target-btn.picked-don{border-color:#c084fc;background:rgba(192,132,252,.2);box-shadow:0 0 0 2px rgba(192,132,252,.32)}' +
      '.mf-target-btn:disabled{opacity:.48;cursor:not-allowed}' +
      '.mf-vote-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(220px,1fr));gap:9px;margin-top:12px}' +
      '.mf-vote-btn{position:relative;overflow:hidden;display:flex;flex-direction:column;gap:6px;width:100%;text-align:left;padding:11px 12px;border-radius:13px;border:1.5px solid rgba(255,255,255,.15);background:rgba(255,255,255,.04);cursor:pointer;transition:transform .12s,border-color .15s}' +
      '.mf-vote-btn:hover:not(:disabled){transform:translateY(-2px);border-color:#fb7185}' +
      '.mf-vote-btn.picked{border-color:#facc15;box-shadow:0 0 0 2px rgba(250,204,21,.3)}' +
      '.mf-vote-btn:disabled{opacity:.58;cursor:default}' +
      '.mf-vote-bar{position:absolute;inset:0 auto 0 0;background:linear-gradient(90deg,rgba(244,63,94,.26),rgba(244,63,94,.08));pointer-events:none;transition:width .25s ease}' +
      '.mf-vote-bar.skip{background:linear-gradient(90deg,rgba(148,163,184,.25),rgba(148,163,184,.08))}' +
      '.mf-vote-inner{position:relative;z-index:1;display:flex;align-items:center;justify-content:space-between;gap:8px;width:100%}' +
      '.mf-roster-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(175px,1fr));gap:8px;margin-top:10px}' +
      '.mf-roster-card{padding:9px 10px;border-radius:12px;border:1px solid rgba(255,255,255,.11);background:rgba(255,255,255,.035);display:flex;align-items:center;gap:8px}' +
      '.mf-roster-card.me{border-color:var(--ac);background:rgba(168,85,247,.1)}' +
      '.mf-roster-card.dead{opacity:.58;background:rgba(15,23,42,.55);border-color:rgba(244,63,94,.24)}' +
      '.mf-toggle-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(160px,1fr));gap:8px}' +
      '.mf-toggle-btn{display:flex;align-items:center;justify-content:space-between;gap:8px;padding:10px 12px;border-radius:12px;border:1.5px solid var(--line);background:rgba(255,255,255,.04);cursor:pointer;text-align:left;transition:border-color .15s,background .15s}' +
      '.mf-toggle-btn.on{border-color:var(--ac);background:rgba(168,85,247,.16)}' +
      '.mf-toggle-btn:disabled{opacity:.65;cursor:default}' +
      '.mf-win-banner{text-align:center;padding:24px 18px;border-width:2px}' +
      '.mf-win-civilians{border-color:#34d399;background:linear-gradient(135deg,rgba(6,78,59,.72),rgba(14,32,64,.9))}' +
      '.mf-win-mafia{border-color:#f43f5e;background:linear-gradient(135deg,rgba(105,12,38,.78),rgba(20,14,38,.92))}' +
      '.mf-win-maniac{border-color:#c084fc;background:linear-gradient(135deg,rgba(76,20,115,.78),rgba(24,12,42,.92))}' +
      '.mf-reveal-row{display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap;padding:9px 12px;border-radius:12px;background:rgba(255,255,255,.04);border:1px solid rgba(255,255,255,.1)}' +
      '.mf-hist-list{display:flex;flex-direction:column;gap:6px;max-height:190px;overflow-y:auto;margin-top:8px}' +
      '.mf-hist-item{font-size:12px;padding:7px 10px;border-radius:9px;background:rgba(255,255,255,.04);border-left:3px solid rgba(168,85,247,.6);color:#d7e3f7}';
    document.head.appendChild(s);
  }

  function timerBadgeHtml(endsAtMs) {
    if (!endsAtMs) return '';
    var sec = API.timeLeftSec(endsAtMs);
    var cls = 'p-timer' + (sec <= 5 && sec > 0 ? ' danger' : (sec <= 15 && sec > 5 ? ' warn' : ''));
    return '<span class="' + cls + '" data-countdown-ms="' + esc(endsAtMs) + '">⏱ ' + esc(API.fmtTimer(sec)) + '</span>';
  }

  function previewRoleDeck(playerCount, cfg) {
    var count = Math.max(3, playerCount);
    var mafiaTotal = count <= 5 ? 1 : (count <= 8 ? 2 : 3);
    var roles = ['don'];
    for (var i = 1; i < mafiaTotal; i++) roles.push('mafia');
    var maxSpecials = Math.max(1, count - 1);
    function tryAdd(role, enabled, minP) {
      if (!enabled || count < minP || roles.length >= maxSpecials) return;
      roles.push(role);
    }
    tryAdd('sheriff', cfg.enableSheriff, 3);
    tryAdd('doctor', cfg.enableDoctor, 3);
    tryAdd('maniac', cfg.enableManiac, 5);
    tryAdd('lover', cfg.enableLover, 4);
    while (roles.length < count) roles.push('civilian');
    var counts = {};
    roles.forEach(function (r) { counts[r] = (counts[r] || 0) + 1; });
    return counts;
  }

  function teamLabel(team) {
    if (team === 'mafia') return '🔫 Мафия';
    if (team === 'maniac') return '🔪 Одиночка';
    return '🛡️ Мирные';
  }

  function roleActionCopy(role) {
    if (role === 'mafia' || role === 'don') return { title: '🔫 Выбор жертвы мафии', cta: '🔫 Выстрелить' };
    if (role === 'sheriff') return { title: '🔍 Ночная проверка Шерифа', cta: '🔍 Проверить' };
    if (role === 'doctor') return { title: '💊 Ночное дежурство Доктора', cta: '💊 Вылечить' };
    if (role === 'lover') return { title: '💋 Ночной визит Красотки', cta: '💋 Отвлечь' };
    if (role === 'maniac') return { title: '🔪 Охота Маньяка', cta: '🔪 Убить' };
    return { title: '🌙 Ночное действие', cta: 'Выбрать' };
  }

  function findPartName(participants, pid) {
    for (var i = 0; i < participants.length; i++) {
      if (participants[i].playerId === pid) return participants[i].name;
    }
    return 'Игрок';
  }

  var lastGameSig = '';
  var lastPhase = null;
  var lastRenderedSnap = null;
  var hideRole = false;
  var boundRoot = null;

  function renderLobby(snap, g, isHost) {
    var cfg = g.config;
    var pCount = snap.players.length;
    var preview = previewRoleDeck(pCount, cfg);
    var dis = isHost ? '' : ' disabled';

    var roleToggles = [
      { key: 'enableSheriff', role: 'sheriff', minP: 3, on: !!cfg.enableSheriff },
      { key: 'enableDoctor',  role: 'doctor',  minP: 3, on: !!cfg.enableDoctor },
      { key: 'enableLover',   role: 'lover',   minP: 4, on: !!cfg.enableLover },
      { key: 'enableManiac',  role: 'maniac',  minP: 5, on: !!cfg.enableManiac },
    ];

    var togglesHtml = roleToggles.map(function (t) {
      var meta = ROLE_META[t.role];
      var sub = t.minP > 3 ? ('от ' + t.minP + ' игр.') : 'от 3 игр.';
      return '<button type="button" class="mf-toggle-btn' + (t.on ? ' on' : '') + '" data-mf-act="toggle_cfg" data-key="' + t.key + '" data-val="' + (t.on ? '0' : '1') + '"' + dis + '>' +
        '<span style="display:flex;align-items:center;gap:8px">' +
          '<span style="font-size:20px">' + meta.emoji + '</span>' +
          '<span><b style="display:block;font-size:13px">' + esc(meta.label) + '</b><small style="font-size:10px;color:var(--muted)">' + sub + '</small></span>' +
        '</span>' +
        '<span class="p-badge" style="border-color:' + (t.on ? '#34d399' : 'rgba(255,255,255,.15)') + ';color:' + (t.on ? '#6ee7b7' : '#94a3b8') + '">' + (t.on ? 'ВКЛ' : 'ВЫКЛ') + '</span>' +
      '</button>';
    }).join('');

    var previewChips = ROLE_ORDER.filter(function (r) { return (preview[r] || 0) > 0; }).map(function (r) {
      var m = ROLE_META[r];
      return '<span class="p-badge" style="border-color:' + m.color + '88;background:' + m.color + '1a;color:#f8fafc">' +
        m.emoji + ' ' + esc(m.label) + ' × ' + preview[r] +
      '</span>';
    }).join('');

    function segBtns(key, vals, current, suffix) {
      return vals.map(function (v) {
        return '<button type="button" class="' + (current === v ? 'active' : '') + '" data-mf-act="set_num" data-key="' + key + '" data-val="' + v + '"' + dis + '>' + v + suffix + '</button>';
      }).join('');
    }

    var canStart = pCount >= 3;
    var startArea = isHost
      ? '<button type="button" class="p-btn p-btn-primary p-btn-lg" data-mf-act="start"' + (canStart ? '' : ' disabled') + '>🎭 Раздать роли (от 3 игроков)</button>' +
        (!canStart ? '<span style="font-size:12px;color:#fda4af">Сейчас в комнате: ' + pCount + ' / 3 — пригласи друзей по ссылке выше!</span>' : '')
      : '<div class="p-badge" style="padding:9px 14px;font-size:12px">⏳ Ждём, пока хост настроит партию и раздаст роли (' + pCount + ' в комнате)</div>';

    return '<div class="mf-stack">' +
      API.inviteBarHtml() +
      '<section class="p-card p-card-glow">' +
        '<div class="p-between" style="margin-bottom:12px">' +
          '<div><h1 class="p-h1">🎭 Мафия · Лобби</h1><p class="p-sub">Авто-ведущий раздаст тайные роли, проведёт ночь, утреннюю газету и городское голосование.</p></div>' +
          '<span class="p-badge">👥 Игроков: ' + pCount + '</span>' +
        '</div>' +
        '<div style="margin-top:14px">' +
          '<span class="p-label">Особые роли ' + (isHost ? '(нажми для переключения)' : '(настраивает хост)') + '</span>' +
          '<div class="mf-toggle-grid">' + togglesHtml + '</div>' +
        '</div>' +
        '<div class="p-grid-3" style="margin-top:14px">' +
          '<div><span class="p-label">🌙 Ночь</span><div class="p-seg">' + segBtns('nightSeconds', [30, 45], cfg.nightSeconds, 'с') + '</div></div>' +
          '<div><span class="p-label">☀️ День</span><div class="p-seg">' + segBtns('daySeconds', [60, 90, 120], cfg.daySeconds, 'с') + '</div></div>' +
          '<div><span class="p-label">⚖️ Голосование</span><div class="p-seg">' + segBtns('voteSeconds', [30, 45], cfg.voteSeconds, 'с') + '</div></div>' +
        '</div>' +
        '<div style="margin-top:16px;padding:12px 14px;border-radius:13px;background:rgba(255,255,255,.04);border:1px solid rgba(255,255,255,.1)">' +
          '<span class="p-label">🎲 Распределение ролей (' + (pCount >= 3 ? ('для ' + pCount + ' игроков') : ('пример для 3 игроков, сейчас ' + pCount)) + ')</span>' +
          '<div class="p-row" style="gap:7px">' + previewChips + '</div>' +
        '</div>' +
        '<div class="p-row" style="margin-top:16px">' + startArea + '</div>' +
      '</section>' +
    '</div>';
  }

  function renderSecretRoleCard(g, meId) {
    if (!g.isParticipant || !g.myRoleMeta) {
      return '<section class="p-card">' +
        '<div class="p-between">' +
          '<div><h2 class="p-h2">👀 Режим наблюдателя</h2><p class="p-sub">Партия уже идёт — ты присоединишься со следующего раунда.</p></div>' +
          '<span class="p-badge">Раунд ' + g.round + '</span>' +
        '</div>' +
      '</section>';
    }

    var meta = g.myRoleMeta;
    var roleStyle = ROLE_META[meta.role] || { color: '#38bdf8' };

    if (hideRole) {
      return '<section class="p-card mf-role-card mf-role-hidden">' +
        '<div class="p-between">' +
          '<div class="p-row">' +
            '<div class="mf-role-em">🔒</div>' +
            '<div><h2 class="p-h2">Твоя роль скрыта</h2><p class="p-sub">Режим приватности включён — никто рядом не увидит твою карту и заметки.</p></div>' +
          '</div>' +
          '<button type="button" class="p-btn p-btn-primary p-btn-sm" data-mf-act="toggle_hide">👁️ Показать роль</button>' +
        '</div>' +
      '</section>';
    }

    var statusBadge = g.amAlive
      ? '<span class="p-badge" style="border-color:rgba(52,211,153,.55);color:#6ee7b7">💚 В игре</span>'
      : '<span class="p-badge" style="border-color:rgba(244,63,94,.55);color:#fda4af">☠️ Выбыл</span>';

    var teamBadge = '<span class="p-badge" style="border-color:' + roleStyle.color + '88;color:' + roleStyle.color + '">' + teamLabel(meta.team) + '</span>';

    var teammatesHtml = '';
    if (g.mafiaTeammates && g.mafiaTeammates.length > 0) {
      var rows = g.mafiaTeammates.map(function (tm) {
        var isSelf = tm.playerId === meId;
        var tmRoleLabel = tm.role === 'don' ? '🎩 Дон' : '🕶️ Мафия';
        var targetTag = '';
        if (g.phase === 'night' && tm.alive) {
          targetTag = tm.nightVoteTargetId
            ? '<span class="p-badge" style="border-color:#fb7185;color:#fecdd3">🎯 ' + esc(findPartName(g.participants, tm.nightVoteTargetId)) + '</span>'
            : '<span style="font-size:11px;color:#fda4af;opacity:.75">выбирает...</span>';
        } else if (!tm.alive) {
          targetTag = '<span style="font-size:11px;color:#94a3b8">☠️ выбыл</span>';
        }
        return '<div class="p-between" style="padding:5px 0;border-bottom:1px solid rgba(244,63,94,.16)">' +
          '<span style="font-size:13px;font-weight:700">' + esc(tm.avatar) + ' ' + esc(tm.name) + (isSelf ? ' (ты)' : '') + ' <small style="color:#fda4af">' + tmRoleLabel + '</small></span>' +
          targetTag +
        '</div>';
      }).join('');
      teammatesHtml = '<div class="mf-secret-box">' +
        '<span class="p-label" style="color:#fda4af;margin-bottom:4px">🔫 Свои мафиози' + (g.mafiaTeammates.length === 1 ? ' (ты действуешь в одиночку)' : '') + '</span>' +
        rows +
      '</div>';
    }

    var invHtml = '';
    if (g.myInvestigations && g.myInvestigations.length > 0) {
      var invRows = g.myInvestigations.map(function (inv) {
        var badge = '';
        if (inv.result === 'mafia') badge = '<span class="p-badge" style="border-color:#f43f5e;color:#fda4af">🔫 МАФИЯ!</span>';
        else if (inv.result === 'peaceful') badge = '<span class="p-badge" style="border-color:#34d399;color:#6ee7b7">✅ Не мафия</span>';
        else if (inv.result === 'sheriff') badge = '<span class="p-badge" style="border-color:#facc15;color:#fef08a">⭐ ЭТО ШЕРИФ!</span>';
        else badge = '<span class="p-badge" style="color:#94a3b8">➖ Не Шериф</span>';
        return '<div class="p-between" style="padding:4px 0;font-size:12px">' +
          '<span><b>Ночь ' + inv.round + ':</b> ' + esc(inv.targetName) + '</span>' + badge +
        '</div>';
      }).join('');
      invHtml = '<div class="mf-notebook">' +
        '<span class="p-label" style="color:#7dd3fc;margin-bottom:4px">📓 Блокнот проверок</span>' +
        invRows +
      '</div>';
    }

    var fbHtml = g.myNightFeedback
      ? '<div class="mf-feedback">📩 ' + esc(g.myNightFeedback) + '</div>'
      : '';

    return '<section class="p-card mf-role-card mf-team-' + esc(meta.team) + '">' +
      '<div class="p-between" style="align-items:flex-start">' +
        '<div class="p-row" style="align-items:flex-start">' +
          '<div class="mf-role-em" style="border-color:' + roleStyle.color + '88">' + esc(meta.emoji) + '</div>' +
          '<div>' +
            '<div class="p-row" style="gap:6px;margin-bottom:4px">' +
              '<span class="p-label" style="margin:0">Твоя тайная роль</span>' +
              teamBadge + statusBadge +
            '</div>' +
            '<h2 class="p-h1" style="font-size:20px;color:' + roleStyle.color + '">' + esc(meta.label) + '</h2>' +
            '<p class="p-sub" style="margin-top:4px">' + esc(meta.description) + '</p>' +
          '</div>' +
        '</div>' +
        '<button type="button" class="p-btn p-btn-ghost p-btn-sm" data-mf-act="toggle_hide">🙈 Скрыть роль</button>' +
      '</div>' +
      teammatesHtml +
      invHtml +
      fbHtml +
    '</section>';
  }

  function renderNightPanel(g, meId) {
    var prog = g.nightProgress || { acted: 0, total: 0 };
    var pct = prog.total > 0 ? Math.min(100, Math.round((prog.acted / prog.total) * 100)) : 0;

    var prevVoteHtml = '';
    if (g.lastVoteResult && g.round > 1) {
      prevVoteHtml = '<div style="margin-top:10px;padding:8px 11px;border-radius:10px;background:rgba(255,255,255,.05);font-size:12px;color:#cbd5e1">' +
        '⚖️ <b>Итог прошлого дня:</b> ' + esc(g.lastVoteResult.summary) +
      '</div>';
    }

    var actionBlock = '';
    if (g.canActTonight && hideRole) {
      actionBlock = '<div style="margin-top:14px;padding:14px;border-radius:13px;background:rgba(15,23,42,.72);border:1px dashed rgba(168,85,247,.5)" class="p-between">' +
        '<span style="font-size:13px;color:#d8b4fe">🔒 Роль скрыта — раскрой карту, чтобы безопасно выполнить ночное действие.</span>' +
        '<button type="button" class="p-btn p-btn-primary p-btn-sm" data-mf-act="toggle_hide">👁️ Показать роль</button>' +
      '</div>';
    } else if (g.canActTonight && g.myRole) {
      var copy = roleActionCopy(g.myRole);
      var mafiaIds = {};
      (g.mafiaTeammates || []).forEach(function (t) { mafiaIds[t.playerId] = true; });
      var isMaf = g.myRole === 'mafia' || g.myRole === 'don';

      var targets = g.participants.filter(function (p) {
        if (!p.alive) return false;
        if (isMaf) return !mafiaIds[p.playerId];
        if (g.myRole === 'doctor') return true;
        return p.playerId !== meId;
      });

      var cardsHtml = targets.map(function (p) {
        var isSelf = p.playerId === meId;
        var blockedSelfHeal = g.myRole === 'doctor' && isSelf && !g.doctorCanHealSelf;
        var picked = g.myNightTarget === p.playerId;
        var subLabel = blockedSelfHeal ? '🚫 Нельзя 2 ночи подряд' : (picked ? '✓ Выбрано' : copy.cta);
        return '<button type="button" class="mf-target-btn' + (picked ? ' picked' : '') + '" data-mf-act="night_act" data-target="' + esc(p.playerId) + '"' + (blockedSelfHeal ? ' disabled' : '') + '>' +
          '<span class="pr-av" style="background:' + esc(p.color) + '">' + esc(p.avatar) + '</span>' +
          '<span style="min-width:0;flex:1">' +
            '<b style="display:block;font-size:13px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">' + esc(p.name) + (isSelf ? ' (ты)' : '') + '</b>' +
            '<small style="font-size:11px;color:' + (picked ? '#6ee7b7' : (blockedSelfHeal ? '#fca5a5' : '#9eb2cf')) + '">' + esc(subLabel) + '</small>' +
          '</span>' +
        '</button>';
      }).join('');

      var pickedHint = g.myNightTarget
        ? '<span class="p-badge" style="border-color:#34d399;color:#6ee7b7">✓ Цель: ' + esc(findPartName(g.participants, g.myNightTarget)) + '</span>'
        : '<span class="p-badge" style="border-color:#facc15;color:#fef08a">Выбери цель</span>';

      actionBlock = '<div style="margin-top:14px">' +
        '<div class="p-between"><h3 class="p-h2">' + copy.title + '</h3>' + pickedHint + '</div>' +
        (g.myRole === 'doctor' && !g.doctorCanHealSelf ? '<p class="p-sub" style="color:#fca5a5">Ты лечил себя прошлой ночью — этой ночью нужно выбрать другого игрока.</p>' : '') +
        '<div class="mf-target-grid">' + cardsHtml + '</div>' +
      '</div>';

      if (g.canDonCheck) {
        var donTargets = g.participants.filter(function (p) { return p.alive && !mafiaIds[p.playerId]; });
        var donCards = donTargets.map(function (p) {
          var picked = g.myDonCheckTarget === p.playerId;
          return '<button type="button" class="mf-target-btn' + (picked ? ' picked-don' : '') + '" data-mf-act="don_check" data-target="' + esc(p.playerId) + '">' +
            '<span class="pr-av" style="background:' + esc(p.color) + '">' + esc(p.avatar) + '</span>' +
            '<span style="min-width:0;flex:1">' +
              '<b style="display:block;font-size:13px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">' + esc(p.name) + '</b>' +
              '<small style="font-size:11px;color:' + (picked ? '#e9d5ff' : '#c4b5fd') + '">' + (picked ? '✓ Проверяется' : '🎩 Проверить на Шерифа') + '</small>' +
            '</span>' +
          '</button>';
        }).join('');

        var donHint = g.myDonCheckTarget
          ? '<span class="p-badge" style="border-color:#c084fc;color:#e9d5ff">✓ Проверка: ' + esc(findPartName(g.participants, g.myDonCheckTarget)) + '</span>'
          : '<span class="p-badge" style="border-color:#c084fc;color:#e9d5ff">Нужно выбрать</span>';

        actionBlock += '<div class="mf-don-box">' +
          '<div class="p-between"><h3 class="p-h2" style="color:#e9d5ff">🎩 Проверка Дона на Шерифа</h3>' + donHint + '</div>' +
          '<p class="p-sub" style="color:#d8b4fe">Узнай, является ли выбранный игрок Шерифом. Ночь завершится после обоих твоих выборов.</p>' +
          '<div class="mf-target-grid">' + donCards + '</div>' +
        '</div>';
      }
    } else {
      var waitMsg = g.isParticipant && g.amAlive
        ? '🌌 Город погрузился в тишину... Спокойно жди рассвета, пока ночные роли делают свой ход.'
        : '👻 Ты наблюдаешь за ночным городом со стороны. Ждём рассвета...';
      actionBlock = '<div style="margin-top:14px;padding:16px;border-radius:13px;background:rgba(255,255,255,.04);border:1px solid rgba(255,255,255,.09);text-align:center;color:#cbd5e1;font-size:13px">' + waitMsg + '</div>';
    }

    return '<section class="p-card mf-phase-night">' +
      '<div class="p-between">' +
        '<div>' +
          '<h1 class="p-h1">🌙 НОЧЬ ' + g.round + ' · Город засыпает...</h1>' +
          '<p class="p-sub">Мафия, Шериф, Доктор и другие ночные роли делают свои тайные ходы.</p>' +
        '</div>' +
        '<div class="p-row">' +
          '<span class="p-badge">Походили: ' + prog.acted + ' / ' + prog.total + '</span>' +
          timerBadgeHtml(g.phaseEndsAtMs) +
        '</div>' +
      '</div>' +
      '<div class="mf-prog-track"><div class="mf-prog-fill" style="width:' + pct + '%"></div></div>' +
      prevVoteHtml +
      actionBlock +
    '</section>';
  }

  function renderMorningPanel(g, isHost) {
    var rep = g.morningReport || { headline: '🗞️ Утренняя газета · День ' + g.round, summary: 'Город просыпается...', killedIds: [], savedByDoctor: false };
    var killedCards = (rep.killedIds || []).map(function (kid) {
      var p = g.participants.find(function (x) { return x.playerId === kid; });
      if (!p) return '';
      var rm = p.revealedRoleMeta || ROLE_META[p.revealedRole] || null;
      return '<div class="p-badge" style="padding:7px 12px;border-color:#f43f5e;background:rgba(244,63,94,.16);color:#fecdd3;font-size:12px">' +
        '☠️ ' + esc(p.avatar) + ' ' + esc(p.name) + (rm ? (' — ' + rm.emoji + ' ' + esc(rm.label)) : '') +
      '</div>';
    }).join('');

    var statusPills = '';
    if (killedCards) {
      statusPills += '<div class="p-row" style="margin-top:10px">' + killedCards + '</div>';
    }
    if (rep.savedByDoctor) {
      statusPills += '<div style="margin-top:10px"><span class="p-badge" style="padding:7px 12px;border-color:#34d399;background:rgba(52,211,153,.18);color:#a7f3d0;font-size:12px">🩺 Браво! Доктор этой ночью спас жизнь!</span></div>';
    } else if (!killedCards) {
      statusPills += '<div style="margin-top:10px"><span class="p-badge" style="padding:7px 12px;border-color:#38bdf8;background:rgba(56,189,248,.16);color:#bae6fd;font-size:12px">☀️ Мирная ночь — никто не пострадал!</span></div>';
    }

    return '<section class="p-card mf-newspaper">' +
      '<div class="p-between">' +
        '<span class="p-badge" style="border-color:#facc15;color:#fef08a">📰 ЭКСТРЕННЫЙ ВЫПУСК</span>' +
        timerBadgeHtml(g.phaseEndsAtMs) +
      '</div>' +
      '<h1 class="p-h1" style="margin-top:10px;color:#fde68a">' + esc(rep.headline) + '</h1>' +
      '<div class="mf-news-rule"></div>' +
      '<p style="margin:0;font-size:15px;line-height:1.55;font-weight:600;color:#fff7ed">' + esc(rep.summary) + '</p>' +
      statusPills +
      '<div class="p-between" style="margin-top:16px">' +
        '<span style="font-size:12px;color:#cbd5e1">Обсуждение начнётся автоматически после таймера.</span>' +
        (isHost ? '<button type="button" class="p-btn p-btn-gold" data-mf-act="next_phase">К обсуждению →</button>' : '') +
      '</div>' +
    '</section>';
  }

  function renderDayPanel(g, isHost) {
    var aliveCount = g.participants.filter(function (p) { return p.alive; }).length;
    var recapHtml = g.morningReport
      ? '<div style="margin-top:10px;padding:10px 12px;border-radius:11px;background:rgba(255,255,255,.05);border-left:3px solid #facc15;font-size:13px;color:#fef3c7">🗞️ ' + esc(g.morningReport.summary) + '</div>'
      : '';

    return '<section class="p-card mf-phase-day">' +
      '<div class="p-between">' +
        '<div>' +
          '<h1 class="p-h1">☀️ ДЕНЬ ' + g.round + ' · Обсуждение</h1>' +
          '<p class="p-sub">Обсуждайте алиби в голосе или чате, ищите противоречия и договаривайтесь перед голосованием.</p>' +
        '</div>' +
        '<div class="p-row">' +
          '<span class="p-badge">💚 В живых: ' + aliveCount + '</span>' +
          timerBadgeHtml(g.phaseEndsAtMs) +
        '</div>' +
      '</div>' +
      recapHtml +
      '<div class="p-between" style="margin-top:14px">' +
        '<span style="font-size:12px;color:var(--muted)">После обсуждения начнётся городское голосование.</span>' +
        (isHost ? '<button type="button" class="p-btn p-btn-primary" data-mf-act="next_phase">Начать голосование →</button>' : '') +
      '</div>' +
    '</section>';
  }

  function renderVotePanel(g, meId) {
    var aliveList = g.participants.filter(function (p) { return p.alive; });
    var totalAlive = aliveList.length;
    var votedCount = aliveList.filter(function (p) { return p.voted; }).length;
    var voteCounts = g.voteCounts || {};
    var votesMap = g.votes || {};

    function votersFor(targetId) {
      var arr = [];
      Object.keys(votesMap).forEach(function (vid) {
        if (votesMap[vid] === targetId) {
          var vp = g.participants.find(function (x) { return x.playerId === vid; });
          if (vp) arr.push(vp);
        }
      });
      return arr;
    }

    var cards = aliveList.map(function (p) {
      var isSelf = p.playerId === meId;
      var cnt = voteCounts[p.playerId] || 0;
      var pct = totalAlive > 0 ? Math.round((cnt / totalAlive) * 100) : 0;
      var picked = g.myVote === p.playerId;
      var disabled = !g.amAlive || isSelf;
      var voters = votersFor(p.playerId);
      var voterChips = voters.length
        ? '<div class="p-row" style="gap:4px;position:relative;z-index:1">' + voters.map(function (v) {
            return '<span style="font-size:10px;padding:2px 6px;border-radius:999px;background:rgba(0,0,0,.45);border:1px solid rgba(255,255,255,.2)">' + esc(v.avatar) + ' ' + esc(v.name) + '</span>';
          }).join('') + '</div>'
        : '';

      return '<button type="button" class="mf-vote-btn' + (picked ? ' picked' : '') + '" data-mf-act="vote" data-target="' + esc(p.playerId) + '"' + (disabled ? ' disabled' : '') + '>' +
        '<div class="mf-vote-bar" style="width:' + pct + '%"></div>' +
        '<div class="mf-vote-inner">' +
          '<span class="p-row" style="gap:8px;min-width:0">' +
            '<span class="pr-av" style="background:' + esc(p.color) + '">' + esc(p.avatar) + '</span>' +
            '<span style="min-width:0"><b style="display:block;font-size:13px">' + esc(p.name) + (isSelf ? ' (ты)' : '') + '</b>' +
              '<small style="font-size:10px;color:' + (picked ? '#fde047' : 'var(--muted)') + '">' + (isSelf ? 'За себя голосовать нельзя' : (picked ? '✓ Твой голос' : (g.amAlive ? 'Нажми, чтобы обвинить' : 'Только живые голосуют'))) + '</small>' +
            '</span>' +
          '</span>' +
          '<span class="p-badge" style="border-color:' + (cnt > 0 ? '#fb7185' : 'rgba(255,255,255,.15)') + ';color:' + (cnt > 0 ? '#fecdd3' : '#94a3b8') + '">' + cnt + ' гол.</span>' +
        '</div>' +
        voterChips +
      '</button>';
    }).join('');

    var skipCnt = voteCounts['skip'] || 0;
    var skipPct = totalAlive > 0 ? Math.round((skipCnt / totalAlive) * 100) : 0;
    var skipPicked = g.myVote === 'skip';
    var skipVoters = votersFor('skip');
    var skipChips = skipVoters.length
      ? '<div class="p-row" style="gap:4px;position:relative;z-index:1">' + skipVoters.map(function (v) {
          return '<span style="font-size:10px;padding:2px 6px;border-radius:999px;background:rgba(0,0,0,.45);border:1px solid rgba(255,255,255,.2)">' + esc(v.avatar) + ' ' + esc(v.name) + '</span>';
        }).join('') + '</div>'
      : '';

    return '<section class="p-card mf-phase-vote">' +
      '<div class="p-between">' +
        '<div>' +
          '<h1 class="p-h1">⚖️ Городское голосование</h1>' +
          '<p class="p-sub">Выберите, кого изгнать из города. При ничьей никто не выбывает.</p>' +
        '</div>' +
        '<div class="p-row">' +
          '<span class="p-badge">🗳️ ' + votedCount + ' / ' + totalAlive + '</span>' +
          timerBadgeHtml(g.phaseEndsAtMs) +
        '</div>' +
      '</div>' +
      '<div class="mf-vote-grid">' + cards + '</div>' +
      '<div style="margin-top:10px">' +
        '<button type="button" class="mf-vote-btn' + (skipPicked ? ' picked' : '') + '" data-mf-act="vote" data-target="skip"' + (g.amAlive ? '' : ' disabled') + '>' +
          '<div class="mf-vote-bar skip" style="width:' + skipPct + '%"></div>' +
          '<div class="mf-vote-inner">' +
            '<span style="font-weight:800;font-size:13px">⏭️ Пропустить казнь' + (skipPicked ? ' <small style="color:#fde047">(твой выбор)</small>' : '') + '</span>' +
            '<span class="p-badge">' + skipCnt + ' гол.</span>' +
          '</div>' +
          skipChips +
        '</button>' +
      '</div>' +
    '</section>';
  }

  function renderTownRoster(g, meId) {
    var aliveCount = g.participants.filter(function (p) { return p.alive; }).length;
    var comp = g.roleComposition || {};
    var compChips = ROLE_ORDER.filter(function (r) { return (comp[r] || 0) > 0; }).map(function (r) {
      var m = ROLE_META[r];
      return '<span style="font-size:11px;padding:2px 7px;border-radius:999px;background:rgba(255,255,255,.06);border:1px solid rgba(255,255,255,.12)">' + m.emoji + ' ' + comp[r] + '</span>';
    }).join('');

    var cards = g.participants.map(function (p) {
      var isMe = p.playerId === meId;
      var rm = p.revealedRoleMeta || (p.revealedRole ? ROLE_META[p.revealedRole] : null);
      var rmCol = rm && ROLE_META[rm.role] ? ROLE_META[rm.role].color : '#94a3b8';
      var statusLine = p.alive
        ? '<small style="font-size:11px;color:#6ee7b7">● Жив' + (g.phase === 'vote' && p.voted ? ' · 🗳️ проголосовал' : '') + '</small>'
        : '<small style="font-size:11px;color:#fda4af">☠️ ' + (rm ? (rm.emoji + ' ' + esc(rm.label)) : 'Выбыл') + (p.diedRound ? (' · Р' + p.diedRound) : '') + '</small>';

      return '<div class="mf-roster-card' + (isMe ? ' me' : '') + (p.alive ? '' : ' dead') + '"' + (!p.alive && rm ? (' style="border-color:' + rmCol + '55"') : '') + '>' +
        '<span class="pr-av" style="background:' + esc(p.color) + ';filter:' + (p.alive ? 'none' : 'grayscale(0.8)') + '">' + esc(p.avatar) + '</span>' +
        '<div style="min-width:0;flex:1">' +
          '<div style="font-size:12px;font-weight:800;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">' + esc(p.name) + (isMe ? ' (ты)' : '') + '</div>' +
          statusLine +
        '</div>' +
      '</div>';
    }).join('');

    var histHtml = '';
    if (g.history && g.history.length > 0) {
      var items = g.history.slice().reverse().map(function (h) {
        return '<div class="mf-hist-item"><b>' + (h.phase === 'night' ? '🌙 Ночь ' : '⚖️ День ') + h.round + ':</b> ' + esc(h.text) + '</div>';
      }).join('');
      histHtml = '<div style="margin-top:14px"><span class="p-label">📜 Хроника событий</span><div class="mf-hist-list">' + items + '</div></div>';
    }

    return '<section class="p-card">' +
      '<div class="p-between">' +
        '<h2 class="p-h2">🏘️ Жители города (' + aliveCount + ' / ' + g.participants.length + ')</h2>' +
        '<div class="p-row" style="gap:5px">' + compChips + '</div>' +
      '</div>' +
      '<div class="mf-roster-grid">' + cards + '</div>' +
      histHtml +
    '</section>';
  }

  function renderFinished(snap, g, isHost, meId) {
    var w = g.winner || 'civilians';
    var title = w === 'mafia' ? '🔫 ПОБЕДА МАФИИ!' : (w === 'maniac' ? '🔪 ПОБЕДА МАНЬЯКА!' : '🏆 ПОБЕДА МИРНЫХ!');
    var winCls = w === 'mafia' ? 'mf-win-mafia' : (w === 'maniac' ? 'mf-win-maniac' : 'mf-win-civilians');

    var rows = g.participants.map(function (p) {
      var roleKey = p.revealedRole || (g.allRoles && g.allRoles[p.playerId]) || 'civilian';
      var rm = p.revealedRoleMeta || ROLE_META[roleKey] || ROLE_META.civilian;
      var col = ROLE_META[roleKey] ? ROLE_META[roleKey].color : '#38bdf8';
      var isMe = p.playerId === meId;
      return '<div class="mf-reveal-row" style="border-color:' + col + '44">' +
        '<div class="p-row" style="gap:9px">' +
          '<span class="pr-av" style="background:' + esc(p.color) + '">' + esc(p.avatar) + '</span>' +
          '<div>' +
            '<b style="font-size:13px">' + esc(p.name) + (isMe ? ' (ты)' : '') + '</b>' +
            '<div style="font-size:11px;color:' + (p.alive ? '#6ee7b7' : '#94a3b8') + '">' + (p.alive ? '💚 Выжил до финала' : ('☠️ Выбыл в раунде ' + (p.diedRound || '?'))) + '</div>' +
          '</div>' +
        '</div>' +
        '<div class="p-row" style="gap:6px">' +
          '<span class="p-badge" style="border-color:' + col + ';background:' + col + '22;color:#fff">' + esc(rm.emoji) + ' ' + esc(rm.label) + '</span>' +
          '<span class="p-badge" style="color:' + col + '">' + teamLabel(rm.team) + '</span>' +
        '</div>' +
      '</div>';
    }).join('');

    var histHtml = '';
    if (g.history && g.history.length > 0) {
      histHtml = '<section class="p-card"><span class="p-label">📜 Хроника партии</span><div class="mf-hist-list">' +
        g.history.map(function (h) {
          return '<div class="mf-hist-item"><b>' + (h.phase === 'night' ? '🌙 Ночь ' : '⚖️ День ') + h.round + ':</b> ' + esc(h.text) + '</div>';
        }).join('') +
      '</div></section>';
    }

    var actions = isHost
      ? '<div class="p-row" style="justify-content:center;margin-top:16px">' +
          '<button type="button" class="p-btn p-btn-primary p-btn-lg" data-mf-act="rematch"' + (snap.players.length >= 3 ? '' : ' disabled') + '>🔄 Сыграть ещё</button>' +
          '<button type="button" class="p-btn p-btn-ghost p-btn-lg" data-mf-act="to_lobby">В лобби</button>' +
        '</div>'
      : '<p class="p-sub" style="margin-top:14px">⏳ Ждём, пока хост запустит реванш или вернётся в лобби...</p>';

    return '<div class="mf-stack">' +
      '<section class="p-card mf-win-banner ' + winCls + '">' +
        '<h1 class="p-h1" style="font-size:clamp(22px,3.4vw,32px)">' + title + '</h1>' +
        '<p style="margin:10px auto 0;max-width:560px;font-size:14px;color:#f1f5f9;line-height:1.5">' + esc(g.winReason || '') + '</p>' +
        actions +
      '</section>' +
      '<section class="p-card">' +
        '<h2 class="p-h2" style="margin-bottom:10px">🎭 Вскрытие всех ролей</h2>' +
        '<div style="display:flex;flex-direction:column;gap:8px">' + rows + '</div>' +
      '</section>' +
      histHtml +
    '</div>';
  }

  function paint(root, snap) {
    var g = snap.game;
    var meId = API.me().playerId;
    var isHost = snap.hostId === meId;

    if (g.phase === 'lobby') {
      root.innerHTML = renderLobby(snap, g, isHost);
      return;
    }
    if (g.phase === 'finished') {
      root.innerHTML = renderFinished(snap, g, isHost, meId);
      return;
    }

    var phaseHtml = '';
    if (g.phase === 'night') phaseHtml = renderNightPanel(g, meId);
    else if (g.phase === 'morning') phaseHtml = renderMorningPanel(g, isHost);
    else if (g.phase === 'day') phaseHtml = renderDayPanel(g, isHost);
    else if (g.phase === 'vote') phaseHtml = renderVotePanel(g, meId);

    root.innerHTML = '<div class="mf-stack">' +
      renderSecretRoleCard(g, meId) +
      phaseHtml +
      renderTownRoster(g, meId) +
    '</div>';
  }

  function bindEvents(root) {
    if (boundRoot === root) return;
    boundRoot = root;
    root.addEventListener('click', function (e) {
      var btn = e.target && e.target.closest ? e.target.closest('[data-mf-act]') : null;
      if (!btn || btn.disabled) return;
      var actName = btn.getAttribute('data-mf-act');
      if (!actName) return;

      if (actName === 'toggle_hide') {
        API.sfx.click();
        hideRole = !hideRole;
        if (lastRenderedSnap) paint(root, lastRenderedSnap);
        return;
      }
      if (actName === 'toggle_cfg') {
        API.sfx.click();
        var k = btn.getAttribute('data-key');
        var v = btn.getAttribute('data-val') === '1';
        var p = {};
        p[k] = v;
        API.act('set_config', p);
        return;
      }
      if (actName === 'set_num') {
        API.sfx.click();
        var nk = btn.getAttribute('data-key');
        var nv = Number(btn.getAttribute('data-val'));
        var np = {};
        np[nk] = nv;
        API.act('set_config', np);
        return;
      }
      if (actName === 'start' || actName === 'rematch' || actName === 'to_lobby' || actName === 'next_phase') {
        API.sfx.click();
        API.act(actName, {});
        return;
      }
      if (actName === 'night_act' || actName === 'don_check' || actName === 'vote') {
        API.sfx.pop();
        var targetId = btn.getAttribute('data-target');
        if (targetId) API.act(actName, { targetId: targetId });
      }
    });
  }

  function render(root, snap) {
    injectStyles();
    bindEvents(root);
    if (!snap || !snap.game) return;
    var g = snap.game;

    document.body.classList.toggle('mafia-night', g.phase === 'night');
    document.body.classList.toggle('mafia-day', g.phase === 'morning' || g.phase === 'day' || g.phase === 'vote');

    if (lastPhase !== null && lastPhase !== g.phase) {
      if (g.phase === 'night') API.sfx.night();
      else if (g.phase === 'morning' || (lastPhase === 'night' && g.phase === 'day')) API.sfx.day();
      else if (g.phase === 'vote') API.sfx.reveal();
      else if (g.phase === 'finished') API.sfx.win();
      if (g.phase === 'lobby' || (lastPhase === 'lobby' && g.phase === 'night') || (lastPhase === 'finished' && g.phase === 'night')) {
        hideRole = false;
      }
    }
    lastPhase = g.phase;

    var sig = JSON.stringify(g) + '|' + String(snap.hostId || '') + '|' + ((g.phase === 'lobby' || g.phase === 'finished') ? snap.players.length : '');
    if (sig === lastGameSig) return;
    lastGameSig = sig;
    lastRenderedSnap = snap;
    paint(root, snap);
  }

  API.registerRenderer('mafia', { render: render });
})();
`;

export const SPY_CLIENT_SCRIPT = String.raw`(function () {
  var API = window.PARTY_API;
  if (!API) return;
  var esc = API.esc;

  function injectStyles() {
    if (document.getElementById('spyUiCss')) return;
    var s = document.createElement('style');
    s.id = 'spyUiCss';
    s.textContent =
      '.spy-stack{display:flex;flex-direction:column;gap:14px}' +
      '.spy-topbar{display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap}' +
      '.spy-big-timer{font-size:21px;padding:8px 16px;letter-spacing:.03em}' +
      '.spy-id-card{position:relative;overflow:hidden;border-width:1.5px}' +
      '.spy-card-spy{border-color:rgba(244,63,94,.68);background:linear-gradient(135deg,rgba(110,12,38,.74),rgba(6,52,44,.78));box-shadow:0 16px 38px rgba(0,0,0,.42),0 0 30px rgba(244,63,94,.18)}' +
      '.spy-card-civ{border-color:rgba(16,185,129,.62);background:linear-gradient(135deg,rgba(6,68,54,.72),rgba(8,42,68,.86));box-shadow:0 16px 38px rgba(0,0,0,.38),0 0 28px rgba(16,185,129,.16)}' +
      '.spy-card-hidden{border-style:dashed;border-color:rgba(148,163,184,.42);background:rgba(10,16,30,.88)}' +
      '.spy-em-box{width:62px;height:62px;border-radius:16px;display:grid;place-items:center;font-size:34px;flex-shrink:0;background:rgba(255,255,255,.09);border:1.5px solid rgba(255,255,255,.22)}' +
      '.spy-role-pill{display:inline-flex;align-items:center;gap:6px;margin-top:8px;padding:6px 13px;border-radius:11px;background:rgba(255,255,255,.12);border:1px solid rgba(255,255,255,.24);font-size:14px;font-weight:800;color:#ecfdf5}' +
      '.spy-vote-box{border-color:rgba(244,63,94,.62);background:linear-gradient(135deg,rgba(78,14,34,.72),rgba(14,20,40,.92))}' +
      '.spy-vote-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(210px,1fr));gap:9px;margin-top:12px}' +
      '.spy-vote-btn{position:relative;overflow:hidden;display:flex;flex-direction:column;gap:5px;width:100%;text-align:left;padding:11px 12px;border-radius:13px;border:1.5px solid rgba(255,255,255,.16);background:rgba(255,255,255,.04);cursor:pointer;transition:transform .12s,border-color .15s}' +
      '.spy-vote-btn:hover:not(:disabled){transform:translateY(-2px);border-color:#fb7185}' +
      '.spy-vote-btn.picked{border-color:#facc15;box-shadow:0 0 0 2px rgba(250,204,21,.3)}' +
      '.spy-vote-btn:disabled{opacity:.56;cursor:default}' +
      '.spy-vote-bar{position:absolute;inset:0 auto 0 0;background:linear-gradient(90deg,rgba(244,63,94,.28),rgba(244,63,94,.08));pointer-events:none;transition:width .25s ease}' +
      '.spy-vote-inner{position:relative;z-index:1;display:flex;align-items:center;justify-content:space-between;gap:8px;width:100%}' +
      '.spy-loc-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(185px,1fr));gap:8px;margin-top:12px}' +
      '.spy-loc-card{display:flex;flex-direction:column;justify-content:space-between;gap:8px;padding:10px 11px;border-radius:13px;border:1.5px solid rgba(255,255,255,.13);background:rgba(255,255,255,.045);cursor:pointer;user-select:none;transition:transform .12s,border-color .15s,opacity .18s,background .15s}' +
      '.spy-loc-card:hover{border-color:rgba(16,185,129,.65);background:rgba(16,185,129,.09)}' +
      '.spy-loc-card.crossed{opacity:.38;filter:grayscale(.65);background:rgba(15,23,42,.5);border-color:rgba(255,255,255,.07)}' +
      '.spy-loc-card.crossed .spy-loc-name{text-decoration:line-through;color:#94a3b8}' +
      '.spy-loc-card.confirming{border-color:#facc15;background:rgba(250,204,21,.12);box-shadow:0 0 0 2px rgba(250,204,21,.25)}' +
      '.spy-loc-top{display:flex;align-items:center;gap:8px}' +
      '.spy-loc-name{font-size:13px;font-weight:700;line-height:1.25}' +
      '.spy-guess-btn{width:100%;padding:5px 9px;border-radius:9px;border:1px solid rgba(16,185,129,.55);background:rgba(16,185,129,.18);color:#a7f3d0;font-size:11px;font-weight:800;cursor:pointer;transition:filter .12s,background .12s}' +
      '.spy-guess-btn:hover{background:rgba(16,185,129,.34);color:#fff}' +
      '.spy-confirm-box{padding:7px 8px;border-radius:9px;background:rgba(7,11,23,.82);border:1px solid rgba(250,204,21,.55);display:flex;flex-direction:column;gap:6px}' +
      '.spy-win-banner{text-align:center;padding:24px 18px;border-width:2px}' +
      '.spy-win-civilians{border-color:#34d399;background:linear-gradient(135deg,rgba(6,78,59,.74),rgba(8,36,64,.9))}' +
      '.spy-win-spy{border-color:#f43f5e;background:linear-gradient(135deg,rgba(110,12,38,.78),rgba(16,24,44,.92))}' +
      '.spy-reveal-row{display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap;padding:9px 12px;border-radius:12px;background:rgba(255,255,255,.04);border:1px solid rgba(255,255,255,.1)}';
    document.head.appendChild(s);
  }

  function timerBadgeHtml(endsAtMs, extraCls) {
    if (!endsAtMs) return '';
    var sec = API.timeLeftSec(endsAtMs);
    var cls = 'p-timer' + (extraCls ? (' ' + extraCls) : '') + (sec <= 5 && sec > 0 ? ' danger' : (sec <= 15 && sec > 5 ? ' warn' : ''));
    return '<span class="' + cls + '" data-countdown-ms="' + esc(endsAtMs) + '">⏱ ' + esc(API.fmtTimer(sec)) + '</span>';
  }

  function findPart(list, pid) {
    for (var i = 0; i < list.length; i++) {
      if (list[i].playerId === pid) return list[i];
    }
    return null;
  }

  var lastGameSig = '';
  var lastPhase = null;
  var lastRound = 0;
  var lastRenderedSnap = null;
  var hideCard = false;
  var crossed = {};
  var pendingGuess = null;
  var boundRoot = null;

  function renderLobby(snap, g, isHost) {
    var cfg = g.config;
    var pCount = snap.players.length;
    var dis = isHost ? '' : ' disabled';

    function seg(key, opts, current) {
      return opts.map(function (o) {
        return '<button type="button" class="' + (current === o.val ? 'active' : '') + '" data-spy-act="set_cfg" data-key="' + key + '" data-val="' + esc(o.val) + '"' + dis + '>' + esc(o.label) + '</button>';
      }).join('');
    }

    var spyHint = (cfg.spyCount === 2 && pCount < 6)
      ? '<span style="display:block;margin-top:5px;font-size:11px;color:#fcd34d">2 шпиона включаются от 6 игроков (сейчас будет 1).</span>'
      : '';

    var canStart = pCount >= 2;
    var startArea = isHost
      ? '<button type="button" class="p-btn p-btn-green p-btn-lg" data-spy-act="start"' + (canStart ? '' : ' disabled') + '>🔍 Начать раунд</button>' +
        (!canStart ? '<span style="font-size:12px;color:#fda4af">Нужно минимум 2 игрока (сейчас ' + pCount + ') — позови друзей!</span>' : '')
      : '<div class="p-badge" style="padding:9px 14px;font-size:12px">⏳ Ждём, пока хост начнёт раунд (' + pCount + ' в комнате)</div>';

    return '<div class="spy-stack">' +
      API.inviteBarHtml() +
      '<section class="p-card p-card-glow">' +
        '<div class="p-between" style="margin-bottom:12px">' +
          '<div><h1 class="p-h1">🔍 Шпион · Лобби</h1><p class="p-sub">Все получают тайную локацию и роль — кроме Шпиона. Задавайте тонкие вопросы и вычислите чужака раньше, чем он угадает место!</p></div>' +
          '<span class="p-badge">🗺️ Локаций в паке: ' + (g.allLocations ? g.allLocations.length : 0) + '</span>' +
        '</div>' +
        '<div class="p-grid-3" style="margin-top:14px">' +
          '<div><span class="p-label">🗺️ Пак локаций</span><div class="p-seg">' +
            seg('pack', [
              { val: 'all', label: 'Все' },
              { val: 'classic', label: 'Классика' },
              { val: 'gamer', label: 'Геймерский' },
            ], cfg.pack) +
          '</div></div>' +
          '<div><span class="p-label">⏱ Время раунда</span><div class="p-seg">' +
            seg('roundMinutes', [
              { val: 5, label: '5 мин' },
              { val: 8, label: '8 мин' },
              { val: 10, label: '10 мин' },
            ], cfg.roundMinutes) +
          '</div></div>' +
          '<div><span class="p-label">🕵️ Шпионов</span><div class="p-seg">' +
            seg('spyCount', [
              { val: 1, label: '1 шпион' },
              { val: 2, label: '2 шпиона' },
            ], cfg.spyCount) +
          '</div>' + spyHint + '</div>' +
        '</div>' +
        '<div class="p-row" style="margin-top:18px">' + startArea + '</div>' +
      '</section>' +
    '</div>';
  }

  function renderTopBar(g) {
    var fq = g.firstQuestionerId ? findPart(g.participants, g.firstQuestionerId) : null;
    var fqPill = fq
      ? '<span class="p-badge" style="padding:7px 12px;border-color:rgba(56,189,248,.5);color:#bae6fd">❓ Первый вопрос задаёт: ' + esc(fq.avatar) + ' ' + esc(fq.name) + '</span>'
      : '';
    var spyCountPill = '<span class="p-badge" style="padding:7px 11px">🕵️ Шпионов: ' + g.effectiveSpyCount + '</span>';

    var callVoteBtn = (g.phase === 'playing' && g.isParticipant)
      ? '<button type="button" class="p-btn p-btn-red p-btn-lg" data-spy-act="call_vote">🚨 Начать голосование за Шпиона</button>'
      : '';

    return '<section class="p-card">' +
      '<div class="spy-topbar">' +
        '<div class="p-row" style="gap:9px">' +
          timerBadgeHtml(g.phaseEndsAtMs, 'spy-big-timer') +
          fqPill +
          spyCountPill +
        '</div>' +
        callVoteBtn +
      '</div>' +
    '</section>';
  }

  function renderSecretIdentityCard(g) {
    if (!g.isParticipant) {
      return '<section class="p-card">' +
        '<h2 class="p-h2">👀 Ты наблюдаешь за раундом ' + g.round + '</h2>' +
        '<p class="p-sub">Локация и роли скрыты от наблюдателей до финала раунда.</p>' +
      '</section>';
    }

    if (hideCard) {
      return '<section class="p-card spy-id-card spy-card-hidden">' +
        '<div class="p-between">' +
          '<div class="p-row">' +
            '<div class="spy-em-box">🔒</div>' +
            '<div><h2 class="p-h2">Секретная карта скрыта</h2><p class="p-sub">Нажми «Показать карту», чтобы снова увидеть свою роль и локацию.</p></div>' +
          '</div>' +
          '<button type="button" class="p-btn p-btn-green p-btn-sm" data-spy-act="toggle_hide">👁️ Показать карту</button>' +
        '</div>' +
      '</section>';
    }

    if (g.isSpy) {
      var buddiesHtml = '';
      if (g.otherSpies && g.otherSpies.length > 0) {
        buddiesHtml = '<div style="margin-top:11px;padding:9px 12px;border-radius:11px;background:rgba(244,63,94,.16);border:1px solid rgba(244,63,94,.45);font-size:13px">' +
          '<b>🤝 Напарник-шпион:</b> ' + g.otherSpies.map(function (s) { return esc(s.avatar) + ' ' + esc(s.name); }).join(', ') +
        '</div>';
      }
      return '<section class="p-card spy-id-card spy-card-spy">' +
        '<div class="p-between" style="align-items:flex-start">' +
          '<div class="p-row" style="align-items:flex-start">' +
            '<div class="spy-em-box" style="border-color:rgba(244,63,94,.7)">🕵️</div>' +
            '<div>' +
              '<span class="p-label" style="color:#fda4af;margin-bottom:3px">СЕКРЕТНОЕ ДОСЬЕ · РАУНД ' + g.round + '</span>' +
              '<h2 class="p-h1" style="color:#fecdd3">🕵️ ТЫ — ШПИОН!</h2>' +
              '<p class="p-sub" style="color:#e2e8f0;margin-top:6px">Не выдай себя: отвечай уклончиво, вычёркивай неподходящие места ниже и жми <b>«🎯 Угадать!»</b> на верной локации ради мгновенной победы!</p>' +
              buddiesHtml +
            '</div>' +
          '</div>' +
          '<button type="button" class="p-btn p-btn-ghost p-btn-sm" data-spy-act="toggle_hide">🙈 Скрыть карту</button>' +
        '</div>' +
      '</section>';
    }

    var loc = g.location || { emoji: '📍', name: 'Секретная локация' };
    return '<section class="p-card spy-id-card spy-card-civ">' +
      '<div class="p-between" style="align-items:flex-start">' +
        '<div class="p-row" style="align-items:flex-start">' +
          '<div class="spy-em-box" style="border-color:rgba(52,211,153,.7)">' + esc(loc.emoji) + '</div>' +
          '<div>' +
            '<span class="p-label" style="color:#6ee7b7;margin-bottom:3px">ТАЙНАЯ ЛОКАЦИЯ · РАУНД ' + g.round + '</span>' +
            '<h2 class="p-h1" style="color:#ecfdf5">' + esc(loc.emoji) + ' ' + esc(loc.name) + '</h2>' +
            '<div class="spy-role-pill">🎭 Твоя роль: ' + esc(g.myRole || 'Местный житель') + '</div>' +
            '<p class="p-sub" style="color:#ccece4;margin-top:6px">Задавай вопросы так, чтобы свои поняли тебя, а Шпион не догадался о месте!</p>' +
          '</div>' +
        '</div>' +
        '<button type="button" class="p-btn p-btn-ghost p-btn-sm" data-spy-act="toggle_hide">🙈 Скрыть карту</button>' +
      '</div>' +
    '</section>';
  }

  function renderVotePanel(g, meId) {
    var total = g.participants.length;
    var votedCount = g.participants.filter(function (p) { return p.voted; }).length;
    var triggerPart = g.voteTriggeredBy ? findPart(g.participants, g.voteTriggeredBy) : null;
    var accusedPart = g.accusedId ? findPart(g.participants, g.accusedId) : null;

    var subtitle = g.voteTriggerReason === 'timeout'
      ? '⏰ Время раунда истекло! Финальное голосование — выберите, кто Шпион.'
      : ('🚨 Голосование запустил ' + (triggerPart ? (esc(triggerPart.avatar) + ' ' + esc(triggerPart.name)) : 'игрок') +
        (accusedPart ? (' (подозревает: ' + esc(accusedPart.name) + ')') : '') + '.');

    var votesMap = g.votes || {};
    var voteCounts = g.voteCounts || {};

    var cards = g.participants.map(function (p) {
      var isSelf = p.playerId === meId;
      var cnt = voteCounts[p.playerId] || 0;
      var pct = total > 0 ? Math.round((cnt / total) * 100) : 0;
      var picked = g.myVote === p.playerId;
      var disabled = !g.isParticipant || isSelf;

      var voters = [];
      Object.keys(votesMap).forEach(function (vid) {
        if (votesMap[vid] === p.playerId) {
          var vp = findPart(g.participants, vid);
          if (vp) voters.push(vp);
        }
      });

      var voterChips = voters.length
        ? '<div class="p-row" style="gap:4px;position:relative;z-index:1">' + voters.map(function (v) {
            return '<span style="font-size:10px;padding:2px 6px;border-radius:999px;background:rgba(0,0,0,.45);border:1px solid rgba(255,255,255,.2)">' + esc(v.avatar) + ' ' + esc(v.name) + '</span>';
          }).join('') + '</div>'
        : '';

      return '<button type="button" class="spy-vote-btn' + (picked ? ' picked' : '') + '" data-spy-act="vote_spy" data-target="' + esc(p.playerId) + '"' + (disabled ? ' disabled' : '') + '>' +
        '<div class="spy-vote-bar" style="width:' + pct + '%"></div>' +
        '<div class="spy-vote-inner">' +
          '<span class="p-row" style="gap:8px;min-width:0">' +
            '<span class="pr-av" style="background:' + esc(p.color) + '">' + esc(p.avatar) + '</span>' +
            '<span style="min-width:0"><b style="display:block;font-size:13px">' + esc(p.name) + (isSelf ? ' (ты)' : '') + '</b>' +
              '<small style="font-size:10px;color:' + (picked ? '#fde047' : 'var(--muted)') + '">' + (isSelf ? 'Это ты' : (picked ? '✓ Твой голос' : 'Обвинить Шпионом')) + '</small>' +
            '</span>' +
          '</span>' +
          '<span class="p-badge" style="border-color:' + (cnt > 0 ? '#fb7185' : 'rgba(255,255,255,.15)') + ';color:' + (cnt > 0 ? '#fecdd3' : '#94a3b8') + '">' + cnt + ' гол.</span>' +
        '</div>' +
        voterChips +
      '</button>';
    }).join('');

    return '<section class="p-card spy-vote-box">' +
      '<div class="p-between">' +
        '<div>' +
          '<h2 class="p-h1" style="font-size:19px">🚨 Голосование: кто Шпион?</h2>' +
          '<p class="p-sub" style="color:#ffe4e6">' + subtitle + '</p>' +
        '</div>' +
        '<div class="p-row">' +
          '<span class="p-badge">🗳️ ' + votedCount + ' / ' + total + '</span>' +
          timerBadgeHtml(g.voteEndsAtMs) +
        '</div>' +
      '</div>' +
      '<div class="spy-vote-grid">' + cards + '</div>' +
    '</section>';
  }

  function renderLocationsGrid(g) {
    var locs = g.allLocations || [];
    var crossedCount = 0;
    locs.forEach(function (l) { if (crossed[l.name]) crossedCount++; });
    var showSpyGuess = g.isParticipant && g.isSpy && !hideCard;

    var cards = locs.map(function (loc) {
      var isCrossed = !!crossed[loc.name];
      var isConfirming = showSpyGuess && !isCrossed && pendingGuess === loc.name;
      var packTag = (g.config && g.config.pack === 'all' && loc.pack === 'gamer')
        ? '<span style="font-size:10px;opacity:.7;margin-left:auto" title="Геймерский пак">🎮</span>'
        : '';

      var bottomHtml = '';
      if (isConfirming) {
        bottomHtml = '<div class="spy-confirm-box">' +
          '<div style="font-size:11px;font-weight:700;color:#fef08a">Точно угадать «' + esc(loc.name) + '»?</div>' +
          '<div class="p-row" style="gap:6px">' +
            '<button type="button" class="p-btn p-btn-green p-btn-sm" style="flex:1" data-spy-act="confirm_guess" data-loc="' + esc(loc.name) + '">✓ Да!</button>' +
            '<button type="button" class="p-btn p-btn-ghost p-btn-sm" data-spy-act="cancel_guess">✕</button>' +
          '</div>' +
        '</div>';
      } else if (showSpyGuess && !isCrossed) {
        bottomHtml = '<button type="button" class="spy-guess-btn" data-spy-act="ask_guess" data-loc="' + esc(loc.name) + '">🎯 Угадать!</button>';
      }

      return '<div class="spy-loc-card' + (isCrossed ? ' crossed' : '') + (isConfirming ? ' confirming' : '') + '" data-spy-act="toggle_loc" data-loc="' + esc(loc.name) + '">' +
        '<div class="spy-loc-top">' +
          '<span style="font-size:20px">' + esc(loc.emoji) + '</span>' +
          '<span class="spy-loc-name">' + esc(loc.name) + '</span>' +
          packTag +
        '</div>' +
        bottomHtml +
      '</div>';
    }).join('');

    return '<section class="p-card">' +
      '<div class="p-between">' +
        '<div>' +
          '<h2 class="p-h2">🗺️ Все возможные локации (' + (locs.length - crossedCount) + ' / ' + locs.length + ')</h2>' +
          '<p class="p-sub">Нажимай на локацию, чтобы локально вычеркнуть её из подозрений' + (showSpyGuess ? ' — или нажми «🎯 Угадать!» для мгновенной победы!' : '.') + '</p>' +
        '</div>' +
        (crossedCount > 0 ? '<button type="button" class="p-btn p-btn-ghost p-btn-sm" data-spy-act="reset_crossed">↺ Сбросить (' + crossedCount + ')</button>' : '') +
      '</div>' +
      '<div class="spy-loc-grid">' + cards + '</div>' +
    '</section>';
  }

  function renderFinished(snap, g, isHost, meId) {
    var civWin = g.winner === 'civilians';
    var title = civWin ? '🏆 ПОБЕДА МИРНЫХ!' : '🕵️ ПОБЕДА ШПИОНА!';
    var winCls = civWin ? 'spy-win-civilians' : 'spy-win-spy';
    var loc = g.location || { emoji: '📍', name: 'Неизвестно' };
    var spySet = {};
    (g.spyIds || []).forEach(function (id) { spySet[id] = true; });
    var rolesMap = g.rolesByPlayer || {};

    var guessBox = '';
    if (g.spyGuess) {
      guessBox = '<div style="margin-top:12px;display:inline-flex;align-items:center;gap:8px;padding:8px 14px;border-radius:12px;background:rgba(0,0,0,.32);border:1px solid ' + (g.spyGuess.correct ? '#34d399' : '#fb7185') + ';font-size:13px">' +
        '🎯 Шпион <b>' + esc(g.spyGuess.spyName) + '</b> назвал «<b>' + esc(g.spyGuess.guessedLocation) + '</b>» — ' + (g.spyGuess.correct ? '✅ В точку!' : '❌ Промах!') +
      '</div>';
    }

    var spyNames = g.participants.filter(function (p) { return spySet[p.playerId]; }).map(function (p) {
      return '<span class="p-badge" style="border-color:#f43f5e;background:rgba(244,63,94,.22);color:#fecdd3;font-size:13px;padding:6px 12px">🕵️ ' + esc(p.avatar) + ' ' + esc(p.name) + '</span>';
    }).join('');

    var rows = g.participants.map(function (p) {
      var isSpyP = !!spySet[p.playerId];
      var isMe = p.playerId === meId;
      var votedOut = g.votedOutId === p.playerId;
      var roleLabel = rolesMap[p.playerId] || (isSpyP ? 'Шпион' : 'Мирный');
      return '<div class="spy-reveal-row" style="border-color:' + (isSpyP ? 'rgba(244,63,94,.58)' : 'rgba(16,185,129,.28)') + ';background:' + (isSpyP ? 'rgba(244,63,94,.1)' : 'rgba(255,255,255,.04)') + '">' +
        '<div class="p-row" style="gap:9px">' +
          '<span class="pr-av" style="background:' + esc(p.color) + '">' + esc(p.avatar) + '</span>' +
          '<b style="font-size:13px">' + esc(p.name) + (isMe ? ' (ты)' : '') + '</b>' +
          (votedOut ? '<span class="p-badge" style="border-color:#facc15;color:#fef08a">⚖️ Выбран голосованием</span>' : '') +
        '</div>' +
        '<span class="p-badge" style="border-color:' + (isSpyP ? '#f43f5e' : '#34d399') + ';color:' + (isSpyP ? '#fecdd3' : '#a7f3d0') + '">' +
          (isSpyP ? '🕵️ Шпион' : ('🎭 ' + esc(roleLabel))) +
        '</span>' +
      '</div>';
    }).join('');

    var actions = isHost
      ? '<div class="p-row" style="justify-content:center;margin-top:16px">' +
          '<button type="button" class="p-btn p-btn-green p-btn-lg" data-spy-act="rematch"' + (snap.players.length >= 2 ? '' : ' disabled') + '>🔄 Новый раунд</button>' +
          '<button type="button" class="p-btn p-btn-ghost p-btn-lg" data-spy-act="to_lobby">В лобби</button>' +
        '</div>'
      : '<p class="p-sub" style="margin-top:14px">⏳ Ждём, пока хост начнёт новый раунд или вернётся в лобби...</p>';

    return '<div class="spy-stack">' +
      '<section class="p-card spy-win-banner ' + winCls + '">' +
        '<h1 class="p-h1" style="font-size:clamp(22px,3.4vw,32px)">' + title + '</h1>' +
        '<p style="margin:10px auto 0;max-width:560px;font-size:14px;color:#f1f5f9;line-height:1.5">' + esc(g.winReason || '') + '</p>' +
        guessBox +
        actions +
      '</section>' +
      '<section class="p-card">' +
        '<div class="p-grid-2">' +
          '<div style="padding:14px;border-radius:14px;background:rgba(16,185,129,.12);border:1px solid rgba(16,185,129,.42)">' +
            '<span class="p-label" style="color:#6ee7b7">📍 Истинная локация</span>' +
            '<div style="font-family:var(--display);font-size:20px;font-weight:800;margin-top:4px">' + esc(loc.emoji) + ' ' + esc(loc.name) + '</div>' +
          '</div>' +
          '<div style="padding:14px;border-radius:14px;background:rgba(244,63,94,.11);border:1px solid rgba(244,63,94,.42)">' +
            '<span class="p-label" style="color:#fda4af">🕵️ Кто был Шпионом</span>' +
            '<div class="p-row" style="margin-top:6px">' + (spyNames || '<span class="p-sub">—</span>') + '</div>' +
          '</div>' +
        '</div>' +
        '<h2 class="p-h2" style="margin:16px 0 10px">🎭 Все роли раунда</h2>' +
        '<div style="display:flex;flex-direction:column;gap:8px">' + rows + '</div>' +
      '</section>' +
    '</div>';
  }

  function paint(root, snap) {
    var g = snap.game;
    var meId = API.me().playerId;
    var isHost = snap.hostId === meId;

    if (g.phase === 'lobby') {
      root.innerHTML = renderLobby(snap, g, isHost);
      return;
    }
    if (g.phase === 'finished') {
      root.innerHTML = renderFinished(snap, g, isHost, meId);
      return;
    }

    root.innerHTML = '<div class="spy-stack">' +
      renderTopBar(g) +
      renderSecretIdentityCard(g) +
      (g.phase === 'vote' ? renderVotePanel(g, meId) : '') +
      renderLocationsGrid(g) +
    '</div>';
  }

  function bindEvents(root) {
    if (boundRoot === root) return;
    boundRoot = root;
    root.addEventListener('click', function (e) {
      var el = e.target && e.target.closest ? e.target.closest('[data-spy-act]') : null;
      if (!el || el.disabled) return;
      var actName = el.getAttribute('data-spy-act');
      if (!actName) return;

      if (actName === 'toggle_hide') {
        API.sfx.click();
        hideCard = !hideCard;
        if (hideCard) pendingGuess = null;
        if (lastRenderedSnap) paint(root, lastRenderedSnap);
        return;
      }
      if (actName === 'toggle_loc') {
        var locName = el.getAttribute('data-loc');
        if (!locName) return;
        API.sfx.click();
        crossed[locName] = !crossed[locName];
        if (crossed[locName] && pendingGuess === locName) pendingGuess = null;
        if (lastRenderedSnap) paint(root, lastRenderedSnap);
        return;
      }
      if (actName === 'reset_crossed') {
        API.sfx.click();
        crossed = {};
        if (lastRenderedSnap) paint(root, lastRenderedSnap);
        return;
      }
      if (actName === 'ask_guess') {
        var gLoc = el.getAttribute('data-loc');
        if (!gLoc) return;
        API.sfx.click();
        pendingGuess = gLoc;
        if (lastRenderedSnap) paint(root, lastRenderedSnap);
        return;
      }
      if (actName === 'cancel_guess') {
        API.sfx.click();
        pendingGuess = null;
        if (lastRenderedSnap) paint(root, lastRenderedSnap);
        return;
      }
      if (actName === 'confirm_guess') {
        var cLoc = el.getAttribute('data-loc');
        if (!cLoc) return;
        pendingGuess = null;
        API.sfx.reveal();
        API.act('spy_guess', { locationName: cLoc });
        return;
      }
      if (actName === 'set_cfg') {
        API.sfx.click();
        var key = el.getAttribute('data-key');
        var rawVal = el.getAttribute('data-val');
        var payload = {};
        payload[key] = (key === 'roundMinutes' || key === 'spyCount') ? Number(rawVal) : rawVal;
        API.act('set_config', payload);
        return;
      }
      if (actName === 'start' || actName === 'rematch' || actName === 'to_lobby' || actName === 'call_vote') {
        API.sfx.click();
        API.act(actName, {});
        return;
      }
      if (actName === 'vote_spy') {
        var targetId = el.getAttribute('data-target');
        if (targetId) {
          API.sfx.pop();
          API.act('vote_spy', { targetId: targetId });
        }
      }
    });
  }

  function render(root, snap) {
    injectStyles();
    bindEvents(root);
    if (!snap || !snap.game) return;
    var g = snap.game;

    if (g.phase === 'lobby') {
      crossed = {};
      pendingGuess = null;
      hideCard = false;
    } else if (g.round && g.round !== lastRound) {
      crossed = {};
      pendingGuess = null;
      hideCard = false;
      lastRound = g.round;
    }

    if (lastPhase !== null && lastPhase !== g.phase) {
      if (g.phase === 'playing') API.sfx.reveal();
      else if (g.phase === 'vote') API.sfx.tick();
      else if (g.phase === 'finished') API.sfx.win();
    }
    lastPhase = g.phase;

    var sig = JSON.stringify(g) + '|' + String(snap.hostId || '') + '|' + ((g.phase === 'lobby' || g.phase === 'finished') ? snap.players.length : '');
    if (sig === lastGameSig) return;
    lastGameSig = sig;
    lastRenderedSnap = snap;
    paint(root, snap);
  }

  API.registerRenderer('spy', { render: render });
})();
`;
