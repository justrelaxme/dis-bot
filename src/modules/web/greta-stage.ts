/**
 * Клиентский слой загрузки настоящих 3D-моделей `.glb` через Three.js (GLTFLoader + DRACOLoader)
 * и бесшовного вырезания однотонного студийного фона у референс-рендеров (`keyStudioCutout`),
 * когда `.glb` ещё не добавлен или браузер отключил WebGL.
 *
 * Экспортирует глобальные функции:
 * - `window.keyStudioCutout(imgUrl, canvas)` — BFS flood-fill с периметра с мягким сглаживанием
 *   кромки, сохраняющий белые снежные пики и светлые мосты внутри силуэта полностью непрозрачными.
 * - `window.mountGlbViewer(container, options)` — самостоятельный мягкий студийный Three.js-рендерер
 *   (в духе theyearofgreta.com: тёплый ключевой свет, цветной заполняющий, контровой rim, ACES).
 */

export const CUTOUT_HELPER_CODE = String.raw`(function () {
  'use strict';

  var cache = {};

  function processImage(img, maxDim, interiorCut) {
    var scale = Math.min(1, maxDim / Math.max(img.naturalWidth || 1, img.naturalHeight || 1));
    var w = Math.max(1, Math.round(img.naturalWidth * scale));
    var h = Math.max(1, Math.round(img.naturalHeight * scale));
    var off = document.createElement('canvas');
    off.width = w;
    off.height = h;
    var ctx = off.getContext('2d', { willReadFrequently: true });
    ctx.drawImage(img, 0, 0, w, h);
    var id = ctx.getImageData(0, 0, w, h);
    var d = id.data;

    // Усредняем 4 угловых пикселя как эталонный цвет студийного фона.
    var corners = [0, (w - 1) * 4, ((h - 1) * w) * 4, (w * h - 1) * 4];
    var br = 0, bg = 0, bb = 0;
    for (var c = 0; c < 4; c += 1) {
      br += d[corners[c]];
      bg += d[corners[c] + 1];
      bb += d[corners[c] + 2];
    }
    br *= 0.25; bg *= 0.25; bb *= 0.25;

    var total = w * h;
    var mask = new Uint8Array(total); // 1 = внешний фон
    var queue = new Int32Array(total);
    var qh = 0, qt = 0;
    var hardThr = 28;

    function bgDist(idx) {
      var p = idx * 4;
      var dr = d[p] - br, dg = d[p + 1] - bg, db = d[p + 2] - bb;
      return Math.sqrt(dr * dr + dg * dg + db * db);
    }
    function tryPush(x, y) {
      if (x < 0 || x >= w || y < 0 || y >= h) return;
      var idx = y * w + x;
      if (mask[idx]) return;
      if (bgDist(idx) <= hardThr) {
        mask[idx] = 1;
        queue[qt++] = idx;
      }
    }

    for (var x = 0; x < w; x += 1) { tryPush(x, 0); tryPush(x, h - 1); }
    for (var y = 0; y < h; y += 1) { tryPush(0, y); tryPush(w - 1, y); }

    while (qh < qt) {
      var cur = queue[qh++];
      var cx = cur % w;
      var cy = (cur - cx) / w;
      if (cx > 0) tryPush(cx - 1, cy);
      if (cx + 1 < w) tryPush(cx + 1, cy);
      if (cy > 0) tryPush(cx, cy - 1);
      if (cy + 1 < h) tryPush(cx, cy + 1);
    }

    // Для статуэток героев также аккуратно вычищаем замкнутые серые просветы (нимб, арки, кольца, между ног и рук).
    if (interiorCut) {
      var bgLum = br * 0.299 + bg * 0.587 + bb * 0.114;
      var seen = new Uint8Array(total);
      var comp = [];
      for (var si = 0; si < total; si += 1) {
        if (mask[si] || seen[si]) continue;
        var sp = si * 4;
        var sr = d[sp], sg = d[sp + 1], sb = d[sp + 2];
        var sat = Math.max(sr, sg, sb) - Math.min(sr, sg, sb);
        var lum = sr * 0.299 + sg * 0.587 + sb * 0.114;
        if (sat > 18 || lum < bgLum - 24 || bgDist(si) > 28) continue;
        comp.length = 0;
        qh = 0; qt = 0;
        seen[si] = 1;
        queue[qt++] = si;
        while (qh < qt) {
          var cc = queue[qh++];
          comp.push(cc);
          var rx = cc % w, ry = (cc - rx) / w;
          var nb = [rx > 0 ? cc - 1 : -1, rx + 1 < w ? cc + 1 : -1, ry > 0 ? cc - w : -1, ry + 1 < h ? cc + w : -1];
          for (var ni = 0; ni < 4; ni += 1) {
            var idx2 = nb[ni];
            if (idx2 < 0 || mask[idx2] || seen[idx2]) continue;
            var p2 = idx2 * 4;
            var r2 = d[p2], g2 = d[p2 + 1], b2 = d[p2 + 2];
            var s2 = Math.max(r2, g2, b2) - Math.min(r2, g2, b2);
            var l2 = r2 * 0.299 + g2 * 0.587 + b2 * 0.114;
            if (s2 <= 22 && l2 >= bgLum - 32 && bgDist(idx2) <= 38) {
              seen[idx2] = 1;
              queue[qt++] = idx2;
            }
          }
        }
        if (comp.length >= 24) {
          for (var ci = 0; ci < comp.length; ci += 1) mask[comp[ci]] = 1;
        }
      }
    }

    // Обнуляем альфу внешнего фона и мягко сглаживаем 2px пограничную кромку без белого ореола.
    for (var i = 0; i < total; i += 1) {
      if (mask[i]) {
        d[i * 4 + 3] = 0;
        continue;
      }
      var px = i % w;
      var py = (i - px) / w;
      var touchesBg =
        (px > 0 && mask[i - 1]) ||
        (px + 1 < w && mask[i + 1]) ||
        (py > 0 && mask[i - w]) ||
        (py + 1 < h && mask[i + w]);
      if (touchesBg) {
        var dist = bgDist(i);
        var a = Math.max(0, Math.min(1, (dist - 20) / 36));
        var off4 = i * 4;
        d[off4 + 3] = Math.round(a * 255);
        if (a > 0.08 && a < 0.96) {
          d[off4] = Math.max(0, Math.min(255, (d[off4] - br * (1 - a)) / a));
          d[off4 + 1] = Math.max(0, Math.min(255, (d[off4 + 1] - bg * (1 - a)) / a));
          d[off4 + 2] = Math.max(0, Math.min(255, (d[off4 + 2] - bb * (1 - a)) / a));
        }
      }
    }
    ctx.putImageData(id, 0, 0);
    return off;
  }

  window.keyStudioCutout = function (url, targetCanvas, opts) {
    if (!url || !targetCanvas) return Promise.resolve(false);
    var interior = Boolean(opts && opts.interiorCut);
    var maxDim = (opts && opts.maxDim) || 780;
    var key = url + '|' + (interior ? '1' : '0') + '|' + maxDim;
    var drawTo = function (srcCanvas) {
      targetCanvas.width = srcCanvas.width;
      targetCanvas.height = srcCanvas.height;
      var ctx = targetCanvas.getContext('2d');
      if (!ctx) return false;
      ctx.clearRect(0, 0, targetCanvas.width, targetCanvas.height);
      ctx.drawImage(srcCanvas, 0, 0);
      return true;
    };
    if (cache[key]) return Promise.resolve(drawTo(cache[key]));
    return new Promise(function (resolve) {
      var img = new Image();
      img.decoding = 'async';
      img.onload = function () {
        try {
          var processed = processImage(img, maxDim, interior);
          cache[key] = processed;
          resolve(drawTo(processed));
        } catch (_e) {
          resolve(false);
        }
      };
      img.onerror = function () { resolve(false); };
      img.src = url;
    });
  };
})();`;

export function buildGlbLoaderModule(hasLocalThree: boolean): string {
  const dracoPath = hasLocalThree
    ? '/vendor/three/examples/jsm/libs/draco/gltf/'
    : 'https://cdn.jsdelivr.net/npm/three@0.172.0/examples/jsm/libs/draco/gltf/';

  return `
let threeBundlePromise = null;
function loadThree() {
  if (!threeBundlePromise) {
    threeBundlePromise = Promise.all([
      import('three'),
      import('three/addons/loaders/GLTFLoader.js'),
      import('three/addons/loaders/DRACOLoader.js'),
      import('three/addons/libs/meshopt_decoder.module.js').catch(() => null),
      import('three/addons/environments/RoomEnvironment.js').catch(() => null),
    ]).then(([THREE, { GLTFLoader }, { DRACOLoader }, meshoptMod, roomEnvMod]) => {
      const draco = new DRACOLoader();
      draco.setDecoderPath('${dracoPath}');
      const loader = new GLTFLoader();
      loader.setDRACOLoader(draco);
      if (meshoptMod && meshoptMod.MeshoptDecoder) {
        loader.setMeshoptDecoder(meshoptMod.MeshoptDecoder);
      }
      const RoomEnvironment = roomEnvMod && roomEnvMod.RoomEnvironment ? roomEnvMod.RoomEnvironment : null;
      return { THREE, loader, RoomEnvironment };
    });
  }
  return threeBundlePromise;
}

function canUseWebGL() {
  try {
    const c = document.createElement('canvas');
    const gl = c.getContext('webgl2') || c.getContext('webgl') || c.getContext('experimental-webgl');
    return Boolean(gl);
  } catch {
    return false;
  }
}

window.mountGlbViewer = async function mountGlbViewer(container, options = {}) {
  if (!container || !options.url || !canUseWebGL()) return null;
  let bundle;
  try {
    bundle = await loadThree();
  } catch (err) {
    console.warn('Three.js не загрузился:', err);
    return null;
  }
  const { THREE, loader, RoomEnvironment } = bundle;
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.1;
  renderer.domElement.className = 'glb-canvas';

  const scene = new THREE.Scene();
  let envRT = null;
  if (RoomEnvironment) {
    try {
      const pmrem = new THREE.PMREMGenerator(renderer);
      const room = new RoomEnvironment();
      envRT = pmrem.fromScene(room, 0.04);
      scene.environment = envRT.texture;
      if (typeof room.dispose === 'function') room.dispose();
      pmrem.dispose();
    } catch (_err) {
      envRT = null;
    }
  }
  const camera = new THREE.PerspectiveCamera(34, 1, 0.1, 100);
  camera.position.set(0, options.isHero ? 0.35 : 0.42, options.isHero ? 4.2 : 3.95);
  camera.lookAt(0, 0, 0);

  // Мягкий студийный свет в эстетике The Year of Greta (тёплый key, цветной fill, воздушный rim).
  const accentHex = options.accent || '#e5b254';
  scene.add(new THREE.HemisphereLight(0xfaf8f2, 0x263038, envRT ? 0.95 : 1.55));
  const key = new THREE.DirectionalLight(0xfff5e4, envRT ? 1.6 : 2.15);
  key.position.set(-4.2, 5.4, 4.8);
  scene.add(key);
  const fill = new THREE.DirectionalLight(new THREE.Color(accentHex), 0.78);
  fill.position.set(4.5, -1.6, 3.2);
  scene.add(fill);
  const rim = new THREE.DirectionalLight(0xdbf2ff, 1.3);
  rim.position.set(1.8, 3.6, -5.2);
  scene.add(rim);

  const pivot = new THREE.Group();
  scene.add(pivot);

  let ring = null;
  if (options.showRing) {
    const ringGeo = new THREE.TorusGeometry(1.38, 0.0055, 10, 128);
    const ringMat = new THREE.MeshBasicMaterial({
      color: new THREE.Color(accentHex),
      transparent: true,
      opacity: 0.42,
    });
    ring = new THREE.Mesh(ringGeo, ringMat);
    ring.rotation.x = Math.PI * 0.39;
    ring.rotation.y = -0.22;
    scene.add(ring);
  }

  let gltf;
  try {
    gltf = await loader.loadAsync(options.url);
  } catch (err) {
    if (envRT) envRT.dispose();
    renderer.dispose();
    console.warn('Не удалось загрузить GLB:', options.url, err);
    return null;
  }

  const root = gltf.scene;
  const box = new THREE.Box3().setFromObject(root);
  const size = new THREE.Vector3();
  const center = new THREE.Vector3();
  box.getSize(size);
  box.getCenter(center);
  const maxDim = Math.max(size.x, size.y, size.z, 0.001);
  const targetSpan = options.isHero ? 2.15 : 2.18;
  const s = targetSpan / maxDim;
  root.scale.setScalar(s);
  root.position.copy(center).multiplyScalar(-s);

  root.traverse((obj) => {
    if (obj.isMesh && obj.material) {
      const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
      for (const m of mats) {
        if ('roughness' in m && typeof m.roughness === 'number' && m.roughness < 0.38) {
          m.roughness = 0.48;
        }
        if ('envMapIntensity' in m) m.envMapIntensity = 0.85;
      }
    }
  });
  pivot.add(root);

  let mixer = null;
  if (gltf.animations && gltf.animations.length > 0) {
    mixer = new THREE.AnimationMixer(root);
    mixer.clipAction(gltf.animations[0]).play();
  }

  container.innerHTML = '';
  container.appendChild(renderer.domElement);

  let yaw = options.initialYaw ?? 0.25;
  let pitch = options.initialPitch ?? 0.14;
  let tYaw = yaw;
  let tPitch = pitch;
  let scrollYaw = 0;
  let dragging = false;
  let lx = 0;
  let ly = 0;
  let moved = 0;
  let destroyed = false;
  let rafId = 0;
  let lastW = 0;
  let lastH = 0;
  let lastNow = performance.now();
  const reduced = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  const syncSize = () => {
    const rect = container.getBoundingClientRect();
    const w = Math.max(1, Math.round(rect.width));
    const h = Math.max(1, Math.round(rect.height));
    if (w !== lastW || h !== lastH) {
      lastW = w;
      lastH = h;
      renderer.setSize(w, h, false);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
    }
  };

  const onDown = (e) => {
    if (e.button !== 0 || options.interactive === false) return;
    dragging = true;
    lx = e.clientX;
    ly = e.clientY;
    moved = 0;
    renderer.domElement.setPointerCapture?.(e.pointerId);
  };
  const onMove = (e) => {
    if (!dragging) return;
    const dx = e.clientX - lx;
    const dy = e.clientY - ly;
    moved += Math.hypot(dx, dy);
    lx = e.clientX;
    ly = e.clientY;
    tYaw += dx * 0.011;
    tPitch = Math.max(-1.05, Math.min(1.05, tPitch + dy * 0.0085));
  };
  const onUp = () => {
    if (!dragging) return;
    dragging = false;
    if (moved < 7 && typeof options.onTap === 'function') options.onTap();
  };

  renderer.domElement.addEventListener('pointerdown', onDown);
  window.addEventListener('pointermove', onMove, { passive: true });
  window.addEventListener('pointerup', onUp, { passive: true });

  const tick = (now) => {
    if (destroyed) return;
    rafId = requestAnimationFrame(tick);
    if (document.hidden) { lastNow = now; return; }
    syncSize();
    if (lastW < 4 || lastH < 4) return;
    const dt = Math.min(0.05, Math.max(0.001, (now - lastNow) * 0.001));
    lastNow = now;
    if (!reduced && !dragging) tYaw += dt * (options.spinSpeed ?? 0.28);
    if (mixer) mixer.update(dt);
    yaw += (tYaw + scrollYaw - yaw) * Math.min(1, dt * 6.5);
    pitch += (tPitch - pitch) * Math.min(1, dt * 6.5);
    pivot.rotation.y = yaw;
    pivot.rotation.x = pitch;
    pivot.position.y = reduced ? 0 : Math.sin(now * 0.0014 + (options.phase || 0)) * 0.055;
    if (ring) ring.rotation.z = now * 0.00018;
    renderer.render(scene, camera);
  };
  syncSize();
  rafId = requestAnimationFrame(tick);

  return {
    setScroll(p) { scrollYaw = p * 2.1; },
    setInteractive(v) { options.interactive = Boolean(v); },
    destroy() {
      destroyed = true;
      cancelAnimationFrame(rafId);
      renderer.domElement.removeEventListener('pointerdown', onDown);
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
      if (envRT) envRT.dispose();
      renderer.dispose();
    },
  };
};
window.dispatchEvent(new Event('greta-glb-ready'));
`;
}

export function buildThreeImportMap(hasLocalThree: boolean): string {
  const imports = hasLocalThree
    ? {
        three: '/vendor/three/build/three.module.js',
        'three/addons/': '/vendor/three/examples/jsm/',
      }
    : {
        three: 'https://cdn.jsdelivr.net/npm/three@0.172.0/build/three.module.js',
        'three/addons/': 'https://cdn.jsdelivr.net/npm/three@0.172.0/examples/jsm/',
      };
  return `<script type="importmap">${JSON.stringify({ imports })}</script>`;
}
