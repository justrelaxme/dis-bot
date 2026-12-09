/**
 * Интерактивный 3D-пьедестал со стилизованными процедурными 3D-фигурками героев (360° осмотр).
 *
 * Рисуется на HTML5 Canvas 2D тем же легковесным фасетным 3D-пайплайном, что и планеты —
 * стабильно работает в любом браузере без WebGL-заглушек. Каждый персонаж получает
 * характерный силуэт (головной убор: рога, шляпа, капюшон, корона, нимб-клетка, визор;
 * оружие: снайперка, парные пистолеты, тяжёлая пушка, двуручный меч, катана, посох,
 * орбитальные сферы; плащ/наплечники), палитру и тематический парящий пьедестал планеты.
 */

export const HERO_STAGE_3D_CODE = String.raw`(function () {
  'use strict';

  var PI = Math.PI;
  var TAU = PI * 2;

  function clamp(v, a, b) { return v < a ? a : (v > b ? b : v); }
  function hex(h) {
    var n = parseInt(String(h).replace('#', ''), 16);
    return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
  }
  function hashStr(s) {
    var h = 2166136261;
    for (var i = 0; i < s.length; i += 1) {
      h ^= s.charCodeAt(i);
      h = Math.imul(h, 16777619);
    }
    return h >>> 0;
  }

  // Профили узнаваемых силуэтов для ключевых обитателей всех 4 планет.
  var PROFILES = {
    bull:       { head: 'horns',    weapon: 'heavyCannon', cape: true,  p: '#3b6ea8', s: '#f5a623', g: '#66d0ff', role: 'Фронтлайн · детектив' },
    inferno:    { head: 'fedora',   weapon: 'dualGuns',    cape: true,  p: '#9e2b25', s: '#f5a623', g: '#ff6f2c', role: 'Поджигатель · дуэлянт' },
    haze:       { head: 'hood',     weapon: 'dualGuns',    cape: true,  p: '#2a2438', s: '#b8d94e', g: '#f5b841', role: 'Ассасин · песчаные сны' },
    hornet:     { head: 'wideHat',  weapon: 'rifle',       cape: true,  p: '#283652', s: '#72c6ff', g: '#a6e4ff', role: 'Снайпер · охотница' },
    gigawatt:   { head: 'haloCage', weapon: 'staff',       cape: true,  p: '#2e3828', s: '#c7e85b', g: '#ffe866', role: 'Штормовой маг' },
    bebop:      { head: 'visor',    weapon: 'heavyCannon', cape: false, p: '#6b442c', s: '#f59e2d', g: '#ff5233', role: 'Голем · крюк и бомбы' },
    sumo:       { head: 'visor',    weapon: 'orb',         cape: false, p: '#334d5c', s: '#45b29d', g: '#b8d94e', role: 'Контроль · сингулярность' },
    archer:     { head: 'wideHat',  weapon: 'rifle',       cape: true,  p: '#405442', s: '#d9c27e', g: '#7ef2c4', role: 'Охотник · дальнобойный' },
    lash:       { head: 'visor',    weapon: 'orb',         cape: false, p: '#355070', s: '#b8d94e', g: '#ffd166', role: 'Инициатор · хлыст' },
    spectre:    { head: 'wideHat',  weapon: 'staff',       cape: true,  p: '#2d4a3e', s: '#9cf26f', g: '#68ff98', role: 'Оккультист · лайфстил' },
    wraith:     { head: 'fedora',   weapon: 'dualGuns',    cape: true,  p: '#492b66', s: '#d67bff', g: '#ff8fe3', role: 'Дуэлянт · карты' },
    yamato:     { head: 'crown',    weapon: 'katana',      cape: true,  p: '#5e2432', s: '#f2d085', g: '#ff667a', role: 'Мечник · ближний бой' },
    shiv:       { head: 'hood',     weapon: 'greatsword',  cape: false, p: '#5c2c2c', s: '#d9a452', g: '#ff5e4d', role: 'Брузер · кровотечение' },
    chrono:     { head: 'visor',    weapon: 'rifle',       cape: true,  p: '#46376b', s: '#f2b84b', g: '#78e6ff', role: 'Хрономант · темп' },
    synth:      { head: 'hood',     weapon: 'orb',         cape: true,  p: '#264642', s: '#72e0c8', g: '#b8d94e', role: 'Иллюзионист · взрыв' },
    engineer:   { head: 'visor',    weapon: 'heavyCannon', cape: false, p: '#4a5236', s: '#e0a943', g: '#b8d94e', role: 'Инженер · турели' },
    digger:     { head: 'horns',    weapon: 'heavyCannon', cape: false, p: '#4f3b2b', s: '#c7a262', g: '#b8d94e', role: 'Танк · зачинщик' },
    warden:     { head: 'fedora',   weapon: 'dualGuns',    cape: true,  p: '#283d3b', s: '#9cb380', g: '#ffe169', role: 'Страж · штурмовик' },
    viscous:    { head: 'haloCage', weapon: 'orb',         cape: false, p: '#1f6f54', s: '#68f29e', g: '#a6ffbe', role: 'Поддержка · астрал' },
    tengu:      { head: 'horns',    weapon: 'dualGuns',    cape: true,  p: '#4c5751', s: '#b8d94e', g: '#8ef5b2', role: 'Гаргулья · поддержка' },
    punkgoat:   { head: 'horns',    weapon: 'greatsword',  cape: false, p: '#59283b', s: '#f5a623', g: '#ff5d73', role: 'Бунтарь · ближний бой' },
    fencer:     { head: 'crown',    weapon: 'katana',      cape: true,  p: '#38466b', s: '#f5dc8c', g: '#7ce8ff', role: 'Дуэлянт · рапира' },
    vampirebat: { head: 'horns',    weapon: 'dualGuns',    cape: true,  p: '#4f192d', s: '#ff5c8a', g: '#ff9ebb', role: 'Ночной хищник' },
    priest:     { head: 'haloCage', weapon: 'rifle',       cape: true,  p: '#3b3730', s: '#e6c57a', g: '#ffdc73', role: 'Инквизитор' },
    chessmaster: { head: 'crown',   weapon: 'staff',       cape: true,  p: '#2e3545', s: '#f0cf7b', g: '#9de8ff', role: 'Гроссмейстер · контроль' },
    artist:      { head: 'wideHat', weapon: 'orb',         cape: true,  p: '#4d2b6e', s: '#c77dff', g: '#7ce8ff', role: 'Художница · живые чернила' },
    deadpack:   { head: 'visor',    weapon: 'heavyCannon', cape: false, p: '#6b3e26', s: '#f5a623', g: '#ff6d33', role: 'Штурмовик · джетпак' },
    pudge:      { head: 'horns',    weapon: 'greatsword',  cape: false, p: '#5c4b3c', s: '#c95f3c', g: '#7de066', role: 'Сила · инициация' },
    invoker:    { head: 'crown',    weapon: 'orb',         cape: true,  p: '#5e2c6b', s: '#f5c76b', g: '#ff7d3b', role: 'Универсал · архимаг' },
    juggernaut: { head: 'crown',    weapon: 'katana',      cape: false, p: '#8c3123', s: '#f2c15a', g: '#ffaa44', role: 'Ловкость · керри' },
    furina:     { head: 'crown',    weapon: 'staff',       cape: true,  p: '#1f4e8c', s: '#7ce8ff', g: '#f5dc8c', role: 'Гидро · Архонт сцены' },
    shougun:    { head: 'crown',    weapon: 'katana',      cape: true,  p: '#4a2b7c', s: '#c28cff', g: '#e5ccff', role: 'Электро · сёгун' },
    hutao:      { head: 'wideHat',  weapon: 'staff',       cape: true,  p: '#4d2024', s: '#ff5d47', g: '#ffae52', role: 'Пиро · погребальный жар' },
    zhongli:    { head: 'crown',    weapon: 'staff',       cape: true,  p: '#4a3724', s: '#f0b849', g: '#ffe184', role: 'Гео · страж контрактов' },
  };

  var HEADS = ['horns', 'fedora', 'haloCage', 'wideHat', 'hood', 'crown', 'visor'];
  var WEAPONS = ['rifle', 'dualGuns', 'heavyCannon', 'greatsword', 'katana', 'staff', 'orb'];
  var WORLD_PALETTES = {
    deadlock: ['#2f4232', '#b8d94e', '#f5a623'],
    dota2:    ['#4f281f', '#e87f35', '#ff5a2b'],
    valorant: ['#263147', '#ff4655', '#4fe3f2'],
    genshin:  ['#1f4d45', '#3fbf8f', '#f5dc8c'],
  };

  function resolveProfile(game, id, label) {
    if (PROFILES[id]) return PROFILES[id];
    var key = String(label || id || '').toLowerCase();
    if (key === 'jett') return { head: 'hood', weapon: 'katana', cape: true, p: '#2f5a78', s: '#9deeff', g: '#ffffff', role: 'Дуэлянт · ветер' };
    if (key === 'omen') return { head: 'hood', weapon: 'orb', cape: true, p: '#262b4a', s: '#7582e6', g: '#4fe3f2', role: 'Специалист · тень' };
    if (key === 'reyna') return { head: 'crown', weapon: 'orb', cape: false, p: '#5c204e', s: '#ff5ec4', g: '#d67bff', role: 'Дуэлянт · души' };
    if (key === 'viper') return { head: 'visor', weapon: 'rifle', cape: false, p: '#1f4230', s: '#4ce68a', g: '#80ffaa', role: 'Специалист · токсин' };
    if (key === 'sova') return { head: 'hood', weapon: 'rifle', cape: true, p: '#2d4769', s: '#6ec6ff', g: '#a6e4ff', role: 'Зачинщик · разведка' };
    var h = hashStr(game + ':' + id);
    var wp = WORLD_PALETTES[game] || WORLD_PALETTES.deadlock;
    return {
      head: HEADS[h % HEADS.length],
      weapon: WEAPONS[(h >>> 3) % WEAPONS.length],
      cape: (h & 64) !== 0,
      p: wp[0],
      s: (h & 128) ? wp[1] : wp[2],
      g: (h & 128) ? wp[2] : wp[1],
      role: 'Боец пула · 3D-силуэт',
    };
  }

  function pushTri(list, a, b, c, rgb, spec, em) {
    var e1x = b[0] - a[0], e1y = b[1] - a[1], e1z = b[2] - a[2];
    var e2x = c[0] - a[0], e2y = c[1] - a[1], e2z = c[2] - a[2];
    var nx = e1y * e2z - e1z * e2y;
    var ny = e1z * e2x - e1x * e2z;
    var nz = e1x * e2y - e1y * e2x;
    var nl = Math.hypot(nx, ny, nz);
    if (nl < 1e-6) return;
    list.push({ a: a, b: b, c: c, m: [(a[0] + b[0] + c[0]) / 3, (a[1] + b[1] + c[1]) / 3, (a[2] + b[2] + c[2]) / 3], n: [nx / nl, ny / nl, nz / nl], rgb: rgb, spec: spec || 0.2, em: em || 0 });
  }
  function pushQuad(list, a, b, c, d, rgb, spec, em) {
    pushTri(list, a, b, c, rgb, spec, em);
    pushTri(list, a, c, d, rgb, spec, em);
  }
  function addBox(list, cx, cy, cz, w, h, d, rgb, spec, em, tiltZ, tiltX) {
    var hw = w * 0.5, hh = h * 0.5, hd = d * 0.5;
    var czr = Math.cos(tiltZ || 0), szr = Math.sin(tiltZ || 0);
    var cxr = Math.cos(tiltX || 0), sxr = Math.sin(tiltX || 0);
    var pt = function (x, y, z) {
      var x1 = x * czr - y * szr, y1 = x * szr + y * czr;
      var y2 = y1 * cxr - z * sxr, z2 = y1 * sxr + z * cxr;
      return [cx + x1, cy + y2, cz + z2];
    };
    var p0 = pt(-hw, -hh, hd), p1 = pt(hw, -hh, hd), p2 = pt(hw, -hh, -hd), p3 = pt(-hw, -hh, -hd);
    var q0 = pt(-hw, hh, hd),  q1 = pt(hw, hh, hd),  q2 = pt(hw, hh, -hd),  q3 = pt(-hw, hh, -hd);
    pushQuad(list, p0, p1, q1, q0, rgb, spec, em);
    pushQuad(list, p1, p2, q2, q1, rgb, spec, em);
    pushQuad(list, p2, p3, q3, q2, rgb, spec, em);
    pushQuad(list, p3, p0, q0, q3, rgb, spec, em);
    pushQuad(list, q0, q1, q2, q3, rgb, spec + 0.15, em);
    pushQuad(list, p3, p2, p1, p0, rgb, spec * 0.5, em * 0.5);
  }
  function addPrism(list, cx, y0, cz, segs, r0, r1, h, rgb, spec, em) {
    var y1 = y0 + h;
    var b = [], t = [];
    for (var i = 0; i < segs; i += 1) {
      var a = (i / segs) * TAU;
      b.push([cx + Math.cos(a) * r0, y0, cz + Math.sin(a) * r0]);
      t.push([cx + Math.cos(a) * r1, y1, cz + Math.sin(a) * r1]);
    }
    var cb = [cx, y0, cz], ct = [cx, y1, cz];
    for (var j = 0; j < segs; j += 1) {
      var k = (j + 1) % segs;
      if (r1 <= 0.002) {
        pushTri(list, b[j], b[k], ct, rgb, spec, em);
      } else {
        pushQuad(list, b[j], b[k], t[k], t[j], rgb, spec, em);
        pushTri(list, t[j], t[k], ct, rgb, spec + 0.1, em);
      }
      pushTri(list, b[k], b[j], cb, rgb, spec * 0.4, em * 0.4);
    }
  }

  function buildSceneTris(prof, game, t) {
    var tris = [];
    var pri = hex(prof.p);
    var sec = hex(prof.s);
    var glow = hex(prof.g);
    var dark = [20, 25, 36];
    var skin = [226, 206, 192];
    var steel = [194, 206, 224];
    var plinthTop = game === 'dota2' ? [56, 38, 32] : (game === 'genshin' ? [216, 212, 196] : (game === 'valorant' ? [34, 42, 60] : [36, 46, 38]));

    // Парящий резной пьедестал планеты.
    addPrism(tris, 0, -1.16, 0, 8, 1.06, 1.16, 0.18, plinthTop, 0.35, 0.04);
    addPrism(tris, 0, -1.24, 0, 8, 1.11, 1.11, 0.08, glow, 0.7, 0.85);
    addPrism(tris, 0, -1.66, 0, 8, 0.24, 1.0, 0.44, dark, 0.2, 0.02);

    var breath = Math.sin(t * 2.5) * 0.032;
    var sway = Math.sin(t * 1.4) * 0.04;

    // Ноги в уверенной стойке.
    addBox(tris, -0.22, -0.62, 0.03, 0.21, 0.72, 0.22, dark, 0.25, 0, 0.08, -0.04);
    addBox(tris,  0.22, -0.62, -0.02, 0.21, 0.72, 0.22, dark, 0.25, 0, -0.08, 0.04);
    addBox(tris, -0.26, -0.92, 0.08, 0.24, 0.15, 0.34, sec, 0.45, 0.08, 0.04, 0);
    addBox(tris,  0.26, -0.92, 0.03, 0.24, 0.15, 0.34, sec, 0.45, 0.08, -0.04, 0);

    // Полы пальто / бронированная юбка.
    addPrism(tris, 0, -0.46 + breath * 0.5, 0, 6, 0.48, 0.34, 0.44, pri, 0.28, 0.04);
    // Торс и нагрудная броня.
    addPrism(tris, 0, -0.06 + breath, 0, 6, 0.31, 0.46, 0.72, pri, 0.36, 0.05);
    addBox(tris, 0, 0.32 + breath, 0.22, 0.42, 0.38, 0.18, sec, 0.55, 0.12, 0, 0);
    // Светящийся медальон / ядро на груди.
    addPrism(tris, 0, 0.24 + breath, 0.34, 4, 0.11, 0.02, 0.16, glow, 0.8, 0.92);

    // Плечи / наплечники.
    addBox(tris, -0.52, 0.52 + breath, 0, 0.32, 0.22, 0.34, sec, 0.62, 0.14, 0.32, 0);
    addBox(tris,  0.52, 0.52 + breath, 0, 0.32, 0.22, 0.34, sec, 0.62, 0.14, -0.32, 0);

    // Руки.
    addBox(tris, -0.56, 0.14 + breath, 0.1, 0.18, 0.62, 0.19, pri, 0.3, 0.04, 0.24 + sway, -0.36);
    addBox(tris,  0.58, 0.16 + breath, 0.16, 0.18, 0.62, 0.19, pri, 0.3, 0.04, -0.22 - sway, -0.52);

    // Развевающийся плащ.
    if (prof.cape) {
      var flutter = 0.22 + Math.sin(t * 2.8) * 0.07;
      addBox(tris, 0, 0.02 + breath, -0.34 - flutter * 0.35, 0.78, 1.24, 0.07, sec, 0.22, 0.08, 0, flutter);
    }

    // Голова и светящиеся глаза / визор.
    var hy = 0.88 + breath * 1.15;
    addPrism(tris, 0, hy - 0.18, 0, 6, 0.23, 0.25, 0.36, skin, 0.18, 0.02);
    addBox(tris, 0, hy + 0.02, 0.22, 0.30, 0.075, 0.06, glow, 0.9, 0.98, 0, 0);

    // Головной убор по профилю героя.
    if (prof.head === 'horns') {
      addPrism(tris, -0.18, hy + 0.14, 0.04, 4, 0.085, 0.01, 0.38, sec, 0.5, 0.18);
      addPrism(tris,  0.18, hy + 0.14, 0.04, 4, 0.085, 0.01, 0.38, sec, 0.5, 0.18);
    } else if (prof.head === 'fedora') {
      addPrism(tris, 0, hy + 0.14, 0, 8, 0.44, 0.42, 0.05, dark, 0.25, 0.04);
      addPrism(tris, 0, hy + 0.18, 0, 6, 0.27, 0.21, 0.24, pri, 0.32, 0.06);
      addPrism(tris, 0, hy + 0.20, 0, 6, 0.28, 0.27, 0.05, glow, 0.7, 0.85);
    } else if (prof.head === 'wideHat') {
      addPrism(tris, 0, hy + 0.14, 0, 8, 0.56, 0.12, 0.26, pri, 0.35, 0.08);
      addPrism(tris, 0, hy + 0.17, 0, 8, 0.46, 0.44, 0.04, glow, 0.7, 0.72);
    } else if (prof.head === 'haloCage') {
      for (var hi = 0; hi < 5; hi += 1) {
        var ha = (hi / 5) * TAU + t * 0.9;
        addPrism(tris, Math.cos(ha) * 0.34, hy + 0.06, Math.sin(ha) * 0.34, 4, 0.04, 0.008, 0.28, glow, 0.85, 0.92);
      }
      addPrism(tris, 0, hy + 0.16, 0, 8, 0.24, 0.2, 0.18, sec, 0.7, 0.22);
    } else if (prof.head === 'crown') {
      addPrism(tris, 0, hy + 0.14, 0, 6, 0.26, 0.32, 0.18, sec, 0.82, 0.32);
      addPrism(tris, 0, hy + 0.28, 0.12, 4, 0.08, 0.01, 0.22, glow, 0.9, 0.95);
    } else if (prof.head === 'hood') {
      addPrism(tris, 0, hy - 0.14, -0.05, 6, 0.34, 0.26, 0.48, pri, 0.22, 0.06);
      addPrism(tris, 0, hy + 0.28, -0.18, 4, 0.18, 0.02, 0.22, pri, 0.2, 0.06);
    } else {
      addPrism(tris, 0, hy - 0.04, 0, 8, 0.29, 0.27, 0.30, steel, 0.78, 0.14);
      addBox(tris, 0, hy + 0.06, 0.25, 0.38, 0.14, 0.09, glow, 0.95, 0.95, 0, 0);
    }

    // Оружие.
    if (prof.weapon === 'rifle') {
      addBox(tris, 0.42, 0.12 + breath, 0.56, 0.11, 0.14, 1.48, dark, 0.65, 0.08, -0.12, -0.28);
      addBox(tris, 0.42, 0.18 + breath, 0.96, 0.06, 0.05, 0.72, glow, 0.9, 0.95, -0.12, -0.28);
    } else if (prof.weapon === 'dualGuns') {
      addBox(tris, -0.68, -0.04 + breath, 0.44, 0.10, 0.13, 0.54, steel, 0.75, 0.12, 0.1, -0.18);
      addBox(tris,  0.68,  0.02 + breath, 0.52, 0.10, 0.13, 0.54, steel, 0.75, 0.12, -0.1, -0.12);
      addBox(tris, -0.68,  0.00 + breath, 0.68, 0.06, 0.06, 0.18, glow, 0.9, 0.95, 0, 0);
      addBox(tris,  0.68,  0.06 + breath, 0.76, 0.06, 0.06, 0.18, glow, 0.9, 0.95, 0, 0);
    } else if (prof.weapon === 'heavyCannon') {
      addBox(tris, 0.68, 0.16 + breath, 0.44, 0.26, 0.28, 1.05, sec, 0.72, 0.14, -0.08, -0.12);
      addBox(tris, 0.68, 0.16 + breath, 0.98, 0.18, 0.18, 0.16, glow, 0.9, 0.98, 0, 0);
    } else if (prof.weapon === 'greatsword') {
      addBox(tris, 0.78, 0.48 + breath, 0.34, 0.20, 1.56, 0.06, steel, 0.88, 0.18, -0.34, 0.14);
      addBox(tris, 0.78, 0.54 + breath, 0.34, 0.07, 1.24, 0.08, glow, 0.95, 0.92, -0.34, 0.14);
      addBox(tris, 0.58, -0.14 + breath, 0.26, 0.46, 0.09, 0.12, sec, 0.8, 0.2, -0.34, 0.14);
    } else if (prof.weapon === 'katana') {
      addBox(tris, 0.84, 0.52 + breath, 0.38, 0.075, 1.72, 0.04, glow, 0.95, 0.78, -0.44, 0.22);
      addBox(tris, 0.52, -0.14 + breath, 0.24, 0.24, 0.05, 0.18, sec, 0.85, 0.2, -0.44, 0.22);
    } else if (prof.weapon === 'staff') {
      addBox(tris, 0.78, 0.14 + breath, 0.32, 0.075, 2.02, 0.075, sec, 0.72, 0.16, -0.1, 0.06);
      addPrism(tris, 0.88, 1.08 + breath * 1.8, 0.38, 5, 0.18, 0.01, 0.32, glow, 0.95, 0.98);
      addPrism(tris, 0.88, 1.08 + breath * 1.8, 0.38, 5, 0.18, 0.01, -0.24, glow, 0.9, 0.82);
    } else {
      for (var oi = 0; oi < 3; oi += 1) {
        var oa = t * 2.1 + (oi / 3) * TAU;
        var ox = Math.cos(oa) * 0.92;
        var oy = 0.46 + Math.sin(t * 2.7 + oi) * 0.18;
        var oz = Math.sin(oa) * 0.78;
        addPrism(tris, ox, oy, oz, 5, 0.13, 0.01, 0.18, glow, 0.95, 0.98);
        addPrism(tris, ox, oy, oz, 5, 0.13, 0.01, -0.15, sec, 0.8, 0.72);
      }
    }
    return tris;
  }

  function createHeroStage(canvas) {
    var ctx = canvas.getContext('2d');
    if (!ctx) return { setHero: function () {}, destroy: function () {} };

    var game = 'deadlock';
    var prof = resolveProfile('deadlock', 'bull', 'Abrams');
    var yaw = 0.38, pitch = 0.16, tYaw = 0.38, tPitch = 0.16;
    var dragging = false, lx = 0, ly = 0;
    var time = 0, lastNow = performance.now(), rafId = 0, destroyed = false;
    var keyL = [-0.55, 0.62, 0.56];

    function onDown(e) {
      if (e.button !== 0) return;
      dragging = true; lx = e.clientX; ly = e.clientY;
      canvas.style.cursor = 'grabbing';
    }
    function onMove(e) {
      if (!dragging) return;
      tYaw += (e.clientX - lx) * 0.013;
      tPitch = clamp(tPitch + (e.clientY - ly) * 0.008, -0.35, 0.55);
      lx = e.clientX; ly = e.clientY;
    }
    function onUp() {
      if (!dragging) return;
      dragging = false;
      canvas.style.cursor = 'grab';
    }
    canvas.style.cursor = 'grab';
    canvas.addEventListener('pointerdown', onDown);
    window.addEventListener('pointermove', onMove, { passive: true });
    window.addEventListener('pointerup', onUp, { passive: true });

    function draw(now) {
      if (destroyed) return;
      rafId = requestAnimationFrame(draw);
      var rect = canvas.getBoundingClientRect();
      if (rect.width < 10 || rect.height < 10 || document.hidden) { lastNow = now; return; }
      var dpr = Math.min(window.devicePixelRatio || 1, 2);
      var cw = Math.floor(rect.width * dpr), ch = Math.floor(rect.height * dpr);
      if (canvas.width !== cw || canvas.height !== ch) { canvas.width = cw; canvas.height = ch; }
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      var dt = Math.min(0.05, (now - lastNow) * 0.001);
      lastNow = now;
      time += dt;
      if (!dragging) tYaw += dt * 0.62;
      yaw += (tYaw - yaw) * Math.min(1, dt * 8);
      pitch += (tPitch - pitch) * Math.min(1, dt * 8);

      var w = rect.width, h = rect.height;
      var cx = w * 0.5, cy = h * 0.56;
      var scale = Math.min(w, h) * 0.255;
      var gRgb = hex(prof.g);

      ctx.clearRect(0, 0, w, h);
      var bg = ctx.createRadialGradient(cx, cy - scale * 0.2, 8, cx, cy, scale * 2.35);
      bg.addColorStop(0, 'rgba(' + gRgb[0] + ',' + gRgb[1] + ',' + gRgb[2] + ',0.28)');
      bg.addColorStop(0.6, 'rgba(' + gRgb[0] + ',' + gRgb[1] + ',' + gRgb[2] + ',0.06)');
      bg.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, w, h);

      // Голографическое кольцо под пьедесталом.
      ctx.save();
      ctx.translate(cx, cy + scale * 1.05);
      ctx.beginPath();
      ctx.ellipse(0, 0, scale * 1.48, scale * 0.42, 0, 0, TAU);
      ctx.strokeStyle = 'rgba(' + gRgb[0] + ',' + gRgb[1] + ',' + gRgb[2] + ',0.45)';
      ctx.setLineDash([6, 8]);
      ctx.lineWidth = 1.2;
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.restore();

      var tris = buildSceneTris(prof, game, time);
      var cyw = Math.cos(yaw), syw = Math.sin(yaw);
      var cpt = Math.cos(pitch), spt = Math.sin(pitch);
      var rot = function (p) {
        var x1 = p[0] * cyw + p[2] * syw;
        var z1 = -p[0] * syw + p[2] * cyw;
        return [x1, p[1] * cpt - z1 * spt, p[1] * spt + z1 * cpt];
      };

      var camDist = 6.2;
      var proj = [];
      for (var i = 0; i < tris.length; i += 1) {
        var tr = tris[i];
        var rn = rot(tr.n);
        if (rn[2] < -0.18) continue;
        var ra = rot(tr.a), rb = rot(tr.b), rc = rot(tr.c), rm = rot(tr.m);
        var pa = camDist / (camDist - ra[2]);
        var pb = camDist / (camDist - rb[2]);
        var pc = camDist / (camDist - rc[2]);
        proj.push({
          z: rm[2],
          x0: cx + ra[0] * scale * pa, y0: cy - ra[1] * scale * pa,
          x1: cx + rb[0] * scale * pb, y1: cy - rb[1] * scale * pb,
          x2: cx + rc[0] * scale * pc, y2: cy - rc[1] * scale * pc,
          n: rn, tr: tr,
        });
      }
      proj.sort(function (a, b) { return a.z - b.z; });

      ctx.lineWidth = 0.65;
      ctx.lineJoin = 'round';
      for (var j = 0; j < proj.length; j += 1) {
        var d = proj[j], t0 = d.tr;
        var ndl = Math.max(0, d.n[0] * keyL[0] + d.n[1] * keyL[1] + d.n[2] * keyL[2]);
        var rim = Math.pow(1 - clamp(d.n[2], 0, 1), 2.4) * 0.55;
        var lit = 0.28 + ndl * 0.98;
        var em = t0.em;
        var cr = t0.rgb[0] * (lit * (1 - em) + em * 1.15) + gRgb[0] * rim;
        var cg = t0.rgb[1] * (lit * (1 - em) + em * 1.15) + gRgb[1] * rim;
        var cb = t0.rgb[2] * (lit * (1 - em) + em * 1.15) + gRgb[2] * rim;
        var fill = 'rgb(' + (cr > 255 ? 255 : cr | 0) + ',' + (cg > 255 ? 255 : cg | 0) + ',' + (cb > 255 ? 255 : cb | 0) + ')';
        ctx.fillStyle = fill;
        ctx.strokeStyle = fill;
        ctx.beginPath();
        ctx.moveTo(d.x0, d.y0);
        ctx.lineTo(d.x1, d.y1);
        ctx.lineTo(d.x2, d.y2);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      }
    }

    rafId = requestAnimationFrame(draw);
    return {
      setHero: function (nextGame, id, label) {
        game = nextGame || 'deadlock';
        prof = resolveProfile(game, id, label);
        tYaw = 0.36;
        return prof;
      },
      destroy: function () {
        destroyed = true;
        cancelAnimationFrame(rafId);
        canvas.removeEventListener('pointerdown', onDown);
        window.removeEventListener('pointermove', onMove);
        window.removeEventListener('pointerup', onUp);
      },
    };
  }

  window.createHeroStage = createHeroStage;
  window.resolveHeroProfile = resolveProfile;
})();`;
