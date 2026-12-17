/**
 * Клиентские рендереры для игр «Мафия» (`mafia`) и «Шпион» (`spy`).
 * Чистый ES2020-совместимый JS без зависимостей, регистрируется через `window.PARTY_API`.
 */

export const MAFIA_CLIENT_SCRIPT = String.raw`(function () {
  var API = window.PARTY_API;
  if (!API) return;
  var esc = API.esc;

  var ROLE_META = {
    civilian: { role: 'civilian', label: 'Мирный житель', emoji: '🧑', team: 'civilians', color: '#e8dcc2', description: 'Вычисляй мафию днём и голосуй на городском суде.' },
    mafia:    { role: 'mafia',    label: 'Мафия',         emoji: '🕶️', team: 'mafia',     color: '#f43f5e', description: 'Ночью выбирай жертву с командой, днём притворяйся мирным.' },
    don:      { role: 'don',      label: 'Дон мафии',     emoji: '🎩', team: 'mafia',     color: '#e2b857', description: 'Глава мафии: выбирает жертву и каждую ночь ищет Шерифа.' },
    sheriff:  { role: 'sheriff',  label: 'Шериф',         emoji: '⭐', team: 'civilians', color: '#e2b857', description: 'Каждую ночь проверяет игрока на принадлежность к мафии.' },
    doctor:   { role: 'doctor',   label: 'Доктор',        emoji: '🩺', team: 'civilians', color: '#4ade80', description: 'Ночью спасает выбранного игрока (себя нельзя лечить 2 ночи подряд).' },
    lover:    { role: 'lover',    label: 'Красотка',      emoji: '💃', team: 'civilians', color: '#f472b6', description: 'Ночью отвлекает выбранного игрока, отменяя его ночное действие.' },
    maniac:   { role: 'maniac',   label: 'Маньяк',        emoji: '🔪', team: 'maniac',    color: '#d97706', description: 'Одиночка: каждую ночь убивает выбранную цель. Побеждает, оставшись 1 на 1.' },
  };
  var ROLE_ORDER = ['don', 'mafia', 'sheriff', 'doctor', 'lover', 'maniac', 'civilian'];

  function injectStyles() {
    API.injectStyle('mfUiCss', [
      '.mf-stack{display:flex;flex-direction:column;gap:14px}',
      '.mf-lobby-hero{display:flex;flex-direction:column;align-items:center;text-align:center;gap:10px;padding-bottom:14px;border-bottom:1px solid rgba(226,184,87,0.28)}',
      '.mf-deco-crest{width:100%;max-width:340px;height:46px;display:block}',
      '.mf-lobby-sub{margin:0;max-width:520px;font-size:13px;line-height:1.5;color:#d6bdc2}',
      '.mf-deck-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(145px,1fr));gap:10px;margin-top:8px}',
      '.mf-deck-card{position:relative;display:flex;flex-direction:column;align-items:center;justify-content:space-between;gap:8px;min-height:132px;padding:12px 10px;border-radius:10px;cursor:pointer;text-align:center;color:#f5ecd8;transition:transform 0.22s cubic-bezier(0.22,1,0.36,1),border-color 0.2s,box-shadow 0.2s,background 0.2s;border:1.5px solid rgba(226,184,87,0.3)}',
      '.mf-deck-card.on{background:linear-gradient(160deg,#3b0a18 0%,#24060f 65%,#14040a 100%);border-color:#e2b857;box-shadow:inset 0 0 0 3px rgba(226,184,87,0.16),0 10px 22px rgba(0,0,0,0.45)}',
      '.mf-deck-card.off{background:repeating-linear-gradient(45deg,#11080f 0 8px,#180b14 8px 16px);border-style:dashed;border-color:rgba(226,184,87,0.28);opacity:0.72}',
      '.mf-deck-card:hover:not(:disabled){transform:translateY(-4px) rotate(-0.6deg);border-color:#f6dca0;box-shadow:0 12px 26px rgba(0,0,0,0.55),0 0 18px rgba(226,184,87,0.2)}',
      '.mf-deck-card:disabled{cursor:default}',
      '.mf-deck-pip{position:absolute;top:6px;left:8px;font-family:var(--mono);font-size:9px;font-weight:800;letter-spacing:0.1em;color:#e2b857;opacity:0.85}',
      '.mf-deck-em{width:46px;height:46px;border-radius:50%;display:grid;place-items:center;font-size:24px;margin-top:6px;background:rgba(13,9,17,0.72);border:1.5px solid rgba(226,184,87,0.55)}',
      '.mf-deck-card.off .mf-deck-em{filter:grayscale(0.7);opacity:0.65}',
      '.mf-deck-name{font-family:var(--display);font-size:14px;font-weight:700;color:#f6dca0}',
      '.mf-deck-card.off .mf-deck-name{color:#c7a6ae}',
      '.mf-deck-state{font-family:var(--mono);font-size:9.5px;font-weight:800;letter-spacing:0.1em;padding:2px 8px;border-radius:999px;border:1px solid transparent;text-transform:uppercase}',
      '.mf-deck-card.on .mf-deck-state{background:rgba(226,184,87,0.18);border-color:#e2b857;color:#f6dca0}',
      '.mf-deck-card.off .mf-deck-state{background:rgba(13,9,17,0.6);border-color:rgba(245,236,216,0.2);color:#9f858c}',
      '.mf-comp-strip{margin-top:14px;padding:11px 13px;border-radius:8px;background:rgba(13,9,17,0.72);border:1px solid rgba(226,184,87,0.28)}',
      '.mf-lobby-cta{display:flex;flex-direction:column;align-items:center;gap:9px;margin-top:16px;padding-top:14px;border-top:1px solid rgba(226,184,87,0.24)}',
      '.mf-start-btn{min-width:min(310px,100%);letter-spacing:0.06em}',
      '.mf-rules-wrap{margin-top:14px}',
      '.mf-rules-wrap .p-rules-drawer{background:rgba(13,9,17,0.76);border-color:rgba(226,184,87,0.38);border-radius:8px}',
      '.mf-rules-wrap .p-rules-drawer > summary{color:#d6bdc2}',
      '.mf-rules-wrap .p-rules-drawer > summary::after{color:#e2b857}',
      /* 3D Flip-to-Peek Secret Role Card */
      '.mf-flip-scene{perspective:1200px;width:100%}',
      '.mf-flip-inner{display:grid;transform-style:preserve-3d;transition:transform 0.56s cubic-bezier(0.22,1,0.36,1)}',
      '.mf-flip-inner.is-hidden{transform:rotateY(180deg)}',
      '.mf-flip-inner.is-hidden .mf-flip-front{pointer-events:none}',
      '.mf-flip-inner:not(.is-hidden) .mf-flip-back{pointer-events:none}',
      '.mf-flip-face{grid-area:1/1;backface-visibility:hidden;-webkit-backface-visibility:hidden;border-radius:10px;padding:clamp(15px,2.2vw,22px);border:2px solid #e2b857;outline:1px solid rgba(226,184,87,0.34);outline-offset:-7px;box-shadow:0 16px 38px rgba(0,0,0,0.6)}',
      '.mf-flip-front{position:relative;cursor:pointer}',
      '.mf-flip-front.mf-team-mafia{background:radial-gradient(85% 90% at 15% 0%,rgba(190,18,60,0.44),#24060f 55%,#0d0911 100%);border-color:#e11d48}',
      '.mf-flip-front.mf-team-civilians{background:radial-gradient(85% 90% at 15% 0%,rgba(226,184,87,0.22),#220710 55%,#0d0911 100%);border-color:#e2b857}',
      '.mf-flip-front.mf-team-maniac{background:radial-gradient(85% 90% at 15% 0%,rgba(217,119,6,0.32),#22080c 55%,#0d0911 100%);border-color:#d97706}',
      '.mf-flip-back{transform:rotateY(180deg);cursor:pointer;display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center;gap:10px;min-height:158px;background:repeating-linear-gradient(45deg,rgba(226,184,87,0.06) 0 10px,transparent 10px 20px),repeating-linear-gradient(-45deg,rgba(226,184,87,0.06) 0 10px,transparent 10px 20px),radial-gradient(circle at 50% 50%,#380917 0%,#1a040b 75%,#0d0911 100%);border-color:#e2b857}',
      '.mf-back-seal{display:inline-flex;flex-direction:column;align-items:center;gap:4px;padding:12px 22px;border-radius:8px;border:1.5px solid #e2b857;background:rgba(13,9,17,0.78);box-shadow:0 8px 24px rgba(0,0,0,0.5)}',
      '.mf-back-mono{font-family:var(--display);font-size:20px;font-weight:800;letter-spacing:0.14em;color:#f6dca0}',
      '.mf-back-hint{font-family:var(--mono);font-size:10.5px;letter-spacing:0.12em;text-transform:uppercase;color:#d6bdc2}',
      '.mf-role-em{width:56px;height:56px;border-radius:12px;display:grid;place-items:center;font-size:30px;flex-shrink:0;background:rgba(13,9,17,0.68);border:1.5px solid rgba(226,184,87,0.65);box-shadow:0 6px 16px rgba(0,0,0,0.4)}',
      '.mf-secret-box{margin-top:12px;padding:11px 13px;border-radius:8px;background:rgba(159,18,57,0.22);border:1px solid rgba(225,29,72,0.48)}',
      '.mf-notebook{margin-top:12px;padding:11px 13px;border-radius:8px;background:rgba(226,184,87,0.1);border:1px solid rgba(226,184,87,0.42)}',
      '.mf-feedback{margin-top:12px;padding:10px 13px;border-radius:8px;background:rgba(226,184,87,0.16);border:1px solid #e2b857;color:#f6dca0;font-size:13px;font-weight:700}',
      /* Privacy curtain synced cleanly with 3D flip */
      '.mf-stack.mf-privacy-active .mf-night-live{display:none}',
      '.mf-stack:not(.mf-privacy-active) .mf-night-curtain{display:none}',
      '.mf-night-curtain{margin-top:14px;padding:14px;border-radius:8px;background:rgba(13,9,17,0.82);border:1.5px dashed rgba(226,184,87,0.52);color:#f5ecd8}',
      /* Phase Panels — Pure Chicago Noir */
      '.mf-phase-night{border-color:rgba(226,184,87,0.52);background:radial-gradient(80% 70% at 88% 0%,rgba(226,184,87,0.12),transparent 58%),linear-gradient(155deg,#180710 0%,#0d0911 100%);box-shadow:0 16px 40px rgba(0,0,0,0.62)}',
      '.mf-phase-day{border-color:rgba(226,184,87,0.55);background:linear-gradient(145deg,#331510 0%,#1c080e 65%,#0d0911 100%)}',
      '.mf-phase-vote{border-color:rgba(225,29,72,0.62);background:linear-gradient(145deg,#3b0a18 0%,#1f060d 62%,#0d0911 100%)}',
      '.mf-don-box{margin-top:14px;padding:13px;border-radius:8px;background:rgba(36,6,15,0.88);border:1.5px solid #e2b857}',
      /* Vintage Morning Newspaper — THE CHICAGO CHRONICLE */
      '.mf-chronicle{position:relative;border-radius:4px;padding:clamp(18px,2.8vw,28px);background:linear-gradient(180deg,#f7f0e0 0%,#f3ead6 55%,#e9dcbd 100%);color:#18120c;border:2px solid #18120c;box-shadow:inset 0 0 0 4px #f3ead6,inset 0 0 0 5.5px #18120c,0 18px 42px rgba(0,0,0,0.62);font-family:Georgia,"Playfair Display",serif}',
      '.mf-chron-meta{display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap;padding-bottom:8px;border-bottom:1.5px solid #18120c;font-family:var(--mono);font-size:10.5px;font-weight:800;letter-spacing:0.12em;text-transform:uppercase;color:#3b2d1f}',
      '.mf-chron-meta .p-timer{background:#18120c;border-color:#18120c;color:#f3ead6}',
      '.mf-chron-meta .p-timer.warn{background:#92400e;border-color:#78350f;color:#fef3c7}',
      '.mf-chron-meta .p-timer.danger{background:#991b1b;border-color:#7f1d1d;color:#fee2e2}',
      '.mf-chron-masthead{text-align:center;margin:10px 0 6px;font-family:"Playfair Display",Georgia,serif;font-size:clamp(22px,4vw,36px);font-weight:800;letter-spacing:0.08em;color:#18120c;line-height:1.05;text-transform:uppercase}',
      '.mf-chron-rules{height:5px;border-top:2.5px solid #18120c;border-bottom:1px solid #18120c;margin:8px 0 14px}',
      '.mf-chron-headline{margin:0;font-family:"Playfair Display",Georgia,serif;font-size:clamp(19px,2.8vw,27px);font-weight:800;line-height:1.2;color:#18120c}',
      '.mf-chron-lead{margin:10px 0 0;font-size:15px;line-height:1.58;font-weight:600;color:#2b2117}',
      '.mf-chron-victims{display:flex;flex-wrap:wrap;gap:10px;margin-top:14px}',
      '.mf-victim-clip{position:relative;display:inline-flex;align-items:center;gap:10px;padding:9px 14px;border-radius:3px;background:rgba(24,18,12,0.06);border:1.5px solid #18120c;color:#18120c;font-family:var(--body);font-size:13px;font-weight:700}',
      '.mf-vybyl-stamp{display:inline-block;padding:2px 8px;border:2.5px solid #991b1b;border-radius:3px;color:#991b1b;font-family:var(--mono);font-size:10px;font-weight:800;letter-spacing:0.16em;transform:rotate(-7deg);background:rgba(153,27,27,0.08)}',
      '.mf-chron-note{margin-top:12px;padding:9px 12px;border-radius:3px;border:1.5px dashed #3b2d1f;background:rgba(24,18,12,0.05);font-family:var(--body);font-size:13px;font-weight:700;color:#18120c}',
      '.mf-chron-foot{display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap;margin-top:16px;padding-top:12px;border-top:1.5px solid #18120c;font-family:var(--body);font-size:12px;color:#4a3b2c}',
      /* Interactive Target / Vote / Roster Elements */
      '.mf-prog-track{height:7px;border-radius:999px;background:rgba(245,236,216,0.1);overflow:hidden;margin-top:8px}',
      '.mf-prog-fill{height:100%;border-radius:999px;background:linear-gradient(90deg,#e2b857,#be123c);transition:width 0.25s ease}',
      '.mf-target-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(185px,1fr));gap:9px;margin-top:12px}',
      '.mf-target-btn{display:flex;align-items:center;gap:9px;width:100%;text-align:left;padding:10px 11px;border-radius:8px;border:1.5px solid rgba(226,184,87,0.24);background:rgba(36,6,15,0.62);color:#f5ecd8;cursor:pointer;transition:transform 0.12s,border-color 0.15s,background 0.15s}',
      '.mf-target-btn:hover:not(:disabled){transform:translateY(-2px);border-color:#e2b857;background:rgba(66,12,28,0.82)}',
      '.mf-target-btn.picked{border-color:#4ade80;background:rgba(20,83,45,0.45);box-shadow:0 0 0 2px rgba(74,222,128,0.28)}',
      '.mf-target-btn.picked-don{border-color:#e2b857;background:rgba(226,184,87,0.22);box-shadow:0 0 0 2px rgba(226,184,87,0.36)}',
      '.mf-target-btn:disabled{opacity:0.46;cursor:not-allowed}',
      '.mf-vote-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(220px,1fr));gap:9px;margin-top:12px}',
      '.mf-vote-btn{position:relative;overflow:hidden;display:flex;flex-direction:column;gap:6px;width:100%;text-align:left;padding:11px 12px;border-radius:8px;border:1.5px solid rgba(226,184,87,0.28);background:rgba(13,9,17,0.72);color:#f5ecd8;cursor:pointer;transition:transform 0.12s,border-color 0.15s}',
      '.mf-vote-btn:hover:not(:disabled){transform:translateY(-2px);border-color:#e11d48}',
      '.mf-vote-btn.picked{border-color:#e2b857;box-shadow:0 0 0 2px rgba(226,184,87,0.34)}',
      '.mf-vote-btn:disabled{opacity:0.58;cursor:default}',
      '.mf-vote-bar{position:absolute;inset:0 auto 0 0;background:linear-gradient(90deg,rgba(190,18,60,0.42),rgba(190,18,60,0.1));pointer-events:none;transition:width 0.25s ease}',
      '.mf-vote-bar.skip{background:linear-gradient(90deg,rgba(226,184,87,0.25),rgba(226,184,87,0.06))}',
      '.mf-vote-inner{position:relative;z-index:1;display:flex;align-items:center;justify-content:space-between;gap:8px;width:100%}',
      '.mf-roster-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(175px,1fr));gap:8px;margin-top:10px}',
      '.mf-roster-card{padding:9px 10px;border-radius:8px;border:1px solid rgba(226,184,87,0.22);background:rgba(13,9,17,0.62);display:flex;align-items:center;gap:8px;color:#f5ecd8}',
      '.mf-roster-card.me{border-color:#e2b857;background:rgba(226,184,87,0.12)}',
      '.mf-roster-card.dead{opacity:0.58;background:rgba(13,9,17,0.82);border-color:rgba(190,18,60,0.34)}',
      '.mf-win-banner{text-align:center;padding:24px 18px;border-width:2px}',
      '.mf-win-civilians{border-color:#e2b857;background:radial-gradient(80% 90% at 50% 0%,rgba(22,101,52,0.52),#1a070f 70%,#0d0911 100%)}',
      '.mf-win-mafia{border-color:#e11d48;background:radial-gradient(80% 90% at 50% 0%,rgba(159,18,57,0.62),#24060f 65%,#0d0911 100%)}',
      '.mf-win-maniac{border-color:#d97706;background:radial-gradient(80% 90% at 50% 0%,rgba(180,83,9,0.56),#24090a 65%,#0d0911 100%)}',
      '.mf-reveal-row{display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap;padding:9px 12px;border-radius:8px;background:rgba(13,9,17,0.68);border:1px solid rgba(226,184,87,0.22)}',
      '.mf-hist-list{display:flex;flex-direction:column;gap:6px;max-height:190px;overflow-y:auto;margin-top:8px}',
      '.mf-hist-item{font-size:12px;padding:7px 10px;border-radius:6px;background:rgba(13,9,17,0.66);border-left:3px solid #e2b857;color:#f5ecd8}'
    ].join(''));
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
    if (team === 'mafia') return '🔫 Синдикат';
    if (team === 'maniac') return '🔪 Одиночка';
    return '🛡️ Город';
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
  var hideRole = false;
  var rulesDrawerOpen = false;
  var boundRoot = null;

  var DECO_CREST_SVG =
    '<svg class="mf-deco-crest" viewBox="0 0 340 46" fill="none" aria-hidden="true">' +
      '<line x1="8" y1="23" x2="122" y2="23" stroke="#e2b857" stroke-width="1.2" stroke-opacity="0.7"/>' +
      '<line x1="218" y1="23" x2="332" y2="23" stroke="#e2b857" stroke-width="1.2" stroke-opacity="0.7"/>' +
      '<line x1="38" y1="15" x2="112" y2="15" stroke="#e2b857" stroke-width="0.9" stroke-opacity="0.4"/>' +
      '<line x1="228" y1="15" x2="302" y2="15" stroke="#e2b857" stroke-width="0.9" stroke-opacity="0.4"/>' +
      '<line x1="38" y1="31" x2="112" y2="31" stroke="#e2b857" stroke-width="0.9" stroke-opacity="0.4"/>' +
      '<line x1="228" y1="31" x2="302" y2="31" stroke="#e2b857" stroke-width="0.9" stroke-opacity="0.4"/>' +
      '<polygon points="170,4 196,23 170,42 144,23" fill="#24060f" stroke="#e2b857" stroke-width="1.8"/>' +
      '<polygon points="170,11 186,23 170,35 154,23" fill="#e2b857" fill-opacity="0.2" stroke="#f6dca0" stroke-width="1"/>' +
      '<circle cx="170" cy="23" r="3.5" fill="#e2b857"/>' +
    '</svg>';

  function renderLobby(snap, g, isHost) {
    var cfg = g.config;
    var pCount = snap.players.length;
    var preview = previewRoleDeck(pCount, cfg);
    var dis = isHost ? '' : ' disabled';

    var roleToggles = [
      { key: 'enableSheriff', role: 'sheriff', minP: 3, pip: 'A★', on: !!cfg.enableSheriff },
      { key: 'enableDoctor',  role: 'doctor',  minP: 3, pip: 'K✚', on: !!cfg.enableDoctor },
      { key: 'enableLover',   role: 'lover',   minP: 4, pip: 'Q♥', on: !!cfg.enableLover },
      { key: 'enableManiac',  role: 'maniac',  minP: 5, pip: 'J♠', on: !!cfg.enableManiac },
    ];

    var togglesHtml = roleToggles.map(function (t) {
      var meta = ROLE_META[t.role];
      var sub = 'от ' + t.minP + ' игр.';
      return '<button type="button" class="mf-deck-card ' + (t.on ? 'on' : 'off') + '" data-mf-act="toggle_cfg" data-key="' + t.key + '" data-val="' + (t.on ? '0' : '1') + '"' + dis + '>' +
        '<span class="mf-deck-pip">' + t.pip + '</span>' +
        '<span class="mf-deck-em">' + meta.emoji + '</span>' +
        '<span><span class="mf-deck-name" style="display:block">' + esc(meta.label) + '</span><small style="font-size:10px;color:#c7a6ae">' + sub + '</small></span>' +
        '<span class="mf-deck-state">' + (t.on ? '✓ В КОЛОДЕ' : 'ВНЕ КОЛОДЫ') + '</span>' +
      '</button>';
    }).join('');

    var previewChips = ROLE_ORDER.filter(function (r) { return (preview[r] || 0) > 0; }).map(function (r) {
      var m = ROLE_META[r];
      return '<span class="p-badge" style="border-color:' + m.color + '88;background:rgba(36,6,15,0.78);color:#f5ecd8">' +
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
      ? '<button type="button" class="p-btn p-btn-primary p-btn-lg mf-start-btn" data-mf-act="start"' + (canStart ? '' : ' disabled') + '>🎭 РАЗДАТЬ КАРТЫ</button>' +
        (!canStart ? '<span style="font-size:12px;color:#fda4af">Сейчас в клубе: ' + pCount + ' / 3 — пригласи друзей по ссылке выше</span>' : '<span style="font-size:12px;color:#d6bdc2">Игроков за столом: <b style="color:#f6dca0">' + pCount + '</b> · колода готова</span>')
      : '<div class="p-badge" style="padding:9px 14px;font-size:12px;border-color:#e2b857;color:#f6dca0">⏳ Ждём, пока распорядитель раздаст карты (' + pCount + ' в комнате)</div>';

    return '<div class="mf-stack">' +
      API.inviteBarHtml() +
      '<section class="p-card p-card-glow">' +
        '<div class="mf-lobby-hero">' +
          DECO_CREST_SVG +
          '<h1 class="p-h1">МАФИЯ · ЧИКАГО 1932</h1>' +
          '<p class="mf-lobby-sub">Авто-ведущий раздаст бархатные карты, проведёт ночь, утренний выпуск «The Chicago Chronicle» и городской суд.</p>' +
        '</div>' +
        '<div style="margin-top:14px">' +
          '<span class="p-label">🃏 Колода особых ролей ' + (isHost ? '(нажми на карту, чтобы добавить или убрать)' : '(настраивает хост)') + '</span>' +
          '<div class="mf-deck-grid">' + togglesHtml + '</div>' +
        '</div>' +
        '<div class="mf-comp-strip">' +
          '<span class="p-label">🎲 Состав колоды (' + (pCount >= 3 ? ('на ' + pCount + ' игроков') : ('пример на 3 игрока, сейчас ' + pCount)) + ')</span>' +
          '<div class="p-row" style="gap:7px">' + previewChips + '</div>' +
        '</div>' +
        '<div class="mf-lobby-cta">' + startArea + '</div>' +
        '<div class="mf-rules-wrap">' +
          '<details class="p-rules-drawer" id="mfRulesDrawer"' + (rulesDrawerOpen ? ' open' : '') + '>' +
            '<summary><span>⏳ Регламент города · Ночь ' + cfg.nightSeconds + 'с · День ' + cfg.daySeconds + 'с · Суд ' + cfg.voteSeconds + 'с</span></summary>' +
            '<div class="p-rules-drawer-body">' +
              '<div class="p-grid-3">' +
                '<div><span class="p-label">🌙 Ночь</span><div class="p-seg">' + segBtns('nightSeconds', [30, 45], cfg.nightSeconds, 'с') + '</div></div>' +
                '<div><span class="p-label">☀️ День</span><div class="p-seg">' + segBtns('daySeconds', [60, 90, 120], cfg.daySeconds, 'с') + '</div></div>' +
                '<div><span class="p-label">⚖️ Суд</span><div class="p-seg">' + segBtns('voteSeconds', [30, 45], cfg.voteSeconds, 'с') + '</div></div>' +
              '</div>' +
            '</div>' +
          '</details>' +
        '</div>' +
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
    var roleStyle = ROLE_META[meta.role] || { color: '#e2b857' };

    var statusBadge = g.amAlive
      ? '<span class="p-badge" style="border-color:rgba(74,222,128,0.55);color:#86efac">● В игре</span>'
      : '<span class="p-badge" style="border-color:rgba(225,29,72,0.65);color:#fda4af">☠️ Выбыл</span>';

    var teamBadge = '<span class="p-badge" style="border-color:' + roleStyle.color + '88;color:' + roleStyle.color + '">' + teamLabel(meta.team) + '</span>';

    var teammatesHtml = '';
    if (g.mafiaTeammates && g.mafiaTeammates.length > 0) {
      var rows = g.mafiaTeammates.map(function (tm) {
        var isSelf = tm.playerId === meId;
        var tmRoleLabel = tm.role === 'don' ? '🎩 Дон' : '🕶️ Мафия';
        var targetTag = '';
        if (g.phase === 'night' && tm.alive) {
          targetTag = tm.nightVoteTargetId
            ? '<span class="p-badge" style="border-color:#e11d48;color:#fecdd3">🎯 ' + esc(findPartName(g.participants, tm.nightVoteTargetId)) + '</span>'
            : '<span style="font-size:11px;color:#fda4af;opacity:0.8">выбирает...</span>';
        } else if (!tm.alive) {
          targetTag = '<span style="font-size:11px;color:#c7a6ae">☠️ выбыл</span>';
        }
        return '<div class="p-between" style="padding:5px 0;border-bottom:1px solid rgba(226,184,87,0.16)">' +
          '<span style="font-size:13px;font-weight:700;color:#f5ecd8">' + esc(tm.avatar) + ' ' + esc(tm.name) + (isSelf ? ' (ты)' : '') + ' <small style="color:#fda4af">' + tmRoleLabel + '</small></span>' +
          targetTag +
        '</div>';
      }).join('');
      teammatesHtml = '<div class="mf-secret-box">' +
        '<span class="p-label" style="color:#fda4af;margin-bottom:4px">🔫 Семья Синдиката' + (g.mafiaTeammates.length === 1 ? ' (ты действуешь в одиночку)' : '') + '</span>' +
        rows +
      '</div>';
    }

    var invHtml = '';
    if (g.myInvestigations && g.myInvestigations.length > 0) {
      var invRows = g.myInvestigations.map(function (inv) {
        var badge = '';
        if (inv.result === 'mafia') badge = '<span class="p-badge" style="border-color:#e11d48;color:#fda4af">🔫 МАФИЯ!</span>';
        else if (inv.result === 'peaceful') badge = '<span class="p-badge" style="border-color:#4ade80;color:#86efac">✅ Не мафия</span>';
        else if (inv.result === 'sheriff') badge = '<span class="p-badge" style="border-color:#e2b857;color:#f6dca0">⭐ ЭТО ШЕРИФ!</span>';
        else badge = '<span class="p-badge" style="color:#c7a6ae">➖ Не Шериф</span>';
        return '<div class="p-between" style="padding:4px 0;font-size:12px;color:#f5ecd8">' +
          '<span><b>Ночь ' + inv.round + ':</b> ' + esc(inv.targetName) + '</span>' + badge +
        '</div>';
      }).join('');
      invHtml = '<div class="mf-notebook">' +
        '<span class="p-label" style="color:#f6dca0;margin-bottom:4px">📓 Блокнот проверок</span>' +
        invRows +
      '</div>';
    }

    var fbHtml = g.myNightFeedback
      ? '<div class="mf-feedback">📩 ' + esc(g.myNightFeedback) + '</div>'
      : '';

    return '<div class="mf-flip-scene">' +
      '<div class="mf-flip-inner' + (hideRole ? ' is-hidden' : '') + '" id="mfRoleFlip">' +
        '<section class="mf-flip-face mf-flip-front mf-team-' + esc(meta.team) + '" data-mf-act="toggle_hide" title="Нажми на карту, чтобы скрыть или открыть роль">' +
          '<div class="p-between" style="align-items:flex-start">' +
            '<div class="p-row" style="align-items:flex-start">' +
              '<div class="mf-role-em" style="border-color:' + roleStyle.color + '">' + esc(meta.emoji) + '</div>' +
              '<div>' +
                '<div class="p-row" style="gap:6px;margin-bottom:4px">' +
                  '<span class="p-label" style="margin:0">Твоя тайная карта</span>' +
                  teamBadge + statusBadge +
                '</div>' +
                '<h2 class="p-h1" style="font-size:21px;color:' + roleStyle.color + '">' + esc(meta.label) + '</h2>' +
                '<p class="p-sub" style="margin-top:4px;color:#e5d3d7">' + esc(meta.description) + '</p>' +
              '</div>' +
            '</div>' +
            '<button type="button" class="p-btn p-btn-ghost p-btn-sm" data-mf-act="toggle_hide">🃏 Скрыть карту</button>' +
          '</div>' +
          teammatesHtml +
          invHtml +
          fbHtml +
        '</section>' +
        '<section class="mf-flip-face mf-flip-back" data-mf-act="toggle_hide" title="Нажми, чтобы перевернуть и посмотреть роль">' +
          '<div class="mf-back-seal">' +
            '<span class="mf-back-mono">◆ MAFIA · 1932 ◆</span>' +
            '<span class="mf-back-hint">🔒 Карта скрыта рубашкой вверх · нажми, чтобы подсмотреть</span>' +
          '</div>' +
          '<button type="button" class="p-btn p-btn-primary p-btn-sm" data-mf-act="toggle_hide">👁️ Перевернуть карту</button>' +
        '</section>' +
      '</div>' +
    '</div>';
  }

  function renderNightPanel(g, meId) {
    var prog = g.nightProgress || { acted: 0, total: 0 };
    var pct = prog.total > 0 ? Math.min(100, Math.round((prog.acted / prog.total) * 100)) : 0;

    var prevVoteHtml = '';
    if (g.lastVoteResult && g.round > 1) {
      prevVoteHtml = '<div style="margin-top:10px;padding:8px 11px;border-radius:8px;background:rgba(226,184,87,0.08);border-left:3px solid #e2b857;font-size:12px;color:#f5ecd8">' +
        '⚖️ <b>Итог прошлого дня:</b> ' + esc(g.lastVoteResult.summary) +
      '</div>';
    }

    var actionBlock = '';
    if (g.canActTonight && g.myRole) {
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
            '<small style="font-size:11px;color:' + (picked ? '#86efac' : (blockedSelfHeal ? '#fca5a5' : '#c7a6ae')) + '">' + esc(subLabel) + '</small>' +
          '</span>' +
        '</button>';
      }).join('');

      var pickedHint = g.myNightTarget
        ? '<span class="p-badge" style="border-color:#4ade80;color:#86efac">✓ Цель: ' + esc(findPartName(g.participants, g.myNightTarget)) + '</span>'
        : '<span class="p-badge" style="border-color:#e2b857;color:#f6dca0">Выбери цель</span>';

      var liveBlock = '<div class="mf-night-live" style="margin-top:14px">' +
        '<div class="p-between"><h3 class="p-h2">' + copy.title + '</h3>' + pickedHint + '</div>' +
        (g.myRole === 'doctor' && !g.doctorCanHealSelf ? '<p class="p-sub" style="color:#fda4af">Ты лечил себя прошлой ночью — этой ночью выбери другого жителя.</p>' : '') +
        '<div class="mf-target-grid">' + cardsHtml + '</div>';

      if (g.canDonCheck) {
        var donTargets = g.participants.filter(function (p) { return p.alive && !mafiaIds[p.playerId]; });
        var donCards = donTargets.map(function (p) {
          var picked = g.myDonCheckTarget === p.playerId;
          return '<button type="button" class="mf-target-btn' + (picked ? ' picked-don' : '') + '" data-mf-act="don_check" data-target="' + esc(p.playerId) + '">' +
            '<span class="pr-av" style="background:' + esc(p.color) + '">' + esc(p.avatar) + '</span>' +
            '<span style="min-width:0;flex:1">' +
              '<b style="display:block;font-size:13px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">' + esc(p.name) + '</b>' +
              '<small style="font-size:11px;color:' + (picked ? '#f6dca0' : '#d6b267') + '">' + (picked ? '✓ Проверяется' : '🎩 Проверить на Шерифа') + '</small>' +
            '</span>' +
          '</button>';
        }).join('');

        var donHint = g.myDonCheckTarget
          ? '<span class="p-badge" style="border-color:#e2b857;color:#f6dca0">✓ Проверка: ' + esc(findPartName(g.participants, g.myDonCheckTarget)) + '</span>'
          : '<span class="p-badge" style="border-color:#e2b857;color:#f6dca0">Нужно выбрать</span>';

        liveBlock += '<div class="mf-don-box">' +
          '<div class="p-between"><h3 class="p-h2" style="color:#f6dca0">🎩 Проверка Дона на Шерифа</h3>' + donHint + '</div>' +
          '<p class="p-sub" style="color:#d6bdc2">Узнай, является ли выбранный игрок Шерифом. Ночь завершится после обоих твоих выборов.</p>' +
          '<div class="mf-target-grid">' + donCards + '</div>' +
        '</div>';
      }
      liveBlock += '</div>';

      var curtainBlock = '<div class="mf-night-curtain p-between">' +
        '<span style="font-size:13px;color:#f6dca0">🔒 Карта перевёрнута — открой её, чтобы безопасно сделать ночной ход.</span>' +
        '<button type="button" class="p-btn p-btn-primary p-btn-sm" data-mf-act="toggle_hide">👁️ Показать карту</button>' +
      '</div>';

      actionBlock = curtainBlock + liveBlock;
    } else {
      var waitMsg = g.isParticipant && g.amAlive
        ? '🌃 Город погрузился в тишину... Спокойно жди рассвета, пока ночные роли делают свой ход.'
        : '👻 Ты наблюдаешь за ночным Чикаго со стороны. Ждём рассвета...';
      actionBlock = '<div style="margin-top:14px;padding:16px;border-radius:8px;background:rgba(13,9,17,0.68);border:1px solid rgba(226,184,87,0.2);text-align:center;color:#d6bdc2;font-size:13px">' + waitMsg + '</div>';
    }

    return '<section class="p-card mf-phase-night">' +
      '<div class="p-between">' +
        '<div>' +
          '<h1 class="p-h1">🌙 НОЧЬ ' + g.round + ' · Город засыпает...</h1>' +
          '<p class="p-sub">Синдикат, Шериф, Доктор и другие ночные роли делают свои тайные ходы.</p>' +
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
    var rep = g.morningReport || { headline: 'Утренняя сводка · День ' + g.round, summary: 'Город просыпается...', killedIds: [], savedByDoctor: false };
    var killedCards = (rep.killedIds || []).map(function (kid) {
      var p = g.participants.find(function (x) { return x.playerId === kid; });
      if (!p) return '';
      var rm = p.revealedRoleMeta || ROLE_META[p.revealedRole] || null;
      return '<div class="mf-victim-clip">' +
        '<span class="pr-av" style="background:' + esc(p.color) + ';filter:grayscale(0.65)">' + esc(p.avatar) + '</span>' +
        '<span><b>' + esc(p.name) + '</b>' + (rm ? (' · ' + rm.emoji + ' ' + esc(rm.label)) : '') + '</span>' +
        '<span class="mf-vybyl-stamp">ВЫБЫЛ</span>' +
      '</div>';
    }).join('');

    var statusBlock = '';
    if (killedCards) {
      statusBlock += '<div class="mf-chron-victims">' + killedCards + '</div>';
    }
    if (rep.savedByDoctor) {
      statusBlock += '<div class="mf-chron-note">🩺 ЭКСТРЕННО: Городской доктор этой ночью спас жизнь одному из граждан!</div>';
    } else if (!killedCards) {
      statusBlock += '<div class="mf-chron-note">☀️ СПОКОЙНАЯ НОЧЬ В ЧИКАГО — ни одного выстрела до рассвета.</div>';
    }

    return '<article class="mf-newspaper mf-chronicle">' +
      '<div class="mf-chron-meta">' +
        '<span>VOL. XXXII · ДЕНЬ ' + g.round + ' · ЭКСТРЕННЫЙ ВЫПУСК</span>' +
        timerBadgeHtml(g.phaseEndsAtMs) +
      '</div>' +
      '<div class="mf-chron-masthead">THE CHICAGO CHRONICLE</div>' +
      '<div class="mf-chron-rules" aria-hidden="true"></div>' +
      '<h1 class="mf-chron-headline">' + esc(rep.headline) + '</h1>' +
      '<p class="mf-chron-lead">' + esc(rep.summary) + '</p>' +
      statusBlock +
      '<div class="mf-chron-foot">' +
        '<span>Обсуждение начнётся автоматически по истечении таймера.</span>' +
        (isHost ? '<button type="button" class="p-btn p-btn-gold" data-mf-act="next_phase">К обсуждению →</button>' : '') +
      '</div>' +
    '</article>';
  }

  function renderDayPanel(g, isHost) {
    var aliveCount = g.participants.filter(function (p) { return p.alive; }).length;
    var recapHtml = g.morningReport
      ? '<div style="margin-top:10px;padding:10px 12px;border-radius:8px;background:rgba(243,234,214,0.1);border-left:3px solid #e2b857;font-size:13px;color:#f5ecd8">🗞️ ' + esc(g.morningReport.summary) + '</div>'
      : '';

    return '<section class="p-card mf-phase-day">' +
      '<div class="p-between">' +
        '<div>' +
          '<h1 class="p-h1">☀️ ДЕНЬ ' + g.round + ' · Обсуждение</h1>' +
          '<p class="p-sub">Обсуждайте алиби, ловите противоречия и вычисляйте членов Синдиката перед судом.</p>' +
        '</div>' +
        '<div class="p-row">' +
          '<span class="p-badge" style="border-color:rgba(74,222,128,0.5);color:#86efac">● В живых: ' + aliveCount + '</span>' +
          timerBadgeHtml(g.phaseEndsAtMs) +
        '</div>' +
      '</div>' +
      recapHtml +
      '<div class="p-between" style="margin-top:14px">' +
        '<span style="font-size:12px;color:#c7a6ae">После обсуждения начнётся городской суд.</span>' +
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
            return '<span style="font-size:10px;padding:2px 6px;border-radius:999px;background:rgba(13,9,17,0.78);border:1px solid rgba(226,184,87,0.34);color:#f5ecd8">' + esc(v.avatar) + ' ' + esc(v.name) + '</span>';
          }).join('') + '</div>'
        : '';

      return '<button type="button" class="mf-vote-btn' + (picked ? ' picked' : '') + '" data-mf-act="vote" data-target="' + esc(p.playerId) + '"' + (disabled ? ' disabled' : '') + '>' +
        '<div class="mf-vote-bar" style="width:' + pct + '%"></div>' +
        '<div class="mf-vote-inner">' +
          '<span class="p-row" style="gap:8px;min-width:0">' +
            '<span class="pr-av" style="background:' + esc(p.color) + '">' + esc(p.avatar) + '</span>' +
            '<span style="min-width:0"><b style="display:block;font-size:13px">' + esc(p.name) + (isSelf ? ' (ты)' : '') + '</b>' +
              '<small style="font-size:10px;color:' + (picked ? '#f6dca0' : '#c7a6ae') + '">' + (isSelf ? 'За себя голосовать нельзя' : (picked ? '✓ Твой голос' : (g.amAlive ? 'Нажми, чтобы обвинить' : 'Только живые голосуют'))) + '</small>' +
            '</span>' +
          '</span>' +
          '<span class="p-badge" style="border-color:' + (cnt > 0 ? '#e11d48' : 'rgba(226,184,87,0.28)') + ';color:' + (cnt > 0 ? '#fecdd3' : '#c7a6ae') + '">' + cnt + ' гол.</span>' +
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
          return '<span style="font-size:10px;padding:2px 6px;border-radius:999px;background:rgba(13,9,17,0.78);border:1px solid rgba(226,184,87,0.34);color:#f5ecd8">' + esc(v.avatar) + ' ' + esc(v.name) + '</span>';
        }).join('') + '</div>'
      : '';

    return '<section class="p-card mf-phase-vote">' +
      '<div class="p-between">' +
        '<div>' +
          '<h1 class="p-h1">⚖️ Городской суд</h1>' +
          '<p class="p-sub">Выберите, кого изгнать из города. При ничьей приговор отменяется.</p>' +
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
            '<span style="font-weight:800;font-size:13px">⏭️ Воздержаться от казни' + (skipPicked ? ' <small style="color:#f6dca0">(твой выбор)</small>' : '') + '</span>' +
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
      return '<span style="font-size:11px;padding:2px 7px;border-radius:999px;background:rgba(13,9,17,0.7);border:1px solid rgba(226,184,87,0.3);color:#f5ecd8">' + m.emoji + ' ' + comp[r] + '</span>';
    }).join('');

    var cards = g.participants.map(function (p) {
      var isMe = p.playerId === meId;
      var rm = p.revealedRoleMeta || (p.revealedRole ? ROLE_META[p.revealedRole] : null);
      var rmCol = rm && ROLE_META[rm.role] ? ROLE_META[rm.role].color : '#c7a6ae';
      var statusLine = p.alive
        ? '<small style="font-size:11px;color:#86efac">● Жив' + (g.phase === 'vote' && p.voted ? ' · 🗳️ проголосовал' : '') + '</small>'
        : '<small style="font-size:11px;color:#fda4af">☠️ ' + (rm ? (rm.emoji + ' ' + esc(rm.label)) : 'Выбыл') + (p.diedRound ? (' · Р' + p.diedRound) : '') + '</small>';

      return '<div class="mf-roster-card' + (isMe ? ' me' : '') + (p.alive ? '' : ' dead') + '"' + (!p.alive && rm ? (' style="border-color:' + rmCol + '66"') : '') + '>' +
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
      histHtml = '<div style="margin-top:14px"><span class="p-label">📜 Хроника Чикаго</span><div class="mf-hist-list">' + items + '</div></div>';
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
    var title = w === 'mafia' ? '🔫 ПОБЕДА СИНДИКАТА!' : (w === 'maniac' ? '🔪 ПОБЕДА МАНЬЯКА!' : '🏆 ПОБЕДА ГОРОДА!');
    var winCls = w === 'mafia' ? 'mf-win-mafia' : (w === 'maniac' ? 'mf-win-maniac' : 'mf-win-civilians');

    var rows = g.participants.map(function (p) {
      var roleKey = p.revealedRole || (g.allRoles && g.allRoles[p.playerId]) || 'civilian';
      var rm = p.revealedRoleMeta || ROLE_META[roleKey] || ROLE_META.civilian;
      var col = ROLE_META[roleKey] ? ROLE_META[roleKey].color : '#e2b857';
      var isMe = p.playerId === meId;
      return '<div class="mf-reveal-row" style="border-color:' + col + '55">' +
        '<div class="p-row" style="gap:9px">' +
          '<span class="pr-av" style="background:' + esc(p.color) + '">' + esc(p.avatar) + '</span>' +
          '<div>' +
            '<b style="font-size:13px;color:#f5ecd8">' + esc(p.name) + (isMe ? ' (ты)' : '') + '</b>' +
            '<div style="font-size:11px;color:' + (p.alive ? '#86efac' : '#c7a6ae') + '">' + (p.alive ? '● Выжил до финала' : ('☠️ Выбыл в раунде ' + (p.diedRound || '?'))) + '</div>' +
          '</div>' +
        '</div>' +
        '<div class="p-row" style="gap:6px">' +
          '<span class="p-badge" style="border-color:' + col + ';background:rgba(36,6,15,0.8);color:#f5ecd8">' + esc(rm.emoji) + ' ' + esc(rm.label) + '</span>' +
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
      : '<p class="p-sub" style="margin-top:14px">⏳ Ждём, пока распорядитель запустит реванш или вернётся в лобби...</p>';

    return '<div class="mf-stack">' +
      '<section class="p-card mf-win-banner ' + winCls + '">' +
        '<h1 class="p-h1" style="font-size:clamp(22px,3.4vw,32px)">' + title + '</h1>' +
        '<p style="margin:10px auto 0;max-width:560px;font-size:14px;color:#f5ecd8;line-height:1.5">' + esc(g.winReason || '') + '</p>' +
        actions +
      '</section>' +
      '<section class="p-card">' +
        '<h2 class="p-h2" style="margin-bottom:10px">🎭 Вскрытие всех карт</h2>' +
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
      var drw = root.querySelector('#mfRulesDrawer');
      if (drw) {
        drw.addEventListener('toggle', function () {
          rulesDrawerOpen = !!drw.open;
        });
      }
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

    root.innerHTML = '<div class="mf-stack' + (hideRole ? ' mf-privacy-active' : '') + '">' +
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
        API.sfx.cardFlip();
        hideRole = !hideRole;
        var flipEl = root.querySelector('#mfRoleFlip');
        var stackEl = root.querySelector('.mf-stack');
        if (flipEl) flipEl.classList.toggle('is-hidden', hideRole);
        if (stackEl) stackEl.classList.toggle('mf-privacy-active', hideRole);
        return;
      }
      if (actName === 'toggle_cfg') {
        API.sfx.cardFlip();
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
        if (actName === 'start') API.sfx.cardFlip();
        else API.sfx.click();
        API.act(actName, {});
        return;
      }
      if (actName === 'night_act' || actName === 'don_check' || actName === 'vote') {
        API.sfx.stampSlam();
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
      else if (g.phase === 'morning') { API.sfx.stampSlam(); API.sfx.day(); }
      else if (lastPhase === 'night' && g.phase === 'day') API.sfx.day();
      else if (g.phase === 'vote') API.sfx.reveal();
      else if (g.phase === 'finished') API.sfx.fanfare();
      if (g.phase === 'lobby' || (lastPhase === 'lobby' && g.phase === 'night') || (lastPhase === 'finished' && g.phase === 'night')) {
        hideRole = false;
      }
    }
    lastPhase = g.phase;

    var sig = JSON.stringify(g) + '|' + String(snap.hostId || '') + '|' + ((g.phase === 'lobby' || g.phase === 'finished') ? snap.players.length : '');
    if (sig === lastGameSig) return;
    lastGameSig = sig;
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
    API.injectStyle('spyUiCss', [
      '.spy-stack{display:flex;flex-direction:column;gap:14px;color:#1e1610}',
      '.spy-lobby-center{display:flex;flex-direction:column;align-items:center;text-align:center;gap:12px}',
      '.spy-crest-svg{width:84px;height:84px;display:block;filter:drop-shadow(0 6px 14px rgba(110,20,35,0.18))}',
      '.spy-lobby-title{margin:0;font-family:var(--display);font-size:clamp(22px,3.4vw,32px);font-weight:800;color:#6e1423;letter-spacing:0.03em}',
      '.spy-lobby-sub{margin:0;max-width:520px;font-size:13.5px;line-height:1.5;color:#4a3a2a}',
      '.spy-pill-row{display:flex;align-items:center;justify-content:center;gap:8px;flex-wrap:wrap}',
      '.spy-ink-badge{display:inline-flex;align-items:center;gap:5px;padding:5px 11px;border-radius:5px;font-family:var(--mono);font-size:11px;font-weight:800;background:#fffaf0;border:1.5px solid #a88758;color:#1e1610}',
      '.spy-ink-badge.burgundy{background:#faeaec;border-color:#6e1423;color:#6e1423}',
      '.spy-ink-badge.navy{background:#ebf1f8;border-color:#1d3557;color:#1d3557}',
      '.spy-ink-badge.emerald{background:#e7f4ec;border-color:#14532d;color:#14532d}',
      '.spy-start-btn{min-width:min(300px,100%);letter-spacing:0.06em}',
      '.spy-warn-txt{font-size:12px;font-weight:700;color:#991b1b}',
      '.spy-hint-txt{display:block;margin-top:5px;font-size:11.5px;font-weight:700;color:#92400e}',
      '.spy-rules-wrap{width:100%;max-width:660px;text-align:left;margin-top:4px}',
      '.spy-rules-wrap .p-rules-drawer{background:#fffaf0;border-color:#a88758;border-radius:6px}',
      '.spy-rules-wrap .p-rules-drawer > summary{color:#4a3a2a}',
      '.spy-rules-wrap .p-rules-drawer > summary::after{color:#6e1423}',
      '.spy-topbar{display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap}',
      '.spy-big-timer{font-size:20px;padding:7px 15px;letter-spacing:0.03em}',
      /* Warm Ivory Passport Identity Card */
      '.spy-passport{position:relative;overflow:hidden}',
      '.spy-pass-ribbon{display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap;margin:-4px -4px 12px;padding:7px 12px;border-radius:4px;font-family:var(--mono);font-size:10.5px;font-weight:800;letter-spacing:0.14em;text-transform:uppercase;color:#fdf6e9}',
      '.spy-pass-ribbon.burgundy{background:linear-gradient(90deg,#6e1423,#8f1d30);border:1px solid #4a0b16}',
      '.spy-pass-ribbon.navy{background:linear-gradient(90deg,#1d3557,#14532d);border:1px solid #10243d}',
      '.spy-pass-ribbon.cover{background:linear-gradient(90deg,#5b422a,#3d2b1b);border:1px solid #2b1d12}',
      '.spy-em-box{width:62px;height:62px;border-radius:8px;display:grid;place-items:center;font-size:34px;flex-shrink:0;background:#fffaf0;border:2px solid #a88758;box-shadow:inset 0 0 0 2px #f3e4c3}',
      '.spy-em-box.burgundy{border-color:#6e1423;background:#faeaec}',
      '.spy-em-box.navy{border-color:#1d3557;background:#ebf1f8}',
      '.spy-stamp-seal{display:inline-block;padding:2px 9px;border:2px solid #6e1423;border-radius:4px;color:#6e1423;font-family:var(--mono);font-size:10px;font-weight:800;letter-spacing:0.16em;text-transform:uppercase;transform:rotate(-4deg);background:rgba(110,20,35,0.06)}',
      '.spy-stamp-seal.emerald{border-color:#14532d;color:#14532d;background:rgba(20,83,45,0.07)}',
      '.spy-role-pill{display:inline-flex;align-items:center;gap:6px;margin-top:8px;padding:6px 13px;border-radius:5px;background:#f4e6c6;border:1.5px solid #6e1423;font-size:14px;font-weight:800;color:#6e1423}',
      '.spy-buddy-box{margin-top:11px;padding:9px 12px;border-radius:6px;background:#faeaec;border:1.5px solid #6e1423;font-size:13px;color:#4a0b16}',
      /* Parchment Voting Ballot */
      '.spy-ballot-head{display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap;padding-bottom:10px;border-bottom:1.5px dashed #a88758}',
      '.spy-vote-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(210px,1fr));gap:9px;margin-top:12px}',
      '.spy-vote-btn{position:relative;overflow:hidden;display:flex;flex-direction:column;gap:5px;width:100%;text-align:left;padding:11px 12px;border-radius:6px;border:1.5px solid #b59763;background:#fffaf0;color:#1e1610;cursor:pointer;transition:transform 0.12s,border-color 0.15s,box-shadow 0.15s}',
      '.spy-vote-btn:hover:not(:disabled){transform:translateY(-2px);border-color:#6e1423;box-shadow:0 6px 14px rgba(110,20,35,0.14)}',
      '.spy-vote-btn.picked{border-color:#6e1423;background:#fdf1f2;box-shadow:0 0 0 2px rgba(110,20,35,0.28)}',
      '.spy-vote-btn:disabled{opacity:0.6;cursor:default}',
      '.spy-vote-bar{position:absolute;inset:0 auto 0 0;background:linear-gradient(90deg,rgba(110,20,35,0.22),rgba(110,20,35,0.05));pointer-events:none;transition:width 0.25s ease}',
      '.spy-vote-inner{position:relative;z-index:1;display:flex;align-items:center;justify-content:space-between;gap:8px;width:100%}',
      '.spy-voter-chip{font-size:10px;font-weight:700;padding:2px 7px;border-radius:999px;background:#f3e5c7;border:1px solid #b59763;color:#1e1610}',
      /* Parchment Locations Ledger */
      '.spy-loc-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(185px,1fr));gap:8px;margin-top:12px}',
      '.spy-loc-card{display:flex;flex-direction:column;justify-content:space-between;gap:8px;padding:10px 11px;border-radius:6px;border:1.5px solid #c7ad83;background:#fffaf0;color:#1e1610;cursor:pointer;user-select:none;transition:transform 0.12s,border-color 0.15s,opacity 0.18s,background 0.15s}',
      '.spy-loc-card:hover{border-color:#6e1423;background:#fdf6e7;transform:translateY(-1px)}',
      '.spy-loc-card.crossed{opacity:0.5;background:#eadec5;border-color:#cbb692;border-style:dashed}',
      '.spy-loc-card.crossed .spy-loc-name{text-decoration:line-through;color:#6e5d49}',
      '.spy-loc-card.confirming{border-color:#92400e;background:#fef3c7;box-shadow:0 0 0 2px rgba(180,83,9,0.28)}',
      '.spy-loc-top{display:flex;align-items:center;gap:8px}',
      '.spy-loc-name{font-size:13px;font-weight:700;line-height:1.25;color:#1e1610}',
      '.spy-guess-btn{width:100%;padding:6px 9px;border-radius:5px;border:1.5px solid #1d3557;background:#1d3557;color:#fdf8ec;font-family:var(--mono);font-size:11px;font-weight:800;cursor:pointer;transition:filter 0.12s,background 0.12s}',
      '.spy-guess-btn:hover{background:#6e1423;border-color:#6e1423;color:#fdf8ec}',
      '.spy-confirm-box{padding:8px 9px;border-radius:5px;background:#fef3c7;border:1.5px solid #b45309;color:#78350f;display:flex;flex-direction:column;gap:6px}',
      /* Verdict Passport Report */
      '.spy-verdict{text-align:center}',
      '.spy-verdict-title{margin:8px 0 0;font-family:var(--display);font-size:clamp(22px,3.4vw,32px);font-weight:800}',
      '.spy-verdict-title.civ{color:#14532d}',
      '.spy-verdict-title.spy{color:#6e1423}',
      '.spy-guess-report{margin-top:12px;display:inline-flex;align-items:center;gap:8px;padding:8px 14px;border-radius:6px;background:#fffaf0;border:1.5px solid #a88758;font-size:13px;color:#1e1610}',
      '.spy-summary-box{padding:14px;border-radius:6px;border:1.5px solid #a88758;background:#fffaf0;color:#1e1610}',
      '.spy-summary-box.loc{border-color:#14532d;background:#edf7f0}',
      '.spy-summary-box.spy{border-color:#6e1423;background:#faeaec}',
      '.spy-reveal-row{display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap;padding:9px 12px;border-radius:6px;background:#fffaf0;border:1.5px solid #c7ad83;color:#1e1610}',
      '.spy-reveal-row.is-spy{border-color:#6e1423;background:#faeaec}'
    ].join(''));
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

  function packName(pack) {
    if (pack === 'classic') return 'Классика';
    if (pack === 'gamer') return 'Геймерский';
    return 'Все локации';
  }

  var lastGameSig = '';
  var lastPhase = null;
  var lastRound = 0;
  var lastRenderedSnap = null;
  var hideCard = false;
  var rulesDrawerOpen = false;
  var crossed = {};
  var pendingGuess = null;
  var boundRoot = null;

  var PASSPORT_CREST_SVG =
    '<svg class="spy-crest-svg" viewBox="0 0 96 96" fill="none" aria-hidden="true">' +
      '<circle cx="48" cy="48" r="44" fill="#6e1423" stroke="#d4af64" stroke-width="3"/>' +
      '<circle cx="48" cy="48" r="36" fill="none" stroke="#d4af64" stroke-width="1.2" stroke-dasharray="4 3"/>' +
      '<circle cx="48" cy="48" r="21" fill="none" stroke="#f6dca0" stroke-width="1.6"/>' +
      '<ellipse cx="48" cy="48" rx="10" ry="21" fill="none" stroke="#f6dca0" stroke-width="1.2"/>' +
      '<line x1="27" y1="48" x2="69" y2="48" stroke="#f6dca0" stroke-width="1.2"/>' +
      '<line x1="30" y1="38" x2="66" y2="38" stroke="#f6dca0" stroke-width="1" stroke-opacity="0.75"/>' +
      '<line x1="30" y1="58" x2="66" y2="58" stroke="#f6dca0" stroke-width="1" stroke-opacity="0.75"/>' +
      '<circle cx="48" cy="48" r="4" fill="#d4af64"/>' +
    '</svg>';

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
      ? '<span class="spy-hint-txt">2 шпиона включаются от 6 игроков (сейчас будет 1).</span>'
      : '';

    var canStart = pCount >= 2;
    var startArea = isHost
      ? '<button type="button" class="p-btn p-btn-primary p-btn-lg spy-start-btn" data-spy-act="start"' + (canStart ? '' : ' disabled') + '>🛂 НАЧАТЬ РАУНД</button>' +
        (!canStart ? '<span class="spy-warn-txt">Нужно минимум 2 игрока (сейчас ' + pCount + ') — позови друзей!</span>' : '')
      : '<span class="spy-ink-badge burgundy">⏳ Ждём, пока хост выдаст паспорта (' + pCount + ' в комнате)</span>';

    var locsCount = g.allLocations ? g.allLocations.length : 0;

    return '<div class="spy-stack">' +
      API.inviteBarHtml() +
      '<section class="p-card p-card-glow">' +
        '<div class="spy-lobby-center">' +
          PASSPORT_CREST_SVG +
          '<div>' +
            '<h1 class="spy-lobby-title">ШПИОН · ПАСПОРТНЫЙ КОНТРОЛЬ</h1>' +
            '<p class="spy-lobby-sub" style="margin-top:6px">Все получают тайную локацию и роль — кроме Шпиона. Задавайте тонкие вопросы и вычислите чужака раньше, чем он угадает место!</p>' +
          '</div>' +
          '<div class="spy-pill-row">' +
            '<span class="spy-ink-badge navy">🗺️ Локаций: ' + locsCount + '</span>' +
            '<span class="spy-ink-badge burgundy">🕵️ Шпионов: ' + cfg.spyCount + '</span>' +
            '<span class="spy-ink-badge">⏱ Раунд: ' + cfg.roundMinutes + ' мин</span>' +
            '<span class="spy-ink-badge emerald">👥 Игроков: ' + pCount + '</span>' +
          '</div>' +
          startArea +
          '<div class="spy-rules-wrap">' +
            '<details class="p-rules-drawer" id="spyRulesDrawer"' + (rulesDrawerOpen ? ' open' : '') + '>' +
              '<summary><span>🛂 Параметры миссии · ' + esc(packName(cfg.pack)) + ' · ' + cfg.roundMinutes + ' мин · ' + cfg.spyCount + ' шп.</span></summary>' +
              '<div class="p-rules-drawer-body">' +
                '<div class="p-grid-3">' +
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
              '</div>' +
            '</details>' +
          '</div>' +
        '</div>' +
      '</section>' +
    '</div>';
  }

  function renderTopBar(g) {
    var fq = g.firstQuestionerId ? findPart(g.participants, g.firstQuestionerId) : null;
    var fqPill = fq
      ? '<span class="spy-ink-badge navy">❓ Первый вопрос: ' + esc(fq.avatar) + ' ' + esc(fq.name) + '</span>'
      : '';
    var spyCountPill = '<span class="spy-ink-badge burgundy">🕵️ Шпионов: ' + g.effectiveSpyCount + '</span>';

    var callVoteBtn = (g.phase === 'playing' && g.isParticipant)
      ? '<button type="button" class="p-btn p-btn-red p-btn-lg" data-spy-act="call_vote">🚨 Голосовать за Шпиона</button>'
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
      return '<section class="p-card spy-passport">' +
        '<div class="spy-pass-ribbon cover"><span>TRANSIT PASS · НАБЛЮДАТЕЛЬ</span><span>РАУНД ' + g.round + '</span></div>' +
        '<h2 class="p-h2" style="color:#1e1610">👀 Ты наблюдаешь за раундом ' + g.round + '</h2>' +
        '<p class="p-sub">Локация и роли скрыты от наблюдателей до финала раунда.</p>' +
      '</section>';
    }

    if (hideCard) {
      return '<section class="p-card spy-passport">' +
        '<div class="spy-pass-ribbon cover"><span>PASSPORT CLOSED · ПРИВАТНОСТЬ</span><span>РАУНД ' + g.round + '</span></div>' +
        '<div class="p-between">' +
          '<div class="p-row">' +
            '<div class="spy-em-box">🔒</div>' +
            '<div><h2 class="p-h2" style="color:#1e1610">Паспорт закрыт</h2><p class="p-sub">Нажми «Открыть паспорт», чтобы снова увидеть локацию и роль.</p></div>' +
          '</div>' +
          '<button type="button" class="p-btn p-btn-primary p-btn-sm" data-spy-act="toggle_hide">👁️ Открыть паспорт</button>' +
        '</div>' +
      '</section>';
    }

    if (g.isSpy) {
      var buddiesHtml = '';
      if (g.otherSpies && g.otherSpies.length > 0) {
        buddiesHtml = '<div class="spy-buddy-box">' +
          '<b>🤝 Напарник-шпион:</b> ' + g.otherSpies.map(function (s) { return esc(s.avatar) + ' ' + esc(s.name); }).join(', ') +
        '</div>';
      }
      return '<section class="p-card spy-passport">' +
        '<div class="spy-pass-ribbon burgundy"><span>СЕКРЕТНОЕ ДОСЬЕ · РАУНД ' + g.round + '</span><span>AGENT COVER</span></div>' +
        '<div class="p-between" style="align-items:flex-start">' +
          '<div class="p-row" style="align-items:flex-start">' +
            '<div class="spy-em-box burgundy">🕵️</div>' +
            '<div>' +
              '<div class="p-row" style="gap:8px;margin-bottom:4px">' +
                '<h2 class="p-h1" style="color:#6e1423">🕵️ ТЫ — ШПИОН!</h2>' +
                '<span class="spy-stamp-seal">CLASSIFIED</span>' +
              '</div>' +
              '<p class="p-sub" style="color:#2e2219;margin-top:4px">Не выдай себя: отвечай уклончиво, вычёркивай лишние места ниже и жми <b>«🎯 Угадать!»</b> на верной локации ради мгновенной победы.</p>' +
              buddiesHtml +
            '</div>' +
          '</div>' +
          '<button type="button" class="p-btn p-btn-ghost p-btn-sm" data-spy-act="toggle_hide">🙈 Закрыть паспорт</button>' +
        '</div>' +
      '</section>';
    }

    var loc = g.location || { emoji: '📍', name: 'Секретная локация' };
    return '<section class="p-card spy-passport">' +
      '<div class="spy-pass-ribbon navy"><span>VISA APPROVED · ТАЙНАЯ ЛОКАЦИЯ</span><span>РАУНД ' + g.round + '</span></div>' +
      '<div class="p-between" style="align-items:flex-start">' +
        '<div class="p-row" style="align-items:flex-start">' +
          '<div class="spy-em-box navy">' + esc(loc.emoji) + '</div>' +
          '<div>' +
            '<div class="p-row" style="gap:8px;margin-bottom:2px">' +
              '<h2 class="p-h1" style="color:#1e1610">' + esc(loc.emoji) + ' ' + esc(loc.name) + '</h2>' +
              '<span class="spy-stamp-seal emerald">VERIFIED</span>' +
            '</div>' +
            '<div class="spy-role-pill">🎭 Твоя роль: ' + esc(g.myRole || 'Местный житель') + '</div>' +
            '<p class="p-sub" style="color:#4a3a2a;margin-top:6px">Задавай вопросы так, чтобы свои поняли тебя, а Шпион не вычислил место!</p>' +
          '</div>' +
        '</div>' +
        '<button type="button" class="p-btn p-btn-ghost p-btn-sm" data-spy-act="toggle_hide">🙈 Закрыть паспорт</button>' +
      '</div>' +
    '</section>';
  }

  function renderVotePanel(g, meId) {
    var total = g.participants.length;
    var votedCount = g.participants.filter(function (p) { return p.voted; }).length;
    var triggerPart = g.voteTriggeredBy ? findPart(g.participants, g.voteTriggeredBy) : null;
    var accusedPart = g.accusedId ? findPart(g.participants, g.accusedId) : null;

    var subtitle = g.voteTriggerReason === 'timeout'
      ? '⏰ Время раунда истекло! Финальное голосование — укажите, кто Шпион.'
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
            return '<span class="spy-voter-chip">' + esc(v.avatar) + ' ' + esc(v.name) + '</span>';
          }).join('') + '</div>'
        : '';

      return '<button type="button" class="spy-vote-btn' + (picked ? ' picked' : '') + '" data-spy-act="vote_spy" data-target="' + esc(p.playerId) + '"' + (disabled ? ' disabled' : '') + '>' +
        '<div class="spy-vote-bar" style="width:' + pct + '%"></div>' +
        '<div class="spy-vote-inner">' +
          '<span class="p-row" style="gap:8px;min-width:0">' +
            '<span class="pr-av" style="background:' + esc(p.color) + '">' + esc(p.avatar) + '</span>' +
            '<span style="min-width:0"><b style="display:block;font-size:13px;color:#1e1610">' + esc(p.name) + (isSelf ? ' (ты)' : '') + '</b>' +
              '<small style="font-size:10.5px;color:' + (picked ? '#6e1423' : '#5b4938') + ';font-weight:' + (picked ? '800' : '600') + '">' + (isSelf ? 'Это ты' : (picked ? '✓ Твой голос' : 'Обвинить Шпионом')) + '</small>' +
            '</span>' +
          '</span>' +
          '<span class="spy-ink-badge' + (cnt > 0 ? ' burgundy' : '') + '">' + cnt + ' гол.</span>' +
        '</div>' +
        voterChips +
      '</button>';
    }).join('');

    return '<section class="p-card spy-ballot">' +
      '<div class="spy-pass-ribbon burgundy"><span>EMERGENCY BALLOT · ДОПРОС</span><span>ГОЛОСОВ: ' + votedCount + ' / ' + total + '</span></div>' +
      '<div class="spy-ballot-head">' +
        '<div>' +
          '<h2 class="p-h1" style="font-size:20px;color:#6e1423">🚨 Голосование: кто Шпион?</h2>' +
          '<p class="p-sub" style="color:#4a3a2a">' + subtitle + '</p>' +
        '</div>' +
        timerBadgeHtml(g.voteEndsAtMs) +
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
        ? '<span style="font-size:10px;opacity:0.75;margin-left:auto" title="Геймерский пак">🎮</span>'
        : '';

      var bottomHtml = '';
      if (isConfirming) {
        bottomHtml = '<div class="spy-confirm-box">' +
          '<div style="font-size:11px;font-weight:800;color:#78350f">Точно угадать «' + esc(loc.name) + '»?</div>' +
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
          '<h2 class="p-h2" style="color:#1e1610">🗺️ Справочник локаций (' + (locs.length - crossedCount) + ' / ' + locs.length + ')</h2>' +
          '<p class="p-sub">Нажимай на локацию, чтобы вычеркнуть её из списка' + (showSpyGuess ? ' — или нажми «🎯 Угадать!» для мгновенной победы!' : '.') + '</p>' +
        '</div>' +
        (crossedCount > 0 ? '<button type="button" class="p-btn p-btn-ghost p-btn-sm" data-spy-act="reset_crossed">↺ Сбросить (' + crossedCount + ')</button>' : '') +
      '</div>' +
      '<div class="spy-loc-grid">' + cards + '</div>' +
    '</section>';
  }

  function renderFinished(snap, g, isHost, meId) {
    var civWin = g.winner === 'civilians';
    var title = civWin ? '🏆 ПОБЕДА МИРНЫХ!' : '🕵️ ПОБЕДА ШПИОНА!';
    var loc = g.location || { emoji: '📍', name: 'Неизвестно' };
    var spySet = {};
    (g.spyIds || []).forEach(function (id) { spySet[id] = true; });
    var rolesMap = g.rolesByPlayer || {};

    var guessBox = '';
    if (g.spyGuess) {
      guessBox = '<div class="spy-guess-report" style="border-color:' + (g.spyGuess.correct ? '#14532d' : '#6e1423') + '">' +
        '🎯 Шпион <b>' + esc(g.spyGuess.spyName) + '</b> назвал «<b>' + esc(g.spyGuess.guessedLocation) + '</b>» — ' + (g.spyGuess.correct ? '✅ В точку!' : '❌ Промах!') +
      '</div>';
    }

    var spyNames = g.participants.filter(function (p) { return spySet[p.playerId]; }).map(function (p) {
      return '<span class="spy-ink-badge burgundy" style="font-size:13px;padding:6px 12px">🕵️ ' + esc(p.avatar) + ' ' + esc(p.name) + '</span>';
    }).join('');

    var rows = g.participants.map(function (p) {
      var isSpyP = !!spySet[p.playerId];
      var isMe = p.playerId === meId;
      var votedOut = g.votedOutId === p.playerId;
      var roleLabel = rolesMap[p.playerId] || (isSpyP ? 'Шпион' : 'Мирный');
      return '<div class="spy-reveal-row' + (isSpyP ? ' is-spy' : '') + '">' +
        '<div class="p-row" style="gap:9px">' +
          '<span class="pr-av" style="background:' + esc(p.color) + '">' + esc(p.avatar) + '</span>' +
          '<b style="font-size:13px;color:#1e1610">' + esc(p.name) + (isMe ? ' (ты)' : '') + '</b>' +
          (votedOut ? '<span class="spy-ink-badge">⚖️ Выбран голосованием</span>' : '') +
        '</div>' +
        '<span class="spy-ink-badge ' + (isSpyP ? 'burgundy' : 'emerald') + '">' +
          (isSpyP ? '🕵️ Шпион' : ('🎭 ' + esc(roleLabel))) +
        '</span>' +
      '</div>';
    }).join('');

    var actions = isHost
      ? '<div class="p-row" style="justify-content:center;margin-top:16px">' +
          '<button type="button" class="p-btn p-btn-primary p-btn-lg" data-spy-act="rematch"' + (snap.players.length >= 2 ? '' : ' disabled') + '>🔄 Новый раунд</button>' +
          '<button type="button" class="p-btn p-btn-ghost p-btn-lg" data-spy-act="to_lobby">В лобби</button>' +
        '</div>'
      : '<p class="p-sub" style="margin-top:14px">⏳ Ждём, пока хост начнёт новый раунд или вернётся в лобби...</p>';

    return '<div class="spy-stack">' +
      '<section class="p-card spy-verdict">' +
        '<div class="spy-pass-ribbon ' + (civWin ? 'navy' : 'burgundy') + '"><span>CASE CLOSED · ИТОГ РАУНДА ' + g.round + '</span><span>' + (civWin ? 'SPY CAPTURED' : 'SPY ESCAPED') + '</span></div>' +
        '<span class="spy-stamp-seal' + (civWin ? ' emerald' : '') + '">' + (civWin ? 'ДЕЛО ЗАКРЫТО' : 'ШПИОН УШЁЛ') + '</span>' +
        '<h1 class="spy-verdict-title ' + (civWin ? 'civ' : 'spy') + '">' + title + '</h1>' +
        '<p style="margin:10px auto 0;max-width:560px;font-size:14px;color:#2e2219;line-height:1.5;font-weight:600">' + esc(g.winReason || '') + '</p>' +
        guessBox +
        actions +
      '</section>' +
      '<section class="p-card">' +
        '<div class="p-grid-2">' +
          '<div class="spy-summary-box loc">' +
            '<span class="p-label" style="color:#14532d">📍 Истинная локация</span>' +
            '<div style="font-family:var(--display);font-size:20px;font-weight:800;margin-top:4px;color:#1e1610">' + esc(loc.emoji) + ' ' + esc(loc.name) + '</div>' +
          '</div>' +
          '<div class="spy-summary-box spy">' +
            '<span class="p-label" style="color:#6e1423">🕵️ Кто был Шпионом</span>' +
            '<div class="p-row" style="margin-top:6px">' + (spyNames || '<span class="p-sub">—</span>') + '</div>' +
          '</div>' +
        '</div>' +
        '<h2 class="p-h2" style="margin:16px 0 10px;color:#1e1610">🎭 Все роли раунда</h2>' +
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
      var drw = root.querySelector('#spyRulesDrawer');
      if (drw) {
        drw.addEventListener('toggle', function () {
          rulesDrawerOpen = !!drw.open;
        });
      }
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
        API.sfx.cardFlip();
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
        API.sfx.stampSlam();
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
        if (actName === 'start') API.sfx.stampSlam();
        else API.sfx.click();
        API.act(actName, {});
        return;
      }
      if (actName === 'vote_spy') {
        var targetId = el.getAttribute('data-target');
        if (targetId) {
          API.sfx.stampSlam();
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
      if (g.phase === 'playing') API.sfx.cardFlip();
      else if (g.phase === 'vote') API.sfx.stampSlam();
      else if (g.phase === 'finished') API.sfx.fanfare();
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
