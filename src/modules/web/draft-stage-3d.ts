/**
 * Полноэкранная Three.js 3D-арена драфта (`/draft/:matchId`).
 *
 * - Загружает скульптурную 3D-диораму арены (`public/models/arena-<game>.glb`).
 * - Строит две зеркальные дуги физических 3D-пьедесталов (сторона A — Amber, сторона B — Sapphire)
 *   плюс центральный подиум предпросмотра под объёмным конусным лучом прожектора.
 * - При пике героя с готовым `.glb` (`public/models/heroes/<id>.glb`) на пьедестал выезжает его
 *   полноценная PBR 3D-статуя; для остальных поднимается 3D-голографический монолит с портретом
 *   и именной гравировкой (с автоматическим CORS-безопасным фолбэком).
 * - Камера мягко перелетает к активной команде на каждом ходе, реагирует на пик/бан вспышкой
 *   света, даёт 360°-обзор мышью в верхней области и панорамно отъезжает после завершения драфта.
 */

export function buildDraftStage3dModule(hasLocalThree: boolean): string {
  const dracoPath = hasLocalThree
    ? '/vendor/three/examples/jsm/libs/draco/gltf/'
    : 'https://cdn.jsdelivr.net/npm/three@0.172.0/examples/jsm/libs/draco/gltf/';

  return String.raw`
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { DRACOLoader } from 'three/addons/loaders/DRACOLoader.js';

const DRACO_PATH = '__DRACO_PATH__';
const CHARACTER_YAW = -Math.PI / 2;

function canUseWebGL() {
  try {
    const c = document.createElement('canvas');
    return Boolean(c.getContext('webgl2') || c.getContext('webgl'));
  } catch {
    return false;
  }
}

function clamp(v, lo, hi) { return v < lo ? lo : v > hi ? hi : v; }
function damp(a, b, lambda, dt) { return a + (b - a) * (1 - Math.exp(-lambda * dt)); }

function monoOf(name) {
  const parts = String(name || '?').trim().split(/\s+/);
  return parts.length >= 2 ? (parts[0][0] + parts[1][0]).toUpperCase() : String(name || '?').slice(0, 2).toUpperCase();
}

function drawPlaqueTexture(label, accentHex, img) {
  const w = 384, h = 512;
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d');

  const bg = ctx.createLinearGradient(0, 0, 0, h);
  bg.addColorStop(0, '#0f1628');
  bg.addColorStop(0.65, '#070b15');
  bg.addColorStop(1, '#04060d');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, h);

  const rad = ctx.createRadialGradient(w * 0.5, h * 0.36, 12, w * 0.5, h * 0.36, w * 0.62);
  rad.addColorStop(0, accentHex + '55');
  rad.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = rad;
  ctx.fillRect(0, 0, w, h);

  if (img && img.naturalWidth > 0) {
    const scale = Math.max(w / img.naturalWidth, h / img.naturalHeight);
    const dw = img.naturalWidth * scale;
    const dh = img.naturalHeight * scale;
    ctx.save();
    ctx.drawImage(img, (w - dw) / 2, (h - dh) / 2 - 14, dw, dh);
    ctx.restore();
  } else {
    ctx.save();
    ctx.font = '700 132px "Segoe UI", system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = accentHex + '88';
    ctx.fillText(monoOf(label), w / 2, h * 0.42);
    ctx.restore();
  }

  // Тонкие голографические сканлайны и затемнение под подпись.
  ctx.fillStyle = 'rgba(255, 255, 255, 0.035)';
  for (let y = 0; y < h; y += 6) ctx.fillRect(0, y, w, 1);

  const shade = ctx.createLinearGradient(0, h * 0.56, 0, h);
  shade.addColorStop(0, 'rgba(4, 7, 15, 0)');
  shade.addColorStop(0.66, 'rgba(4, 7, 15, 0.86)');
  shade.addColorStop(1, 'rgba(4, 7, 15, 0.98)');
  ctx.fillStyle = shade;
  ctx.fillRect(0, h * 0.54, w, h * 0.46);

  ctx.strokeStyle = accentHex;
  ctx.lineWidth = 4;
  ctx.strokeRect(10, 10, w - 20, h - 20);

  ctx.fillStyle = accentHex;
  ctx.fillRect(28, h - 92, 54, 4);

  ctx.fillStyle = '#f6f3eb';
  ctx.font = '700 32px "Segoe UI", system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';
  const clean = String(label || '').slice(0, 18).toUpperCase();
  ctx.fillText(clean, 28, h - 42, w - 56);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  return tex;
}

function createHologramMonolith(option, accentHex, height) {
  const group = new THREE.Group();
  const h = height || 2.35;
  const w = h * 0.72;
  const baseTex = drawPlaqueTexture(option.label, accentHex, null);
  const faceMat = new THREE.MeshBasicMaterial({ map: baseTex, transparent: true, opacity: 0.96, side: THREE.DoubleSide });

  const slab = new THREE.Mesh(
    new THREE.BoxGeometry(w + 0.08, h + 0.08, 0.075),
    new THREE.MeshStandardMaterial({ color: 0x0c1220, roughness: 0.25, metalness: 0.85 }),
  );
  slab.position.y = h / 2 + 0.24;
  group.add(slab);

  const front = new THREE.Mesh(new THREE.PlaneGeometry(w, h), faceMat);
  front.position.set(0, h / 2 + 0.24, 0.042);
  group.add(front);

  const back = new THREE.Mesh(new THREE.PlaneGeometry(w, h), faceMat);
  back.rotation.y = Math.PI;
  back.position.set(0, h / 2 + 0.24, -0.042);
  group.add(back);

  const edgeCol = new THREE.Color(accentHex).multiplyScalar(1.9);
  const edgeMat = new THREE.MeshBasicMaterial({ color: edgeCol });
  const barTop = new THREE.Mesh(new THREE.BoxGeometry(w + 0.14, 0.032, 0.105), edgeMat);
  barTop.position.y = h + 0.28;
  group.add(barTop);
  const barBot = new THREE.Mesh(new THREE.BoxGeometry(w + 0.14, 0.038, 0.105), edgeMat);
  barBot.position.y = 0.20;
  group.add(barBot);

  if (option.imageUrl) {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.decoding = 'async';
    img.onload = () => {
      try {
        const nextTex = drawPlaqueTexture(option.label, accentHex, img);
        faceMat.map = nextTex;
        faceMat.needsUpdate = true;
        baseTex.dispose();
      } catch (_e) {
        // Если CDN не отдаёт CORS — остаётся аккуратная табличка с монограммой.
      }
    };
    img.src = option.imageUrl;
  }

  return group;
}

function createBeamCone(topR, botR, height, colorHex) {
  const mat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
    uniforms: {
      uColor: { value: new THREE.Color(colorHex) },
      uOpacity: { value: 0 },
    },
    vertexShader: [
      'varying vec2 vUv;',
      'varying vec3 vN;',
      'varying vec3 vV;',
      'void main() {',
      '  vUv = uv;',
      '  vec4 mv = modelViewMatrix * vec4(position, 1.0);',
      '  vN = normalize(normalMatrix * normal);',
      '  vV = normalize(-mv.xyz);',
      '  gl_Position = projectionMatrix * mv;',
      '}',
    ].join('\n'),
    fragmentShader: [
      'uniform vec3 uColor;',
      'uniform float uOpacity;',
      'varying vec2 vUv;',
      'varying vec3 vN;',
      'varying vec3 vV;',
      'void main() {',
      '  float edge = pow(abs(dot(normalize(vN), normalize(vV))), 1.7);',
      '  float vert = smoothstep(0.0, 0.2, vUv.y) * smoothstep(1.0, 0.08, vUv.y);',
      '  gl_FragColor = vec4(uColor * 1.25, edge * vert * uOpacity);',
      '}',
    ].join('\n'),
  });
  const mesh = new THREE.Mesh(new THREE.CylinderGeometry(topR, botR, height, 32, 1, true), mat);
  mesh.position.y = height / 2;
  return { mesh, mat };
}

function createSkyDome(accentHex) {
  const mat = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    uniforms: {
      uAccent: { value: new THREE.Color(accentHex) },
      uSideA: { value: new THREE.Color('#c27816') },
      uSideB: { value: new THREE.Color('#1d63b8') },
      uFlash: { value: 0 },
      uFlashCol: { value: new THREE.Color('#ff3e3e') },
    },
    vertexShader: [
      'varying vec3 vD;',
      'void main() { vD = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    ].join('\n'),
    fragmentShader: [
      'uniform vec3 uAccent;',
      'uniform vec3 uSideA;',
      'uniform vec3 uSideB;',
      'uniform float uFlash;',
      'uniform vec3 uFlashCol;',
      'varying vec3 vD;',
      'void main() {',
      '  vec3 d = normalize(vD);',
      '  float elev = clamp(d.y * 0.5 + 0.5, 0.0, 1.0);',
      '  vec3 base = mix(vec3(0.008, 0.011, 0.022), vec3(0.02, 0.028, 0.052), smoothstep(0.0, 0.72, elev));',
      '  float horizon = exp(-abs(d.y - 0.06) * 4.4);',
      '  float leftGlow = smoothstep(0.1, -0.85, d.x) * horizon;',
      '  float rightGlow = smoothstep(-0.1, 0.85, d.x) * horizon;',
      '  float midGlow = exp(-abs(d.x) * 3.0) * horizon;',
      '  vec3 col = base + uSideA * (leftGlow * 0.24) + uSideB * (rightGlow * 0.24) + uAccent * (midGlow * 0.14);',
      '  col += uFlashCol * (horizon * uFlash * 0.42);',
      '  gl_FragColor = vec4(col, 1.0);',
      '}',
    ].join('\n'),
  });
  return { mesh: new THREE.Mesh(new THREE.SphereGeometry(120, 32, 24), mat), mat };
}

function createStarDust(count) {
  const pos = new Float32Array(count * 3);
  const col = new Float32Array(count * 3);
  const cA = new THREE.Color('#ffcf78');
  const cB = new THREE.Color('#7ec2ff');
  const cW = new THREE.Color('#e8eefc');
  for (let i = 0; i < count; i++) {
    pos[i * 3] = (Math.random() - 0.5) * 46;
    pos[i * 3 + 1] = -2 + Math.random() * 22;
    pos[i * 3 + 2] = -28 + Math.random() * 44;
    const pick = pos[i * 3] < -4 ? cA : pos[i * 3] > 4 ? cB : cW;
    const m = 0.6 + Math.random() * 0.4;
    col[i * 3] = pick.r * m;
    col[i * 3 + 1] = pick.g * m;
    col[i * 3 + 2] = pick.b * m;
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
  const mat = new THREE.PointsMaterial({
    size: 0.085,
    vertexColors: true,
    transparent: true,
    opacity: 0.62,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
  return new THREE.Points(geo, mat);
}

function createPedestal(colorHex, scale) {
  const s = scale || 1;
  const g = new THREE.Group();
  const baseColor = new THREE.Color(colorHex);
  const body = new THREE.Mesh(
    new THREE.CylinderGeometry(0.92 * s, 1.08 * s, 0.24, 6),
    new THREE.MeshStandardMaterial({ color: 0x101624, roughness: 0.28, metalness: 0.82 }),
  );
  body.position.y = 0.12;
  g.add(body);

  const ringMat = new THREE.MeshBasicMaterial({ color: baseColor.clone().multiplyScalar(0.55) });
  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.93 * s, 0.024 * s, 8, 6), ringMat);
  ring.rotation.x = Math.PI / 2;
  ring.rotation.z = Math.PI / 6;
  ring.position.y = 0.245;
  g.add(ring);

  const beam = createBeamCone(0.66 * s, 0.94 * s, 5.2, colorHex);
  beam.mesh.position.y = 2.84;
  g.add(beam.mesh);

  const slot = new THREE.Group();
  slot.position.y = 0.25;
  g.add(slot);

  return { group: g, slot, ringMat, baseColor, beam, heroId: null, anim: 0, flash: 0, baseY: 0 };
}

function layoutPedestals(count, side) {
  const dir = side === 'a' ? -1 : 1;
  const n = clamp(count || 6, 1, 6);
  const out = [];
  for (let i = 0; i < n; i++) {
    const t = n === 1 ? 0.5 : i / (n - 1);
    const angle = 0.28 + t * 1.02;
    const rx = 7.05;
    const rz = 3.85;
    const x = dir * (2.15 + Math.sin(angle) * rx * 0.64);
    const z = 2.45 - Math.cos(angle) * rz * 0.78 - (i % 2) * 0.48;
    const y = t * 0.14;
    const yaw = -dir * (0.26 + t * 0.34);
    out.push({ x, y, z, yaw });
  }
  return out;
}

function normalizeCharacter(root, targetHeight) {
  const wrapper = new THREE.Group();
  const clone = root.clone(true);
  clone.rotation.y = CHARACTER_YAW;
  clone.updateMatrixWorld(true);
  const box = new THREE.Box3().setFromObject(clone);
  const size = new THREE.Vector3();
  const center = new THREE.Vector3();
  box.getSize(size);
  box.getCenter(center);
  const s = targetHeight / Math.max(size.y, 0.001);
  clone.scale.setScalar(s);
  clone.position.set(-center.x * s, -box.min.y * s, -center.z * s);
  clone.traverse((o) => {
    if (!o.isMesh || !o.material) return;
    o.frustumCulled = false;
    const mats = Array.isArray(o.material) ? o.material : [o.material];
    for (const m of mats) {
      if ('envMapIntensity' in m) m.envMapIntensity = 0.76;
      if (m.map) m.map.colorSpace = THREE.SRGBColorSpace;
    }
  });
  wrapper.add(clone);
  return wrapper;
}

function normalizeArena(root, targetSpan) {
  root.rotation.y = -Math.PI / 2;
  root.updateMatrixWorld(true);
  const box = new THREE.Box3().setFromObject(root);
  const size = new THREE.Vector3();
  const center = new THREE.Vector3();
  box.getSize(size);
  box.getCenter(center);
  const span = Math.max(size.x, size.z, 0.001);
  const s = targetSpan / span;
  root.scale.setScalar(s);
  root.position.set(-center.x * s, -box.min.y * s - size.y * s * 0.21, -center.z * s - 1.25);
  root.traverse((o) => {
    if (!o.isMesh || !o.material) return;
    o.frustumCulled = false;
    const mats = Array.isArray(o.material) ? o.material : [o.material];
    for (const m of mats) {
      if ('envMapIntensity' in m) m.envMapIntensity = 0.66;
      if (m.map) m.map.colorSpace = THREE.SRGBColorSpace;
    }
  });
  return root;
}

async function boot() {
  const cfgEl = document.getElementById('draft3dBoot');
  const canvas = document.getElementById('draftGL');
  if (!cfgEl || !canvas || !canUseWebGL()) return;
  const cfg = JSON.parse(cfgEl.textContent || '{}');
  const heroModels = cfg.heroModels || {};
  const accentHex = cfg.accent || '#b8d94e';

  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
  } catch {
    return;
  }
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  renderer.setPixelRatio(dpr);
  renderer.setSize(window.innerWidth, window.innerHeight, false);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.04;
  document.body.classList.add('has-draft-3d');

  const scene = new THREE.Scene();
  scene.fog = new THREE.FogExp2(0x040710, 0.02);

  const camera = new THREE.PerspectiveCamera(40, window.innerWidth / Math.max(1, window.innerHeight), 0.15, 220);
  camera.position.set(0, 5.2, 16.2);

  const [meshoptMod, roomMod, composerMod, renderPassMod, bloomPassMod, outputPassMod] = await Promise.all([
    import('three/addons/libs/meshopt_decoder.module.js').catch(() => null),
    import('three/addons/environments/RoomEnvironment.js').catch(() => null),
    import('three/addons/postprocessing/EffectComposer.js').catch(() => null),
    import('three/addons/postprocessing/RenderPass.js').catch(() => null),
    import('three/addons/postprocessing/UnrealBloomPass.js').catch(() => null),
    import('three/addons/postprocessing/OutputPass.js').catch(() => null),
  ]);

  const draco = new DRACOLoader();
  draco.setDecoderPath(DRACO_PATH);
  const loader = new GLTFLoader();
  loader.setDRACOLoader(draco);
  if (meshoptMod && meshoptMod.MeshoptDecoder) loader.setMeshoptDecoder(meshoptMod.MeshoptDecoder);

  if (roomMod && roomMod.RoomEnvironment) {
    try {
      const pmrem = new THREE.PMREMGenerator(renderer);
      const room = new roomMod.RoomEnvironment();
      scene.environment = pmrem.fromScene(room, 0.04).texture;
      if ('environmentIntensity' in scene) scene.environmentIntensity = 0.52;
      if (typeof room.dispose === 'function') room.dispose();
      pmrem.dispose();
    } catch (_e) { /* базовый свет */ }
  }

  let composer = null;
  if (composerMod && renderPassMod && bloomPassMod && outputPassMod) {
    try {
      composer = new composerMod.EffectComposer(renderer);
      composer.setPixelRatio(dpr);
      composer.setSize(window.innerWidth, window.innerHeight);
      composer.addPass(new renderPassMod.RenderPass(scene, camera));
      composer.addPass(new bloomPassMod.UnrealBloomPass(new THREE.Vector2(window.innerWidth, window.innerHeight), 0.3, 0.5, 1.05));
      composer.addPass(new outputPassMod.OutputPass());
    } catch { composer = null; }
  }

  const sky = createSkyDome(accentHex);
  scene.add(sky.mesh);
  const dust = createStarDust(1100);
  scene.add(dust);

  scene.add(new THREE.HemisphereLight(0xb8ceff, 0x090e1a, 0.5));
  const key = new THREE.DirectionalLight(0xfff1d8, 2.0);
  key.position.set(0, 14, 12);
  scene.add(key);

  const lightA = new THREE.PointLight(0xf5a623, 28, 22, 1.35);
  lightA.position.set(-7.2, 4.4, 2.4);
  scene.add(lightA);
  const lightB = new THREE.PointLight(0x5eb2ff, 28, 22, 1.35);
  lightB.position.set(7.2, 4.4, 2.4);
  scene.add(lightB);

  const centerSpot = new THREE.SpotLight(0xffe9c2, 34, 22, 0.44, 0.86, 1.2);
  centerSpot.position.set(0, 9.6, 3.8);
  centerSpot.target.position.set(0, 1.4, 0.6);
  scene.add(centerSpot);
  scene.add(centerSpot.target);

  // Гладкий обсидиановый базовый пол арены + светящийся контур.
  const floor = new THREE.Mesh(
    new THREE.CylinderGeometry(11.6, 12.4, 0.3, 64),
    new THREE.MeshStandardMaterial({ color: 0x090d18, roughness: 0.34, metalness: 0.78 }),
  );
  floor.position.set(0, -0.16, 0.2);
  scene.add(floor);

  const outerRing = new THREE.Mesh(
    new THREE.TorusGeometry(11.65, 0.025, 10, 128),
    new THREE.MeshBasicMaterial({ color: new THREE.Color(accentHex), transparent: true, opacity: 0.36 }),
  );
  outerRing.rotation.x = Math.PI / 2;
  outerRing.position.set(0, 0.01, 0.2);
  scene.add(outerRing);

  const divider = new THREE.Mesh(
    new THREE.BoxGeometry(0.04, 0.02, 8.6),
    new THREE.MeshBasicMaterial({ color: new THREE.Color(accentHex), transparent: true, opacity: 0.22 }),
  );
  divider.position.set(0, 0.01, 0.4);
  scene.add(divider);

  // Центральный подиум предпросмотра.
  const centerPed = createPedestal(accentHex, 1.24);
  centerPed.baseY = 0.04;
  centerPed.group.position.set(0, 0.04, 0.85);
  scene.add(centerPed.group);

  let arenaRoot = null;
  const floorRay = new THREE.Raycaster();
  const downVec = new THREE.Vector3(0, -1, 0);
  const rayOrigin = new THREE.Vector3();
  const sampleOffsets = [[0, 0], [0.55, 0], [-0.55, 0], [0, 0.55], [0, -0.55]];

  function seatPedestal(ped) {
    if (!arenaRoot) return;
    let bestY = null;
    for (const [ox, oz] of sampleOffsets) {
      rayOrigin.set(ped.group.position.x + ox, 2.6, ped.group.position.z + oz);
      floorRay.set(rayOrigin, downVec);
      floorRay.far = 4.2;
      const hits = floorRay.intersectObject(arenaRoot, true);
      if (hits.length) {
        const y = hits[0].point.y;
        if (y >= -0.85 && y <= 1.85 && (bestY === null || y > bestY)) bestY = y;
      }
    }
    if (bestY !== null) {
      ped.group.position.y = bestY + 0.02 + ped.baseY * 0.35;
    }
  }

  function seatAllPedestals() {
    seatPedestal(centerPed);
    padsA.forEach(seatPedestal);
    padsB.forEach(seatPedestal);
  }

  // Подгружаем 3D-арену мира (если файл public/models/arena-<game>.glb готов).
  if (cfg.arenaUrl) {
    loader.loadAsync(cfg.arenaUrl).then((gltf) => {
      arenaRoot = normalizeArena(gltf.scene, 22.4);
      scene.add(arenaRoot);
      arenaRoot.updateMatrixWorld(true);
      floor.visible = false;
      outerRing.visible = false;
      divider.visible = false;
      seatAllPedestals();
    }).catch((err) => console.warn('Arena GLB failed:', err));
  }

  // Ленивый кэш исходных сцен GLB-героев.
  const modelCache = new Map();
  async function loadHeroTemplate(slug) {
    const keySlug = String(slug || '').toLowerCase();
    const url = heroModels[keySlug];
    if (!url) return null;
    if (!modelCache.has(keySlug)) {
      modelCache.set(keySlug, loader.loadAsync(url).then((g) => g.scene).catch(() => null));
    }
    return modelCache.get(keySlug);
  }

  function populatePedestal(ped, option, accent, height) {
    while (ped.slot.children.length) ped.slot.remove(ped.slot.children[0]);
    if (!option) {
      ped.heroId = null;
      return;
    }
    ped.heroId = option.id;
    ped.anim = 0;
    ped.flash = 1;
    const mono = createHologramMonolith(option, accent, height * 0.88);
    ped.slot.add(mono);
    const reqId = option.id;
    loadHeroTemplate(option.id).then((tpl) => {
      if (!tpl || ped.heroId !== reqId) return;
      while (ped.slot.children.length) ped.slot.remove(ped.slot.children[0]);
      ped.slot.add(normalizeCharacter(tpl, height));
      ped.anim = 0.22;
      ped.flash = 0.9;
    });
  }

  let padsA = [];
  let padsB = [];
  function ensurePads(count) {
    const n = clamp(count || 6, 1, 6);
    if (padsA.length === n) return;
    padsA.concat(padsB).forEach((p) => scene.remove(p.group));
    padsA = layoutPedestals(n, 'a').map((pt) => {
      const p = createPedestal('#f5a623', 0.88);
      p.baseY = pt.y;
      p.group.position.set(pt.x, pt.y, pt.z);
      p.group.rotation.y = pt.yaw;
      scene.add(p.group);
      return p;
    });
    padsB = layoutPedestals(n, 'b').map((pt) => {
      const p = createPedestal('#5eb2ff', 0.88);
      p.baseY = pt.y;
      p.group.position.set(pt.x, pt.y, pt.z);
      p.group.rotation.y = pt.yaw;
      scene.add(p.group);
      return p;
    });
    seatAllPedestals();
  }
  ensurePads(cfg.teamSize || 6);

  const live = {
    activeSide: null,
    activeKind: 'pick',
    done: false,
    banCount: 0,
    previewKey: '',
    banFlash: 0,
    dragYaw: 0,
    dragPitch: 0,
    tYaw: 0,
    tPitch: 0,
    ptrX: 0,
    ptrY: 0,
    dragging: false,
    lx: 0,
    ly: 0,
  };

  function applyDraftSync(detail) {
    if (!detail) return;
    const picksA = detail.picksA || [];
    const picksB = detail.picksB || [];
    const count = Math.max(detail.teamSize || cfg.teamSize || 6, picksA.length, picksB.length, 1);
    ensurePads(count);

    for (let i = 0; i < padsA.length; i++) {
      const opt = picksA[i] || null;
      if ((opt ? opt.id : null) !== padsA[i].heroId) {
        populatePedestal(padsA[i], opt, '#f5a623', 2.72);
        if (opt) {
          sky.mat.uniforms.uFlashCol.value.set('#f5a623');
          live.banFlash = 0.65;
        }
      }
    }
    for (let i = 0; i < padsB.length; i++) {
      const opt = picksB[i] || null;
      if ((opt ? opt.id : null) !== padsB[i].heroId) {
        populatePedestal(padsB[i], opt, '#5eb2ff', 2.72);
        if (opt) {
          sky.mat.uniforms.uFlashCol.value.set('#5eb2ff');
          live.banFlash = 0.65;
        }
      }
    }

    const bans = Number(detail.banCount || 0);
    if (bans > live.banCount) {
      sky.mat.uniforms.uFlashCol.value.set('#ff4545');
      live.banFlash = 1.0;
    }
    live.banCount = bans;
    live.activeSide = detail.activeSide || null;
    live.activeKind = detail.activeKind || 'pick';
    live.done = Boolean(detail.done);

    const colHex = live.activeKind === 'ban'
      ? '#ff5252'
      : live.activeSide === 'a'
        ? '#f5a623'
        : live.activeSide === 'b'
          ? '#5eb2ff'
          : accentHex;
    centerPed.baseColor.set(colHex);
    centerPed.beam.mat.uniforms.uColor.value.set(colHex);

    const prev = detail.previewOption || null;
    const pKey = (prev ? prev.id : '') + '|' + colHex;
    if (pKey !== live.previewKey) {
      live.previewKey = pKey;
      populatePedestal(centerPed, prev, colHex, 3.35);
    }
  }

  window.addEventListener('draft-3d-sync', (e) => applyDraftSync(e.detail));
  if (window.__lastDraft3dSync) applyDraftSync(window.__lastDraft3dSync);

  window.addEventListener('pointerdown', (e) => {
    if (e.button !== 0 || (e.target && e.target.closest && e.target.closest('button, a, input, .draft-dock, .draft-bar, .timeline, .stage-bar, .action-banner, .team, .summary-box'))) return;
    live.dragging = true;
    live.lx = e.clientX;
    live.ly = e.clientY;
  });
  window.addEventListener('pointermove', (e) => {
    live.ptrX = (e.clientX / Math.max(1, window.innerWidth)) * 2 - 1;
    live.ptrY = -(e.clientY / Math.max(1, window.innerHeight)) * 2 + 1;
    if (!live.dragging) return;
    live.tYaw = clamp(live.tYaw + (e.clientX - live.lx) * 0.0042, -0.68, 0.68);
    live.tPitch = clamp(live.tPitch + (e.clientY - live.ly) * 0.0028, -0.18, 0.36);
    live.lx = e.clientX;
    live.ly = e.clientY;
  }, { passive: true });
  window.addEventListener('pointerup', () => { live.dragging = false; });
  window.addEventListener('resize', () => {
    const w = window.innerWidth, h = Math.max(1, window.innerHeight);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    const pr = Math.min(window.devicePixelRatio || 1, 2);
    renderer.setPixelRatio(pr);
    renderer.setSize(w, h, false);
    if (composer) { composer.setPixelRatio(pr); composer.setSize(w, h); }
  });

  const curPos = camera.position.clone();
  const curLook = new THREE.Vector3(0, 1.5, 0.2);
  let last = performance.now();
  let t = 0;

  function tick(now) {
    requestAnimationFrame(tick);
    const dt = Math.min((now - last) / 1000, 0.05);
    last = now;
    t += dt;

    live.dragYaw = damp(live.dragYaw, live.tYaw, 5.5, dt);
    live.dragPitch = damp(live.dragPitch, live.tPitch, 5.5, dt);
    live.banFlash = damp(live.banFlash, 0, 2.8, dt);
    sky.mat.uniforms.uFlash.value = live.banFlash;
    dust.rotation.y = t * 0.025;

    const sideShift = live.done ? 0 : (live.activeSide === 'a' ? -0.68 : live.activeSide === 'b' ? 0.68 : 0);
    const sweep = live.done ? Math.sin(t * 0.26) * 0.3 : 0;
    const dist = live.done ? 18.8 : 17.6;
    const az = live.dragYaw + sweep + live.ptrX * 0.06;
    const tx = sideShift + Math.sin(az) * dist;
    const ty = (live.done ? 5.95 : 5.15) + live.dragPitch * 4.5 + live.ptrY * 0.35;
    const tz = Math.cos(az) * dist;

    curPos.x = damp(curPos.x, tx, 3.2, dt);
    curPos.y = damp(curPos.y, ty, 3.2, dt);
    curPos.z = damp(curPos.z, tz, 3.2, dt);
    curLook.x = damp(curLook.x, sideShift * 0.45, 3.6, dt);
    curLook.y = damp(curLook.y, 0.72, 3.6, dt);
    camera.position.copy(curPos);
    camera.lookAt(curLook);

    const nextA = padsA.findIndex((p) => !p.heroId);
    const nextB = padsB.findIndex((p) => !p.heroId);
    const updatePad = (p, isNext, phase) => {
      p.anim = clamp(p.anim + dt * 2.1, 0, 1);
      p.flash = damp(p.flash, 0, 2.4, dt);
      const ease = 1 - Math.pow(1 - p.anim, 3);
      p.slot.scale.setScalar(0.7 + 0.3 * ease);
      p.slot.position.y = 0.25 - (1 - ease) * 0.85 + (p.heroId ? Math.sin(t * 1.4 + phase) * 0.04 : 0);
      const pulse = isNext ? 1.55 + Math.sin(t * 4.2) * 0.55 : (p.heroId ? 1.35 : 0.42);
      p.ringMat.color.copy(p.baseColor).multiplyScalar(pulse + p.flash * 1.6);
      p.beam.mat.uniforms.uOpacity.value = isNext ? 0.24 : (p.heroId ? 0.09 + p.flash * 0.32 : 0.02);
    };
    padsA.forEach((p, i) => updatePad(p, !live.done && live.activeKind === 'pick' && live.activeSide === 'a' && i === nextA, i));
    padsB.forEach((p, i) => updatePad(p, !live.done && live.activeKind === 'pick' && live.activeSide === 'b' && i === nextB, i + 6));

    updatePad(centerPed, Boolean(centerPed.heroId), 12);
    centerPed.beam.mat.uniforms.uOpacity.value = centerPed.heroId ? 0.34 : 0.14;
    centerPed.slot.rotation.y = t * 0.55;

    lightA.intensity = damp(lightA.intensity, live.activeSide === 'a' ? 42 : 22, 4, dt);
    lightB.intensity = damp(lightB.intensity, live.activeSide === 'b' ? 42 : 22, 4, dt);

    if (composer) composer.render();
    else renderer.render(scene, camera);
  }
  requestAnimationFrame(tick);
}

void boot();
`.replace('__DRACO_PATH__', dracoPath);
}
