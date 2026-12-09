/**
 * Лёгкий 3D-космический фон для вторичных страниц (`/hall`, `/season`, `/leaderboard/*`,
 * `/rules`, `/t/:id`, `/deadlock/player`) и интерактивная 3D-витрина кубка чемпионата
 * (`public/models/trophy-cup.glb`) с вращением на 360°.
 */

export function buildAmbientAndTrophyModule(hasLocalThree: boolean): string {
  const dracoPath = hasLocalThree
    ? '/vendor/three/examples/jsm/libs/draco/gltf/'
    : 'https://cdn.jsdelivr.net/npm/three@0.172.0/examples/jsm/libs/draco/gltf/';

  return String.raw`
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { DRACOLoader } from 'three/addons/loaders/DRACOLoader.js';

const DRACO_PATH = '__DRACO_PATH__';

function canUseWebGL() {
  try {
    const c = document.createElement('canvas');
    return Boolean(c.getContext('webgl2') || c.getContext('webgl'));
  } catch {
    return false;
  }
}

function mountAmbient(canvas) {
  if (!canvas || !canUseWebGL()) return;
  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'low-power' });
  } catch { return; }
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
  renderer.setSize(window.innerWidth, window.innerHeight, false);

  const accentStr = getComputedStyle(document.documentElement).getPropertyValue('--accent').trim() || '#f0c46c';
  const accent = new THREE.Color(accentStr);
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(45, window.innerWidth / Math.max(1, window.innerHeight), 0.1, 160);
  camera.position.set(0, 0, 18);

  const count = 950;
  const pos = new Float32Array(count * 3);
  for (let i = 0; i < count; i++) {
    pos[i * 3] = (Math.random() - 0.5) * 62;
    pos[i * 3 + 1] = (Math.random() - 0.5) * 44;
    pos[i * 3 + 2] = -36 + Math.random() * 46;
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const stars = new THREE.Points(geo, new THREE.PointsMaterial({
    color: 0xeaf0ff,
    size: 0.095,
    transparent: true,
    opacity: 0.55,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  }));
  scene.add(stars);

  const rings = new THREE.Group();
  rings.position.set(5.4, 1.2, -10);
  const r1 = new THREE.Mesh(
    new THREE.TorusGeometry(8.2, 0.018, 8, 120),
    new THREE.MeshBasicMaterial({ color: accent, transparent: true, opacity: 0.2 }),
  );
  r1.rotation.set(1.18, 0.14, -0.32);
  rings.add(r1);
  const r2 = new THREE.Mesh(
    new THREE.TorusGeometry(10.6, 0.012, 8, 140),
    new THREE.MeshBasicMaterial({ color: 0x8fb8ff, transparent: true, opacity: 0.12 }),
  );
  r2.rotation.set(0.95, -0.22, 0.42);
  rings.add(r2);
  scene.add(rings);

  let px = 0, py = 0;
  window.addEventListener('pointermove', (e) => {
    px = (e.clientX / Math.max(1, window.innerWidth)) * 2 - 1;
    py = -(e.clientY / Math.max(1, window.innerHeight)) * 2 + 1;
  }, { passive: true });
  window.addEventListener('resize', () => {
    camera.aspect = window.innerWidth / Math.max(1, window.innerHeight);
    camera.updateProjectionMatrix();
    renderer.setSize(window.innerWidth, window.innerHeight, false);
  });

  const reduced = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  let last = performance.now(), t = 0;
  function tick(now) {
    requestAnimationFrame(tick);
    const dt = Math.min((now - last) / 1000, 0.05);
    last = now;
    if (!reduced) t += dt;
    const sc = (window.scrollY || 0) * 0.002;
    stars.rotation.y = t * 0.014 + px * 0.05;
    stars.rotation.x = py * 0.03 + sc * 0.18;
    r1.rotation.z = t * 0.06;
    r2.rotation.z = -t * 0.04;
    rings.position.y = 1.2 - sc * 1.4;
    renderer.render(scene, camera);
  }
  requestAnimationFrame(tick);
}

async function mountTrophy(canvas) {
  if (!canvas || !canUseWebGL()) return;
  const url = canvas.getAttribute('data-trophy');
  if (!url) return;
  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
  } catch { return; }
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.08;

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(34, 1, 0.1, 80);
  camera.position.set(0, 0.9, 6.2);
  camera.lookAt(0, 0.15, 0);

  const [meshoptMod, roomMod] = await Promise.all([
    import('three/addons/libs/meshopt_decoder.module.js').catch(() => null),
    import('three/addons/environments/RoomEnvironment.js').catch(() => null),
  ]);
  if (roomMod && roomMod.RoomEnvironment) {
    try {
      const pmrem = new THREE.PMREMGenerator(renderer);
      const room = new roomMod.RoomEnvironment();
      scene.environment = pmrem.fromScene(room, 0.04).texture;
      if ('environmentIntensity' in scene) scene.environmentIntensity = 0.72;
      if (typeof room.dispose === 'function') room.dispose();
      pmrem.dispose();
    } catch (_e) { /* ок */ }
  }

  scene.add(new THREE.HemisphereLight(0xfff5dc, 0x101624, 0.65));
  const key = new THREE.DirectionalLight(0xffe8bd, 2.4);
  key.position.set(-4, 6, 6);
  scene.add(key);
  const rim = new THREE.DirectionalLight(0xf0c46c, 2.5);
  rim.position.set(4, 3, -5);
  scene.add(rim);

  const dais = new THREE.Mesh(
    new THREE.CylinderGeometry(1.18, 1.38, 0.22, 32),
    new THREE.MeshStandardMaterial({ color: 0x111622, roughness: 0.28, metalness: 0.85 }),
  );
  dais.position.y = -1.42;
  scene.add(dais);
  const ring = new THREE.Mesh(
    new THREE.TorusGeometry(1.22, 0.02, 10, 64),
    new THREE.MeshBasicMaterial({ color: 0xf4c96b }),
  );
  ring.rotation.x = Math.PI / 2;
  ring.position.y = -1.3;
  scene.add(ring);

  const haloA = new THREE.Mesh(
    new THREE.TorusGeometry(1.78, 0.012, 10, 96),
    new THREE.MeshBasicMaterial({ color: 0xf0c46c, transparent: true, opacity: 0.42 }),
  );
  haloA.rotation.set(1.15, 0.15, -0.3);
  scene.add(haloA);

  const pivot = new THREE.Group();
  scene.add(pivot);

  const draco = new DRACOLoader();
  draco.setDecoderPath(DRACO_PATH);
  const loader = new GLTFLoader();
  loader.setDRACOLoader(draco);
  if (meshoptMod && meshoptMod.MeshoptDecoder) loader.setMeshoptDecoder(meshoptMod.MeshoptDecoder);

  try {
    const gltf = await loader.loadAsync(url);
    const root = gltf.scene;
    root.rotation.y = -Math.PI / 2;
    root.updateMatrixWorld(true);
    const box = new THREE.Box3().setFromObject(root);
    const size = new THREE.Vector3();
    const center = new THREE.Vector3();
    box.getSize(size);
    box.getCenter(center);
    const s = 2.72 / Math.max(size.y, 0.001);
    root.scale.setScalar(s);
    root.position.set(-center.x * s, -box.min.y * s - 1.31, -center.z * s);
    pivot.add(root);
    canvas.parentElement && canvas.parentElement.classList.add('ready');
  } catch { return; }

  let yaw = 0, tYaw = 0, dragging = false, lx = 0;
  canvas.addEventListener('pointerdown', (e) => { dragging = true; lx = e.clientX; });
  window.addEventListener('pointermove', (e) => {
    if (!dragging) return;
    tYaw += (e.clientX - lx) * 0.012;
    lx = e.clientX;
  }, { passive: true });
  window.addEventListener('pointerup', () => { dragging = false; });

  let lw = 0, lh = 0, last = performance.now();
  function tick(now) {
    requestAnimationFrame(tick);
    const dt = Math.min((now - last) / 1000, 0.05);
    last = now;
    const rect = canvas.getBoundingClientRect();
    const w = Math.max(1, Math.round(rect.width)), h = Math.max(1, Math.round(rect.height));
    if (w !== lw || h !== lh) {
      lw = w; lh = h;
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
      renderer.setSize(w, h, false);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
    }
    if (!dragging) tYaw += dt * 0.45;
    yaw += (tYaw - yaw) * (1 - Math.exp(-6 * dt));
    pivot.rotation.y = yaw;
    haloA.rotation.z = now * 0.00032;
    renderer.render(scene, camera);
  }
  requestAnimationFrame(tick);
}

mountAmbient(document.getElementById('ambientGL'));
void mountTrophy(document.getElementById('trophyGL'));
`.replace('__DRACO_PATH__', dracoPath);
}
