/**
 * Движок космического фона, атмосферных частиц планет и эффекта гиперпрыжка между мирами.
 *
 * Рисуется на одном фиксированном `<canvas>` без внешних библиотек. Каждая дисциплина
 * задаёт свою физику частиц через `data-world` на `<body>`:
 * - `deadlock` — восходящие сферы душ (спектральный салатовый + тёплые искры Amber Hand);
 * - `dota2` — горячие угли с турбулентным сносом;
 * - `valorant` — острые ромбовидные осколки радианита с диагональным дрейфом;
 * - `genshin` — парящие звёздные лепестки и мягкие световые пылинки;
 * - `hub` (общие страницы) — спокойное глубокое звёздное поле с лёгким параллаксом.
 *
 * При `prefers-reduced-motion: reduce` рисуется один статичный кадр, а гиперпрыжок
 * пропускается — навигация остаётся мгновенной.
 */

export const COSMOS_MARKUP = `<canvas class="cosmos" id="cosmos" aria-hidden="true"></canvas><div class="warp-veil" id="warpVeil" aria-hidden="true"></div>`;

export const COSMOS_SCRIPT = `<script>
(function () {
  var canvas = document.getElementById('cosmos');
  if (!canvas || !canvas.getContext) return;
  var ctx = canvas.getContext('2d');
  if (!ctx) return;

  var reduced = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var world = document.body.getAttribute('data-world') || 'hub';
  var veil = document.getElementById('warpVeil');

  var PALETTES = {
    hub:      { stars: '#dce8ff', a: '#3fd4e8', b: '#8f7bd8', kind: 'dust',   count: 26 },
    deadlock: { stars: '#e9f7c6', a: '#b8d94e', b: '#f5a623', kind: 'orbs',   count: 42 },
    dota2:    { stars: '#ffe3cc', a: '#e07a2f', b: '#ff4d2e', kind: 'embers', count: 48 },
    valorant: { stars: '#ffdce0', a: '#ff4655', b: '#4fe3f2', kind: 'shards', count: 34 },
    genshin:  { stars: '#d8fff0', a: '#3fbf8f', b: '#f5dc8c', kind: 'petals', count: 40 },
    lol:      { stars: '#f7eccd', a: '#c8aa6e', b: '#4fa8d6', kind: 'dust',   count: 30 },
    tft:      { stars: '#e7e0ff', a: '#8f7bd8', b: '#52c8e8', kind: 'dust',   count: 30 },
  };
  var pal = PALETTES[world] || PALETTES.hub;

  var w = 0, h = 0, dpr = 1;
  var stars = [];
  var motes = [];
  var mx = 0, my = 0, tx = 0, ty = 0;
  var warp = 0, warping = false, warpTarget = '';

  function rand(min, max) { return min + Math.random() * (max - min); }

  function spawnMote(randomY) {
    var kind = pal.kind;
    var color = Math.random() < 0.72 ? pal.a : pal.b;
    if (kind === 'orbs') {
      return { x: rand(0, w), y: randomY ? rand(0, h) : h + rand(10, 80), r: rand(2.2, 6.2), vx: rand(-0.18, 0.18), vy: rand(-0.62, -0.2), a: rand(0.16, 0.52), ph: rand(0, 6.28), sp: rand(0.015, 0.035), c: color };
    }
    if (kind === 'embers') {
      return { x: rand(0, w), y: randomY ? rand(0, h) : h + rand(6, 60), r: rand(1.1, 3.1), vx: rand(-0.4, 0.75), vy: rand(-1.35, -0.42), a: rand(0.28, 0.8), ph: rand(0, 6.28), sp: rand(0.04, 0.09), c: color };
    }
    if (kind === 'shards') {
      return { x: randomY ? rand(0, w) : rand(-60, w), y: randomY ? rand(0, h) : h + rand(10, 70), r: rand(2.5, 6.5), vx: rand(0.15, 0.55), vy: rand(-0.55, -0.18), a: rand(0.14, 0.44), ph: rand(0, 6.28), sp: rand(0.012, 0.032), c: color };
    }
    if (kind === 'petals') {
      return { x: rand(0, w), y: randomY ? rand(0, h) : -rand(10, 60), r: rand(1.8, 4.4), vx: rand(-0.35, 0.42), vy: rand(0.22, 0.58), a: rand(0.22, 0.62), ph: rand(0, 6.28), sp: rand(0.02, 0.048), c: color };
    }
    return { x: rand(0, w), y: rand(0, h), r: rand(1.2, 2.8), vx: rand(-0.14, 0.14), vy: rand(-0.16, 0.08), a: rand(0.1, 0.3), ph: rand(0, 6.28), sp: rand(0.01, 0.025), c: color };
  }

  function resize() {
    dpr = Math.min(window.devicePixelRatio || 1, 1.75);
    w = window.innerWidth;
    h = window.innerHeight;
    canvas.width = Math.max(1, Math.floor(w * dpr));
    canvas.height = Math.max(1, Math.floor(h * dpr));
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    var starCount = Math.min(170, Math.max(70, Math.floor((w * h) / 10500)));
    stars = [];
    for (var i = 0; i < starCount; i += 1) {
      stars.push({
        x: rand(-0.55, 0.55),
        y: rand(-0.55, 0.55),
        z: rand(0.15, 1),
        r: rand(0.55, 1.85),
        tw: rand(0, 6.28),
        ts: rand(0.012, 0.042),
      });
    }
    motes = [];
    for (var j = 0; j < pal.count; j += 1) motes.push(spawnMote(true));
  }

  function draw(now) {
    ctx.clearRect(0, 0, w, h);
    mx += (tx - mx) * 0.05;
    my += (ty - my) * 0.05;

    var cx = w * 0.5;
    var cy = h * 0.46;

    if (warping) {
      warp = Math.min(1, warp + 0.055);
      if (warpTarget && warp >= 0.96) {
        var go = warpTarget;
        warpTarget = '';
        location.href = go;
      }
    } else if (warp > 0) {
      warp = Math.max(0, warp - 0.08);
    }

    // Звёздное поле + радиальное растяжение при гиперпрыжке между планетами.
    for (var i = 0; i < stars.length; i += 1) {
      var s = stars[i];
      if (!reduced) {
        s.tw += s.ts;
        if (warp > 0.01) {
          s.z -= 0.042 * warp;
          if (s.z <= 0.04) {
            s.x = rand(-0.55, 0.55);
            s.y = rand(-0.55, 0.55);
            s.z = 1;
          }
        }
      }
      var depth = 0.35 + (1 - s.z) * 0.95;
      var sx = cx + (s.x / (0.28 + s.z * 0.72)) * w * 0.88 - mx * 22 * depth;
      var sy = cy + (s.y / (0.28 + s.z * 0.72)) * h * 0.88 - my * 16 * depth;
      var alpha = (0.24 + 0.58 * (0.5 + 0.5 * Math.sin(s.tw))) * (0.4 + 0.6 * (1 - s.z));

      if (warp > 0.04) {
        var dx = sx - cx;
        var dy = sy - cy;
        var tail = 1 - warp * 0.28 * depth;
        ctx.strokeStyle = pal.stars;
        ctx.globalAlpha = Math.min(0.95, alpha + warp * 0.45);
        ctx.lineWidth = s.r * (0.8 + warp * 1.1);
        ctx.beginPath();
        ctx.moveTo(cx + dx * tail, cy + dy * tail);
        ctx.lineTo(sx, sy);
        ctx.stroke();
      } else {
        ctx.fillStyle = pal.stars;
        ctx.globalAlpha = alpha;
        ctx.beginPath();
        ctx.arc(sx, sy, s.r, 0, 6.283);
        ctx.fill();
      }
    }

    // Атмосферные частицы текущей планеты.
    if (warp < 0.75) {
      var fade = 1 - warp * 1.3;
      for (var j = 0; j < motes.length; j += 1) {
        var m = motes[j];
        if (!reduced) {
          m.ph += m.sp;
          m.x += m.vx + Math.sin(m.ph) * (pal.kind === 'embers' ? 0.45 : 0.22);
          m.y += m.vy;
          if (m.y < -80 || m.y > h + 90 || m.x < -80 || m.x > w + 80) {
            motes[j] = spawnMote(false);
            continue;
          }
        }
        var px = m.x - mx * 34;
        var py = m.y - my * 24;
        var pulse = 0.72 + 0.28 * Math.sin(m.ph + (now || 0) * 0.0004);
        ctx.globalAlpha = Math.max(0, m.a * pulse * fade);

        if (pal.kind === 'orbs') {
          var grad = ctx.createRadialGradient(px, py, 0, px, py, m.r * 3.2);
          grad.addColorStop(0, m.c);
          grad.addColorStop(0.35, m.c);
          grad.addColorStop(1, 'rgba(0,0,0,0)');
          ctx.fillStyle = grad;
          ctx.beginPath();
          ctx.arc(px, py, m.r * 3.2, 0, 6.283);
          ctx.fill();
        } else if (pal.kind === 'shards') {
          ctx.save();
          ctx.translate(px, py);
          ctx.rotate(m.ph * 0.65);
          ctx.strokeStyle = m.c;
          ctx.lineWidth = 1.25;
          ctx.beginPath();
          ctx.moveTo(0, -m.r);
          ctx.lineTo(m.r * 0.65, 0);
          ctx.lineTo(0, m.r);
          ctx.lineTo(-m.r * 0.65, 0);
          ctx.closePath();
          ctx.stroke();
          ctx.restore();
        } else if (pal.kind === 'petals') {
          ctx.save();
          ctx.translate(px, py);
          ctx.rotate(Math.sin(m.ph) * 0.8);
          ctx.fillStyle = m.c;
          ctx.beginPath();
          ctx.ellipse(0, 0, m.r * 1.4, m.r * 0.55, 0.4, 0, 6.283);
          ctx.fill();
          ctx.restore();
        } else {
          ctx.fillStyle = m.c;
          ctx.beginPath();
          ctx.arc(px, py, m.r, 0, 6.283);
          ctx.fill();
        }
      }
    }
    ctx.globalAlpha = 1;
    if (!reduced) requestAnimationFrame(draw);
  }

  window.addEventListener('resize', resize, { passive: true });
  if (!reduced) {
    window.addEventListener('pointermove', function (event) {
      tx = (event.clientX / Math.max(1, w)) - 0.5;
      ty = (event.clientY / Math.max(1, h)) - 0.5;
    }, { passive: true });
  }

  /**
   * Плавный гиперпрыжок при переходе на другую планету (ссылки с \`data-warp\`).
   * Модификаторы (Ctrl/Cmd/Shift/средняя кнопка) не перехватываем — вкладки открываются штатно.
   */
  window.__warpTo = function (href, accent) {
    if (!href) return;
    if (reduced) { location.href = href; return; }
    if (warping) return;
    warping = true;
    warpTarget = href;
    if (accent) { pal = Object.assign({}, pal, { a: accent }); }
    document.body.classList.add('warping');
    if (veil && accent) veil.style.setProperty('--warp-c', accent);
    setTimeout(function () { if (warpTarget) { var go = warpTarget; warpTarget = ''; location.href = go; } }, 460);
  };

  document.addEventListener('click', function (event) {
    if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    var link = event.target.closest ? event.target.closest('a[data-warp]') : null;
    if (!link) return;
    var href = link.getAttribute('href');
    if (!href || href === location.pathname) return;
    event.preventDefault();
    window.__warpTo(href, link.getAttribute('data-accent') || '');
  });

  // Возврат кнопкой «Назад» из bfcache снимает занавес гиперпрыжка.
  window.addEventListener('pageshow', function () {
    warping = false;
    warp = 0;
    warpTarget = '';
    document.body.classList.remove('warping');
  });

  resize();
  if (reduced) draw(0);
  else requestAnimationFrame(draw);
})();
</script>`;
