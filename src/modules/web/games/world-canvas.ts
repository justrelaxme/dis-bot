/**
 * Живой 60 FPS иллюстрированный фоновый мир для всех 27 игровых комнат хаба `/games`.
 * Подключается к `<canvas id="prWorldCanvas"></canvas>` и выбирает сцену по `body[data-game]`.
 * Чистый ES2020 IIFE без зависимостей; поддерживает DPR <= 2, resize, pause при `document.hidden`
 * и статичный рендер при `prefers-reduced-motion: reduce`.
 */

export const WORLD_CANVAS_SCRIPT: string = String.raw`(function () {
  var canvas = document.getElementById('prWorldCanvas');
  if (!canvas || typeof canvas.getContext !== 'function') return;
  var ctx = canvas.getContext('2d');
  if (!ctx) return;

  var body = document.body;
  var gameId = (body && body.getAttribute('data-game')) || 'default';
  var TAU = Math.PI * 2;
  var PI = Math.PI;

  function clamp(v, lo, hi) {
    return v < lo ? lo : v > hi ? hi : v;
  }

  function lerp(a, b, t) {
    return a + (b - a) * t;
  }

  function mixRgb(c1, c2, t, alpha) {
    var r = Math.round(lerp(c1[0], c2[0], t));
    var g = Math.round(lerp(c1[1], c2[1], t));
    var b = Math.round(lerp(c1[2], c2[2], t));
    if (alpha === undefined) return 'rgb(' + r + ',' + g + ',' + b + ')';
    return 'rgba(' + r + ',' + g + ',' + b + ',' + alpha.toFixed(3) + ')';
  }

  function createRng(seed) {
    var s = seed >>> 0;
    return function () {
      s = (s + 0x6d2b79f5) >>> 0;
      var t = Math.imul(s ^ (s >>> 15), 1 | s);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function makePattern(size, paintFn) {
    var off = document.createElement('canvas');
    off.width = size;
    off.height = size;
    var octx = off.getContext('2d');
    if (!octx) return null;
    paintFn(octx, size);
    return ctx.createPattern(off, 'repeat');
  }

  function roundRectPath(c, x, y, w, h, r) {
    var rr = Math.min(r, w * 0.5, h * 0.5);
    c.beginPath();
    c.moveTo(x + rr, y);
    c.arcTo(x + w, y, x + w, y + h, rr);
    c.arcTo(x + w, y + h, x, y + h, rr);
    c.arcTo(x, y + h, x, y, rr);
    c.arcTo(x, y, x + w, y, rr);
    c.closePath();
  }

  function drawStar(c, cx, cy, spikes, outerR, innerR, rot) {
    var step = PI / spikes;
    var a = (rot || 0) - PI * 0.5;
    c.beginPath();
    for (var i = 0; i < spikes * 2; i++) {
      var r = (i & 1) === 0 ? outerR : innerR;
      var px = cx + Math.cos(a) * r;
      var py = cy + Math.sin(a) * r;
      if (i === 0) c.moveTo(px, py);
      else c.lineTo(px, py);
      a += step;
    }
    c.closePath();
  }

  function makeHalftoneSprite(radius, spacing, maxDot, color) {
    var pad = Math.ceil(maxDot + 2);
    var size = Math.ceil(radius * 2 + pad * 2);
    var off = document.createElement('canvas');
    off.width = size;
    off.height = size;
    var octx = off.getContext('2d');
    if (!octx) return null;
    var half = size * 0.5;
    octx.translate(half, half);
    octx.fillStyle = color;
    octx.beginPath();
    var cols = Math.ceil(radius / spacing);
    for (var gx = -cols; gx <= cols; gx++) {
      for (var gy = -cols; gy <= cols; gy++) {
        var px = gx * spacing + ((gy & 1) ? spacing * 0.5 : 0);
        var py = gy * spacing;
        var d = Math.hypot(px, py) / radius;
        if (d < 1) {
          var dr = maxDot * (1 - d * d);
          if (dr > 0.6) {
            octx.moveTo(px + dr, py);
            octx.arc(px, py, dr, 0, TAU);
          }
        }
      }
    }
    octx.fill();
    return off;
  }

  function drawHalftoneSprite(c, sprite, cx, cy, angle) {
    if (!sprite) return;
    c.save();
    c.translate(cx, cy);
    if (angle) c.rotate(angle);
    c.drawImage(sprite, -sprite.width * 0.5, -sprite.height * 0.5);
    c.restore();
  }

  /* ── 1. BUNKER — Fallout Vault-OS CRT Terminal ── */
  function createBunkerScene() {
    var rng = createRng(101);
    var dust = [];
    for (var i = 0; i < 48; i++) {
      dust.push({
        x: rng(),
        y: rng(),
        r: 0.9 + rng() * 2.1,
        vx: (rng() - 0.5) * 0.009,
        vy: -(0.006 + rng() * 0.014),
        phase: rng() * TAU,
        amber: rng() > 0.72,
      });
    }
    var scanPattern = makePattern(8, function (o, s) {
      o.fillStyle = 'rgba(0,0,0,0.20)';
      o.fillRect(0, 0, s, 1);
      o.fillStyle = 'rgba(130,255,95,0.025)';
      o.fillRect(0, 4, s, 1);
    });

    function drawCrosshair(x, y, size, flipX, flipY) {
      ctx.beginPath();
      ctx.moveTo(x, y + flipY * size);
      ctx.lineTo(x, y);
      ctx.lineTo(x + flipX * size, y);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(x + flipX * 8, y + flipY * 14);
      ctx.lineTo(x + flipX * 20, y + flipY * 14);
      ctx.moveTo(x + flipX * 14, y + flipY * 8);
      ctx.lineTo(x + flipX * 14, y + flipY * 20);
      ctx.stroke();
    }

    return {
      draw: function (W, H, t, dt) {
        var bg = ctx.createRadialGradient(W * 0.5, H * 0.44, 10, W * 0.5, H * 0.5, Math.max(W, H) * 0.78);
        bg.addColorStop(0, '#13200d');
        bg.addColorStop(0.55, '#091006');
        bg.addColorStop(1, '#040602');
        ctx.fillStyle = bg;
        ctx.fillRect(0, 0, W, H);

        // Perspective telemetry floor grid
        var horizonY = H * 0.58;
        ctx.save();
        ctx.strokeStyle = 'rgba(116, 232, 84, 0.10)';
        ctx.lineWidth = 1;
        var cols = 16;
        for (var i = -cols; i <= cols; i++) {
          var ratio = i / cols;
          ctx.beginPath();
          ctx.moveTo(W * 0.5 + ratio * W * 0.14, horizonY);
          ctx.lineTo(W * 0.5 + ratio * W * 1.15, H);
          ctx.stroke();
        }
        var rows = 10;
        var scroll = (t * 0.22) % 1;
        for (var r = 0; r < rows; r++) {
          var p = (r + scroll) / rows;
          var y = horizonY + Math.pow(p, 1.85) * (H - horizonY);
          ctx.strokeStyle = 'rgba(116, 232, 84,' + (0.04 + p * 0.12).toFixed(3) + ')';
          ctx.beginPath();
          ctx.moveTo(0, y);
          ctx.lineTo(W, y);
          ctx.stroke();
        }
        // Subtle vertical telemetry scale bars on outer edges
        ctx.strokeStyle = 'rgba(132, 245, 96, 0.13)';
        for (var sy = 90; sy < H - 120; sy += 18) {
          var tickW = (sy % 90 === 0) ? 14 : 7;
          ctx.beginPath();
          ctx.moveTo(14, sy);
          ctx.lineTo(14 + tickW, sy);
          ctx.moveTo(W - 14, sy);
          ctx.lineTo(W - 14 - tickW, sy);
          ctx.stroke();
        }
        ctx.restore();

        // Corner technical crosshairs & telemetry rings
        var m = Math.min(34, W * 0.035);
        ctx.save();
        ctx.strokeStyle = 'rgba(132, 245, 96, 0.30)';
        ctx.lineWidth = 1.4;
        drawCrosshair(m, m + 42, 28, 1, 1);
        drawCrosshair(W - m, m + 42, 28, -1, 1);
        drawCrosshair(m, H - m, 28, 1, -1);
        drawCrosshair(W - m, H - m, 28, -1, -1);

        // Rotating Vault calibration dial in bottom-left margin
        var dialX = m + 48;
        var dialY = H - m - 52;
        if (W > 640) {
          ctx.strokeStyle = 'rgba(132, 245, 96, 0.18)';
          ctx.beginPath();
          ctx.arc(dialX, dialY, 24, 0, TAU);
          ctx.stroke();
          ctx.strokeStyle = 'rgba(245, 158, 11, 0.34)';
          ctx.beginPath();
          ctx.arc(dialX, dialY, 18, t * 0.6, t * 0.6 + PI * 0.85);
          ctx.stroke();
        }
        ctx.restore();

        // Geiger oscilloscope sine + radiation spike wave across bottom
        var baseY = H * 0.87;
        var amp = Math.min(32, H * 0.044);
        var stepX = Math.max(4, Math.floor(W / 180));
        var spikeCenter1 = ((t * 0.24) % 1.3) - 0.15;
        var spikeCenter2 = ((t * 0.17 + 0.55) % 1.3) - 0.15;

        function geigerVal(nx, phaseShift) {
          var s1 = Math.sin(nx * 24 - t * 3.1 + phaseShift) * 0.34;
          var s2 = Math.sin(nx * 57 + t * 5.2 + phaseShift * 1.4) * 0.14;
          var d1 = (nx - spikeCenter1) * 28;
          var pulse1 = Math.exp(-d1 * d1) * Math.sin(d1 * 7.5) * 1.45;
          var d2 = (nx - spikeCenter2) * 34;
          var pulse2 = Math.exp(-d2 * d2) * Math.cos(d2 * 9.0) * 1.1;
          return (s1 + s2 + pulse1 + pulse2) * amp;
        }

        // Amber echo trace
        ctx.save();
        ctx.beginPath();
        for (var ax = 0; ax <= W; ax += stepX) {
          var anx = ax / W;
          var ay = baseY + 6 + geigerVal(anx - 0.015, 0.9) * 0.68;
          if (ax === 0) ctx.moveTo(ax, ay);
          else ctx.lineTo(ax, ay);
        }
        ctx.strokeStyle = 'rgba(245, 168, 36, 0.28)';
        ctx.lineWidth = 1.6;
        ctx.stroke();

        // Primary phosphor green Geiger wave (glow pass + crisp core)
        ctx.beginPath();
        for (var gx = 0; gx <= W; gx += stepX) {
          var gnx = gx / W;
          var gy = baseY + geigerVal(gnx, 0);
          if (gx === 0) ctx.moveTo(gx, gy);
          else ctx.lineTo(gx, gy);
        }
        ctx.strokeStyle = 'rgba(110, 255, 78, 0.22)';
        ctx.lineWidth = 7;
        ctx.stroke();
        ctx.strokeStyle = 'rgba(154, 255, 118, 0.78)';
        ctx.lineWidth = 1.8;
        ctx.stroke();
        ctx.restore();

        // Floating radioactive phosphor dust
        for (var j = 0; j < dust.length; j++) {
          var p = dust[j];
          p.x = (p.x + p.vx * dt + 1) % 1;
          p.y = (p.y + p.vy * dt + 1) % 1;
          var px = p.x * W + Math.sin(t * 0.9 + p.phase) * 9;
          var py = p.y * H;
          var pulse = 0.24 + 0.34 * (0.5 + 0.5 * Math.sin(t * 1.8 + p.phase));
          ctx.fillStyle = p.amber
            ? 'rgba(251, 191, 36,' + (pulse * 0.75).toFixed(3) + ')'
            : 'rgba(134, 255, 102,' + pulse.toFixed(3) + ')';
          ctx.beginPath();
          ctx.arc(px, py, p.r, 0, TAU);
          ctx.fill();
        }

        // Moving horizontal CRT phosphor refresh beam
        var beamY = ((t * 0.14) % 1.24 - 0.12) * H;
        var beamGrad = ctx.createLinearGradient(0, beamY - 46, 0, beamY + 46);
        beamGrad.addColorStop(0, 'rgba(130,255,95,0)');
        beamGrad.addColorStop(0.5, 'rgba(130,255,95,0.085)');
        beamGrad.addColorStop(1, 'rgba(130,255,95,0)');
        ctx.fillStyle = beamGrad;
        ctx.fillRect(0, beamY - 46, W, 92);

        if (scanPattern) {
          ctx.fillStyle = scanPattern;
          ctx.fillRect(0, 0, W, H);
        }

        // Subtle CRT curved vignette
        var vig = ctx.createRadialGradient(W * 0.5, H * 0.5, Math.min(W, H) * 0.35, W * 0.5, H * 0.5, Math.max(W, H) * 0.72);
        vig.addColorStop(0, 'rgba(0,0,0,0)');
        vig.addColorStop(1, 'rgba(0,0,0,0.48)');
        ctx.fillStyle = vig;
        ctx.fillRect(0, 0, W, H);
      },
    };
  }

  /* ── 2. MAFIA — 1930s Noir Chicago Skyline (Dynamic Day/Night) ── */
  function createMafiaScene() {
    var rng = createRng(202);
    var dayMix = body && body.classList.contains('mafia-day') ? 1 : 0;

    // Stars
    var stars = [];
    for (var s = 0; s < 64; s++) {
      stars.push({ x: rng(), y: rng() * 0.52, r: 0.6 + rng() * 1.4, phase: rng() * TAU });
    }

    // Two layers of Art-Deco Chicago skyscrapers
    function genSkyline(count, minH, maxH, seedShift) {
      var r = createRng(230 + seedShift);
      var list = [];
      var cursor = -0.02;
      for (var i = 0; i < count; i++) {
        var bw = (1.06 / count) * (0.72 + r() * 0.56);
        var bh = minH + r() * (maxH - minH);
        var style = Math.floor(r() * 4); // 0: ziggurat, 1: spire, 2: flat crown, 3: twin step
        var cols = Math.max(2, Math.floor(bw * 92));
        var rows = Math.max(3, Math.floor(bh * 46));
        var wins = [];
        for (var wy = 0; wy < rows; wy++) {
          for (var wx = 0; wx < cols; wx++) {
            if (r() < 0.24) {
              wins.push({
                cx: (wx + 0.5) / cols,
                cy: (wy + 0.5) / rows,
                warm: r() > 0.25,
                phase: r() * TAU,
                flicker: r() < 0.14,
              });
            }
          }
        }
        list.push({
          x: cursor,
          w: bw,
          h: bh,
          style: style,
          hasBeacon: style === 1 && r() > 0.35,
          wins: wins,
        });
        cursor += bw * (0.86 + r() * 0.22);
      }
      return list;
    }

    var farTowers = genSkyline(20, 0.15, 0.34, 1);
    var nearTowers = genSkyline(16, 0.12, 0.29, 9);

    // Raindrops (night)
    var rain = [];
    for (var ri = 0; ri < 110; ri++) {
      rain.push({
        x: rng(),
        y: rng(),
        len: 14 + rng() * 24,
        speed: 0.72 + rng() * 0.55,
        alpha: 0.12 + rng() * 0.22,
      });
    }

    // Golden dust motes (day)
    var motes = [];
    for (var mi = 0; mi < 46; mi++) {
      motes.push({
        x: rng(),
        y: rng(),
        r: 1.0 + rng() * 2.3,
        vx: 0.004 + rng() * 0.01,
        vy: -(0.004 + rng() * 0.01),
        phase: rng() * TAU,
      });
    }

    // Dawn clouds (day)
    var clouds = [];
    for (var ci = 0; ci < 7; ci++) {
      clouds.push({
        x: rng() * 1.2 - 0.1,
        y: 0.12 + rng() * 0.30,
        w: 110 + rng() * 150,
        h: 26 + rng() * 26,
        speed: 0.005 + rng() * 0.008,
      });
    }

    function drawTowerSilhouette(b, W, H, fillCol, rimCol, windowAlpha, t) {
      var bx = b.x * W;
      var bw = b.w * W;
      var bh = b.h * H;
      var by = H - bh;

      ctx.fillStyle = fillCol;
      ctx.fillRect(bx, by, bw, bh + 2);

      // Art-Deco stepped crowns & needle spires
      if (b.style === 0) {
        ctx.fillRect(bx + bw * 0.14, by - bh * 0.10, bw * 0.72, bh * 0.10 + 1);
        ctx.fillRect(bx + bw * 0.30, by - bh * 0.18, bw * 0.40, bh * 0.08 + 1);
      } else if (b.style === 1) {
        ctx.fillRect(bx + bw * 0.18, by - bh * 0.11, bw * 0.64, bh * 0.11 + 1);
        ctx.beginPath();
        ctx.moveTo(bx + bw * 0.34, by - bh * 0.11);
        ctx.lineTo(bx + bw * 0.50, by - bh * 0.28);
        ctx.lineTo(bx + bw * 0.66, by - bh * 0.11);
        ctx.closePath();
        ctx.fill();
        ctx.strokeStyle = fillCol;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(bx + bw * 0.50, by - bh * 0.28);
        ctx.lineTo(bx + bw * 0.50, by - bh * 0.42);
        ctx.stroke();
        if (b.hasBeacon) {
          var blink = 0.35 + 0.65 * (0.5 + 0.5 * Math.sin(t * 2.8 + bx * 0.05));
          ctx.fillStyle = 'rgba(244, 63, 94,' + blink.toFixed(3) + ')';
          ctx.beginPath();
          ctx.arc(bx + bw * 0.50, by - bh * 0.42, 2.3, 0, TAU);
          ctx.fill();
        }
      } else if (b.style === 3) {
        ctx.fillRect(bx + bw * 0.08, by - bh * 0.08, bw * 0.28, bh * 0.08 + 1);
        ctx.fillRect(bx + bw * 0.64, by - bh * 0.08, bw * 0.28, bh * 0.08 + 1);
      }

      // Subtle rim highlight along top edge
      if (rimCol) {
        ctx.strokeStyle = rimCol;
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(bx + 1, by + 0.5);
        ctx.lineTo(bx + bw - 1, by + 0.5);
        ctx.stroke();
      }

      // Warm glowing apartment windows
      if (windowAlpha > 0.03) {
        var ww = Math.max(2.2, Math.min(5.2, bw * 0.08));
        var wh = Math.max(3.2, Math.min(7.5, bh * 0.032));
        for (var wi = 0; wi < b.wins.length; wi++) {
          var wn = b.wins[wi];
          var fl = wn.flicker ? (Math.sin(t * 1.4 + wn.phase) > -0.2 ? 1 : 0.2) : 1;
          var a = windowAlpha * fl * (wn.warm ? 0.84 : 0.55);
          ctx.fillStyle = wn.warm
            ? 'rgba(253, 224, 118,' + a.toFixed(3) + ')'
            : 'rgba(255, 241, 200,' + a.toFixed(3) + ')';
          var wx = bx + bw * (0.1 + wn.cx * 0.8) - ww * 0.5;
          var wy = by + bh * (0.08 + wn.cy * 0.82);
          ctx.fillRect(wx, wy, ww, wh);
        }
      }
    }

    return {
      draw: function (W, H, t, dt, isStatic) {
        var targetDay = body && body.classList.contains('mafia-day') ? 1 : 0;
        if (isStatic) dayMix = targetDay;
        else dayMix += (targetDay - dayMix) * Math.min(1, dt * 2.2);
        var nightMix = 1 - dayMix;

        // Sky gradient blending smoothly between noir night & crimson-amber dawn
        var sky = ctx.createLinearGradient(0, 0, 0, H);
        sky.addColorStop(0, mixRgb([9, 4, 20], [43, 18, 24], dayMix));
        sky.addColorStop(0.45, mixRgb([26, 7, 26], [108, 34, 34], dayMix));
        sky.addColorStop(0.78, mixRgb([56, 12, 30], [204, 102, 38], dayMix));
        sky.addColorStop(1, mixRgb([18, 4, 10], [242, 178, 86], dayMix));
        ctx.fillStyle = sky;
        ctx.fillRect(0, 0, W, H);

        // Night stars
        if (nightMix > 0.04) {
          for (var i = 0; i < stars.length; i++) {
            var st = stars[i];
            var tw = (0.35 + 0.65 * (0.5 + 0.5 * Math.sin(t * 1.9 + st.phase))) * nightMix;
            ctx.fillStyle = 'rgba(241, 245, 255,' + (tw * 0.65).toFixed(3) + ')';
            ctx.beginPath();
            ctx.arc(st.x * W, st.y * H, st.r, 0, TAU);
            ctx.fill();
          }
        }

        // Day rising sun glow & soft dawn sunbeams behind skyline
        if (dayMix > 0.02) {
          var sunX = W * 0.52;
          var sunY = H * (0.76 - dayMix * 0.06);
          var sunR = Math.min(W, H) * 0.44;
          var sunHalo = ctx.createRadialGradient(sunX, sunY, 8, sunX, sunY, sunR);
          sunHalo.addColorStop(0, 'rgba(255, 244, 186,' + (0.62 * dayMix).toFixed(3) + ')');
          sunHalo.addColorStop(0.32, 'rgba(245, 158, 11,' + (0.36 * dayMix).toFixed(3) + ')');
          sunHalo.addColorStop(0.7, 'rgba(190, 24, 93,' + (0.14 * dayMix).toFixed(3) + ')');
          sunHalo.addColorStop(1, 'rgba(245, 158, 11, 0)');
          ctx.fillStyle = sunHalo;
          ctx.fillRect(0, 0, W, H);

          // Subtle fanning dawn rays
          ctx.save();
          ctx.translate(sunX, sunY);
          for (var ray = 0; ray < 7; ray++) {
            var ra = -PI + 0.25 + ray * 0.42 + Math.sin(t * 0.2 + ray) * 0.03;
            ctx.fillStyle = 'rgba(254, 215, 118,' + (0.045 * dayMix).toFixed(3) + ')';
            ctx.beginPath();
            ctx.moveTo(0, 0);
            ctx.arc(0, 0, Math.max(W, H) * 0.9, ra - 0.06, ra + 0.06);
            ctx.closePath();
            ctx.fill();
          }
          ctx.restore();

          // Drifting dawn clouds
          for (var c = 0; c < clouds.length; c++) {
            var cl = clouds[c];
            cl.x += cl.speed * dt;
            if (cl.x > 1.22) cl.x = -0.22;
            var cx = cl.x * W;
            var cy = cl.y * H;
            ctx.fillStyle = 'rgba(253, 198, 134,' + (0.16 * dayMix).toFixed(3) + ')';
            ctx.beginPath();
            ctx.ellipse(cx, cy, cl.w * 0.5, cl.h * 0.46, 0, 0, TAU);
            ctx.ellipse(cx - cl.w * 0.26, cy + 4, cl.w * 0.34, cl.h * 0.36, 0, 0, TAU);
            ctx.ellipse(cx + cl.w * 0.28, cy + 5, cl.w * 0.36, cl.h * 0.34, 0, 0, TAU);
            ctx.fill();
          }
        }

        // Huge glowing noir full moon with illustrated craters (night)
        if (nightMix > 0.02) {
          var moonX = W * 0.80;
          var moonY = H * (0.20 + dayMix * 0.14);
          var moonR = clamp(Math.min(W, H) * 0.088, 36, 76);

          var halo = ctx.createRadialGradient(moonX, moonY, moonR * 0.6, moonX, moonY, moonR * 3.8);
          halo.addColorStop(0, 'rgba(248, 240, 214,' + (0.34 * nightMix).toFixed(3) + ')');
          halo.addColorStop(0.35, 'rgba(226, 184, 98,' + (0.14 * nightMix).toFixed(3) + ')');
          halo.addColorStop(1, 'rgba(226, 184, 98, 0)');
          ctx.fillStyle = halo;
          ctx.beginPath();
          ctx.arc(moonX, moonY, moonR * 3.8, 0, TAU);
          ctx.fill();

          ctx.save();
          ctx.globalAlpha = nightMix * 0.94;
          var disc = ctx.createRadialGradient(moonX - moonR * 0.28, moonY - moonR * 0.26, moonR * 0.1, moonX, moonY, moonR);
          disc.addColorStop(0, '#fffdf5');
          disc.addColorStop(0.65, '#ede0bc');
          disc.addColorStop(1, '#c8b282');
          ctx.fillStyle = disc;
          ctx.beginPath();
          ctx.arc(moonX, moonY, moonR, 0, TAU);
          ctx.fill();

          // Subtle moon craters clipped inside disc
          ctx.clip();
          var craters = [
            [-0.28, -0.15, 0.22],
            [0.24, -0.26, 0.16],
            [0.14, 0.22, 0.26],
            [-0.34, 0.30, 0.14],
            [0.42, 0.08, 0.12],
          ];
          ctx.fillStyle = 'rgba(130, 108, 76, 0.22)';
          for (var k = 0; k < craters.length; k++) {
            var cr = craters[k];
            ctx.beginPath();
            ctx.arc(moonX + cr[0] * moonR, moonY + cr[1] * moonR, cr[2] * moonR, 0, TAU);
            ctx.fill();
          }
          ctx.restore();
        }

        // Far Art-Deco Chicago skyline layer
        var farCol = mixRgb([26, 9, 22], [68, 22, 26], dayMix);
        for (var fi = 0; fi < farTowers.length; fi++) {
          drawTowerSilhouette(farTowers[fi], W, H, farCol, null, nightMix * 0.24, t);
        }

        // Drifting fog band between far & near skyline
        for (var fg = 0; fg < 3; fg++) {
          var fx = (((t * (0.012 + fg * 0.005) + fg * 0.37) % 1.4) - 0.2) * W;
          var fy = H * (0.77 + fg * 0.06);
          var fgGrad = ctx.createRadialGradient(fx, fy, 10, fx, fy, W * 0.34);
          fgGrad.addColorStop(0, mixRgb([214, 178, 194], [254, 210, 152], dayMix, 0.085));
          fgGrad.addColorStop(1, 'rgba(0,0,0,0)');
          ctx.fillStyle = fgGrad;
          ctx.fillRect(0, H * 0.55, W, H * 0.45);
        }

        // Near Art-Deco Chicago skyline with glowing warm windows
        var nearCol = mixRgb([11, 3, 9], [28, 10, 14], dayMix);
        var rimCol = dayMix > 0.1
          ? 'rgba(253, 192, 96,' + (0.28 * dayMix).toFixed(3) + ')'
          : 'rgba(226, 184, 87, 0.12)';
        for (var ni = 0; ni < nearTowers.length; ni++) {
          drawTowerSilhouette(nearTowers[ni], W, H, nearCol, rimCol, nightMix * 0.78 + dayMix * 0.08, t);
        }

        // Foreground low noir street mist
        var lowMist = ctx.createLinearGradient(0, H * 0.84, 0, H);
        lowMist.addColorStop(0, 'rgba(10,3,8,0)');
        lowMist.addColorStop(1, mixRgb([12, 3, 8], [32, 11, 14], dayMix, 0.68));
        ctx.fillStyle = lowMist;
        ctx.fillRect(0, H * 0.84, W, H * 0.16);

        // Night diagonal silver rain (batched into 2 stroke passes for smooth 60 FPS)
        if (nightMix > 0.04) {
          ctx.save();
          ctx.lineWidth = 1;
          for (var pass = 0; pass < 2; pass++) {
            ctx.strokeStyle = 'rgba(208, 224, 245,' + ((pass === 0 ? 0.16 : 0.28) * nightMix).toFixed(3) + ')';
            ctx.beginPath();
            for (var rj = pass; rj < rain.length; rj += 2) {
              var rd = rain[rj];
              rd.y += rd.speed * dt;
              rd.x -= rd.speed * dt * 0.22;
              if (rd.y > 1.06) {
                rd.y = -0.06;
                rd.x = (rd.x + 1.3) % 1.2;
              }
              if (rd.x < -0.08) rd.x += 1.16;
              var rx = rd.x * W;
              var ry = rd.y * H;
              ctx.moveTo(rx, ry);
              ctx.lineTo(rx - rd.len * 0.24, ry + rd.len);
            }
            ctx.stroke();
          }
          ctx.restore();
        }

        // Day golden dust motes
        if (dayMix > 0.04) {
          for (var mj = 0; mj < motes.length; mj++) {
            var dm = motes[mj];
            dm.x = (dm.x + dm.vx * dt + 1) % 1;
            dm.y = (dm.y + dm.vy * dt + 1) % 1;
            var da = (0.24 + 0.44 * (0.5 + 0.5 * Math.sin(t * 2.1 + dm.phase))) * dayMix;
            ctx.fillStyle = 'rgba(254, 224, 130,' + da.toFixed(3) + ')';
            ctx.beginPath();
            ctx.arc(dm.x * W, dm.y * H + Math.sin(t + dm.phase) * 7, dm.r, 0, TAU);
            ctx.fill();
          }
        }
      },
    };
  }

  /* ── 3. BATTLESHIP — Submarine Sonar Dome ── */
  function createBattleshipScene() {
    var rng = createRng(303);
    var blips = [];
    for (var i = 0; i < 11; i++) {
      blips.push({
        angle: rng() * TAU,
        dist: 0.20 + rng() * 0.72,
        size: 2.6 + rng() * 2.6,
        cluster: rng() > 0.65,
        glow: 0,
      });
    }
    var prevSweep = 0;

    return {
      draw: function (W, H, t, dt, isStatic) {
        var cx = W * 0.5;
        var cy = H * 0.52;
        var R = Math.min(W, H) * 0.46;

        // Deep naval emerald-black background
        var bg = ctx.createRadialGradient(cx, cy, R * 0.05, cx, cy, Math.max(W, H) * 0.75);
        bg.addColorStop(0, '#04261f');
        bg.addColorStop(0.55, '#021613');
        bg.addColorStop(1, '#010908');
        ctx.fillStyle = bg;
        ctx.fillRect(0, 0, W, H);

        // Subtle outer hydrophone grid
        ctx.strokeStyle = 'rgba(16, 185, 129, 0.055)';
        ctx.lineWidth = 1;
        var grid = 48;
        ctx.beginPath();
        for (var gx = cx % grid; gx < W; gx += grid) {
          ctx.moveTo(gx, 0);
          ctx.lineTo(gx, H);
        }
        for (var gy = cy % grid; gy < H; gy += grid) {
          ctx.moveTo(0, gy);
          ctx.lineTo(W, gy);
        }
        ctx.stroke();

        // Sweep angle
        var sweep = (t * 0.58) % TAU;
        var deltaSweep = isStatic ? 0 : (sweep - prevSweep + TAU) % TAU;
        prevSweep = sweep;

        // Rotating emerald radar sweep wedge (conic gradient with fallback)
        var wedgeSpan = 1.05;
        ctx.save();
        if (typeof ctx.createConicGradient === 'function') {
          var conic = ctx.createConicGradient(sweep - wedgeSpan, cx, cy);
          conic.addColorStop(0, 'rgba(16, 185, 129, 0)');
          conic.addColorStop((wedgeSpan * 0.65) / TAU, 'rgba(16, 185, 129, 0.08)');
          conic.addColorStop((wedgeSpan * 0.96) / TAU, 'rgba(52, 211, 153, 0.28)');
          conic.addColorStop(wedgeSpan / TAU, 'rgba(110, 231, 183, 0.38)');
          conic.addColorStop(Math.min(1, (wedgeSpan + 0.02) / TAU), 'rgba(16, 185, 129, 0)');
          ctx.fillStyle = conic;
          ctx.beginPath();
          ctx.moveTo(cx, cy);
          ctx.arc(cx, cy, R, sweep - wedgeSpan, sweep);
          ctx.closePath();
          ctx.fill();
        } else {
          var slices = 24;
          for (var sl = 0; sl < slices; sl++) {
            var p0 = sl / slices;
            var p1 = (sl + 1) / slices;
            ctx.fillStyle = 'rgba(52, 211, 153,' + (p0 * p0 * 0.26).toFixed(3) + ')';
            ctx.beginPath();
            ctx.moveTo(cx, cy);
            ctx.arc(cx, cy, R, sweep - wedgeSpan * (1 - p0), sweep - wedgeSpan * (1 - p1));
            ctx.closePath();
            ctx.fill();
          }
        }

        // Leading glowing radar sweep ray
        var lx = cx + Math.cos(sweep) * R;
        var ly = cy + Math.sin(sweep) * R;
        ctx.strokeStyle = 'rgba(110, 231, 183, 0.28)';
        ctx.lineWidth = 5;
        ctx.beginPath();
        ctx.moveTo(cx, cy);
        ctx.lineTo(lx, ly);
        ctx.stroke();
        ctx.strokeStyle = 'rgba(167, 243, 208, 0.85)';
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.moveTo(cx, cy);
        ctx.lineTo(lx, ly);
        ctx.stroke();
        ctx.restore();

        // Concentric sonar range rings
        ctx.save();
        for (var ring = 1; ring <= 5; ring++) {
          var rr = (R * ring) / 5;
          ctx.strokeStyle = ring === 5
            ? 'rgba(52, 211, 153, 0.36)'
            : 'rgba(16, 185, 129, 0.18)';
          ctx.lineWidth = ring === 5 ? 1.8 : 1;
          ctx.beginPath();
          ctx.arc(cx, cy, rr, 0, TAU);
          ctx.stroke();
        }

        // Crosshairs & diagonal bearings
        ctx.strokeStyle = 'rgba(16, 185, 129, 0.14)';
        ctx.lineWidth = 1;
        for (var diag = 0; diag < 4; diag++) {
          var da = (diag * PI) / 4;
          ctx.beginPath();
          ctx.moveTo(cx - Math.cos(da) * R, cy - Math.sin(da) * R);
          ctx.lineTo(cx + Math.cos(da) * R, cy + Math.sin(da) * R);
          ctx.stroke();
        }

        // Outer compass degree ticks & bearing labels
        ctx.font = '600 10px monospace';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        for (var deg = 0; deg < 360; deg += 5) {
          var rad = ((deg - 90) * PI) / 180;
          var major = deg % 30 === 0;
          var mid = deg % 15 === 0;
          var inner = R - (major ? 12 : mid ? 8 : 4);
          ctx.strokeStyle = major ? 'rgba(110, 231, 183, 0.45)' : 'rgba(16, 185, 129, 0.22)';
          ctx.lineWidth = major ? 1.4 : 1;
          ctx.beginPath();
          ctx.moveTo(cx + Math.cos(rad) * inner, cy + Math.sin(rad) * inner);
          ctx.lineTo(cx + Math.cos(rad) * R, cy + Math.sin(rad) * R);
          ctx.stroke();

          if (major && R > 180) {
            var label = (deg < 10 ? '00' : deg < 100 ? '0' : '') + deg;
            ctx.fillStyle = 'rgba(110, 231, 183, 0.34)';
            ctx.fillText(label, cx + Math.cos(rad) * (R + 15), cy + Math.sin(rad) * (R + 15));
          }
        }

        // Center submarine origin dot
        ctx.fillStyle = 'rgba(167, 243, 208, 0.72)';
        ctx.beginPath();
        ctx.arc(cx, cy, 3.2, 0, TAU);
        ctx.fill();
        ctx.restore();

        // Illuminated fading sonar contact blips
        for (var bi = 0; bi < blips.length; bi++) {
          var b = blips[bi];
          if (isStatic) {
            var lag = (sweep - b.angle + TAU) % TAU;
            b.glow = Math.max(0, 1 - lag / 2.6);
          } else {
            var diff = (sweep - b.angle + TAU) % TAU;
            if (diff <= deltaSweep + 0.04) b.glow = 1;
            else b.glow = Math.max(0, b.glow - dt * 0.22);
          }
          if (b.glow > 0.02) {
            var bx = cx + Math.cos(b.angle) * (b.dist * R);
            var by = cy + Math.sin(b.angle) * (b.dist * R);
            var g = b.glow;
            // Expanding ping ripple right after sweep contact
            if (g > 0.35) {
              var ripR = b.size + (1 - g) * 34;
              ctx.strokeStyle = 'rgba(110, 231, 183,' + ((g - 0.35) * 0.75).toFixed(3) + ')';
              ctx.lineWidth = 1.2;
              ctx.beginPath();
              ctx.arc(bx, by, ripR, 0, TAU);
              ctx.stroke();
            }
            // Soft phosphor halo
            ctx.fillStyle = 'rgba(52, 211, 153,' + (g * 0.26).toFixed(3) + ')';
            ctx.beginPath();
            ctx.arc(bx, by, b.size * 3.1, 0, TAU);
            ctx.fill();
            // Bright contact core
            ctx.fillStyle = 'rgba(167, 243, 208,' + (g * 0.92).toFixed(3) + ')';
            ctx.beginPath();
            ctx.arc(bx, by, b.size, 0, TAU);
            ctx.fill();
            if (b.cluster) {
              ctx.beginPath();
              ctx.arc(bx + 7, by - 4, b.size * 0.65, 0, TAU);
              ctx.fill();
            }
          }
        }
      },
    };
  }

  /* ── 4. DUB — 35mm Cinema Soundstage ── */
  function createDubScene() {
    var rng = createRng(404);
    var dust = [];
    for (var i = 0; i < 72; i++) {
      dust.push({
        x: rng(),
        y: rng(),
        r: 0.8 + rng() * 2.0,
        vx: -(0.004 + rng() * 0.011),
        vy: 0.003 + rng() * 0.009,
        phase: rng() * TAU,
      });
    }
    var bokeh = [];
    for (var b = 0; b < 9; b++) {
      bokeh.push({
        x: 0.08 + rng() * 0.84,
        y: 0.04 + rng() * 0.16,
        r: 18 + rng() * 44,
        phase: rng() * TAU,
        warm: rng() > 0.42,
      });
    }

    function drawFilmStrip(x, W, H, stripW, offsetY) {
      ctx.save();
      ctx.fillStyle = 'rgba(8, 4, 7, 0.72)';
      ctx.fillRect(x, 0, stripW, H);
      ctx.strokeStyle = 'rgba(245, 198, 128, 0.14)';
      ctx.lineWidth = 1;
      ctx.strokeRect(x + 0.5, -2, stripW - 1, H + 4);

      var holePitch = 28;
      var holeW = Math.max(8, stripW * 0.42);
      var holeH = 14;
      var holeX = x + (stripW - holeW) * 0.5;
      var startY = (offsetY % holePitch) - holePitch;

      for (var y = startY; y < H + holePitch; y += holePitch) {
        roundRectPath(ctx, holeX, y, holeW, holeH, 3);
        ctx.fillStyle = 'rgba(34, 21, 26, 0.92)';
        ctx.fill();
        ctx.strokeStyle = 'rgba(245, 200, 140, 0.16)';
        ctx.stroke();
      }

      // Subtle amber 35mm frame dividers
      var framePitch = holePitch * 4;
      var fStart = (offsetY % framePitch) - framePitch;
      ctx.strokeStyle = 'rgba(245, 178, 92, 0.12)';
      for (var fy = fStart; fy < H + framePitch; fy += framePitch) {
        ctx.beginPath();
        ctx.moveTo(x + 3, fy);
        ctx.lineTo(x + stripW - 3, fy);
        ctx.stroke();
      }
      ctx.restore();
    }

    return {
      draw: function (W, H, t, dt) {
        var bg = ctx.createRadialGradient(W * 0.82, H * 0.12, 20, W * 0.45, H * 0.52, Math.max(W, H) * 0.9);
        bg.addColorStop(0, '#27171f');
        bg.addColorStop(0.45, '#150d12');
        bg.addColorStop(1, '#090508');
        ctx.fillStyle = bg;
        ctx.fillRect(0, 0, W, H);

        // Subtle glowing red & warm tungsten cinema bokeh near top
        for (var bi = 0; bi < bokeh.length; bi++) {
          var bk = bokeh[bi];
          var bx = bk.x * W + Math.sin(t * 0.35 + bk.phase) * 16;
          var by = bk.y * H + Math.cos(t * 0.28 + bk.phase) * 6;
          var ba = 0.08 + 0.06 * Math.sin(t * 1.1 + bk.phase);
          var g = ctx.createRadialGradient(bx, by, 0, bx, by, bk.r);
          if (bk.warm) {
            g.addColorStop(0, 'rgba(239, 68, 68,' + (ba * 1.4).toFixed(3) + ')');
            g.addColorStop(0.6, 'rgba(190, 18, 60,' + (ba * 0.65).toFixed(3) + ')');
            g.addColorStop(1, 'rgba(190, 18, 60, 0)');
          } else {
            g.addColorStop(0, 'rgba(251, 191, 36,' + ba.toFixed(3) + ')');
            g.addColorStop(1, 'rgba(251, 191, 36, 0)');
          }
          ctx.fillStyle = g;
          ctx.beginPath();
          ctx.arc(bx, by, bk.r, 0, TAU);
          ctx.fill();
        }

        // Diagonal volumetric projector light cone from top-right
        var flicker = 0.92 + 0.05 * Math.sin(t * 11.3) + 0.03 * Math.sin(t * 23.7);
        var srcX = W * 0.93;
        var srcY = -12;
        var coneGrad = ctx.createLinearGradient(srcX, srcY, W * 0.14, H);
        coneGrad.addColorStop(0, 'rgba(255, 244, 214,' + (0.24 * flicker).toFixed(3) + ')');
        coneGrad.addColorStop(0.35, 'rgba(255, 228, 178,' + (0.11 * flicker).toFixed(3) + ')');
        coneGrad.addColorStop(0.75, 'rgba(244, 180, 140,' + (0.045 * flicker).toFixed(3) + ')');
        coneGrad.addColorStop(1, 'rgba(244, 180, 140, 0)');

        ctx.save();
        ctx.fillStyle = coneGrad;
        ctx.beginPath();
        ctx.moveTo(srcX - 18, srcY);
        ctx.lineTo(srcX + 26, srcY);
        ctx.lineTo(W * 0.56, H);
        ctx.lineTo(W * -0.06, H);
        ctx.closePath();
        ctx.fill();

        // Inner brighter projector core ray
        var coreGrad = ctx.createLinearGradient(srcX, srcY, W * 0.24, H * 0.95);
        coreGrad.addColorStop(0, 'rgba(255, 250, 232,' + (0.22 * flicker).toFixed(3) + ')');
        coreGrad.addColorStop(0.5, 'rgba(255, 232, 188,' + (0.065 * flicker).toFixed(3) + ')');
        coreGrad.addColorStop(1, 'rgba(255, 232, 188, 0)');
        ctx.fillStyle = coreGrad;
        ctx.beginPath();
        ctx.moveTo(srcX - 7, srcY);
        ctx.lineTo(srcX + 10, srcY);
        ctx.lineTo(W * 0.36, H);
        ctx.lineTo(W * 0.08, H);
        ctx.closePath();
        ctx.fill();

        // Projection booth lens flare at top-right
        var lens = ctx.createRadialGradient(srcX, 8, 2, srcX, 8, 72);
        lens.addColorStop(0, 'rgba(255, 252, 240,' + (0.55 * flicker).toFixed(3) + ')');
        lens.addColorStop(0.3, 'rgba(253, 214, 140,' + (0.20 * flicker).toFixed(3) + ')');
        lens.addColorStop(1, 'rgba(253, 214, 140, 0)');
        ctx.fillStyle = lens;
        ctx.beginPath();
        ctx.arc(srcX, 8, 72, 0, TAU);
        ctx.fill();
        ctx.restore();

        // Gently drifting cinema dust motes illuminated inside cone
        for (var i = 0; i < dust.length; i++) {
          var p = dust[i];
          p.x = (p.x + p.vx * dt + 1) % 1;
          p.y = (p.y + p.vy * dt + 1) % 1;
          var px = p.x * W + Math.sin(t * 0.7 + p.phase) * 8;
          var py = p.y * H;
          // Check proximity to diagonal beam center line
          var beamCenterX = lerp(srcX, W * 0.25, py / H);
          var beamHalfW = lerp(34, W * 0.30, py / H);
          var inBeam = clamp(1 - Math.abs(px - beamCenterX) / beamHalfW, 0, 1);
          var alpha = (0.05 + inBeam * inBeam * 0.56) * flicker;
          ctx.fillStyle = 'rgba(255, 239, 206,' + alpha.toFixed(3) + ')';
          ctx.beginPath();
          ctx.arc(px, py, p.r * (0.8 + inBeam * 0.45), 0, TAU);
          ctx.fill();
        }

        // Slowly scrolling 35mm film-sprocket strips along left and right edges
        var stripW = clamp(W * 0.032, 24, 42);
        var scrollY = t * 24;
        drawFilmStrip(0, W, H, stripW, scrollY);
        drawFilmStrip(W - stripW, W, H, stripW, -scrollY * 0.85 + 10000);
      },
    };
  }

  /* ── 5. MUSIC — Synthwave Vinyl Club ── */
  function createMusicScene() {
    var rng = createRng(505);
    var stars = [];
    for (var i = 0; i < 82; i++) {
      stars.push({ x: rng(), y: rng() * 0.54, r: 0.6 + rng() * 1.6, phase: rng() * TAU });
    }
    var notes = [];
    for (var n = 0; n < 34; n++) {
      notes.push({
        x: rng(),
        y: 0.48 + rng() * 0.52,
        speed: 0.025 + rng() * 0.04,
        size: 2.0 + rng() * 3.2,
        phase: rng() * TAU,
        kind: Math.floor(rng() * 3), // 0: cyan sparkle, 1: pink note, 2: gold diamond
      });
    }

    return {
      draw: function (W, H, t, dt) {
        var horizonY = H * 0.57;

        // Deep violet-indigo twilight sky
        var sky = ctx.createLinearGradient(0, 0, 0, horizonY);
        sky.addColorStop(0, '#090218');
        sky.addColorStop(0.5, '#190638');
        sky.addColorStop(0.84, '#3d0c57');
        sky.addColorStop(1, '#7a1665');
        ctx.fillStyle = sky;
        ctx.fillRect(0, 0, W, horizonY + 1);

        // Twinkling starfield
        for (var i = 0; i < stars.length; i++) {
          var st = stars[i];
          var tw = 0.25 + 0.75 * (0.5 + 0.5 * Math.sin(t * 2.2 + st.phase));
          ctx.fillStyle = 'rgba(232, 240, 255,' + (tw * 0.78).toFixed(3) + ')';
          ctx.beginPath();
          ctx.arc(st.x * W, st.y * H, st.r, 0, TAU);
          ctx.fill();
        }

        // Iconic striped neon sunset sun (gold -> pink -> magenta)
        var sunX = W * 0.5;
        var sunR = clamp(Math.min(W, H) * 0.20, 68, 172);
        var sunY = horizonY - sunR * 0.26;

        var sunGlow = ctx.createRadialGradient(sunX, sunY, sunR * 0.35, sunX, sunY, sunR * 2.4);
        sunGlow.addColorStop(0, 'rgba(244, 63, 142, 0.36)');
        sunGlow.addColorStop(0.45, 'rgba(168, 85, 247, 0.16)');
        sunGlow.addColorStop(1, 'rgba(168, 85, 247, 0)');
        ctx.fillStyle = sunGlow;
        ctx.beginPath();
        ctx.arc(sunX, sunY, sunR * 2.4, 0, TAU);
        ctx.fill();

        ctx.save();
        ctx.beginPath();
        ctx.arc(sunX, sunY, sunR, 0, TAU);
        ctx.clip();

        var sunGrad = ctx.createLinearGradient(sunX, sunY - sunR, sunX, sunY + sunR);
        sunGrad.addColorStop(0, '#fef08a');
        sunGrad.addColorStop(0.32, '#fb923c');
        sunGrad.addColorStop(0.62, '#ec4899');
        sunGrad.addColorStop(1, '#7e22ce');
        ctx.fillStyle = sunGrad;
        ctx.fillRect(sunX - sunR, sunY - sunR, sunR * 2, sunR * 2);

        // Classic horizontal synthwave cutouts on lower half of sun
        var cutBandStart = sunY + sunR * 0.04;
        var cutDrift = (t * 6) % 14;
        ctx.fillStyle = '#25073e';
        for (var c = 0; c < 7; c++) {
          var cy = cutBandStart + c * (sunR * 0.135) + (cutDrift * 0.18);
          var ch = 2.2 + c * 1.9;
          ctx.fillRect(sunX - sunR - 2, cy, sunR * 2 + 4, ch);
        }
        ctx.restore();

        // Distant silhouetted synthwave mountains on left & right of sun
        ctx.fillStyle = '#14042b';
        ctx.beginPath();
        ctx.moveTo(0, horizonY);
        ctx.lineTo(W * 0.08, horizonY - H * 0.075);
        ctx.lineTo(W * 0.17, horizonY - H * 0.025);
        ctx.lineTo(W * 0.25, horizonY - H * 0.09);
        ctx.lineTo(W * 0.34, horizonY);
        ctx.lineTo(W * 0.66, horizonY);
        ctx.lineTo(W * 0.75, horizonY - H * 0.085);
        ctx.lineTo(W * 0.84, horizonY - H * 0.03);
        ctx.lineTo(W * 0.92, horizonY - H * 0.07);
        ctx.lineTo(W, horizonY);
        ctx.closePath();
        ctx.fill();

        // Dark reflective floor below horizon
        var floor = ctx.createLinearGradient(0, horizonY, 0, H);
        floor.addColorStop(0, '#1e0638');
        floor.addColorStop(0.25, '#110322');
        floor.addColorStop(1, '#070112');
        ctx.fillStyle = floor;
        ctx.fillRect(0, horizonY, W, H - horizonY);

        // Scrolling 3D perspective neon cyan/magenta horizon grid
        ctx.save();
        ctx.beginPath();
        ctx.rect(0, horizonY, W, H - horizonY);
        ctx.clip();

        var vanishX = W * 0.5;
        var vLines = 18;
        for (var vx = -vLines; vx <= vLines; vx++) {
          var bx = vanishX + (vx / vLines) * W * 1.65;
          var nearCenter = Math.abs(vx) <= 4;
          ctx.strokeStyle = nearCenter ? 'rgba(236, 72, 153, 0.34)' : 'rgba(34, 211, 238, 0.24)';
          ctx.lineWidth = 1.15;
          ctx.beginPath();
          ctx.moveTo(vanishX + vx * 12, horizonY);
          ctx.lineTo(bx, H);
          ctx.stroke();
        }

        // Reciprocal perspective scrolling horizontal lines
        var hRows = 14;
        var speed = (t * 0.55) % 1;
        for (var hr = 0; hr < hRows; hr++) {
          var z = (hr + speed) / hRows;
          var py = horizonY + Math.pow(z, 2.35) * (H - horizonY);
          ctx.strokeStyle = (hr & 1)
            ? 'rgba(34, 211, 238,' + (0.12 + z * 0.36).toFixed(3) + ')'
            : 'rgba(244, 63, 142,' + (0.10 + z * 0.32).toFixed(3) + ')';
          ctx.lineWidth = 0.9 + z * 1.1;
          ctx.beginPath();
          ctx.moveTo(0, py);
          ctx.lineTo(W, py);
          ctx.stroke();
        }
        ctx.restore();

        // Neon horizon seam glow
        var seam = ctx.createLinearGradient(0, horizonY - 10, 0, horizonY + 14);
        seam.addColorStop(0, 'rgba(244, 63, 142, 0)');
        seam.addColorStop(0.5, 'rgba(244, 114, 182, 0.62)');
        seam.addColorStop(1, 'rgba(34, 211, 238, 0)');
        ctx.fillStyle = seam;
        ctx.fillRect(0, horizonY - 10, W, 24);

        // Floating musical shimmer particles
        for (var j = 0; j < notes.length; j++) {
          var nt = notes[j];
          nt.y -= nt.speed * dt;
          if (nt.y < 0.08) {
            nt.y = 0.96;
            nt.x = (nt.x + 0.37) % 1;
          }
          var nx = nt.x * W + Math.sin(t * 1.4 + nt.phase) * 14;
          var ny = nt.y * H;
          var na = Math.sin(clamp((nt.y - 0.08) / 0.88, 0, 1) * PI) * 0.62;
          if (nt.kind === 1) {
            // Crisp eighth-note shimmer silhouette
            ctx.save();
            ctx.strokeStyle = 'rgba(244, 114, 182,' + na.toFixed(3) + ')';
            ctx.fillStyle = 'rgba(244, 114, 182,' + na.toFixed(3) + ')';
            ctx.lineWidth = 1.5;
            ctx.beginPath();
            ctx.ellipse(nx, ny, nt.size * 1.1, nt.size * 0.78, -0.35, 0, TAU);
            ctx.fill();
            ctx.beginPath();
            ctx.moveTo(nx + nt.size * 0.9, ny);
            ctx.lineTo(nx + nt.size * 0.9, ny - nt.size * 3.4);
            ctx.lineTo(nx + nt.size * 2.5, ny - nt.size * 2.6);
            ctx.stroke();
            ctx.restore();
          } else {
            ctx.fillStyle = nt.kind === 0
              ? 'rgba(34, 211, 238,' + na.toFixed(3) + ')'
              : 'rgba(253, 224, 71,' + na.toFixed(3) + ')';
            drawStar(ctx, nx, ny, 4, nt.size * 1.8, nt.size * 0.45, t + nt.phase);
            ctx.fill();
          }
        }
      },
    };
  }

  /* ── 6a. SIGAME — Royal TV Game-Show Stage ── */
  function createSigameScene() {
    var rng = createRng(601);
    var dust = [];
    for (var i = 0; i < 60; i++) {
      dust.push({
        x: rng(),
        y: rng(),
        r: 1.0 + rng() * 2.4,
        vx: (rng() - 0.5) * 0.008,
        vy: -(0.006 + rng() * 0.013),
        phase: rng() * TAU,
        cyan: rng() > 0.65,
      });
    }

    function drawSpotlight(originX, targetX, spread, colorRgba, W, H) {
      var grad = ctx.createLinearGradient(originX, 0, targetX, H);
      grad.addColorStop(0, colorRgba + '0.28)');
      grad.addColorStop(0.45, colorRgba + '0.11)');
      grad.addColorStop(1, colorRgba + '0)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.moveTo(originX - 16, 0);
      ctx.lineTo(originX + 16, 0);
      ctx.lineTo(targetX + spread, H);
      ctx.lineTo(targetX - spread, H);
      ctx.closePath();
      ctx.fill();

      // Lamp flare on truss
      var flare = ctx.createRadialGradient(originX, 8, 2, originX, 8, 44);
      flare.addColorStop(0, 'rgba(255,255,255,0.68)');
      flare.addColorStop(0.35, colorRgba + '0.32)');
      flare.addColorStop(1, colorRgba + '0)');
      ctx.fillStyle = flare;
      ctx.beginPath();
      ctx.arc(originX, 8, 44, 0, TAU);
      ctx.fill();
    }

    return {
      draw: function (W, H, t, dt) {
        var bg = ctx.createRadialGradient(W * 0.5, H * 0.16, 20, W * 0.5, H * 0.55, Math.max(W, H) * 0.85);
        bg.addColorStop(0, '#0e2c8a');
        bg.addColorStop(0.48, '#05154a');
        bg.addColorStop(1, '#02071d');
        ctx.fillStyle = bg;
        ctx.fillRect(0, 0, W, H);

        // Subtle curved TV studio backdrop rings
        ctx.strokeStyle = 'rgba(56, 189, 248, 0.08)';
        ctx.lineWidth = 1.5;
        for (var r = 1; r <= 3; r++) {
          ctx.beginPath();
          ctx.arc(W * 0.5, H * 0.54, Math.min(W, H) * (0.24 + r * 0.14), 0, TAU);
          ctx.stroke();
        }

        // Studio stage floor reflection ellipse
        var floorGlow = ctx.createRadialGradient(W * 0.5, H * 0.96, 10, W * 0.5, H * 0.96, W * 0.58);
        floorGlow.addColorStop(0, 'rgba(56, 189, 248, 0.16)');
        floorGlow.addColorStop(0.5, 'rgba(250, 204, 21, 0.08)');
        floorGlow.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = floorGlow;
        ctx.fillRect(0, H * 0.65, W, H * 0.35);

        // 3 slowly swaying golden & cyan volumetric stage spotlight cones
        var sp = W * 0.17;
        drawSpotlight(W * 0.20, W * (0.34 + Math.sin(t * 0.52) * 0.17), sp, 'rgba(250, 204, 21,', W, H);
        drawSpotlight(W * 0.50, W * (0.50 + Math.sin(t * 0.39 + 1.4) * 0.16), sp * 1.1, 'rgba(56, 189, 248,', W, H);
        drawSpotlight(W * 0.80, W * (0.66 + Math.sin(t * 0.48 + 2.8) * 0.17), sp, 'rgba(250, 204, 21,', W, H);

        // Top studio lighting truss bar
        ctx.fillStyle = 'rgba(2, 8, 28, 0.72)';
        ctx.fillRect(0, 0, W, 10);

        // Floating golden stage dust
        for (var i = 0; i < dust.length; i++) {
          var p = dust[i];
          p.x = (p.x + p.vx * dt + 1) % 1;
          p.y = (p.y + p.vy * dt + 1) % 1;
          var a = 0.20 + 0.50 * (0.5 + 0.5 * Math.sin(t * 2.1 + p.phase));
          ctx.fillStyle = p.cyan
            ? 'rgba(125, 211, 252,' + (a * 0.72).toFixed(3) + ')'
            : 'rgba(253, 224, 71,' + a.toFixed(3) + ')';
          ctx.beginPath();
          ctx.arc(p.x * W + Math.sin(t + p.phase) * 8, p.y * H, p.r, 0, TAU);
          ctx.fill();
        }
      },
    };
  }

  /* ── 6b. QUIZ — Electric Arcade Trivia Arena ── */
  function createQuizScene() {
    var rng = createRng(602);
    var shapes = [];
    var palette = [
      'rgba(34, 211, 238,',
      'rgba(244, 63, 142,',
      'rgba(168, 85, 247,',
      'rgba(250, 204, 21,',
    ];
    for (var i = 0; i < 28; i++) {
      shapes.push({
        x: rng(),
        y: rng(),
        r: 9 + rng() * 20,
        vx: (rng() - 0.5) * 0.016,
        vy: -(0.008 + rng() * 0.016),
        rot: rng() * TAU,
        vrot: (rng() - 0.5) * 0.75,
        kind: i % 3, // 0: triangle, 1: circle, 2: ring/diamond
        col: palette[i % palette.length],
        phase: rng() * TAU,
      });
    }

    return {
      draw: function (W, H, t, dt) {
        var bg = ctx.createRadialGradient(W * 0.5, H * 0.34, 15, W * 0.5, H * 0.52, Math.max(W, H) * 0.85);
        bg.addColorStop(0, '#250e6b');
        bg.addColorStop(0.55, '#100633');
        bg.addColorStop(1, '#070217');
        ctx.fillStyle = bg;
        ctx.fillRect(0, 0, W, H);

        // Crisp dynamic sweeping laser spotlights
        var lasers = [
          { ox: 0.08, col: 'rgba(34, 211, 238,', speed: 0.85, base: 0.44, swing: 0.28 },
          { ox: 0.28, col: 'rgba(244, 63, 142,', speed: 1.05, base: 0.56, swing: 0.26 },
          { ox: 0.72, col: 'rgba(168, 85, 247,', speed: 0.92, base: 0.44, swing: 0.26 },
          { ox: 0.92, col: 'rgba(34, 211, 238,', speed: 0.78, base: 0.58, swing: 0.28 },
        ];
        for (var li = 0; li < lasers.length; li++) {
          var ls = lasers[li];
          var ox = W * ls.ox;
          var tx = W * (ls.base + Math.sin(t * ls.speed + li * 1.7) * ls.swing);
          var g = ctx.createLinearGradient(ox, 0, tx, H);
          g.addColorStop(0, ls.col + '0.26)');
          g.addColorStop(0.65, ls.col + '0.08)');
          g.addColorStop(1, ls.col + '0)');
          ctx.fillStyle = g;
          ctx.beginPath();
          ctx.moveTo(ox - 5, 0);
          ctx.lineTo(ox + 5, 0);
          ctx.lineTo(tx + W * 0.055, H);
          ctx.lineTo(tx - W * 0.055, H);
          ctx.closePath();
          ctx.fill();

          // Sharp laser core line
          ctx.strokeStyle = ls.col + '0.32)';
          ctx.lineWidth = 1.4;
          ctx.beginPath();
          ctx.moveTo(ox, 0);
          ctx.lineTo(tx, H);
          ctx.stroke();
        }

        // Floating glowing geometric triangles & circles
        for (var si = 0; si < shapes.length; si++) {
          var s = shapes[si];
          s.x = (s.x + s.vx * dt + 1) % 1;
          s.y = (s.y + s.vy * dt + 1) % 1;
          s.rot += s.vrot * dt;
          var sx = s.x * W;
          var sy = s.y * H;
          var pulse = 0.22 + 0.22 * (0.5 + 0.5 * Math.sin(t * 1.8 + s.phase));

          ctx.save();
          ctx.translate(sx, sy);
          ctx.rotate(s.rot);
          ctx.strokeStyle = s.col + (pulse + 0.14).toFixed(3) + ')';
          ctx.fillStyle = s.col + (pulse * 0.25).toFixed(3) + ')';
          ctx.lineWidth = 2;

          if (s.kind === 0) {
            ctx.beginPath();
            for (var v = 0; v < 3; v++) {
              var a = (v * TAU) / 3 - PI * 0.5;
              var px = Math.cos(a) * s.r;
              var py = Math.sin(a) * s.r;
              if (v === 0) ctx.moveTo(px, py);
              else ctx.lineTo(px, py);
            }
            ctx.closePath();
            ctx.fill();
            ctx.stroke();
          } else if (s.kind === 1) {
            ctx.beginPath();
            ctx.arc(0, 0, s.r * 0.72, 0, TAU);
            ctx.fill();
            ctx.stroke();
          } else {
            ctx.strokeRect(-s.r * 0.56, -s.r * 0.56, s.r * 1.12, s.r * 1.12);
          }
          ctx.restore();
        }
      },
    };
  }

  /* ── 6c. BLUFF — Jackbox Pop-Art Party Stage ── */
  function createBluffScene() {
    var rng = createRng(603);
    var clusters = [
      { x: 0.10, y: 0.18, r: 105, col: 'rgba(244, 63, 142, 0.24)', speed: 0.4, phase: 0.2, spr: null },
      { x: 0.90, y: 0.22, r: 118, col: 'rgba(34, 211, 238, 0.22)', speed: 0.35, phase: 1.5, spr: null },
      { x: 0.12, y: 0.84, r: 112, col: 'rgba(250, 204, 21, 0.22)', speed: 0.38, phase: 2.9, spr: null },
      { x: 0.88, y: 0.82, r: 100, col: 'rgba(163, 230, 53, 0.20)', speed: 0.42, phase: 4.1, spr: null },
    ];
    for (var hc = 0; hc < clusters.length; hc++) {
      clusters[hc].spr = makeHalftoneSprite(clusters[hc].r, 15, 5.2, clusters[hc].col);
    }
    var confColors = ['#facc15', '#fb7185', '#38bdf8', '#a3e635', '#fb923c'];
    var confetti = [];
    for (var i = 0; i < 30; i++) {
      confetti.push({
        x: rng(),
        y: rng(),
        size: 10 + rng() * 14,
        vx: (rng() - 0.5) * 0.018,
        vy: -(0.008 + rng() * 0.015),
        rot: rng() * TAU,
        vrot: (rng() - 0.5) * 1.2,
        kind: i % 3, // 0: star, 1: zigzag, 2: diamond
        col: confColors[i % confColors.length],
        alpha: 0.28 + rng() * 0.24,
      });
    }

    return {
      draw: function (W, H, t, dt) {
        var bg = ctx.createRadialGradient(W * 0.5, H * 0.46, 20, W * 0.5, H * 0.5, Math.max(W, H) * 0.8);
        bg.addColorStop(0, '#361378');
        bg.addColorStop(0.58, '#1e0845');
        bg.addColorStop(1, '#12042b');
        ctx.fillStyle = bg;
        ctx.fillRect(0, 0, W, H);

        // Subtle slowly rotating pop-art sunburst rays
        ctx.save();
        ctx.translate(W * 0.5, H * 0.5);
        ctx.rotate(t * 0.045);
        var rayCount = 16;
        var maxR = Math.hypot(W, H) * 0.65;
        ctx.fillStyle = 'rgba(255, 255, 255, 0.032)';
        for (var r = 0; r < rayCount; r++) {
          var a0 = (r * TAU) / rayCount;
          var a1 = a0 + TAU / (rayCount * 2.2);
          ctx.beginPath();
          ctx.moveTo(0, 0);
          ctx.arc(0, 0, maxR, a0, a1);
          ctx.closePath();
          ctx.fill();
        }
        ctx.restore();

        // Floating comic halftone dot clusters (pre-rendered offscreen sprites)
        for (var ci = 0; ci < clusters.length; ci++) {
          var cl = clusters[ci];
          var cx = cl.x * W + Math.sin(t * cl.speed + cl.phase) * 18;
          var cy = cl.y * H + Math.cos(t * cl.speed * 0.85 + cl.phase) * 14;
          drawHalftoneSprite(ctx, cl.spr, cx, cy, 0.22 + Math.sin(t * 0.2 + ci) * 0.08);
        }

        // Playfully drifting bold geometric confetti (stars, zigzags, diamonds)
        for (var j = 0; j < confetti.length; j++) {
          var cf = confetti[j];
          cf.x = (cf.x + cf.vx * dt + 1) % 1;
          cf.y = (cf.y + cf.vy * dt + 1) % 1;
          cf.rot += cf.vrot * dt;

          ctx.save();
          ctx.translate(cf.x * W, cf.y * H);
          ctx.rotate(cf.rot);
          ctx.globalAlpha = cf.alpha;

          if (cf.kind === 0) {
            // Comic 5-point star with pop shadow
            ctx.fillStyle = 'rgba(8, 2, 22, 0.45)';
            drawStar(ctx, 3, 3, 5, cf.size, cf.size * 0.46, 0);
            ctx.fill();
            ctx.fillStyle = cf.col;
            drawStar(ctx, 0, 0, 5, cf.size, cf.size * 0.46, 0);
            ctx.fill();
          } else if (cf.kind === 1) {
            // Bold pop-art zigzag
            ctx.strokeStyle = cf.col;
            ctx.lineWidth = 3.2;
            ctx.lineCap = 'round';
            ctx.lineJoin = 'round';
            ctx.beginPath();
            ctx.moveTo(-cf.size, -cf.size * 0.35);
            ctx.lineTo(-cf.size * 0.35, cf.size * 0.35);
            ctx.lineTo(cf.size * 0.35, -cf.size * 0.35);
            ctx.lineTo(cf.size, cf.size * 0.35);
            ctx.stroke();
          } else {
            // Diamond
            ctx.fillStyle = cf.col;
            ctx.beginPath();
            ctx.moveTo(0, -cf.size);
            ctx.lineTo(cf.size * 0.7, 0);
            ctx.lineTo(0, cf.size);
            ctx.lineTo(-cf.size * 0.7, 0);
            ctx.closePath();
            ctx.fill();
          }
          ctx.restore();
        }
      },
    };
  }

  /* ── 7a. POKER & DURAK — Physical Casino / Baize Felt Table ── */
  function createFeltTableScene(isDurak) {
    var rng = createRng(isDurak ? 702 : 701);
    var bokeh = [];
    for (var i = 0; i < 36; i++) {
      bokeh.push({
        x: rng(),
        y: rng(),
        r: 1.5 + rng() * 5.2,
        vx: (rng() - 0.5) * 0.007,
        vy: -(0.004 + rng() * 0.009),
        phase: rng() * TAU,
      });
    }

    // Cached tactile woven emerald baize texture
    var feltPattern = makePattern(64, function (o, s) {
      var fr = createRng(777);
      for (var y = 0; y < s; y += 2) {
        for (var x = 0; x < s; x += 2) {
          var dark = ((x + y) & 2) === 0;
          o.fillStyle = dark
            ? 'rgba(0,0,0,' + (0.04 + fr() * 0.04).toFixed(3) + ')'
            : 'rgba(255,255,255,' + (0.018 + fr() * 0.025).toFixed(3) + ')';
          o.fillRect(x, y, 2, 2);
        }
      }
    });

    function drawCornerFiligree(x, y, fx, fy, rad) {
      ctx.save();
      ctx.translate(x, y);
      ctx.scale(fx, fy);
      ctx.strokeStyle = 'rgba(245, 208, 112, 0.28)';
      ctx.lineWidth = 1.4;
      // Art-Deco concentric corner fan arcs
      ctx.beginPath();
      ctx.arc(0, 0, rad, 0, PI * 0.5);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(0, 0, rad * 0.72, 0, PI * 0.5);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(0, 0, rad * 0.44, 0, PI * 0.5);
      ctx.stroke();
      // Decorative radiating sun-spokes
      for (var k = 1; k <= 3; k++) {
        var a = (k * PI) / 8;
        ctx.beginPath();
        ctx.moveTo(Math.cos(a) * rad * 0.44, Math.sin(a) * rad * 0.44);
        ctx.lineTo(Math.cos(a) * rad, Math.sin(a) * rad);
        ctx.stroke();
      }
      // Tiny diamond jewel pip
      ctx.fillStyle = 'rgba(250, 214, 120, 0.38)';
      ctx.beginPath();
      ctx.moveTo(rad * 0.22, rad * 0.10);
      ctx.lineTo(rad * 0.32, rad * 0.22);
      ctx.lineTo(rad * 0.22, rad * 0.34);
      ctx.lineTo(rad * 0.12, rad * 0.22);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }

    return {
      draw: function (W, H, t, dt) {
        var swayX = Math.sin(t * 0.35) * W * 0.015;
        var lampX = W * 0.5 + swayX;
        var lampY = H * 0.38;
        var lampR = Math.max(W, H) * 0.68;

        // Overhead warm casino pendant lamp pool over deep emerald baize
        var bg = ctx.createRadialGradient(lampX, lampY, 16, W * 0.5, H * 0.5, lampR);
        if (isDurak) {
          bg.addColorStop(0, '#197848');
          bg.addColorStop(0.42, '#0e4f2f');
          bg.addColorStop(0.78, '#082e1b');
          bg.addColorStop(1, '#04170d');
        } else {
          bg.addColorStop(0, '#106247');
          bg.addColorStop(0.42, '#083b2c');
          bg.addColorStop(0.78, '#042219');
          bg.addColorStop(1, '#02120d');
        }
        ctx.fillStyle = bg;
        ctx.fillRect(0, 0, W, H);

        if (feltPattern) {
          ctx.fillStyle = feltPattern;
          ctx.fillRect(0, 0, W, H);
        }

        // Warm brass pendant spotlight sheen
        var warmPool = ctx.createRadialGradient(lampX, lampY, 0, lampX, lampY, Math.min(W, H) * 0.58);
        warmPool.addColorStop(0, 'rgba(254, 224, 138, 0.15)');
        warmPool.addColorStop(0.55, 'rgba(245, 198, 92, 0.05)');
        warmPool.addColorStop(1, 'rgba(245, 198, 92, 0)');
        ctx.fillStyle = warmPool;
        ctx.fillRect(0, 0, W, H);

        // Subtle gold Art-Deco table frame & corner filigree arcs
        var inset = clamp(Math.min(W, H) * 0.032, 16, 30);
        var rad = clamp(Math.min(W, H) * 0.085, 36, 72);
        ctx.strokeStyle = 'rgba(245, 208, 112, 0.20)';
        ctx.lineWidth = 1.2;
        ctx.strokeRect(inset, inset, W - inset * 2, H - inset * 2);
        ctx.strokeStyle = 'rgba(245, 208, 112, 0.10)';
        ctx.strokeRect(inset + 6, inset + 6, W - (inset + 6) * 2, H - (inset + 6) * 2);

        drawCornerFiligree(inset, inset, 1, 1, rad);
        drawCornerFiligree(W - inset, inset, -1, 1, rad);
        drawCornerFiligree(inset, H - inset, 1, -1, rad);
        drawCornerFiligree(W - inset, H - inset, -1, -1, rad);

        // Subtle oval table betting track hint
        ctx.save();
        ctx.strokeStyle = 'rgba(245, 208, 112, 0.09)';
        ctx.lineWidth = 1.5;
        ctx.setLineDash([8, 8]);
        roundRectPath(ctx, inset + 34, inset + 34, W - (inset + 34) * 2, H - (inset + 34) * 2, Math.min(W, H) * 0.16);
        ctx.stroke();
        ctx.restore();

        // Faint gently drifting golden bokeh specks
        for (var i = 0; i < bokeh.length; i++) {
          var p = bokeh[i];
          p.x = (p.x + p.vx * dt + 1) % 1;
          p.y = (p.y + p.vy * dt + 1) % 1;
          var a = 0.09 + 0.18 * (0.5 + 0.5 * Math.sin(t * 1.4 + p.phase));
          ctx.fillStyle = 'rgba(253, 224, 132,' + a.toFixed(3) + ')';
          ctx.beginPath();
          ctx.arc(p.x * W + Math.sin(t * 0.6 + p.phase) * 10, p.y * H, p.r, 0, TAU);
          ctx.fill();
        }
      },
    };
  }

  /* ── 7b. UNO — Fiesta Green-Teal Tabletop with Floating Card Silhouettes ── */
  function createUnoScene() {
    var rng = createRng(703);
    var cardColors = ['#ef4444', '#facc15', '#3b82f6', '#22c55e'];
    var cards = [];
    // Place cards biased along left, right, top & bottom outer margins
    var slots = [
      [0.06, 0.18], [0.08, 0.52], [0.05, 0.84], [0.18, 0.90],
      [0.93, 0.16], [0.91, 0.50], [0.94, 0.82], [0.82, 0.91],
      [0.24, 0.09], [0.76, 0.08], [0.16, 0.36], [0.84, 0.68],
    ];
    for (var i = 0; i < slots.length; i++) {
      cards.push({
        bx: slots[i][0],
        by: slots[i][1],
        w: 58 + rng() * 34,
        rot: (rng() - 0.5) * 0.85,
        vrot: (rng() - 0.5) * 0.14,
        phase: rng() * TAU,
        col: cardColors[i % cardColors.length],
        alpha: 0.14 + rng() * 0.08,
      });
    }

    return {
      draw: function (W, H, t, dt) {
        var bg = ctx.createRadialGradient(W * 0.5, H * 0.44, 24, W * 0.5, H * 0.5, Math.max(W, H) * 0.78);
        bg.addColorStop(0, '#165e4c');
        bg.addColorStop(0.55, '#0c3329');
        bg.addColorStop(1, '#061d17');
        ctx.fillStyle = bg;
        ctx.fillRect(0, 0, W, H);

        // Subtle fiesta radial rings
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.045)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(W * 0.5, H * 0.5, Math.min(W, H) * 0.34, 0, TAU);
        ctx.stroke();

        // Floating oversized translucent UNO card silhouettes
        for (var i = 0; i < cards.length; i++) {
          var cd = cards[i];
          cd.rot += cd.vrot * dt;
          var cx = cd.bx * W + Math.sin(t * 0.42 + cd.phase) * 16;
          var cy = cd.by * H + Math.cos(t * 0.36 + cd.phase * 1.3) * 14;
          var cw = cd.w;
          var ch = cw * 1.48;

          ctx.save();
          ctx.translate(cx, cy);
          ctx.rotate(cd.rot);
          ctx.globalAlpha = cd.alpha;

          // Card body with white border
          roundRectPath(ctx, -cw * 0.5, -ch * 0.5, cw, ch, cw * 0.14);
          ctx.fillStyle = cd.col;
          ctx.fill();
          ctx.strokeStyle = '#ffffff';
          ctx.lineWidth = 3;
          ctx.stroke();

          // Classic tilted inner oval
          ctx.strokeStyle = 'rgba(255,255,255,0.85)';
          ctx.lineWidth = 2.4;
          ctx.beginPath();
          ctx.ellipse(0, 0, cw * 0.31, ch * 0.36, 0.32, 0, TAU);
          ctx.stroke();

          // Corner pip dots
          ctx.fillStyle = 'rgba(255,255,255,0.8)';
          ctx.beginPath();
          ctx.arc(-cw * 0.32, -ch * 0.34, cw * 0.06, 0, TAU);
          ctx.arc(cw * 0.32, ch * 0.34, cw * 0.06, 0, TAU);
          ctx.fill();
          ctx.restore();
        }
      },
    };
  }

  /* ── 8a. DRAW — Sunlit Artist's Drafting / Sketchbook Paper (Light) ── */
  function createDrawScene() {
    var paperGrain = makePattern(96, function (o, s) {
      var r = createRng(801);
      for (var i = 0; i < 240; i++) {
        o.fillStyle = r() > 0.5 ? 'rgba(180,162,132,0.045)' : 'rgba(255,255,255,0.22)';
        o.fillRect(r() * s, r() * s, 2, 1.5);
      }
    });

    function drawMarkerSweep(x1, y1, cx, cy, x2, y2, width, col) {
      ctx.save();
      ctx.strokeStyle = col;
      ctx.lineWidth = width;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(x1, y1);
      ctx.quadraticCurveTo(cx, cy, x2, y2);
      ctx.stroke();
      ctx.restore();
    }

    return {
      draw: function (W, H, t) {
        // Crisp sunlit ivory drafting paper
        var bg = ctx.createLinearGradient(0, 0, W, H);
        bg.addColorStop(0, '#fffef9');
        bg.addColorStop(0.55, '#fdfaf1');
        bg.addColorStop(1, '#f7f1e3');
        ctx.fillStyle = bg;
        ctx.fillRect(0, 0, W, H);

        if (paperGrain) {
          ctx.fillStyle = paperGrain;
          ctx.fillRect(0, 0, W, H);
        }

        // Sharp light-blue graph paper grid
        var step = 28;
        ctx.save();
        for (var x = 0, xi = 0; x <= W; x += step, xi++) {
          ctx.strokeStyle = (xi % 5 === 0) ? 'rgba(59, 130, 246, 0.20)' : 'rgba(96, 165, 250, 0.13)';
          ctx.lineWidth = (xi % 5 === 0) ? 1.1 : 0.8;
          ctx.beginPath();
          ctx.moveTo(x + 0.5, 0);
          ctx.lineTo(x + 0.5, H);
          ctx.stroke();
        }
        for (var y = 0, yi = 0; y <= H; y += step, yi++) {
          ctx.strokeStyle = (yi % 5 === 0) ? 'rgba(59, 130, 246, 0.20)' : 'rgba(96, 165, 250, 0.13)';
          ctx.lineWidth = (yi % 5 === 0) ? 1.1 : 0.8;
          ctx.beginPath();
          ctx.moveTo(0, y + 0.5);
          ctx.lineTo(W, y + 0.5);
          ctx.stroke();
        }

        // Authentic vertical pink/red notebook margin line
        var marginX = clamp(W * 0.068, 56, 98);
        ctx.strokeStyle = 'rgba(244, 114, 142, 0.48)';
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.moveTo(marginX, 0);
        ctx.lineTo(marginX, H);
        ctx.stroke();
        ctx.strokeStyle = 'rgba(244, 114, 142, 0.22)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(marginX + 4, 0);
        ctx.lineTo(marginX + 4, H);
        ctx.stroke();

        // Punched binder holes along the left edge
        var holeX = marginX * 0.46;
        var holeCount = Math.max(4, Math.floor(H / 120));
        var holeGap = H / (holeCount + 0.4);
        for (var hi = 0; hi < holeCount; hi++) {
          var hy = holeGap * (hi + 0.7);
          ctx.fillStyle = 'rgba(186, 174, 152, 0.38)';
          ctx.beginPath();
          ctx.arc(holeX, hy, 9.5, 0, TAU);
          ctx.fill();
          ctx.fillStyle = '#e7dfd0';
          ctx.beginPath();
          ctx.arc(holeX + 1.1, hy + 1.1, 8.2, 0, TAU);
          ctx.fill();
          ctx.strokeStyle = 'rgba(148, 134, 114, 0.34)';
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.arc(holeX, hy, 9.5, 0, TAU);
          ctx.stroke();
        }
        ctx.restore();

        // Subtle colorful pastel marker-stroke accents in corners
        var sway = Math.sin(t * 0.5) * 4;
        drawMarkerSweep(W - 140, 28 + sway, W - 72, 16, W - 18, 62, 18, 'rgba(251, 146, 60, 0.16)');
        drawMarkerSweep(W - 122, 54, W - 64, 46 + sway, W - 14, 96, 14, 'rgba(56, 189, 248, 0.16)');
        drawMarkerSweep(W - 150, H - 36, W - 82, H - 54 - sway, W - 18, H - 22, 20, 'rgba(52, 211, 153, 0.17)');
        drawMarkerSweep(W - 108, H - 72, W - 56, H - 40, W - 26, H - 14, 13, 'rgba(250, 204, 21, 0.22)');
        drawMarkerSweep(marginX + 14, H - 24, marginX + 68, H - 42 + sway, marginX + 124, H - 18, 16, 'rgba(244, 114, 182, 0.15)');

        // Soft warm sunlit shimmer from upper-left window
        var sun = ctx.createRadialGradient(W * 0.12, H * 0.08, 10, W * 0.12, H * 0.08, Math.max(W, H) * 0.55);
        sun.addColorStop(0, 'rgba(255, 248, 220,' + (0.28 + 0.04 * Math.sin(t * 0.6)).toFixed(3) + ')');
        sun.addColorStop(1, 'rgba(255, 248, 220, 0)');
        ctx.fillStyle = sun;
        ctx.fillRect(0, 0, W, H);
      },
    };
  }

  /* ── 8b. GARTIC — Warm Buttercream Watercolor Paper (Light) ── */
  function createGarticScene() {
    var rng = createRng(802);
    var paperGrain = makePattern(96, function (o, s) {
      var r = createRng(820);
      for (var i = 0; i < 280; i++) {
        o.fillStyle = r() > 0.5 ? 'rgba(186,154,110,0.05)' : 'rgba(255,255,255,0.28)';
        o.beginPath();
        o.arc(r() * s, r() * s, 0.8 + r() * 1.4, 0, TAU);
        o.fill();
      }
    });

    var blobs = [
      { x: 0.12, y: 0.18, r: 155, col: 'rgba(251, 113, 133,', sx: 0.22, sy: 0.18, ph: 0.2 },
      { x: 0.88, y: 0.20, r: 170, col: 'rgba(56, 189, 248,', sx: 0.19, sy: 0.24, ph: 1.5 },
      { x: 0.14, y: 0.82, r: 165, col: 'rgba(52, 211, 153,', sx: 0.21, sy: 0.17, ph: 2.8 },
      { x: 0.86, y: 0.80, r: 160, col: 'rgba(251, 191, 36,', sx: 0.18, sy: 0.23, ph: 4.1 },
      { x: 0.50, y: 0.10, r: 135, col: 'rgba(192, 132, 252,', sx: 0.16, sy: 0.20, ph: 5.2 },
      { x: 0.52, y: 0.92, r: 145, col: 'rgba(251, 146, 60,', sx: 0.20, sy: 0.15, ph: 3.4 },
    ];

    var stars = [];
    var inkCols = ['#fb7185', '#10b981', '#0ea5e9', '#f59e0b', '#a855f7'];
    for (var i = 0; i < 26; i++) {
      stars.push({
        x: rng(),
        y: rng(),
        size: 5 + rng() * 7,
        rot: rng() * TAU,
        phase: rng() * TAU,
        col: inkCols[i % inkCols.length],
        four: i % 2 === 0,
      });
    }

    return {
      draw: function (W, H, t) {
        var bg = ctx.createRadialGradient(W * 0.5, H * 0.45, 20, W * 0.5, H * 0.5, Math.max(W, H) * 0.82);
        bg.addColorStop(0, '#fffaf0');
        bg.addColorStop(0.65, '#fef5e1');
        bg.addColorStop(1, '#f7e7c8');
        ctx.fillStyle = bg;
        ctx.fillRect(0, 0, W, H);

        // Soft floating pastel watercolor blobs (multi-lobe pigment washes)
        for (var bi = 0; bi < blobs.length; bi++) {
          var bl = blobs[bi];
          var bx = bl.x * W + Math.sin(t * bl.sx + bl.ph) * 28;
          var by = bl.y * H + Math.cos(t * bl.sy + bl.ph) * 22;
          var br = bl.r * (0.94 + 0.08 * Math.sin(t * 0.45 + bl.ph));

          for (var lobe = 0; lobe < 2; lobe++) {
            var ox = lobe === 0 ? 0 : Math.cos(bl.ph + t * 0.2) * br * 0.28;
            var oy = lobe === 0 ? 0 : Math.sin(bl.ph + t * 0.2) * br * 0.24;
            var lr = lobe === 0 ? br : br * 0.72;
            var g = ctx.createRadialGradient(bx + ox, by + oy, lr * 0.12, bx + ox, by + oy, lr);
            g.addColorStop(0, bl.col + '0.16)');
            g.addColorStop(0.68, bl.col + '0.11)');
            g.addColorStop(0.92, bl.col + '0.15)'); // authentic watercolor edge bloom
            g.addColorStop(1, bl.col + '0)');
            ctx.fillStyle = g;
            ctx.beginPath();
            ctx.arc(bx + ox, by + oy, lr, 0, TAU);
            ctx.fill();
          }
        }

        if (paperGrain) {
          ctx.fillStyle = paperGrain;
          ctx.fillRect(0, 0, W, H);
        }

        // Tiny floating hand-sketched doodle stars
        for (var si = 0; si < stars.length; si++) {
          var st = stars[si];
          var sx = st.x * W + Math.sin(t * 0.55 + st.phase) * 9;
          var sy = st.y * H + Math.cos(t * 0.48 + st.phase) * 8;
          var sa = 0.20 + 0.22 * (0.5 + 0.5 * Math.sin(t * 1.7 + st.phase));
          ctx.save();
          ctx.globalAlpha = sa;
          ctx.strokeStyle = st.col;
          ctx.lineWidth = 1.6;
          drawStar(ctx, sx, sy, st.four ? 4 : 5, st.size, st.size * 0.42, st.rot + t * 0.18);
          ctx.stroke();
          ctx.restore();
        }
      },
    };
  }

  /* ── 9a. CODENAMES — Dark Walnut Secret Intel Desk ── */
  function createCodenamesScene() {
    var rng = createRng(901);
    var woodPattern = makePattern(128, function (o, s) {
      var r = createRng(910);
      o.fillStyle = '#1b110a';
      o.fillRect(0, 0, s, s);
      for (var y = 0; y < s; y += 3) {
        o.fillStyle = r() > 0.5 ? 'rgba(54, 32, 18, 0.28)' : 'rgba(10, 5, 2, 0.28)';
        o.fillRect(0, y, s, 1 + r() * 2);
      }
    });
    var dust = [];
    for (var i = 0; i < 36; i++) {
      dust.push({
        x: rng(),
        y: rng(),
        r: 0.9 + rng() * 1.9,
        vx: (rng() - 0.5) * 0.006,
        vy: -(0.003 + rng() * 0.007),
        phase: rng() * TAU,
      });
    }

    function drawPin(x, y, col) {
      ctx.fillStyle = 'rgba(0,0,0,0.45)';
      ctx.beginPath();
      ctx.arc(x + 2, y + 3, 5.2, 0, TAU);
      ctx.fill();
      ctx.fillStyle = col;
      ctx.beginPath();
      ctx.arc(x, y, 5, 0, TAU);
      ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,0.45)';
      ctx.beginPath();
      ctx.arc(x - 1.6, y - 1.6, 1.6, 0, TAU);
      ctx.fill();
    }

    return {
      draw: function (W, H, t, dt) {
        if (woodPattern) {
          ctx.fillStyle = woodPattern;
          ctx.fillRect(0, 0, W, H);
        } else {
          ctx.fillStyle = '#1b110a';
          ctx.fillRect(0, 0, W, H);
        }

        // Warm overhead brass desk lamp spotlight
        var lx = W * 0.5 + Math.sin(t * 0.3) * 14;
        var ly = H * 0.28;
        var lamp = ctx.createRadialGradient(lx, ly, 16, W * 0.5, H * 0.44, Math.max(W, H) * 0.74);
        lamp.addColorStop(0, 'rgba(251, 191, 96, 0.26)');
        lamp.addColorStop(0.45, 'rgba(180, 108, 42, 0.11)');
        lamp.addColorStop(0.82, 'rgba(16, 8, 4, 0.35)');
        lamp.addColorStop(1, 'rgba(8, 4, 2, 0.72)');
        ctx.fillStyle = lamp;
        ctx.fillRect(0, 0, W, H);

        // Faint topographic & tactical grid map lines
        ctx.save();
        ctx.strokeStyle = 'rgba(217, 174, 104, 0.075)';
        ctx.lineWidth = 1;
        var grid = 56;
        for (var gx = 0; gx < W; gx += grid) {
          ctx.beginPath();
          ctx.moveTo(gx, 0);
          ctx.lineTo(gx, H);
          ctx.stroke();
        }
        for (var gy = 0; gy < H; gy += grid) {
          ctx.beginPath();
          ctx.moveTo(0, gy);
          ctx.lineTo(W, gy);
          ctx.stroke();
        }
        // Topographic contour ellipses
        var rings = [
          [0.18, 0.72, 160, 105],
          [0.84, 0.26, 175, 118],
        ];
        for (var ri = 0; ri < rings.length; ri++) {
          var rg = rings[ri];
          for (var c = 1; c <= 4; c++) {
            ctx.beginPath();
            ctx.ellipse(rg[0] * W, rg[1] * H, rg[2] * (c * 0.28), rg[3] * (c * 0.28), 0.28, 0, TAU);
            ctx.stroke();
          }
        }
        ctx.restore();

        // Subtle red detective pin-strings connecting corners
        var pins = [
          [W * 0.04, H * 0.14],
          [W * 0.14, H * 0.08],
          [W * 0.94, H * 0.12],
          [W * 0.88, H * 0.22],
          [W * 0.06, H * 0.86],
          [W * 0.16, H * 0.92],
          [W * 0.92, H * 0.88],
        ];
        var edges = [[0, 1], [0, 4], [1, 2], [2, 3], [4, 5], [3, 6], [5, 6]];
        ctx.save();
        ctx.strokeStyle = 'rgba(220, 38, 38, 0.34)';
        ctx.lineWidth = 1.4;
        for (var ei = 0; ei < edges.length; ei++) {
          var pA = pins[edges[ei][0]];
          var pB = pins[edges[ei][1]];
          var midX = (pA[0] + pB[0]) * 0.5;
          var midY = (pA[1] + pB[1]) * 0.5 + 16;
          ctx.beginPath();
          ctx.moveTo(pA[0], pA[1]);
          ctx.quadraticCurveTo(midX, midY, pB[0], pB[1]);
          ctx.stroke();
        }
        for (var pi = 0; pi < pins.length; pi++) {
          drawPin(pins[pi][0], pins[pi][1], (pi % 3 === 0) ? '#dc2626' : '#d97706');
        }
        ctx.restore();

        // Warm lamp dust motes
        for (var di = 0; di < dust.length; di++) {
          var d = dust[di];
          d.x = (d.x + d.vx * dt + 1) % 1;
          d.y = (d.y + d.vy * dt + 1) % 1;
          var da = 0.12 + 0.22 * (0.5 + 0.5 * Math.sin(t * 1.5 + d.phase));
          ctx.fillStyle = 'rgba(253, 218, 146,' + da.toFixed(3) + ')';
          ctx.beginPath();
          ctx.arc(d.x * W, d.y * H, d.r, 0, TAU);
          ctx.fill();
        }
      },
    };
  }

  /* ── 9b. SPY — Sunlit Vintage Parchment World Map (Light) ── */
  function createSpyScene() {
    var parchment = makePattern(96, function (o, s) {
      var r = createRng(902);
      for (var i = 0; i < 260; i++) {
        o.fillStyle = r() > 0.5 ? 'rgba(138, 102, 58, 0.055)' : 'rgba(255, 252, 240, 0.22)';
        o.fillRect(r() * s, r() * s, 2, 1.5);
      }
    });

    function quadPt(p0x, p0y, cx, cy, p1x, p1y, u) {
      var inv = 1 - u;
      return {
        x: inv * inv * p0x + 2 * inv * u * cx + u * u * p1x,
        y: inv * inv * p0y + 2 * inv * u * cy + u * u * p1y,
        tx: 2 * inv * (cx - p0x) + 2 * u * (p1x - cx),
        ty: 2 * inv * (cy - p0y) + 2 * u * (p1y - cy),
      };
    }

    function drawAirplane(x, y, ang) {
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(ang);
      ctx.fillStyle = 'rgba(124, 45, 18, 0.58)';
      ctx.beginPath();
      ctx.moveTo(9, 0);
      ctx.lineTo(2, -1.8);
      ctx.lineTo(-2.5, -8.5);
      ctx.lineTo(-4.5, -8.5);
      ctx.lineTo(-2.2, -1.6);
      ctx.lineTo(-7.2, -1.2);
      ctx.lineTo(-9.2, -4.2);
      ctx.lineTo(-10.5, -4.2);
      ctx.lineTo(-9.0, 0);
      ctx.lineTo(-10.5, 4.2);
      ctx.lineTo(-9.2, 4.2);
      ctx.lineTo(-7.2, 1.2);
      ctx.lineTo(-2.2, 1.6);
      ctx.lineTo(-4.5, 8.5);
      ctx.lineTo(-2.5, 8.5);
      ctx.lineTo(2, 1.8);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }

    function drawCompassRose(cx, cy, R, rot) {
      ctx.save();
      ctx.translate(cx, cy);

      // Concentric brass rings
      ctx.strokeStyle = 'rgba(120, 82, 40, 0.26)';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.arc(0, 0, R, 0, TAU);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(0, 0, R * 0.84, 0, TAU);
      ctx.stroke();

      // Degree ticks
      for (var d = 0; d < 36; d++) {
        var a = (d * TAU) / 36;
        ctx.beginPath();
        ctx.moveTo(Math.cos(a) * R * 0.84, Math.sin(a) * R * 0.84);
        ctx.lineTo(Math.cos(a) * R, Math.sin(a) * R);
        ctx.stroke();
      }

      // Rotating 8-point nautical star
      ctx.rotate(rot);
      for (var p = 0; p < 8; p++) {
        var pa = (p * PI) / 4;
        var len = (p % 2 === 0) ? R * 0.80 : R * 0.54;
        var halfW = (p % 2 === 0) ? R * 0.14 : R * 0.10;
        ctx.save();
        ctx.rotate(pa);
        ctx.fillStyle = (p === 0) ? 'rgba(180, 42, 32, 0.42)' : 'rgba(110, 74, 34, 0.30)';
        ctx.beginPath();
        ctx.moveTo(0, -len);
        ctx.lineTo(halfW, 0);
        ctx.lineTo(0, 0);
        ctx.closePath();
        ctx.fill();

        ctx.fillStyle = 'rgba(176, 132, 72, 0.24)';
        ctx.beginPath();
        ctx.moveTo(0, -len);
        ctx.lineTo(-halfW, 0);
        ctx.lineTo(0, 0);
        ctx.closePath();
        ctx.fill();
        ctx.restore();
      }
      ctx.fillStyle = 'rgba(120, 82, 40, 0.45)';
      ctx.beginPath();
      ctx.arc(0, 0, 4, 0, TAU);
      ctx.fill();
      ctx.restore();
    }

    return {
      draw: function (W, H, t) {
        // Warm sunlit vintage parchment map
        var bg = ctx.createRadialGradient(W * 0.48, H * 0.45, 24, W * 0.5, H * 0.5, Math.max(W, H) * 0.78);
        bg.addColorStop(0, '#faf3e3');
        bg.addColorStop(0.68, '#f3e7ce');
        bg.addColorStop(1, '#e5d1ab');
        ctx.fillStyle = bg;
        ctx.fillRect(0, 0, W, H);

        if (parchment) {
          ctx.fillStyle = parchment;
          ctx.fillRect(0, 0, W, H);
        }

        // Delicate latitude / longitude graticule curves
        ctx.save();
        ctx.strokeStyle = 'rgba(124, 90, 50, 0.13)';
        ctx.lineWidth = 1;
        for (var lat = 1; lat <= 5; lat++) {
          var y = (H * lat) / 6;
          var curve = (lat - 3) * 18;
          ctx.beginPath();
          ctx.moveTo(0, y);
          ctx.quadraticCurveTo(W * 0.5, y + curve, W, y);
          ctx.stroke();
        }
        for (var lon = 1; lon <= 7; lon++) {
          var x = (W * lon) / 8;
          var bend = (lon - 4) * 28;
          ctx.beginPath();
          ctx.moveTo(x, 0);
          ctx.quadraticCurveTo(x + bend, H * 0.5, x, H);
          ctx.stroke();
        }

        // Faint vintage map double border
        var pad = 16;
        ctx.strokeStyle = 'rgba(116, 80, 40, 0.22)';
        ctx.strokeRect(pad, pad, W - pad * 2, H - pad * 2);
        ctx.strokeRect(pad + 5, pad + 5, W - (pad + 5) * 2, H - (pad + 5) * 2);

        // Subtle dashed flight paths with tiny moving airplane silhouettes
        var routes = [
          [0.06, 0.24, 0.46, 0.06, 0.88, 0.30, 0.042, 0.1],
          [0.92, 0.66, 0.52, 0.84, 0.08, 0.74, 0.036, 0.48],
          [0.14, 0.88, 0.54, 0.46, 0.84, 0.12, 0.032, 0.77],
        ];
        for (var ri = 0; ri < routes.length; ri++) {
          var rt = routes[ri];
          var x0 = rt[0] * W, y0 = rt[1] * H;
          var cx = rt[2] * W, cy = rt[3] * H;
          var x1 = rt[4] * W, y1 = rt[5] * H;

          ctx.save();
          ctx.strokeStyle = 'rgba(154, 62, 42, 0.22)';
          ctx.lineWidth = 1.4;
          ctx.setLineDash([6, 7]);
          ctx.beginPath();
          ctx.moveTo(x0, y0);
          ctx.quadraticCurveTo(cx, cy, x1, y1);
          ctx.stroke();
          ctx.restore();

          // Origin & destination vintage pin circles
          ctx.fillStyle = 'rgba(154, 62, 42, 0.32)';
          ctx.beginPath();
          ctx.arc(x0, y0, 3.2, 0, TAU);
          ctx.arc(x1, y1, 3.2, 0, TAU);
          ctx.fill();

          var u = (t * rt[6] + rt[7]) % 1;
          var pos = quadPt(x0, y0, cx, cy, x1, y1, u);
          drawAirplane(pos.x, pos.y, Math.atan2(pos.ty, pos.tx));
        }

        // Faint animated rotating compass rose in bottom-right corner
        var cr = clamp(Math.min(W, H) * 0.105, 44, 86);
        var rot = t * 0.14 + Math.sin(t * 0.45) * 0.18;
        drawCompassRose(W - cr - 28, H - cr - 26, cr, rot);
        ctx.restore();
      },
    };
  }

  /* ── 9c. IMPOSTER — Cold Noir Interrogation Room ── */
  function createImposterScene() {
    var rng = createRng(903);
    var dust = [];
    for (var i = 0; i < 56; i++) {
      dust.push({
        x: rng(),
        y: rng(),
        r: 0.8 + rng() * 1.9,
        vx: (rng() - 0.5) * 0.008,
        vy: 0.004 + rng() * 0.01,
        phase: rng() * TAU,
      });
    }

    return {
      draw: function (W, H, t, dt) {
        var bg = ctx.createLinearGradient(0, 0, 0, H);
        bg.addColorStop(0, '#0d1520');
        bg.addColorStop(0.55, '#090f17');
        bg.addColorStop(1, '#04070c');
        ctx.fillStyle = bg;
        ctx.fillRect(0, 0, W, H);

        // Cold concrete wall panels / faint interrogation tile seams
        ctx.strokeStyle = 'rgba(148, 184, 218, 0.045)';
        ctx.lineWidth = 1;
        var panelW = Math.max(96, W / 8);
        for (var px = panelW * 0.5; px < W; px += panelW) {
          ctx.beginPath();
          ctx.moveTo(px, 0);
          ctx.lineTo(px, H);
          ctx.stroke();
        }
        ctx.beginPath();
        ctx.moveTo(0, H * 0.68);
        ctx.lineTo(W, H * 0.68);
        ctx.stroke();

        // Gently swaying overhead fluorescent cone lamp
        var sway = Math.sin(t * 0.68) * 0.11;
        var hum = 0.94 + 0.04 * Math.sin(t * 17.5) + (Math.sin(t * 3.7) > 0.97 ? -0.10 : 0);
        var pivotX = W * 0.5;
        var lampLen = 42;
        var lampX = pivotX + Math.sin(sway) * lampLen;
        var lampY = Math.cos(sway) * lampLen;
        var floorCenterX = pivotX + Math.sin(sway) * H * 1.35;
        var coneSpread = W * 0.34;

        // Volumetric cool fluorescent cone
        var coneGrad = ctx.createLinearGradient(lampX, lampY, floorCenterX, H);
        coneGrad.addColorStop(0, 'rgba(196, 232, 255,' + (0.28 * hum).toFixed(3) + ')');
        coneGrad.addColorStop(0.45, 'rgba(147, 205, 245,' + (0.11 * hum).toFixed(3) + ')');
        coneGrad.addColorStop(1, 'rgba(120, 182, 225, 0)');
        ctx.fillStyle = coneGrad;
        ctx.beginPath();
        ctx.moveTo(lampX - 36, lampY);
        ctx.lineTo(lampX + 36, lampY);
        ctx.lineTo(floorCenterX + coneSpread, H);
        ctx.lineTo(floorCenterX - coneSpread, H);
        ctx.closePath();
        ctx.fill();

        // Dramatic cold shadow wings outside cone
        var leftShadow = ctx.createLinearGradient(0, 0, Math.max(40, floorCenterX - coneSpread * 0.3), 0);
        leftShadow.addColorStop(0, 'rgba(2, 4, 9, 0.72)');
        leftShadow.addColorStop(1, 'rgba(2, 4, 9, 0)');
        ctx.fillStyle = leftShadow;
        ctx.fillRect(0, 0, W * 0.5, H);

        var rightShadow = ctx.createLinearGradient(W, 0, Math.min(W - 40, floorCenterX + coneSpread * 0.3), 0);
        rightShadow.addColorStop(0, 'rgba(2, 4, 9, 0.72)');
        rightShadow.addColorStop(1, 'rgba(2, 4, 9, 0)');
        ctx.fillStyle = rightShadow;
        ctx.fillRect(W * 0.5, 0, W * 0.5, H);

        // Hanging metal cord & fluorescent shade silhouette
        ctx.strokeStyle = 'rgba(148, 163, 184, 0.45)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(pivotX, 0);
        ctx.lineTo(lampX, lampY);
        ctx.stroke();

        ctx.save();
        ctx.translate(lampX, lampY);
        ctx.rotate(-sway);
        ctx.fillStyle = '#0f172a';
        ctx.beginPath();
        ctx.moveTo(-18, -6);
        ctx.lineTo(18, -6);
        ctx.lineTo(38, 6);
        ctx.lineTo(-38, 6);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = 'rgba(224, 244, 255,' + (0.85 * hum).toFixed(3) + ')';
        ctx.fillRect(-30, 5, 60, 3);
        ctx.restore();

        // Drifting cold dust specks brightest inside swaying lamp cone
        for (var i = 0; i < dust.length; i++) {
          var d = dust[i];
          d.x = (d.x + d.vx * dt + 1) % 1;
          d.y = (d.y + d.vy * dt + 1) % 1;
          var dx = d.x * W + Math.sin(t * 0.8 + d.phase) * 7;
          var dy = d.y * H;
          var mid = lerp(lampX, floorCenterX, clamp(dy / H, 0, 1));
          var half = lerp(38, coneSpread, clamp(dy / H, 0, 1));
          var lit = clamp(1 - Math.abs(dx - mid) / half, 0, 1);
          var da = (0.04 + lit * lit * 0.48) * hum;
          ctx.fillStyle = 'rgba(206, 234, 255,' + da.toFixed(3) + ')';
          ctx.beginPath();
          ctx.arc(dx, dy, d.r, 0, TAU);
          ctx.fill();
        }
      },
    };
  }

  /* ── 10. AVALON — Medieval Torchlit Stone Keep ── */
  function createAvalonScene() {
    var rng = createRng(1010);
    var stonePattern = makePattern(120, function (o, s) {
      o.fillStyle = '#140f0b';
      o.fillRect(0, 0, s, s);
      o.strokeStyle = 'rgba(255, 224, 180, 0.04)';
      o.lineWidth = 1.5;
      var bh = 30;
      for (var row = 0; row < s / bh; row++) {
        var y = row * bh;
        o.beginPath();
        o.moveTo(0, y + 0.5);
        o.lineTo(s, y + 0.5);
        o.stroke();
        var off = (row & 1) ? 30 : 0;
        for (var x = off; x < s; x += 60) {
          o.beginPath();
          o.moveTo(x + 0.5, y);
          o.lineTo(x + 0.5, y + bh);
          o.stroke();
        }
      }
    });

    var embers = [];
    for (var i = 0; i < 76; i++) {
      var side = i % 3; // 0: left torch, 1: right torch, 2: hearth rise
      embers.push({
        x: side === 0 ? rng() * 0.28 : side === 1 ? 0.72 + rng() * 0.28 : rng(),
        y: rng(),
        vy: 0.045 + rng() * 0.085,
        vx: (rng() - 0.5) * 0.024,
        r: 1.0 + rng() * 2.4,
        phase: rng() * TAU,
        side: side,
      });
    }

    function drawTorch(tx, ty, flick) {
      // Warm torchlight radial pool onto stone masonry
      var poolR = 250 + flick * 36;
      var pool = ctx.createRadialGradient(tx, ty - 16, 4, tx, ty - 10, poolR);
      pool.addColorStop(0, 'rgba(255, 200, 92,' + (0.34 + flick * 0.08).toFixed(3) + ')');
      pool.addColorStop(0.32, 'rgba(234, 88, 12,' + (0.18 + flick * 0.05).toFixed(3) + ')');
      pool.addColorStop(0.7, 'rgba(154, 42, 12, 0.05)');
      pool.addColorStop(1, 'rgba(154, 42, 12, 0)');
      ctx.fillStyle = pool;
      ctx.beginPath();
      ctx.arc(tx, ty - 10, poolR, 0, TAU);
      ctx.fill();

      // Wrought-iron sconce silhouette
      ctx.fillStyle = '#090604';
      ctx.fillRect(tx - 4, ty, 8, 36);
      ctx.beginPath();
      ctx.moveTo(tx - 11, ty);
      ctx.lineTo(tx + 11, ty);
      ctx.lineTo(tx + 6, ty + 14);
      ctx.lineTo(tx - 6, ty + 14);
      ctx.closePath();
      ctx.fill();

      // Flickering flame tongue
      var fh = 24 + flick * 9;
      var lean = Math.sin(flick * 7) * 3;
      ctx.fillStyle = 'rgba(249, 115, 22, 0.85)';
      ctx.beginPath();
      ctx.moveTo(tx - 8, ty);
      ctx.quadraticCurveTo(tx - 9, ty - fh * 0.55, tx + lean, ty - fh);
      ctx.quadraticCurveTo(tx + 9, ty - fh * 0.55, tx + 8, ty);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = 'rgba(254, 240, 138, 0.92)';
      ctx.beginPath();
      ctx.moveTo(tx - 4, ty);
      ctx.quadraticCurveTo(tx - 4, ty - fh * 0.4, tx + lean * 0.5, ty - fh * 0.62);
      ctx.quadraticCurveTo(tx + 4, ty - fh * 0.4, tx + 4, ty);
      ctx.closePath();
      ctx.fill();
    }

    return {
      draw: function (W, H, t, dt) {
        if (stonePattern) {
          ctx.fillStyle = stonePattern;
          ctx.fillRect(0, 0, W, H);
        } else {
          ctx.fillStyle = '#140f0b';
          ctx.fillRect(0, 0, W, H);
        }

        // Subtle Gothic castle keep silhouette arch & pillars framing edges
        ctx.fillStyle = 'rgba(7, 4, 3, 0.62)';
        var pillarW = clamp(W * 0.045, 22, 54);
        ctx.fillRect(0, 0, pillarW, H);
        ctx.fillRect(W - pillarW, 0, pillarW, H);
        // Battlement crenellations across top edge
        var merlonW = 36;
        for (var mx = 0; mx < W; mx += merlonW * 2) {
          ctx.fillRect(mx, 0, merlonW, 14);
        }

        // Flickering twin torches on left & right walls
        var fL = 0.5 + 0.3 * Math.sin(t * 7.3) + 0.2 * Math.sin(t * 13.9);
        var fR = 0.5 + 0.3 * Math.sin(t * 6.8 + 1.9) + 0.2 * Math.sin(t * 15.1 + 0.7);
        var torchY = H * 0.46;
        drawTorch(pillarW + 10, torchY, fL);
        drawTorch(W - pillarW - 10, torchY, fR);

        // Glowing orange-gold fire embers drifting upward
        for (var i = 0; i < embers.length; i++) {
          var em = embers[i];
          em.y -= em.vy * dt;
          em.x += (em.vx + Math.sin(t * 2.1 + em.phase) * 0.014) * dt;
          if (em.y < -0.05) {
            em.y = em.side === 2 ? 1.04 : 0.46 + (i % 7) * 0.04;
            em.x = em.side === 0
              ? (pillarW + 10) / W + (Math.sin(t + i) * 0.04)
              : em.side === 1
                ? 1 - (pillarW + 10) / W + (Math.cos(t + i) * 0.04)
                : ((em.x + 0.31) % 1 + 1) % 1;
          }
          var ex = em.x * W;
          var ey = em.y * H;
          var life = clamp(em.y * 1.4, 0, 1);
          var fl = 0.45 + 0.55 * (0.5 + 0.5 * Math.sin(t * 8 + em.phase));
          ctx.fillStyle = 'rgba(251, 146, 60,' + (life * fl * 0.30).toFixed(3) + ')';
          ctx.beginPath();
          ctx.arc(ex, ey, em.r * 2.6, 0, TAU);
          ctx.fill();
          ctx.fillStyle = 'rgba(254, 230, 130,' + (life * fl * 0.88).toFixed(3) + ')';
          ctx.beginPath();
          ctx.arc(ex, ey, em.r, 0, TAU);
          ctx.fill();
        }
      },
    };
  }

  /* ── 11. BOMB — Volcanic Fuse Forge ── */
  function createBombScene() {
    var rng = createRng(1111);
    var sparks = [];
    for (var i = 0; i < 92; i++) {
      sparks.push({
        x: rng(),
        y: 0.5 + rng() * 0.6,
        vx: (rng() - 0.5) * 0.10,
        vy: -(0.14 + rng() * 0.24),
        r: 1.0 + rng() * 2.2,
        life: rng(),
        phase: rng() * TAU,
      });
    }

    return {
      draw: function (W, H, t, dt) {
        // Dark obsidian backdrop with molten forge bottom glow
        var bg = ctx.createLinearGradient(0, 0, 0, H);
        bg.addColorStop(0, '#0f0405');
        bg.addColorStop(0.55, '#190708');
        bg.addColorStop(0.86, '#2e0b0a');
        bg.addColorStop(1, '#49120c');
        ctx.fillStyle = bg;
        ctx.fillRect(0, 0, W, H);

        // Breathing molten crimson-orange aura from bottom edge
        var pulse = 0.85 + 0.15 * Math.sin(t * 2.4);
        var glow = ctx.createRadialGradient(W * 0.5, H * 1.04, 10, W * 0.5, H * 1.04, Math.max(W * 0.65, H * 0.52));
        glow.addColorStop(0, 'rgba(251, 146, 60,' + (0.34 * pulse).toFixed(3) + ')');
        glow.addColorStop(0.4, 'rgba(220, 38, 38,' + (0.22 * pulse).toFixed(3) + ')');
        glow.addColorStop(1, 'rgba(220, 38, 38, 0)');
        ctx.fillStyle = glow;
        ctx.fillRect(0, H * 0.35, W, H * 0.65);

        // Subtle volcanic heat fissures along very bottom rim
        ctx.strokeStyle = 'rgba(251, 146, 60,' + (0.24 * pulse).toFixed(3) + ')';
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        for (var hx = 0; hx <= W; hx += 32) {
          var hy = H - 6 - Math.abs(Math.sin(hx * 0.02 + t * 0.6)) * 12;
          if (hx === 0) ctx.moveTo(hx, hy);
          else ctx.lineTo(hx, hy);
        }
        ctx.stroke();

        // Lively bright orange/gold fuse sparks shooting gently upward
        ctx.lineCap = 'round';
        for (var i = 0; i < sparks.length; i++) {
          var sp = sparks[i];
          sp.life -= dt * (0.28 + (i % 5) * 0.07);
          sp.x += (sp.vx + Math.sin(t * 3.1 + sp.phase) * 0.025) * dt;
          sp.y += sp.vy * dt;
          sp.vy += dt * 0.04; // gentle gravity drag
          if (sp.life <= 0 || sp.y < -0.05) {
            sp.life = 0.75 + (i % 4) * 0.08;
            sp.x = ((sp.x * 1.37 + 0.19) % 1 + 1) % 1;
            sp.y = 1.03;
            sp.vy = -(0.15 + (i % 7) * 0.032);
            sp.vx = (Math.sin(t * 4.3 + i) * 0.055);
          }

          var sx = sp.x * W;
          var sy = sp.y * H;
          var tx = sx - sp.vx * W * 0.07;
          var ty = sy - sp.vy * H * 0.065;
          var a = clamp(sp.life * 1.1, 0, 1);

          // Crimson-orange spark tail
          ctx.strokeStyle = 'rgba(249, 115, 22,' + (a * 0.55).toFixed(3) + ')';
          ctx.lineWidth = sp.r * 1.4;
          ctx.beginPath();
          ctx.moveTo(tx, ty);
          ctx.lineTo(sx, sy);
          ctx.stroke();

          // White-gold spark core
          ctx.fillStyle = 'rgba(254, 240, 138,' + (a * 0.92).toFixed(3) + ')';
          ctx.beginPath();
          ctx.arc(sx, sy, sp.r * 0.9, 0, TAU);
          ctx.fill();
        }
      },
    };
  }

  /* ── 12. WAVELENGTH — 1970s Vintage FM Radio (Light) ── */
  function createWavelengthScene() {
    var rng = createRng(1212);
    var linen = makePattern(80, function (o, s) {
      var r = createRng(1220);
      for (var i = 0; i < 200; i++) {
        o.fillStyle = r() > 0.5 ? 'rgba(154, 118, 72, 0.04)' : 'rgba(255, 255, 255, 0.22)';
        o.fillRect(r() * s, r() * s, 2, 1.5);
      }
    });
    var ticks = [];
    for (var i = 0; i < 28; i++) {
      ticks.push({
        x: rng(),
        y: rng(),
        len: 8 + rng() * 14,
        phase: rng() * TAU,
        speed: 0.008 + rng() * 0.012,
      });
    }

    function drawRetroCornerArcs(cx, cy, startAng, endAng, baseR) {
      var stripes = [
        'rgba(220, 38, 38, 0.16)',
        'rgba(234, 88, 12, 0.16)',
        'rgba(234, 179, 8, 0.18)',
        'rgba(13, 148, 136, 0.14)',
      ];
      ctx.lineCap = 'butt';
      for (var s = 0; s < stripes.length; s++) {
        ctx.strokeStyle = stripes[s];
        ctx.lineWidth = 14;
        ctx.beginPath();
        ctx.arc(cx, cy, baseR + s * 17, startAng, endAng);
        ctx.stroke();
      }
    }

    return {
      draw: function (W, H, t, dt) {
        var bg = ctx.createRadialGradient(W * 0.5, H * 0.44, 24, W * 0.5, H * 0.5, Math.max(W, H) * 0.8);
        bg.addColorStop(0, '#fbf5e6');
        bg.addColorStop(0.65, '#f5ecd9');
        bg.addColorStop(1, '#e8d9bc');
        ctx.fillStyle = bg;
        ctx.fillRect(0, 0, W, H);

        if (linen) {
          ctx.fillStyle = linen;
          ctx.fillRect(0, 0, W, H);
        }

        // Gentle 1970s retro sun-stripe curves in opposite corners
        var cR = clamp(Math.min(W, H) * 0.12, 54, 110);
        drawRetroCornerArcs(0, 0, 0, PI * 0.5, cR);
        drawRetroCornerArcs(W, H, PI, PI * 1.5, cR);

        // Concentric brass radio dial arcs
        var dialCx = W * 0.5;
        var dialCy = H * 0.94;
        var dialR = Math.min(W * 0.56, H * 0.78);
        ctx.save();
        for (var r = 0; r < 4; r++) {
          var rad = dialR * (0.58 + r * 0.14);
          ctx.strokeStyle = 'rgba(161, 108, 42,' + (0.14 + r * 0.03).toFixed(3) + ')';
          ctx.lineWidth = r === 3 ? 1.8 : 1.1;
          ctx.beginPath();
          ctx.arc(dialCx, dialCy, rad, PI * 1.12, PI * 1.88);
          ctx.stroke();
        }

        // Brass radio frequency ticks along outer dial arc
        for (var tk = 0; tk <= 36; tk++) {
          var ang = lerp(PI * 1.14, PI * 1.86, tk / 36);
          var major = tk % 6 === 0;
          var r0 = dialR * (major ? 0.94 : 0.97);
          var r1 = dialR * 1.00;
          ctx.strokeStyle = major ? 'rgba(146, 84, 24, 0.30)' : 'rgba(161, 108, 42, 0.18)';
          ctx.lineWidth = major ? 1.6 : 1;
          ctx.beginPath();
          ctx.moveTo(dialCx + Math.cos(ang) * r0, dialCy + Math.sin(ang) * r0);
          ctx.lineTo(dialCx + Math.cos(ang) * r1, dialCy + Math.sin(ang) * r1);
          ctx.stroke();
        }

        // Gently sweeping vintage red FM tuning needle
        var needleAng = PI * 1.5 + Math.sin(t * 0.36) * 0.32;
        ctx.strokeStyle = 'rgba(220, 38, 38, 0.26)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(dialCx + Math.cos(needleAng) * dialR * 0.56, dialCy + Math.sin(needleAng) * dialR * 0.56);
        ctx.lineTo(dialCx + Math.cos(needleAng) * dialR * 1.02, dialCy + Math.sin(needleAng) * dialR * 1.02);
        ctx.stroke();

        // Delicate breathing FM carrier wave across center horizon
        ctx.strokeStyle = 'rgba(217, 119, 6, 0.14)';
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        for (var wx = 0; wx <= W; wx += 8) {
          var wy = H * 0.52 + Math.sin(wx * 0.018 + t * 1.4) * Math.sin(wx * 0.004 + t * 0.4) * 18;
          if (wx === 0) ctx.moveTo(wx, wy);
          else ctx.lineTo(wx, wy);
        }
        ctx.stroke();
        ctx.restore();

        // Soft floating warm-amber frequency ticks
        ctx.strokeStyle = 'rgba(180, 112, 34, 0.22)';
        ctx.lineWidth = 1.6;
        for (var ti = 0; ti < ticks.length; ti++) {
          var ft = ticks[ti];
          ft.x = (ft.x + ft.speed * dt) % 1;
          var fx = ft.x * W;
          var fy = ft.y * H + Math.sin(t * 0.9 + ft.phase) * 7;
          ctx.beginPath();
          ctx.moveTo(fx, fy - ft.len * 0.5);
          ctx.lineTo(fx, fy + ft.len * 0.5);
          ctx.stroke();
        }
      },
    };
  }

  /* ── 13. MONOPOLY — Classic Mint Tabletop Board Mat (Light) ── */
  function createMonopolyScene() {
    var linen = makePattern(80, function (o, s) {
      var r = createRng(1313);
      for (var i = 0; i < 180; i++) {
        o.fillStyle = r() > 0.5 ? 'rgba(22, 101, 52, 0.035)' : 'rgba(255, 255, 255, 0.20)';
        o.fillRect(r() * s, r() * s, 2, 2);
      }
    });

    var icons = [
      { bx: 0.07, by: 0.22, kind: 0, s: 18, ph: 0.3 },
      { bx: 0.93, by: 0.26, kind: 1, s: 18, ph: 1.4 },
      { bx: 0.06, by: 0.62, kind: 1, s: 17, ph: 2.5 },
      { bx: 0.94, by: 0.68, kind: 0, s: 19, ph: 3.7 },
      { bx: 0.14, by: 0.88, kind: 0, s: 16, ph: 4.8 },
      { bx: 0.86, by: 0.88, kind: 1, s: 16, ph: 5.6 },
      { bx: 0.18, by: 0.12, kind: 1, s: 15, ph: 1.9 },
      { bx: 0.82, by: 0.12, kind: 0, s: 15, ph: 4.0 },
    ];

    function drawHouseWatermark(x, y, s, rot) {
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(rot);
      ctx.strokeStyle = 'rgba(21, 128, 61, 0.18)';
      ctx.fillStyle = 'rgba(21, 128, 61, 0.07)';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(0, -s);
      ctx.lineTo(s * 0.95, -s * 0.15);
      ctx.lineTo(s * 0.72, -s * 0.15);
      ctx.lineTo(s * 0.72, s * 0.85);
      ctx.lineTo(-s * 0.72, s * 0.85);
      ctx.lineTo(-s * 0.72, -s * 0.15);
      ctx.lineTo(-s * 0.95, -s * 0.15);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }

    function drawDieWatermark(x, y, s, rot) {
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(rot);
      ctx.strokeStyle = 'rgba(21, 128, 61, 0.18)';
      ctx.fillStyle = 'rgba(255, 255, 255, 0.24)';
      ctx.lineWidth = 1.6;
      roundRectPath(ctx, -s * 0.75, -s * 0.75, s * 1.5, s * 1.5, s * 0.25);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = 'rgba(21, 128, 61, 0.22)';
      var pips = [[-0.36, -0.36], [0.36, -0.36], [0, 0], [-0.36, 0.36], [0.36, 0.36]];
      for (var p = 0; p < pips.length; p++) {
        ctx.beginPath();
        ctx.arc(pips[p][0] * s, pips[p][1] * s, s * 0.12, 0, TAU);
        ctx.fill();
      }
      ctx.restore();
    }

    function drawCornerBox(x, y, sz) {
      ctx.strokeRect(x, y, sz, sz);
      ctx.strokeRect(x + 4, y + 4, sz - 8, sz - 8);
      ctx.beginPath();
      ctx.moveTo(x + 4, y + 4);
      ctx.lineTo(x + sz - 4, y + sz - 4);
      ctx.moveTo(x + sz - 4, y + 4);
      ctx.lineTo(x + 4, y + sz - 4);
      ctx.stroke();
    }

    return {
      draw: function (W, H, t) {
        // Crisp light Monopoly mint #dceee0
        var bg = ctx.createRadialGradient(W * 0.5, H * 0.48, 20, W * 0.5, H * 0.5, Math.max(W, H) * 0.8);
        bg.addColorStop(0, '#e5f5e8');
        bg.addColorStop(0.65, '#dceee0');
        bg.addColorStop(1, '#cde3d2');
        ctx.fillStyle = bg;
        ctx.fillRect(0, 0, W, H);

        if (linen) {
          ctx.fillStyle = linen;
          ctx.fillRect(0, 0, W, H);
        }

        // Delicate pale diagonal grid lines
        ctx.save();
        ctx.strokeStyle = 'rgba(22, 101, 52, 0.075)';
        ctx.lineWidth = 1;
        var diag = 44;
        var span = W + H;
        for (var d = -H; d < span; d += diag) {
          ctx.beginPath();
          ctx.moveTo(d, 0);
          ctx.lineTo(d + H, H);
          ctx.moveTo(d, H);
          ctx.lineTo(d + H, 0);
          ctx.stroke();
        }

        // Vintage ornamental double corner frames
        var inset = 16;
        var corner = 24;
        ctx.strokeStyle = 'rgba(21, 128, 61, 0.25)';
        ctx.lineWidth = 1.4;
        ctx.strokeRect(inset, inset, W - inset * 2, H - inset * 2);
        ctx.strokeStyle = 'rgba(21, 128, 61, 0.15)';
        ctx.lineWidth = 1;
        ctx.strokeRect(inset + 6, inset + 6, W - (inset + 6) * 2, H - (inset + 6) * 2);

        ctx.strokeStyle = 'rgba(21, 128, 61, 0.24)';
        drawCornerBox(inset, inset, corner);
        drawCornerBox(W - inset - corner, inset, corner);
        drawCornerBox(inset, H - inset - corner, corner);
        drawCornerBox(W - inset - corner, H - inset - corner, corner);
        ctx.restore();

        // Faint floating geometric dice & house watermarks in margins
        for (var i = 0; i < icons.length; i++) {
          var ic = icons[i];
          var ix = ic.bx * W + Math.sin(t * 0.4 + ic.ph) * 8;
          var iy = ic.by * H + Math.cos(t * 0.35 + ic.ph) * 9;
          var rot = Math.sin(t * 0.32 + ic.ph) * 0.16;
          if (ic.kind === 0) drawHouseWatermark(ix, iy, ic.s, rot);
          else drawDieWatermark(ix, iy, ic.s, rot);
        }
      },
    };
  }

  /* ── 14. WHOAMI & ALIAS — Corkboard / Peach Party Table with Sticky Notes (Light) ── */
  function createCorkboardScene(isAlias) {
    var corkPattern = makePattern(96, function (o, s) {
      var r = createRng(isAlias ? 1402 : 1401);
      for (var i = 0; i < 360; i++) {
        if (isAlias) {
          o.fillStyle = r() > 0.5 ? 'rgba(217, 134, 86, 0.055)' : 'rgba(255, 255, 255, 0.26)';
        } else {
          o.fillStyle = r() > 0.48 ? 'rgba(138, 92, 46, 0.11)' : 'rgba(255, 240, 210, 0.14)';
        }
        o.fillRect(r() * s, r() * s, 1.5 + r() * 2, 1.2 + r() * 1.6);
      }
    });

    var notes = [
      { bx: 0.02, by: 0.16, rot: -0.18, col: '#fef08a', pin: '#ef4444', ph: 0.2 },
      { bx: 0.01, by: 0.52, rot: 0.14, col: '#fbcfe8', pin: '#3b82f6', ph: 1.5 },
      { bx: 0.03, by: 0.84, rot: -0.11, col: '#bbf7d0', pin: '#f59e0b', ph: 2.7 },
      { bx: 0.98, by: 0.18, rot: 0.16, col: '#bae6fd', pin: '#ef4444', ph: 0.9 },
      { bx: 0.99, by: 0.54, rot: -0.15, col: '#fed7aa', pin: '#10b981', ph: 2.1 },
      { bx: 0.97, by: 0.84, rot: 0.12, col: '#ddd6fe', pin: '#ec4899', ph: 3.8 },
      { bx: 0.22, by: 0.01, rot: 0.09, col: '#bbf7d0', pin: '#f59e0b', ph: 4.5 },
      { bx: 0.78, by: 0.01, rot: -0.10, col: '#fef08a', pin: '#3b82f6', ph: 5.1 },
      { bx: 0.26, by: 0.99, rot: -0.08, col: '#bae6fd', pin: '#ef4444', ph: 1.2 },
      { bx: 0.74, by: 0.99, rot: 0.11, col: '#fbcfe8', pin: '#10b981', ph: 3.1 },
    ];

    function drawStickyNote(x, y, sz, rot, col, pinCol) {
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(rot);

      // Soft cast paper shadow
      ctx.fillStyle = 'rgba(62, 38, 18, 0.16)';
      ctx.fillRect(-sz * 0.5 + 4, -sz * 0.5 + 6, sz, sz);

      // Pastel note sheet
      ctx.fillStyle = col;
      ctx.fillRect(-sz * 0.5, -sz * 0.5, sz, sz);

      // Subtle top tape/shadow strip & hand-scribble lines
      ctx.fillStyle = 'rgba(0,0,0,0.035)';
      ctx.fillRect(-sz * 0.5, -sz * 0.5, sz, sz * 0.16);
      ctx.strokeStyle = 'rgba(71, 56, 44, 0.16)';
      ctx.lineWidth = 1.6;
      ctx.lineCap = 'round';
      for (var l = 0; l < 3; l++) {
        var ly = -sz * 0.10 + l * (sz * 0.18);
        ctx.beginPath();
        ctx.moveTo(-sz * 0.30, ly);
        ctx.lineTo(sz * (l === 2 ? 0.14 : 0.28), ly + (l & 1 ? -1.5 : 1.5));
        ctx.stroke();
      }

      // Glossy 3D pushpin
      var py = -sz * 0.34;
      ctx.fillStyle = 'rgba(40, 20, 8, 0.26)';
      ctx.beginPath();
      ctx.arc(2.5, py + 3, 6.2, 0, TAU);
      ctx.fill();
      ctx.fillStyle = pinCol;
      ctx.beginPath();
      ctx.arc(0, py, 6, 0, TAU);
      ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,0.55)';
      ctx.beginPath();
      ctx.arc(-1.8, py - 2, 2.0, 0, TAU);
      ctx.fill();

      ctx.restore();
    }

    return {
      draw: function (W, H, t) {
        var bg = ctx.createRadialGradient(W * 0.5, H * 0.45, 20, W * 0.5, H * 0.5, Math.max(W, H) * 0.82);
        if (isAlias) {
          bg.addColorStop(0, '#fff9f2');
          bg.addColorStop(0.65, '#fff3e4');
          bg.addColorStop(1, '#f8dfc6');
        } else {
          bg.addColorStop(0, '#edd8b6');
          bg.addColorStop(0.65, '#e3c79b');
          bg.addColorStop(1, '#cfa974');
        }
        ctx.fillStyle = bg;
        ctx.fillRect(0, 0, W, H);

        if (corkPattern) {
          ctx.fillStyle = corkPattern;
          ctx.fillRect(0, 0, W, H);
        }

        // Subtle wooden corkboard frame border for whoami
        if (!isAlias) {
          ctx.strokeStyle = 'rgba(108, 66, 28, 0.24)';
          ctx.lineWidth = 10;
          ctx.strokeRect(5, 5, W - 10, H - 10);
        }

        // Angled pastel sticky notes & pushpins peeking along outer viewport edges
        var noteSz = clamp(Math.min(W, H) * 0.11, 56, 88);
        for (var i = 0; i < notes.length; i++) {
          var nt = notes[i];
          var sway = Math.sin(t * 0.65 + nt.ph) * 0.018;
          drawStickyNote(nt.bx * W, nt.by * H, noteSz, nt.rot + sway, nt.col, nt.pin);
        }
      },
    };
  }

  /* ── 15. WORDLE — Minimalist Morning Newspaper (Light, Static Zero-Distraction) ── */
  function createWordleScene() {
    var paperGrain = makePattern(128, function (o, s) {
      var r = createRng(1515);
      for (var i = 0; i < 420; i++) {
        o.fillStyle = r() > 0.5 ? 'rgba(68, 64, 56, 0.032)' : 'rgba(255, 255, 255, 0.22)';
        o.fillRect(r() * s, r() * s, 1.5, 1.5);
      }
    });

    return {
      staticOnly: true,
      draw: function (W, H) {
        // Ultra-clean off-white editorial newsprint #f7f6f1
        var bg = ctx.createLinearGradient(0, 0, 0, H);
        bg.addColorStop(0, '#f8f7f2');
        bg.addColorStop(0.5, '#f7f6f1');
        bg.addColorStop(1, '#f2f0e8');
        ctx.fillStyle = bg;
        ctx.fillRect(0, 0, W, H);

        if (paperGrain) {
          ctx.fillStyle = paperGrain;
          ctx.fillRect(0, 0, W, H);
        }

        // Subtle crisp double-rule editorial margins
        var padX = clamp(W * 0.04, 20, 52);
        var topY = 20;
        var botY = H - 20;

        ctx.strokeStyle = 'rgba(28, 25, 23, 0.14)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(padX, topY);
        ctx.lineTo(W - padX, topY);
        ctx.moveTo(padX, botY);
        ctx.lineTo(W - padX, botY);
        ctx.stroke();

        ctx.strokeStyle = 'rgba(28, 25, 23, 0.10)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(padX, topY + 4.5);
        ctx.lineTo(W - padX, topY + 4.5);
        ctx.moveTo(padX, botY - 4.5);
        ctx.lineTo(W - padX, botY - 4.5);
        // Vertical newspaper column hairlines along outer margins
        ctx.moveTo(padX, topY);
        ctx.lineTo(padX, botY);
        ctx.moveTo(W - padX, topY);
        ctx.lineTo(W - padX, botY);
        ctx.stroke();

        // Crisp editorial registration corner crosses
        var cs = 5;
        var pts = [
          [padX - 10, topY + 2],
          [W - padX + 10, topY + 2],
          [padX - 10, botY - 2],
          [W - padX + 10, botY - 2],
        ];
        ctx.strokeStyle = 'rgba(28, 25, 23, 0.16)';
        for (var i = 0; i < pts.length; i++) {
          var p = pts[i];
          ctx.beginPath();
          ctx.moveTo(p[0] - cs, p[1]);
          ctx.lineTo(p[0] + cs, p[1]);
          ctx.moveTo(p[0], p[1] - cs);
          ctx.lineTo(p[0], p[1] + cs);
          ctx.stroke();
        }
      },
    };
  }

  /* ── 16a. MEME — Viral Creator / TikTok Neon Obsidian Studio ── */
  function createMemeScene() {
    var grids = [
      { x: 0.12, y: 0.22, r: 120, col: 'rgba(163, 230, 53, 0.22)', vx: 0.42, ph: 0.3, spr: null },
      { x: 0.88, y: 0.24, r: 128, col: 'rgba(244, 63, 142, 0.24)', vx: 0.36, ph: 1.9, spr: null },
      { x: 0.14, y: 0.80, r: 118, col: 'rgba(244, 63, 142, 0.22)', vx: 0.38, ph: 3.1, spr: null },
      { x: 0.86, y: 0.80, r: 122, col: 'rgba(163, 230, 53, 0.20)', vx: 0.44, ph: 4.5, spr: null },
    ];
    for (var mg = 0; mg < grids.length; mg++) {
      grids[mg].spr = makeHalftoneSprite(grids[mg].r, 14, 4.6, grids[mg].col);
    }

    function drawTickerBand(yBase, slope, speed, color, W, t) {
      ctx.save();
      ctx.strokeStyle = color;
      ctx.lineWidth = 2.2;
      var pitch = 34;
      var shift = ((t * speed) % pitch + pitch) % pitch;
      ctx.beginPath();
      for (var x = -pitch * 2 + shift; x < W + pitch * 2; x += pitch) {
        var y = yBase + (x - W * 0.5) * slope;
        ctx.moveTo(x, y - 9);
        ctx.lineTo(x + 9, y + 9);
      }
      ctx.stroke();
      ctx.restore();
    }

    return {
      draw: function (W, H, t) {
        var bg = ctx.createRadialGradient(W * 0.5, H * 0.44, 20, W * 0.5, H * 0.5, Math.max(W, H) * 0.82);
        bg.addColorStop(0, '#1a1a26');
        bg.addColorStop(0.58, '#101016');
        bg.addColorStop(1, '#08080c');
        ctx.fillStyle = bg;
        ctx.fillRect(0, 0, W, H);

        // Soft studio rim washes (neon lime + hot pink)
        var limeGlow = ctx.createRadialGradient(W * 0.08, H * 0.16, 10, W * 0.08, H * 0.16, W * 0.42);
        limeGlow.addColorStop(0, 'rgba(163, 230, 53, 0.11)');
        limeGlow.addColorStop(1, 'rgba(163, 230, 53, 0)');
        ctx.fillStyle = limeGlow;
        ctx.fillRect(0, 0, W, H);

        var pinkGlow = ctx.createRadialGradient(W * 0.92, H * 0.84, 10, W * 0.92, H * 0.84, W * 0.44);
        pinkGlow.addColorStop(0, 'rgba(244, 63, 142, 0.13)');
        pinkGlow.addColorStop(1, 'rgba(244, 63, 142, 0)');
        ctx.fillStyle = pinkGlow;
        ctx.fillRect(0, 0, W, H);

        // Drifting neon-lime & hot-pink comic halftone grids (pre-rendered offscreen sprites)
        for (var i = 0; i < grids.length; i++) {
          var g = grids[i];
          var gx = g.x * W + Math.sin(t * g.vx + g.ph) * 24;
          var gy = g.y * H + Math.cos(t * g.vx * 0.8 + g.ph) * 18;
          drawHalftoneSprite(ctx, g.spr, gx, gy, -0.26);
        }

        // Subtle kinetic diagonal ticker marks
        drawTickerBand(H * 0.12, -0.06, 26, 'rgba(163, 230, 53, 0.18)', W, t);
        drawTickerBand(H * 0.90, -0.06, -24, 'rgba(244, 63, 142, 0.18)', W, t);

        // Subtle cyan/pink chromatic corner brackets
        var m = 22;
        ctx.lineWidth = 2;
        ctx.strokeStyle = 'rgba(34, 211, 238, 0.24)';
        ctx.strokeRect(m - 2, m - 2, 24, 24);
        ctx.strokeStyle = 'rgba(244, 63, 142, 0.26)';
        ctx.strokeRect(m + 2, m + 2, 24, 24);
        ctx.strokeStyle = 'rgba(163, 230, 53, 0.26)';
        ctx.strokeRect(W - m - 26, H - m - 26, 24, 24);
      },
    };
  }

  /* ── 16b. TIERLIST — Sleek Dark Esports Studio with S-to-F Spectrum Ribbons ── */
  function createTierlistScene() {
    var rng = createRng(1602);
    var tierStops = [
      [0.00, '#ff5e7e'], // S
      [0.20, '#fb923c'], // A
      [0.40, '#facc15'], // B
      [0.60, '#4ade80'], // C
      [0.80, '#38bdf8'], // D
      [1.00, '#a855f7'], // F
    ];
    var motes = [];
    for (var i = 0; i < 38; i++) {
      var left = i % 2 === 0;
      motes.push({
        x: left ? 0.01 + rng() * 0.14 : 0.85 + rng() * 0.14,
        y: rng(),
        vy: 0.018 + rng() * 0.028,
        r: 1.0 + rng() * 2.0,
        col: tierStops[i % tierStops.length][1],
        phase: rng() * TAU,
      });
    }

    function makeSpectrumGrad(x0, y0, x1, y1, shift) {
      var g = ctx.createLinearGradient(x0, y0, x1, y1);
      for (var i = 0; i < tierStops.length; i++) {
        var pos = clamp(tierStops[i][0] + Math.sin(shift + i) * 0.04, 0, 1);
        g.addColorStop(pos, tierStops[i][1]);
      }
      return g;
    }

    function drawEdgeRibbon(side, W, H, t) {
      var breath = 0.72 + 0.28 * Math.sin(t * 1.15 + (side < 0 ? 0 : 1.5));
      var baseX = side < 0 ? 0 : W;
      var inward = side < 0 ? 1 : -1;

      // Soft ambient edge spectrum bleed
      var washW = clamp(W * 0.15, 70, 180);
      ctx.save();
      ctx.globalAlpha = 0.14 * breath;
      var gradV = makeSpectrumGrad(0, 0, 0, H, t * 0.5);
      ctx.fillStyle = gradV;
      ctx.beginPath();
      ctx.moveTo(baseX, 0);
      for (var y = 0; y <= H; y += 24) {
        var wave = Math.sin(y * 0.008 - t * 1.2 + side) * 18 + Math.sin(y * 0.019 + t * 0.7) * 8;
        ctx.lineTo(baseX + inward * (washW * 0.42 + wave), y);
      }
      ctx.lineTo(baseX, H);
      ctx.closePath();
      ctx.fill();

      // Luminous S-to-F flowing spectrum ribbons (outer glow + crisp neon thread)
      for (var r = 0; r < 2; r++) {
        ctx.beginPath();
        for (var ry = 0; ry <= H; ry += 18) {
          var offset = (r === 0 ? 18 : 34)
            + Math.sin(ry * 0.009 - t * (1.1 + r * 0.35) + side) * (10 + r * 6)
            + Math.cos(ry * 0.017 + t * 0.8) * 4;
          var rx = baseX + inward * offset;
          if (ry === 0) ctx.moveTo(rx, ry);
          else ctx.lineTo(rx, ry);
        }
        ctx.strokeStyle = gradV;
        ctx.globalAlpha = (r === 0 ? 0.26 : 0.15) * breath;
        ctx.lineWidth = r === 0 ? 10 : 5;
        ctx.stroke();

        ctx.globalAlpha = (r === 0 ? 0.68 : 0.40) * breath;
        ctx.lineWidth = r === 0 ? 2.2 : 1.2;
        ctx.stroke();
      }
      ctx.restore();
    }

    return {
      draw: function (W, H, t, dt) {
        var bg = ctx.createRadialGradient(W * 0.5, H * 0.42, 20, W * 0.5, H * 0.5, Math.max(W, H) * 0.85);
        bg.addColorStop(0, '#161a2b');
        bg.addColorStop(0.58, '#0d0f18');
        bg.addColorStop(1, '#07080e');
        ctx.fillStyle = bg;
        ctx.fillRect(0, 0, W, H);

        // Subtle sleek dark esports carbon grid
        ctx.strokeStyle = 'rgba(148, 163, 184, 0.045)';
        ctx.lineWidth = 1;
        var gStep = 44;
        for (var gx = 0; gx < W; gx += gStep) {
          ctx.beginPath();
          ctx.moveTo(gx, 0);
          ctx.lineTo(gx, H);
          ctx.stroke();
        }
        for (var gy = 0; gy < H; gy += gStep) {
          ctx.beginPath();
          ctx.moveTo(0, gy);
          ctx.lineTo(W, gy);
          ctx.stroke();
        }

        // Glowing S-to-F rainbow spectrum light ribbons along outer left & right edges
        drawEdgeRibbon(-1, W, H, t);
        drawEdgeRibbon(1, W, H, t);

        // Subtle drifting spectrum micro-particles near edges
        for (var i = 0; i < motes.length; i++) {
          var m = motes[i];
          m.y = (m.y - m.vy * dt + 1) % 1;
          var a = 0.20 + 0.36 * (0.5 + 0.5 * Math.sin(t * 2 + m.phase));
          ctx.save();
          ctx.globalAlpha = a;
          ctx.fillStyle = m.col;
          ctx.beginPath();
          ctx.arc(m.x * W + Math.sin(t + m.phase) * 6, m.y * H, m.r, 0, TAU);
          ctx.fill();
          ctx.restore();
        }
      },
    };
  }

  /* ── 26. KARAOKE — Shibuya Velvet & Smoked Brass VIP KTV Lounge ── */
  function createKaraokeScene() {
    var rng = createRng(2604);

    function makeBokehSprite(r, g, b) {
      var size = 128;
      var off = document.createElement('canvas');
      off.width = size;
      off.height = size;
      var octx = off.getContext('2d');
      if (!octx) return null;
      var half = size * 0.5;
      var grad = octx.createRadialGradient(half, half, 0, half, half, half);
      grad.addColorStop(0, 'rgba(' + r + ',' + g + ',' + b + ',0.30)');
      grad.addColorStop(0.54, 'rgba(' + r + ',' + g + ',' + b + ',0.17)');
      grad.addColorStop(0.76, 'rgba(' + r + ',' + g + ',' + b + ',0.22)');
      grad.addColorStop(0.89, 'rgba(' + r + ',' + g + ',' + b + ',0.06)');
      grad.addColorStop(1, 'rgba(' + r + ',' + g + ',' + b + ',0)');
      octx.fillStyle = grad;
      octx.fillRect(0, 0, size, size);
      return off;
    }

    var bokehSprites = [
      makeBokehSprite(240, 198, 116), // warm tungsten amber
      makeBokehSprite(217, 155, 67),  // smoked brass
      makeBokehSprite(225, 29, 72),   // deep velvet ruby
      makeBokehSprite(250, 240, 224), // warm bone-ivory champagne
    ];

    // Out-of-focus ambient lounge bokeh orbs biased softly toward outer edges
    var bokeh = [];
    for (var bi = 0; bi < 18; bi++) {
      var sideBias = rng();
      var bx = sideBias < 0.42
        ? rng() * 0.34
        : sideBias < 0.84
          ? 0.66 + rng() * 0.34
          : 0.28 + rng() * 0.44;
      var spRoll = rng();
      var spIdx = spRoll < 0.45 ? 0 : spRoll < 0.72 ? 1 : spRoll < 0.90 ? 2 : 3;
      bokeh.push({
        x: bx,
        y: rng(),
        r: 22 + rng() * 52,
        vy: 0.0045 + rng() * 0.0075,
        swayAmp: 8 + rng() * 18,
        swaySpd: 0.22 + rng() * 0.28,
        phase: rng() * TAU,
        alpha: 0.14 + rng() * 0.18,
        spriteIdx: spIdx,
      });
    }

    // Fine warm gold & ivory dust motes drifting gently upward
    var motes = [];
    for (var mi = 0; mi < 54; mi++) {
      var toneRoll = rng();
      motes.push({
        x: rng(),
        y: rng(),
        r: 0.65 + rng() * 1.45,
        vx: (rng() - 0.5) * 0.005,
        vy: 0.0065 + rng() * 0.0125,
        phase: rng() * TAU,
        twinkleSpd: 0.75 + rng() * 1.15,
        tone: toneRoll < 0.56 ? 0 : toneRoll < 0.84 ? 1 : 2,
      });
    }

    var coneScales = [1.0, 0.78, 0.58, 0.40, 0.24];
    var coneAlphas = [0.015, 0.017, 0.019, 0.020, 0.017];

    function drawSpotlightCone(ox, oy, angle, spread, len, outerRgb, innerRgb, intensity) {
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      ctx.translate(ox, oy);
      ctx.rotate(angle);
      for (var li = 0; li < coneScales.length; li++) {
        var sc = coneScales[li];
        var halfEnd = Math.tan(spread * sc) * len;
        var halfTop = 14 + 26 * sc;
        var rgb = li >= 3 ? innerRgb : outerRgb;
        var aPeak = coneAlphas[li] * intensity;
        var g = ctx.createLinearGradient(0, 0, 0, len);
        g.addColorStop(0, 'rgba(' + rgb[0] + ',' + rgb[1] + ',' + rgb[2] + ',' + (aPeak * 0.95).toFixed(4) + ')');
        g.addColorStop(0.26, 'rgba(' + rgb[0] + ',' + rgb[1] + ',' + rgb[2] + ',' + (aPeak * 0.70).toFixed(4) + ')');
        g.addColorStop(0.60, 'rgba(' + rgb[0] + ',' + rgb[1] + ',' + rgb[2] + ',' + (aPeak * 0.24).toFixed(4) + ')');
        g.addColorStop(0.86, 'rgba(' + rgb[0] + ',' + rgb[1] + ',' + rgb[2] + ',' + (aPeak * 0.04).toFixed(4) + ')');
        g.addColorStop(1, 'rgba(' + rgb[0] + ',' + rgb[1] + ',' + rgb[2] + ',0)');
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.moveTo(-halfTop, 0);
        ctx.lineTo(halfTop, 0);
        ctx.lineTo(halfEnd, len);
        ctx.lineTo(-halfEnd, len);
        ctx.closePath();
        ctx.fill();
      }
      ctx.restore();
    }

    return {
      draw: function (W, H, t, dt, isStatic) {
        // 1. Deep obsidian velvet & smoked plum-espresso backdrop
        var baseGrad = ctx.createLinearGradient(0, 0, 0, H);
        baseGrad.addColorStop(0, '#130e19');
        baseGrad.addColorStop(0.42, '#0c0911');
        baseGrad.addColorStop(0.82, '#09070c');
        baseGrad.addColorStop(1, '#07050a');
        ctx.fillStyle = baseGrad;
        ctx.fillRect(0, 0, W, H);

        // Subtle warm smoked-plum ambient lounge heart
        var coreHalo = ctx.createRadialGradient(
          W * 0.50,
          H * 0.38,
          Math.min(W, H) * 0.04,
          W * 0.50,
          H * 0.44,
          Math.max(W, H) * 0.68,
        );
        coreHalo.addColorStop(0, 'rgba(34, 23, 44, 0.36)');
        coreHalo.addColorStop(0.55, 'rgba(18, 14, 23, 0.16)');
        coreHalo.addColorStop(1, 'rgba(9, 7, 12, 0)');
        ctx.fillStyle = coreHalo;
        ctx.fillRect(0, 0, W, H);

        // 2. Two slow-breathing volumetric stage spotlight cones (warm tungsten left, deep velvet ruby right)
        var coneLen = Math.hypot(W, H) * 0.92;
        var sweepL = Math.sin(t * 0.23 + 0.4);
        var sweepR = Math.sin(t * 0.19 + 2.5);
        var breathL = 0.80 + 0.20 * Math.sin(t * 0.39);
        var breathR = 0.78 + 0.22 * Math.sin(t * 0.33 + 1.8);

        // Top-left recessed warm tungsten sconce glow
        var sconceR = clamp(Math.min(W, H) * 0.36, 150, 360);
        var sconceL = ctx.createRadialGradient(W * 0.08, -H * 0.02, 4, W * 0.08, H * 0.02, sconceR);
        sconceL.addColorStop(0, 'rgba(240, 198, 116,' + (0.14 * breathL).toFixed(4) + ')');
        sconceL.addColorStop(0.45, 'rgba(217, 155, 67,' + (0.05 * breathL).toFixed(4) + ')');
        sconceL.addColorStop(1, 'rgba(217, 155, 67, 0)');
        ctx.fillStyle = sconceL;
        ctx.fillRect(0, 0, W, H);

        // Top-right recessed velvet ruby sconce glow
        var sconceRg = ctx.createRadialGradient(W * 0.92, -H * 0.02, 4, W * 0.92, H * 0.02, sconceR);
        sconceRg.addColorStop(0, 'rgba(244, 63, 94,' + (0.13 * breathR).toFixed(4) + ')');
        sconceRg.addColorStop(0.45, 'rgba(190, 18, 60,' + (0.055 * breathR).toFixed(4) + ')');
        sconceRg.addColorStop(1, 'rgba(190, 18, 60, 0)');
        ctx.fillStyle = sconceRg;
        ctx.fillRect(0, 0, W, H);

        // Sweeping feathered volumetric cones (negative angle = points down-right; positive = down-left)
        drawSpotlightCone(
          W * 0.06,
          -H * 0.07,
          -0.46 + sweepL * 0.13,
          0.32,
          coneLen,
          [217, 155, 67],
          [245, 212, 146],
          breathL,
        );
        drawSpotlightCone(
          W * 0.94,
          -H * 0.07,
          0.46 + sweepR * 0.12,
          0.31,
          coneLen,
          [190, 18, 60],
          [244, 63, 94],
          breathR,
        );

        // 3. Soft out-of-focus lounge bokeh circles drifting gently upward
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        for (var j = 0; j < bokeh.length; j++) {
          var bk = bokeh[j];
          if (!isStatic) {
            bk.y -= bk.vy * dt;
            if (bk.y < -0.14) {
              bk.y = 1.14;
            }
          }
          var sprite = bokehSprites[bk.spriteIdx];
          if (!sprite) continue;
          var bpx = bk.x * W + Math.sin(t * bk.swaySpd + bk.phase) * bk.swayAmp;
          var bpy = bk.y * H;
          var pulse = 0.72 + 0.28 * Math.sin(t * 0.65 + bk.phase);
          var edgeFade = clamp(Math.min(bk.y + 0.12, 1.12 - bk.y) * 3.2, 0, 1);
          ctx.globalAlpha = bk.alpha * pulse * edgeFade;
          ctx.drawImage(sprite, bpx - bk.r, bpy - bk.r, bk.r * 2, bk.r * 2);
        }
        ctx.restore();

        // 4. Subtle warm velvet floor reflection glow at the very bottom (zero grid lines)
        var floorY = H * 0.78;
        var amberFloorX = W * (0.34 + sweepL * 0.05);
        var rubyFloorX = W * (0.68 - sweepR * 0.05);

        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        var flAmber = ctx.createRadialGradient(amberFloorX, H * 1.03, 10, amberFloorX, H * 1.03, W * 0.42);
        flAmber.addColorStop(0, 'rgba(217, 155, 67,' + (0.085 * breathL).toFixed(4) + ')');
        flAmber.addColorStop(0.48, 'rgba(240, 198, 116,' + (0.032 * breathL).toFixed(4) + ')');
        flAmber.addColorStop(1, 'rgba(217, 155, 67, 0)');
        ctx.fillStyle = flAmber;
        ctx.fillRect(0, floorY, W, H - floorY);

        var flRuby = ctx.createRadialGradient(rubyFloorX, H * 1.04, 10, rubyFloorX, H * 1.04, W * 0.40);
        flRuby.addColorStop(0, 'rgba(190, 18, 60,' + (0.095 * breathR).toFixed(4) + ')');
        flRuby.addColorStop(0.50, 'rgba(244, 63, 94,' + (0.032 * breathR).toFixed(4) + ')');
        flRuby.addColorStop(1, 'rgba(190, 18, 60, 0)');
        ctx.fillStyle = flRuby;
        ctx.fillRect(0, floorY, W, H - floorY);

        // Whisper-soft smoked brass reflection sheen hugging the bottom edge
        var sheen = ctx.createLinearGradient(0, H - 56, 0, H);
        sheen.addColorStop(0, 'rgba(240, 198, 116, 0)');
        sheen.addColorStop(0.85, 'rgba(240, 198, 116, 0.028)');
        sheen.addColorStop(1, 'rgba(250, 246, 239, 0.045)');
        ctx.fillStyle = sheen;
        ctx.fillRect(0, H - 56, W, 56);
        ctx.restore();

        // 5. Drifting warm gold & bone-ivory dust motes
        for (var k = 0; k < motes.length; k++) {
          var dm = motes[k];
          if (!isStatic) {
            dm.x = (dm.x + dm.vx * dt + 1) % 1;
            dm.y -= dm.vy * dt;
            if (dm.y < -0.02) dm.y = 1.02;
          }
          var dx = dm.x * W + Math.sin(t * 0.55 + dm.phase) * 8;
          var dy = dm.y * H;
          var shimmer = 0.25 + 0.75 * (0.5 + 0.5 * Math.sin(t * dm.twinkleSpd + dm.phase));
          // Gently brighten motes catching the upper lounge light
          var upperBoost = dm.y < 0.55 ? 1.25 : 0.88;
          var ma = clamp(shimmer * 0.34 * upperBoost, 0.05, 0.46);
          if (dm.tone === 0) {
            ctx.fillStyle = 'rgba(240, 198, 116,' + ma.toFixed(3) + ')';
          } else if (dm.tone === 1) {
            ctx.fillStyle = 'rgba(217, 155, 67,' + (ma * 0.92).toFixed(3) + ')';
          } else {
            ctx.fillStyle = 'rgba(250, 246, 239,' + (ma * 0.78).toFixed(3) + ')';
          }
          ctx.beginPath();
          ctx.arc(dx, dy, dm.r, 0, TAU);
          ctx.fill();
        }

        // 6. Deep cinema velvet radial vignette framing the center stage
        var vig = ctx.createRadialGradient(
          W * 0.5,
          H * 0.46,
          Math.min(W, H) * 0.26,
          W * 0.5,
          H * 0.5,
          Math.max(W, H) * 0.76,
        );
        vig.addColorStop(0, 'rgba(9, 7, 12, 0)');
        vig.addColorStop(0.72, 'rgba(9, 7, 12, 0.22)');
        vig.addColorStop(1, 'rgba(5, 3, 8, 0.62)');
        ctx.fillStyle = vig;
        ctx.fillRect(0, 0, W, H);
      },
    };
  }

  /* ── 27. FRAMED — 35mm IMAX Projection Booth & Filmstrip Theater ── */
  function createFramedScene() {
    var rng = createRng(2709);

    // Tiny golden & warm-ivory auditorium dust motes drifting across the theater
    var motes = [];
    for (var mi = 0; mi < 68; mi++) {
      var toneRoll = rng();
      motes.push({
        x: rng(),
        y: rng(),
        r: 0.55 + rng() * 1.25,
        vx: (rng() - 0.5) * 0.0055,
        vy: 0.0032 + rng() * 0.0075,
        swayAmp: 4 + rng() * 10,
        swaySpd: 0.32 + rng() * 0.42,
        phase: rng() * TAU,
        twinkleSpd: 0.9 + rng() * 1.4,
        tone: toneRoll < 0.62 ? 0 : toneRoll < 0.88 ? 1 : 2,
      });
    }

    var coneScales = [1.0, 0.78, 0.58, 0.40, 0.23];
    var coneAlphas = [0.015, 0.018, 0.021, 0.023, 0.019];

    function drawSprocketRail(x, railW, H, crawlOffset, isRight) {
      var holePitch = 26;
      var holeW = clamp(railW * 0.44, 7, 13);
      var holeH = 12;
      var holeX = x + (railW - holeW) * 0.5;
      var startY = (crawlOffset % holePitch) - holePitch;

      ctx.save();
      // Ultra-subtle translucent filmstock margin rail
      ctx.fillStyle = 'rgba(255, 246, 232, 0.016)';
      ctx.fillRect(x, 0, railW, H);

      // Inner hairline sprocket track edge
      var edgeX = isRight ? x + 0.5 : x + railW - 0.5;
      ctx.strokeStyle = 'rgba(255, 246, 232, 0.055)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(edgeX, 0);
      ctx.lineTo(edgeX, H);
      ctx.stroke();

      // Slow-crawling 35mm Kodak sprocket perforations (low opacity 0.06)
      ctx.fillStyle = 'rgba(255, 246, 232, 0.048)';
      ctx.strokeStyle = 'rgba(245, 158, 11, 0.060)';
      ctx.lineWidth = 1;
      for (var py = startY; py < H + holePitch; py += holePitch) {
        roundRectPath(ctx, holeX, py, holeW, holeH, 2.5);
        ctx.fill();
        ctx.stroke();
      }

      // Subtle horizontal 35mm frame-gate cadence ticks every 4 perforations
      var framePitch = holePitch * 4;
      var fStart = (crawlOffset % framePitch) - framePitch;
      ctx.strokeStyle = 'rgba(251, 191, 36, 0.055)';
      ctx.beginPath();
      for (var fy = fStart; fy < H + framePitch; fy += framePitch) {
        var tickStart = isRight ? x + 1 : x + railW - 6;
        var tickEnd = isRight ? x + 6 : x + railW - 1;
        ctx.moveTo(tickStart, fy);
        ctx.lineTo(tickEnd, fy);
      }
      ctx.stroke();
      ctx.restore();
    }

    return {
      draw: function (W, H, t, dt, isStatic) {
        // 1. Deep projection-booth obsidian & matte cinema velvet backdrop
        var baseGrad = ctx.createLinearGradient(0, 0, 0, H);
        baseGrad.addColorStop(0, '#110f15');
        baseGrad.addColorStop(0.38, '#0a090d');
        baseGrad.addColorStop(0.76, '#08070a');
        baseGrad.addColorStop(1, '#050407');
        ctx.fillStyle = baseGrad;
        ctx.fillRect(0, 0, W, H);

        // Subtle warm silver-screen ambient bounce radiating softly from center-top
        var screenGlow = ctx.createRadialGradient(
          W * 0.50,
          H * 0.14,
          Math.min(W, H) * 0.03,
          W * 0.50,
          H * 0.26,
          Math.max(W, H) * 0.68,
        );
        screenGlow.addColorStop(0, 'rgba(250, 246, 238, 0.062)');
        screenGlow.addColorStop(0.34, 'rgba(251, 191, 36, 0.036)');
        screenGlow.addColorStop(0.70, 'rgba(245, 158, 11, 0.012)');
        screenGlow.addColorStop(1, 'rgba(8, 7, 10, 0)');
        ctx.fillStyle = screenGlow;
        ctx.fillRect(0, 0, W, H);

        // Whisper-soft premiere crimson theater velvet glow near far lower edges
        var velvetL = ctx.createRadialGradient(W * 0.12, H * 0.96, 8, W * 0.12, H * 0.96, Math.max(W, H) * 0.42);
        velvetL.addColorStop(0, 'rgba(220, 38, 38, 0.042)');
        velvetL.addColorStop(0.55, 'rgba(225, 29, 72, 0.015)');
        velvetL.addColorStop(1, 'rgba(8, 7, 10, 0)');
        ctx.fillStyle = velvetL;
        ctx.fillRect(0, H * 0.48, W, H * 0.52);

        var velvetR = ctx.createRadialGradient(W * 0.88, H * 0.96, 8, W * 0.88, H * 0.96, Math.max(W, H) * 0.42);
        velvetR.addColorStop(0, 'rgba(220, 38, 38, 0.045)');
        velvetR.addColorStop(0.55, 'rgba(245, 158, 11, 0.016)');
        velvetR.addColorStop(1, 'rgba(8, 7, 10, 0)');
        ctx.fillStyle = velvetR;
        ctx.fillRect(0, H * 0.48, W, H * 0.52);

        // 2. Soft volumetric 35mm film projector beam cone angling subtly down from upper-center
        var originX = W * 0.50;
        var originY = -H * 0.05;
        var beamAngle = isStatic ? -0.052 : (-0.052 + Math.sin(t * 0.17) * 0.022);
        var beamSpread = clamp(0.24 + (W > 1100 ? 0.03 : 0), 0.22, 0.29);
        var beamLen = Math.hypot(W * 0.55, H * 1.18);
        var lampBreath = isStatic
          ? 0.95
          : (0.91 + 0.055 * Math.sin(t * 0.85) + 0.035 * Math.sin(t * 2.15 + 0.8));

        // Recessed upper-center projector aperture warm tungsten halo
        var lensR = clamp(Math.min(W, H) * 0.22, 90, 210);
        var lensHalo = ctx.createRadialGradient(originX, 0, 2, originX, 0, lensR);
        lensHalo.addColorStop(0, 'rgba(250, 246, 238,' + (0.19 * lampBreath).toFixed(4) + ')');
        lensHalo.addColorStop(0.28, 'rgba(251, 191, 36,' + (0.095 * lampBreath).toFixed(4) + ')');
        lensHalo.addColorStop(0.65, 'rgba(245, 158, 11,' + (0.028 * lampBreath).toFixed(4) + ')');
        lensHalo.addColorStop(1, 'rgba(245, 158, 11, 0)');
        ctx.fillStyle = lensHalo;
        ctx.fillRect(0, 0, W, lensR * 1.2);

        // Multi-layer feathered volumetric cone (zero sharp edges)
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        ctx.translate(originX, originY);
        ctx.rotate(beamAngle);
        for (var ci = 0; ci < coneScales.length; ci++) {
          var sc = coneScales[ci];
          var halfTop = 10 + 18 * sc;
          var halfEnd = Math.tan(beamSpread * sc) * beamLen;
          var rgb = ci >= 3 ? [250, 242, 224] : [245, 174, 54];
          var aPeak = coneAlphas[ci] * lampBreath;
          var cg = ctx.createLinearGradient(0, 0, 0, beamLen);
          cg.addColorStop(0, 'rgba(' + rgb[0] + ',' + rgb[1] + ',' + rgb[2] + ',' + (aPeak * 0.96).toFixed(4) + ')');
          cg.addColorStop(0.26, 'rgba(' + rgb[0] + ',' + rgb[1] + ',' + rgb[2] + ',' + (aPeak * 0.72).toFixed(4) + ')');
          cg.addColorStop(0.62, 'rgba(' + rgb[0] + ',' + rgb[1] + ',' + rgb[2] + ',' + (aPeak * 0.25).toFixed(4) + ')');
          cg.addColorStop(0.88, 'rgba(' + rgb[0] + ',' + rgb[1] + ',' + rgb[2] + ',' + (aPeak * 0.045).toFixed(4) + ')');
          cg.addColorStop(1, 'rgba(' + rgb[0] + ',' + rgb[1] + ',' + rgb[2] + ',0)');
          ctx.fillStyle = cg;
          ctx.beginPath();
          ctx.moveTo(-halfTop, 0);
          ctx.lineTo(halfTop, 0);
          ctx.lineTo(halfEnd, beamLen);
          ctx.lineTo(-halfEnd, beamLen);
          ctx.closePath();
          ctx.fill();
        }
        ctx.restore();

        // 3. Drifting tiny golden dust motes illuminated inside the volumetric projector beam
        var sinA = Math.sin(beamAngle);
        var cosA = Math.cos(beamAngle);
        var tanSpread = Math.tan(beamSpread * 1.04);

        for (var k = 0; k < motes.length; k++) {
          var dm = motes[k];
          if (!isStatic) {
            dm.x = (dm.x + dm.vx * dt + 1) % 1;
            dm.y += dm.vy * dt;
            if (dm.y > 1.03) dm.y = -0.03;
          }
          var px = dm.x * W + Math.sin(t * dm.swaySpd + dm.phase) * dm.swayAmp;
          var py = dm.y * H;

          // Compute optical beam illumination factor along rotated beam axis (-sinA, cosA)
          var rx = px - originX;
          var ry = py - originY;
          var along = rx * (-sinA) + ry * cosA;
          var perp = Math.abs(rx * cosA + ry * sinA);
          var coneHalfW = 24 + Math.max(0, along) * tanSpread;
          var radial = along > 0 ? clamp(1 - perp / Math.max(1, coneHalfW), 0, 1) : 0;
          var smoothRad = radial * radial * (3 - 2 * radial);
          var depthFade = clamp(1 - along / (H * 1.18), 0.14, 1);
          var beamLit = smoothRad * depthFade * lampBreath;

          var twinkle = 0.42 + 0.58 * (0.5 + 0.5 * Math.sin(t * dm.twinkleSpd + dm.phase));
          var alpha = clamp((0.035 + beamLit * 0.54) * twinkle, 0.02, 0.62);

          if (beamLit > 0.36 && dm.r > 1.05) {
            ctx.fillStyle = 'rgba(251, 191, 36,' + (alpha * 0.24).toFixed(3) + ')';
            ctx.beginPath();
            ctx.arc(px, py, dm.r * 2.4, 0, TAU);
            ctx.fill();
          }

          if (dm.tone === 0) {
            ctx.fillStyle = 'rgba(251, 191, 36,' + alpha.toFixed(3) + ')';
          } else if (dm.tone === 1) {
            ctx.fillStyle = 'rgba(250, 246, 238,' + (alpha * 0.92).toFixed(3) + ')';
          } else {
            ctx.fillStyle = 'rgba(245, 158, 11,' + (alpha * 0.85).toFixed(3) + ')';
          }
          ctx.beginPath();
          ctx.arc(px, py, dm.r, 0, TAU);
          ctx.fill();
        }

        // 4. Ultra-subtle vertical 35mm film sprocket rail silhouettes along far left & right margins
        var railW = W >= 640 ? clamp(W * 0.024, 22, 32) : 15;
        var crawlY = isStatic ? 10 : (t * 13);
        drawSprocketRail(0, railW, H, crawlY, false);
        drawSprocketRail(W - railW, railW, H, crawlY + 13, true);

        // 5. Deep projection-booth vignette framing the center stage
        var vig = ctx.createRadialGradient(
          W * 0.5,
          H * 0.46,
          Math.min(W, H) * 0.28,
          W * 0.5,
          H * 0.5,
          Math.max(W, H) * 0.78,
        );
        vig.addColorStop(0, 'rgba(8, 7, 10, 0)');
        vig.addColorStop(0.72, 'rgba(8, 7, 10, 0.24)');
        vig.addColorStop(1, 'rgba(4, 3, 6, 0.68)');
        ctx.fillStyle = vig;
        ctx.fillRect(0, 0, W, H);
      },
    };
  }

  /* ── Fallback scene for any unknown game id ── */
  function createFallbackScene() {
    var rng = createRng(999);
    var stars = [];
    for (var i = 0; i < 42; i++) {
      stars.push({ x: rng(), y: rng(), r: 1 + rng() * 2, ph: rng() * TAU });
    }
    return {
      draw: function (W, H, t) {
        var bg = ctx.createRadialGradient(W * 0.5, H * 0.35, 10, W * 0.5, H * 0.5, Math.max(W, H) * 0.8);
        bg.addColorStop(0, '#13203d');
        bg.addColorStop(1, '#070b17');
        ctx.fillStyle = bg;
        ctx.fillRect(0, 0, W, H);
        for (var i = 0; i < stars.length; i++) {
          var s = stars[i];
          var a = 0.2 + 0.4 * (0.5 + 0.5 * Math.sin(t * 1.4 + s.ph));
          ctx.fillStyle = 'rgba(148, 210, 255,' + a.toFixed(3) + ')';
          ctx.beginPath();
          ctx.arc(s.x * W, s.y * H, s.r, 0, TAU);
          ctx.fill();
        }
      },
    };
  }

  function createSceneForGame(id) {
    switch (id) {
      case 'bunker': return createBunkerScene();
      case 'mafia': return createMafiaScene();
      case 'battleship': return createBattleshipScene();
      case 'dub': return createDubScene();
      case 'music': return createMusicScene();
      case 'karaoke': return createKaraokeScene();
      case 'framed': return createFramedScene();
      case 'sigame': return createSigameScene();
      case 'quiz': return createQuizScene();
      case 'bluff': return createBluffScene();
      case 'poker': return createFeltTableScene(false);
      case 'durak': return createFeltTableScene(true);
      case 'uno': return createUnoScene();
      case 'draw': return createDrawScene();
      case 'gartic': return createGarticScene();
      case 'codenames': return createCodenamesScene();
      case 'spy': return createSpyScene();
      case 'imposter': return createImposterScene();
      case 'avalon': return createAvalonScene();
      case 'bomb': return createBombScene();
      case 'wavelength': return createWavelengthScene();
      case 'monopoly': return createMonopolyScene();
      case 'whoami': return createCorkboardScene(false);
      case 'alias': return createCorkboardScene(true);
      case 'wordle': return createWordleScene();
      case 'meme': return createMemeScene();
      case 'tierlist': return createTierlistScene();
      default: return createFallbackScene();
    }
  }

  var scene = createSceneForGame(gameId);
  var W = 0;
  var H = 0;
  var DPR = 1;
  var rafId = 0;
  var lastTs = 0;
  var elapsed = 4.2;

  var motionMq = typeof window.matchMedia === 'function'
    ? window.matchMedia('(prefers-reduced-motion: reduce)')
    : null;
  var reducedMotion = Boolean(motionMq && motionMq.matches);

  function renderFrame(dt, isStatic) {
    if (W <= 0 || H <= 0) return;
    ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
    scene.draw(W, H, elapsed, dt, isStatic);
  }

  function resize() {
    DPR = Math.min(window.devicePixelRatio || 1, 2);
    W = Math.max(1, window.innerWidth || canvas.clientWidth || 1280);
    H = Math.max(1, window.innerHeight || canvas.clientHeight || 720);
    canvas.width = Math.round(W * DPR);
    canvas.height = Math.round(H * DPR);
    canvas.style.width = W + 'px';
    canvas.style.height = H + 'px';
    ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
    if (reducedMotion || scene.staticOnly || document.hidden) {
      renderFrame(0, true);
    }
  }

  function stopLoop() {
    if (rafId) {
      cancelAnimationFrame(rafId);
      rafId = 0;
    }
    lastTs = 0;
  }

  function tick(ts) {
    rafId = 0;
    if (document.hidden || reducedMotion || scene.staticOnly) return;
    var dt = lastTs ? Math.min(0.05, Math.max(0, (ts - lastTs) / 1000)) : 0.016;
    lastTs = ts;
    elapsed += dt;
    renderFrame(dt, false);
    rafId = requestAnimationFrame(tick);
  }

  function startOrRender() {
    stopLoop();
    if (reducedMotion || scene.staticOnly) {
      renderFrame(0, true);
      return;
    }
    if (document.hidden) return;
    rafId = requestAnimationFrame(tick);
  }

  window.addEventListener('resize', resize, { passive: true });

  document.addEventListener('visibilitychange', function () {
    if (document.hidden) stopLoop();
    else startOrRender();
  });

  if (motionMq) {
    var onMotionChange = function (ev) {
      reducedMotion = Boolean(ev && ev.matches);
      startOrRender();
    };
    if (typeof motionMq.addEventListener === 'function') {
      motionMq.addEventListener('change', onMotionChange);
    } else if (typeof motionMq.addListener === 'function') {
      motionMq.addListener(onMotionChange);
    }
  }

  // Re-render Mafia day/night immediately even when reduced-motion is active
  if (gameId === 'mafia' && body && typeof MutationObserver === 'function') {
    var mo = new MutationObserver(function () {
      if (reducedMotion) renderFrame(0, true);
    });
    mo.observe(body, { attributes: true, attributeFilter: ['class'] });
  }

  resize();
  startOrRender();
})();
`;
