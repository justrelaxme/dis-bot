/**
 * Единый полноэкранный Three.js 3D-движок звёздной системы и шоурума «Зал легенд».
 *
 * Архитектура:
 * - Один `WebGLRenderer` на весь вьюпорт (`100vw × 100vh`), ACESFilmic tone mapping,
 *   селективный `UnrealBloomPass` (с авто-откатом на прямой рендер) и `RoomEnvironment` PMREM.
 * - Процедурный GLSL-купол неба с наклонным Млечным Путём, 3-слойным звёздным полем (4 400 звёзд),
 *   3D-варп-шлейфами во время перелётов и плавным морфом в тёплую глиняную студию (`studio` mood).
 * - В центре (`0, 0, 0`) — `founder.glb` на многоярусном парящем обсидиановом обелиске с золотым
 *   швом, шейдерной солнечной короной, тремя реальными 3D-кольцами астролябии и восходящими искрами.
 * - На асимметричной наклонной эклиптике — 4 реальные планеты `.glb` с атмосферным Fresnel-ореолом,
 *   орбитальными дорожками, пылевыми поясами и кросс-освещением от центральной звезды.
 * - На уровне `y = -32` внутри той же сцены — театральная галерея «Зал легенд» с обсидиановым
 *   подиумом, конусным объёмным лучом прожектора, плавающими пылинками и 360°-осмотром статуй.
 */

export function buildCosmosEngineModule(hasLocalThree: boolean): string {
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
    const gl = c.getContext('webgl2', { antialias: true, powerPreference: 'high-performance' })
      || c.getContext('webgl', { antialias: true, powerPreference: 'high-performance' });
    return Boolean(gl);
  } catch {
    return false;
  }
}

function clamp(v, lo, hi) {
  return v < lo ? lo : v > hi ? hi : v;
}

function lerp(a, b, t) {
  return a + (b - a) * t;
}

function damp(a, b, lambda, dt) {
  return lerp(a, b, 1 - Math.exp(-lambda * dt));
}

function createRadialShadowTexture(innerAlpha) {
  const size = 256;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d');
  const g = ctx.createRadialGradient(size / 2, size / 2, size * 0.04, size / 2, size / 2, size * 0.5);
  g.addColorStop(0, 'rgba(0, 0, 0, ' + innerAlpha + ')');
  g.addColorStop(0.42, 'rgba(0, 0, 0, ' + (innerAlpha * 0.62) + ')');
  g.addColorStop(0.74, 'rgba(0, 0, 0, ' + (innerAlpha * 0.16) + ')');
  g.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, size, size);
  const tex = new THREE.CanvasTexture(c);
  tex.needsUpdate = true;
  return tex;
}

function createSoftGlowTexture() {
  const size = 256;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d');
  const g = ctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
  g.addColorStop(0, 'rgba(255, 255, 255, 0.58)');
  g.addColorStop(0.28, 'rgba(255, 255, 255, 0.24)');
  g.addColorStop(0.62, 'rgba(255, 255, 255, 0.05)');
  g.addColorStop(1, 'rgba(255, 255, 255, 0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, size, size);
  const tex = new THREE.CanvasTexture(c);
  tex.needsUpdate = true;
  return tex;
}

function normalizeModel(root, targetHeight, anchorBottom, yawOffset) {
  if (yawOffset) root.rotation.y = yawOffset;
  root.updateMatrixWorld(true);
  const box = new THREE.Box3().setFromObject(root);
  const size = new THREE.Vector3();
  const center = new THREE.Vector3();
  box.getSize(size);
  box.getCenter(center);
  const span = anchorBottom ? Math.max(size.y, 0.001) : Math.max(size.x, size.y, size.z, 0.001);
  const scale = targetHeight / span;
  root.scale.setScalar(scale);
  root.position.x = -center.x * scale;
  root.position.z = -center.z * scale;
  root.position.y = anchorBottom ? -box.min.y * scale : -center.y * scale;
  root.traverse((obj) => {
    if (!obj.isMesh || !obj.material) return;
    obj.frustumCulled = false;
    const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
    for (const m of mats) {
      if ('envMapIntensity' in m) m.envMapIntensity = 0.72;
      if (m.map) m.map.colorSpace = THREE.SRGBColorSpace;
      m.needsUpdate = true;
    }
  });
  return root;
}

function createSkyDome() {
  const mat = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    uniforms: {
      uTime: { value: 0 },
      uStudio: { value: 0 },
      uNebA: { value: new THREE.Color('#c88b2e') },
      uNebB: { value: new THREE.Color('#183666') },
      uStudioTop: { value: new THREE.Color('#e3ddd3') },
      uStudioBot: { value: new THREE.Color('#b9b0a1') },
    },
    vertexShader: [
      'varying vec3 vDir;',
      'void main() {',
      '  vDir = normalize(position);',
      '  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);',
      '}',
    ].join('\n'),
    fragmentShader: [
      'uniform float uTime;',
      'uniform float uStudio;',
      'uniform vec3 uNebA;',
      'uniform vec3 uNebB;',
      'uniform vec3 uStudioTop;',
      'uniform vec3 uStudioBot;',
      'varying vec3 vDir;',
      'float hash(vec3 p) {',
      '  p = fract(p * 0.3183099 + vec3(0.1, 0.2, 0.3));',
      '  p *= 17.0;',
      '  return fract(p.x * p.y * p.z * (p.x + p.y + p.z));',
      '}',
      'float noise(vec3 x) {',
      '  vec3 i = floor(x);',
      '  vec3 f = fract(x);',
      '  f = f * f * (3.0 - 2.0 * f);',
      '  return mix(',
      '    mix(mix(hash(i + vec3(0,0,0)), hash(i + vec3(1,0,0)), f.x),',
      '        mix(hash(i + vec3(0,1,0)), hash(i + vec3(1,1,0)), f.x), f.y),',
      '    mix(mix(hash(i + vec3(0,0,1)), hash(i + vec3(1,0,1)), f.x),',
      '        mix(hash(i + vec3(0,1,1)), hash(i + vec3(1,1,1)), f.x), f.y),',
      '    f.z',
      '  );',
      '}',
      'float fbm(vec3 p) {',
      '  float v = 0.0;',
      '  float a = 0.52;',
      '  for (int i = 0; i < 4; i++) {',
      '    v += a * noise(p);',
      '    p = p * 2.07 + vec3(1.7, -1.2, 0.9);',
      '    a *= 0.48;',
      '  }',
      '  return v;',
      '}',
      'void main() {',
      '  vec3 d = normalize(vDir);',
      '  float elev = clamp(d.y * 0.5 + 0.5, 0.0, 1.0);',
      '  vec3 voidBase = mix(vec3(0.004, 0.006, 0.015), vec3(0.009, 0.015, 0.034), smoothstep(0.0, 0.76, elev));',
      '  vec3 galDir = normalize(vec3(d.x * 0.92 - d.y * 0.39, d.x * 0.39 + d.y * 0.92, d.z));',
      '  float band = exp(-abs(galDir.y) * 6.4);',
      '  float n1 = fbm(galDir * 3.1 + vec3(uTime * 0.007, 0.0, -uTime * 0.005));',
      '  float n2 = fbm(d * 2.2 - vec3(2.4, uTime * 0.006, 1.1));',
      '  float dustRift = smoothstep(0.36, 0.70, fbm(galDir * 6.8 + vec3(4.1, 0.3, -2.2)));',
      '  vec3 milky = mix(vec3(0.05, 0.09, 0.19), vec3(0.18, 0.15, 0.14), n1) * band * n1 * (1.0 - dustRift * 0.64) * 0.42;',
      '  float cloudA = smoothstep(0.42, 0.88, n1 * 0.65 + n2 * 0.55) * exp(-length(d - vec3(-0.18, 0.08, -0.96)) * 1.45);',
      '  float cloudB = smoothstep(0.38, 0.86, n2) * (0.24 + 0.76 * band);',
      '  vec3 spaceCol = voidBase + milky + uNebA * (cloudA * 0.19) + uNebB * (cloudB * 0.22);',
      '  float centerLift = exp(-length(d.xy) * 3.1) * smoothstep(-0.1, 0.9, -d.z);',
      '  spaceCol += uNebA * centerLift * 0.075;',
      '  vec3 studioCol = mix(uStudioBot, uStudioTop, smoothstep(0.18, 0.88, elev));',
      '  float studioGlow = exp(-length(d.xy - vec2(0.08, 0.16)) * 1.9);',
      '  studioCol = mix(studioCol, vec3(0.95, 0.93, 0.89), studioGlow * 0.34);',
      '  gl_FragColor = vec4(mix(spaceCol, studioCol, uStudio), 1.0);',
      '}',
    ].join('\n'),
  });
  return { mesh: new THREE.Mesh(new THREE.SphereGeometry(190, 48, 32), mat), mat };
}

function createStarfield(count) {
  const pos = new Float32Array(count * 3);
  const size = new Float32Array(count);
  const phase = new Float32Array(count);
  const temp = new Float32Array(count);
  let seed = 4219;
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };
  const tilt = new THREE.Euler(0.36, 0.12, -0.41);
  const v = new THREE.Vector3();
  for (let i = 0; i < count; i++) {
    const inBand = rand() < 0.52;
    const theta = rand() * Math.PI * 2;
    const phi = inBand
      ? Math.acos(clamp((rand() + rand() + rand() - 1.5) * 0.26, -1, 1))
      : Math.acos(2 * rand() - 1);
    const r = 28 + Math.pow(rand(), 0.65) * 128;
    v.set(
      r * Math.sin(phi) * Math.cos(theta),
      r * Math.cos(phi),
      r * Math.sin(phi) * Math.sin(theta),
    );
    if (inBand) v.applyEuler(tilt);
    pos[i * 3] = v.x;
    pos[i * 3 + 1] = v.y;
    pos[i * 3 + 2] = v.z;
    const bright = rand() > 0.955;
    size[i] = bright ? (2.6 + rand() * 3.1) : (0.65 + Math.pow(rand(), 2.2) * 2.0);
    phase[i] = rand() * Math.PI * 2;
    temp[i] = rand();
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  geo.setAttribute('aSize', new THREE.BufferAttribute(size, 1));
  geo.setAttribute('aPhase', new THREE.BufferAttribute(phase, 1));
  geo.setAttribute('aTemp', new THREE.BufferAttribute(temp, 1));

  const mat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    uniforms: {
      uTime: { value: 0 },
      uPixelRatio: { value: Math.min(window.devicePixelRatio || 1, 2) },
      uOpacity: { value: 1 },
    },
    vertexShader: [
      'attribute float aSize;',
      'attribute float aPhase;',
      'attribute float aTemp;',
      'uniform float uTime;',
      'uniform float uPixelRatio;',
      'varying float vTwinkle;',
      'varying float vTemp;',
      'void main() {',
      '  vec4 mv = modelViewMatrix * vec4(position, 1.0);',
      '  float tw = 0.68 + 0.32 * sin(uTime * (0.9 + aTemp * 1.8) + aPhase);',
      '  vTwinkle = tw;',
      '  vTemp = aTemp;',
      '  gl_PointSize = clamp(aSize * uPixelRatio * (115.0 / max(-mv.z, 12.0)), 1.1, 10.0);',
      '  gl_Position = projectionMatrix * mv;',
      '}',
    ].join('\n'),
    fragmentShader: [
      'uniform float uOpacity;',
      'varying float vTwinkle;',
      'varying float vTemp;',
      'void main() {',
      '  float d = length(gl_PointCoord - 0.5);',
      '  if (d > 0.5) discard;',
      '  float core = smoothstep(0.24, 0.0, d);',
      '  float halo = pow(max(0.0, 1.0 - d * 2.0), 2.8) * 0.72;',
      '  vec3 cool = vec3(0.66, 0.82, 1.0);',
      '  vec3 mid = vec3(0.97, 0.98, 1.0);',
      '  vec3 warm = vec3(1.0, 0.84, 0.58);',
      '  vec3 col = vTemp < 0.5 ? mix(cool, mid, vTemp * 2.0) : mix(mid, warm, (vTemp - 0.5) * 2.0);',
      '  float alpha = (core + halo) * vTwinkle * uOpacity;',
      '  gl_FragColor = vec4(col * (1.0 + core * 0.85), alpha);',
      '}',
    ].join('\n'),
  });
  return { points: new THREE.Points(geo, mat), mat };
}

function createWarpLines(count) {
  const pos = new Float32Array(count * 6);
  for (let i = 0; i < count; i++) {
    const a = Math.random() * Math.PI * 2;
    const r = 1.6 + Math.pow(Math.random(), 0.7) * 11.5;
    const z = -4 - Math.random() * 44;
    const len = 1.1 + Math.random() * 2.8;
    const x = Math.cos(a) * r;
    const y = Math.sin(a) * r;
    pos[i * 6] = x;
    pos[i * 6 + 1] = y;
    pos[i * 6 + 2] = z;
    pos[i * 6 + 3] = x;
    pos[i * 6 + 4] = y;
    pos[i * 6 + 5] = z - len;
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const mat = new THREE.LineBasicMaterial({
    color: 0xffe6b8,
    transparent: true,
    opacity: 0,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
  return { lines: new THREE.LineSegments(geo, mat), mat };
}

function createSolarCorona() {
  const mat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    uniforms: {
      uTime: { value: 0 },
      uIntensity: { value: 1 },
    },
    vertexShader: [
      'varying vec2 vUv;',
      'void main() {',
      '  vUv = uv * 2.0 - 1.0;',
      '  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);',
      '}',
    ].join('\n'),
    fragmentShader: [
      'uniform float uTime;',
      'uniform float uIntensity;',
      'varying vec2 vUv;',
      'void main() {',
      '  float r = length(vUv);',
      '  if (r > 1.0) discard;',
      '  float ang = atan(vUv.y, vUv.x);',
      '  float rays = 0.74 + 0.16 * sin(ang * 7.0 + uTime * 0.28) + 0.10 * cos(ang * 13.0 - uTime * 0.42);',
      '  float fine = 0.88 + 0.12 * sin(ang * 23.0 + uTime * 0.65);',
      '  float inner = exp(-r * r * 6.2) * 0.24;',
      '  float eclipseRing = exp(-pow((r - 0.34) * 18.0, 2.0)) * 0.92;',
      '  float halo = pow(max(0.0, 1.0 - r), 3.4) * rays * fine * 0.46;',
      '  vec3 hot = vec3(1.18, 0.84, 0.34);',
      '  vec3 amber = vec3(0.82, 0.44, 0.11);',
      '  vec3 deep = vec3(0.32, 0.12, 0.03);',
      '  vec3 col = hot * eclipseRing + mix(deep, amber, clamp(1.0 - r * 1.2, 0.0, 1.0)) * (halo + inner);',
      '  float alpha = clamp((inner * 0.5 + eclipseRing * 0.72 + halo * 0.52) * uIntensity, 0.0, 0.82);',
      '  gl_FragColor = vec4(col * uIntensity, alpha);',
      '}',
    ].join('\n'),
  });
  return { mesh: new THREE.Mesh(new THREE.PlaneGeometry(8.6, 8.6), mat), mat };
}

function createPlanetGlowSprite(glowTex, hexColor, size) {
  const mat = new THREE.SpriteMaterial({
    map: glowTex,
    color: new THREE.Color(hexColor),
    transparent: true,
    opacity: 0.44,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
  const sprite = new THREE.Sprite(mat);
  sprite.scale.set(size, size, 1);
  return { sprite, mat };
}

function createRisingEmbers(count, radiusMin, radiusMax, heightSpan, colorHex) {
  const pos = new Float32Array(count * 3);
  const meta = new Float32Array(count * 3); // angle, radius, speed
  for (let i = 0; i < count; i++) {
    const a = Math.random() * Math.PI * 2;
    const r = radiusMin + Math.random() * (radiusMax - radiusMin);
    const y = (Math.random() - 0.5) * heightSpan;
    pos[i * 3] = Math.cos(a) * r;
    pos[i * 3 + 1] = y;
    pos[i * 3 + 2] = Math.sin(a) * r;
    meta[i * 3] = a;
    meta[i * 3 + 1] = r;
    meta[i * 3 + 2] = 0.22 + Math.random() * 0.58;
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  geo.setAttribute('aMeta', new THREE.BufferAttribute(meta, 3));
  const mat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    uniforms: {
      uTime: { value: 0 },
      uSpan: { value: heightSpan },
      uColor: { value: new THREE.Color(colorHex) },
      uOpacity: { value: 0.9 },
      uPixelRatio: { value: Math.min(window.devicePixelRatio || 1, 2) },
    },
    vertexShader: [
      'attribute vec3 aMeta;',
      'uniform float uTime;',
      'uniform float uSpan;',
      'uniform float uPixelRatio;',
      'varying float vFade;',
      'void main() {',
      '  float y = mod(position.y + uSpan * 0.5 + uTime * aMeta.z, uSpan) - uSpan * 0.5;',
      '  float t = (y + uSpan * 0.5) / uSpan;',
      '  float ang = aMeta.x + uTime * (0.16 + aMeta.z * 0.14);',
      '  float r = aMeta.y + sin(uTime * 0.7 + aMeta.x * 3.0) * 0.16;',
      '  vec4 mv = modelViewMatrix * vec4(cos(ang) * r, y, sin(ang) * r, 1.0);',
      '  vFade = sin(t * 3.14159265);',
      '  gl_PointSize = clamp((1.6 + aMeta.z * 2.6) * uPixelRatio * (34.0 / max(-mv.z, 4.0)), 1.2, 8.5);',
      '  gl_Position = projectionMatrix * mv;',
      '}',
    ].join('\n'),
    fragmentShader: [
      'uniform vec3 uColor;',
      'uniform float uOpacity;',
      'varying float vFade;',
      'void main() {',
      '  float d = length(gl_PointCoord - 0.5);',
      '  if (d > 0.5) discard;',
      '  float glow = pow(1.0 - d * 2.0, 2.4);',
      '  gl_FragColor = vec4(uColor * 1.9, glow * vFade * uOpacity);',
      '}',
    ].join('\n'),
  });
  return { points: new THREE.Points(geo, mat), mat };
}

function createOrbitDust(radius, count, colorHex) {
  const pos = new Float32Array(count * 3);
  for (let i = 0; i < count; i++) {
    const a = (i / count) * Math.PI * 2 + (Math.random() - 0.5) * 0.08;
    const r = radius + (Math.random() - 0.5) * 0.65;
    const y = (Math.random() - 0.5) * 0.18;
    pos[i * 3] = Math.cos(a) * r;
    pos[i * 3 + 1] = y;
    pos[i * 3 + 2] = Math.sin(a) * r;
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const mat = new THREE.PointsMaterial({
    color: new THREE.Color(colorHex),
    size: 0.055,
    transparent: true,
    opacity: 0.34,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    sizeAttenuation: true,
  });
  return { points: new THREE.Points(geo, mat), mat };
}

function createFounderMonument(shadowTex) {
  const group = new THREE.Group();
  const baseTopY = -1.78;

  const obsidian = new THREE.MeshStandardMaterial({
    color: 0x121621,
    roughness: 0.34,
    metalness: 0.72,
  });
  const gunmetal = new THREE.MeshStandardMaterial({
    color: 0x1d2332,
    roughness: 0.42,
    metalness: 0.82,
  });
  const brass = new THREE.MeshStandardMaterial({
    color: 0xd9ad5b,
    roughness: 0.28,
    metalness: 0.92,
  });
  const glowGold = new THREE.MeshBasicMaterial({
    color: new THREE.Color(2.3, 1.62, 0.58),
  });

  // Верхняя площадка монумента, на которой стоит скала статуи.
  const deck = new THREE.Mesh(new THREE.CylinderGeometry(1.48, 1.66, 0.28, 36), obsidian);
  deck.position.y = baseTopY - 0.12;
  group.add(deck);

  const brassLip = new THREE.Mesh(new THREE.TorusGeometry(1.5, 0.024, 12, 72), brass);
  brassLip.rotation.x = Math.PI / 2;
  brassLip.position.y = baseTopY + 0.01;
  group.add(brassLip);

  const seamGlow = new THREE.Mesh(new THREE.TorusGeometry(1.66, 0.022, 12, 72), glowGold);
  seamGlow.rotation.x = Math.PI / 2;
  seamGlow.position.y = baseTopY - 0.28;
  group.add(seamGlow);

  const tier2 = new THREE.Mesh(new THREE.CylinderGeometry(1.76, 1.32, 0.44, 24), gunmetal);
  tier2.position.y = baseTopY - 0.52;
  group.add(tier2);

  // 12 радиальных золотых ребер по периметру пьедестала.
  const finGeo = new THREE.BoxGeometry(0.055, 0.42, 0.22);
  const fins = new THREE.InstancedMesh(finGeo, brass, 12);
  const dummy = new THREE.Object3D();
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    dummy.position.set(Math.cos(a) * 1.56, baseTopY - 0.49, Math.sin(a) * 1.56);
    dummy.rotation.set(0.22, -a + Math.PI / 2, 0);
    dummy.updateMatrix();
    fins.setMatrixAt(i, dummy.matrix);
  }
  group.add(fins);

  // Конический кристаллический киль — якорит остров-цитадель в невесомости.
  const keel1 = new THREE.Mesh(new THREE.CylinderGeometry(1.18, 0.48, 1.25, 12), obsidian);
  keel1.position.y = baseTopY - 1.34;
  group.add(keel1);

  const keel2 = new THREE.Mesh(new THREE.ConeGeometry(0.46, 1.55, 10), obsidian);
  keel2.rotation.x = Math.PI;
  keel2.position.y = baseTopY - 2.72;
  group.add(keel2);

  const keelGlow = new THREE.Mesh(new THREE.TorusGeometry(0.84, 0.014, 10, 48), glowGold);
  keelGlow.rotation.x = Math.PI / 2;
  keelGlow.position.y = baseTopY - 1.38;
  group.add(keelGlow);

  // Мягкая контактная тень прямо под ступенями скульптуры.
  const contact = new THREE.Mesh(
    new THREE.PlaneGeometry(2.6, 2.6),
    new THREE.MeshBasicMaterial({ map: shadowTex, transparent: true, depthWrite: false, opacity: 0.72 }),
  );
  contact.rotation.x = -Math.PI / 2;
  contact.position.y = baseTopY + 0.025;
  group.add(contact);

  // 3 реальных объёмных кольца астролябии (пересекаются спереди и позади статуи).
  const ringPivot = new THREE.Group();
  ringPivot.position.y = 0.28;
  group.add(ringPivot);

  const r1 = new THREE.Group();
  r1.rotation.set(1.14, 0.1, -0.28);
  const r1Mesh = new THREE.Mesh(new THREE.TorusGeometry(2.82, 0.022, 16, 128), brass);
  r1.add(r1Mesh);
  const beaconMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(2.6, 1.95, 0.88) });
  for (let i = 0; i < 2; i++) {
    const a = i * Math.PI;
    const b = new THREE.Mesh(new THREE.SphereGeometry(0.068, 16, 16), beaconMat);
    b.position.set(Math.cos(a) * 2.82, Math.sin(a) * 2.82, 0);
    r1.add(b);
  }
  ringPivot.add(r1);

  const r2 = new THREE.Group();
  r2.rotation.set(0.96, -0.18, 0.46);
  const r2Mesh = new THREE.Mesh(
    new THREE.TorusGeometry(3.48, 0.013, 12, 144),
    new THREE.MeshBasicMaterial({ color: new THREE.Color(1.42, 1.08, 0.56), transparent: true, opacity: 0.58 }),
  );
  r2.add(r2Mesh);
  const tickGeo = new THREE.BoxGeometry(0.018, 0.11, 0.018);
  const ticks = new THREE.InstancedMesh(tickGeo, brass, 36);
  for (let i = 0; i < 36; i++) {
    const a = (i / 36) * Math.PI * 2;
    dummy.position.set(Math.cos(a) * 3.48, Math.sin(a) * 3.48, 0);
    dummy.rotation.set(0, 0, a + Math.PI / 2);
    dummy.scale.set(1, i % 3 === 0 ? 1.7 : 0.85, 1);
    dummy.updateMatrix();
    ticks.setMatrixAt(i, dummy.matrix);
  }
  r2.add(ticks);
  ringPivot.add(r2);

  const r3 = new THREE.Group();
  r3.rotation.set(1.34, 0.06, -0.16);
  const r3Mesh = new THREE.Mesh(
    new THREE.TorusGeometry(4.16, 0.009, 10, 160),
    new THREE.MeshBasicMaterial({ color: 0xf4cf84, transparent: true, opacity: 0.24 }),
  );
  r3.add(r3Mesh);
  ringPivot.add(r3);

  const corona = createSolarCorona();
  const embers = createRisingEmbers(240, 1.1, 3.1, 6.2, '#ffcb6b');
  embers.points.position.y = 0.25;
  group.add(embers.points);

  const modelSlot = new THREE.Group();
  modelSlot.position.y = baseTopY + 0.02;
  group.add(modelSlot);

  // Невидимый коллайдер для удобного клика и наведения мышкой.
  const hit = new THREE.Mesh(
    new THREE.CylinderGeometry(1.55, 1.55, 4.9, 16),
    new THREE.MeshBasicMaterial({ visible: false }),
  );
  hit.position.y = 0.35;
  hit.userData.bodyId = 'founder';
  group.add(hit);

  return { group, modelSlot, hit, r1, r2, r3, corona, embers };
}

function createSpotlightBeam() {
  const mat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
    uniforms: {
      uColor: { value: new THREE.Color('#ff6b3d') },
      uTime: { value: 0 },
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
      'uniform float uTime;',
      'uniform float uOpacity;',
      'varying vec2 vUv;',
      'varying vec3 vN;',
      'varying vec3 vV;',
      'void main() {',
      '  float edge = pow(abs(dot(normalize(vN), normalize(vV))), 1.85);',
      '  float vert = smoothstep(0.0, 0.28, vUv.y) * smoothstep(1.0, 0.14, vUv.y);',
      '  float streak = 0.84 + 0.16 * sin(vUv.x * 37.699 + uTime * 0.45);',
      '  float topHot = pow(vUv.y, 4.0) * 0.55;',
      '  float a = (vert * 0.26 + topHot * 0.22) * edge * streak * uOpacity;',
      '  vec3 col = mix(uColor, vec3(1.0, 0.96, 0.9), vUv.y * 0.42);',
      '  gl_FragColor = vec4(col * 1.15, a);',
      '}',
    ].join('\n'),
  });
  const mesh = new THREE.Mesh(new THREE.CylinderGeometry(0.95, 3.85, 10.6, 48, 1, true), mat);
  mesh.position.y = 3.2;
  return { mesh, mat };
}

function createShowroom(shadowTex, yPos) {
  const group = new THREE.Group();
  group.position.set(0, yPos, 0);

  const daisMat = new THREE.MeshStandardMaterial({
    color: 0x0f131d,
    roughness: 0.24,
    metalness: 0.84,
  });
  const trimMat = new THREE.MeshStandardMaterial({
    color: 0x2a3142,
    roughness: 0.35,
    metalness: 0.88,
  });
  const glowColor = new THREE.Color('#ff6b3d');
  const ringMatA = new THREE.MeshBasicMaterial({ color: glowColor.clone().multiplyScalar(2.1) });
  const ringMatB = new THREE.MeshBasicMaterial({ color: glowColor.clone(), transparent: true, opacity: 0.36 });

  const dais = new THREE.Mesh(new THREE.CylinderGeometry(2.35, 2.58, 0.28, 64), daisMat);
  dais.position.y = -2.06;
  group.add(dais);

  const subDais = new THREE.Mesh(new THREE.CylinderGeometry(3.05, 3.28, 0.16, 64), trimMat);
  subDais.position.y = -2.28;
  group.add(subDais);

  const glowA = new THREE.Mesh(new THREE.TorusGeometry(2.36, 0.022, 12, 96), ringMatA);
  glowA.rotation.x = Math.PI / 2;
  glowA.position.y = -1.91;
  group.add(glowA);

  const glowB = new THREE.Mesh(new THREE.TorusGeometry(3.45, 0.011, 10, 120), ringMatB);
  glowB.rotation.x = Math.PI / 2;
  glowB.position.y = -2.35;
  group.add(glowB);

  const glowC = new THREE.Mesh(new THREE.TorusGeometry(4.55, 0.007, 8, 128), new THREE.MeshBasicMaterial({
    color: 0xffffff,
    transparent: true,
    opacity: 0.1,
  }));
  glowC.rotation.x = Math.PI / 2;
  glowC.position.y = -2.36;
  group.add(glowC);

  // Мягкий дисковый ореол света на поверхности подиума.
  const floorTexCanvas = document.createElement('canvas');
  floorTexCanvas.width = 512;
  floorTexCanvas.height = 512;
  const fctx = floorTexCanvas.getContext('2d');
  const fg = fctx.createRadialGradient(256, 256, 12, 256, 256, 256);
  fg.addColorStop(0, 'rgba(255,255,255,0.28)');
  fg.addColorStop(0.42, 'rgba(255,255,255,0.09)');
  fg.addColorStop(1, 'rgba(255,255,255,0)');
  fctx.fillStyle = fg;
  fctx.fillRect(0, 0, 512, 512);
  const floorMat = new THREE.MeshBasicMaterial({
    map: new THREE.CanvasTexture(floorTexCanvas),
    color: glowColor.clone(),
    transparent: true,
    opacity: 0.55,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
  const floorGlow = new THREE.Mesh(new THREE.PlaneGeometry(11.5, 11.5), floorMat);
  floorGlow.rotation.x = -Math.PI / 2;
  floorGlow.position.y = -2.34;
  group.add(floorGlow);

  const contact = new THREE.Mesh(
    new THREE.PlaneGeometry(3.5, 3.5),
    new THREE.MeshBasicMaterial({ map: shadowTex, transparent: true, depthWrite: false, opacity: 0.8 }),
  );
  contact.rotation.x = -Math.PI / 2;
  contact.position.y = -1.905;
  group.add(contact);

  const beam = createSpotlightBeam();
  group.add(beam.mesh);

  const dust = createRisingEmbers(260, 0.45, 3.4, 7.8, '#ff9c6e');
  dust.points.position.y = 1.4;
  group.add(dust.points);

  // Свет камеры-шоурума (плавно включается при спуске в Зал легенд или внутрь 3D-арены).
  const keyLight = new THREE.SpotLight(0xfff4e2, 0, 36, 0.68, 0.88, 1.12);
  keyLight.position.set(-4.2, 7.6, 8.2);
  keyLight.target.position.set(0, -0.1, 0);
  group.add(keyLight);
  group.add(keyLight.target);

  const rimLight = new THREE.PointLight(0xff6b3d, 0, 30, 1.18);
  rimLight.position.set(3.8, 3.8, -5.2);
  group.add(rimLight);

  const fillLight = new THREE.PointLight(0x9fc2ff, 0, 28, 1.22);
  fillLight.position.set(-5.2, 2.2, 4.6);
  group.add(fillLight);

  const underLight = new THREE.PointLight(0xff6b3d, 0, 11, 1.45);
  underLight.position.set(0, -1.55, 0.9);
  group.add(underLight);

  const arenaSlot = new THREE.Group();
  arenaSlot.position.y = -2.35;
  group.add(arenaSlot);

  const heroTurntable = new THREE.Group();
  heroTurntable.position.y = -1.91;
  group.add(heroTurntable);

  return {
    group,
    dais,
    subDais,
    contact,
    arenaSlot,
    heroTurntable,
    beam,
    dust,
    ringMatA,
    ringMatB,
    floorMat,
    keyLight,
    rimLight,
    fillLight,
    underLight,
  };
}

const PLANET_LAYOUT = {
  deadlock: { radius: 6.1, angle: 2.58, scale: 2.68, yOff: 1.08, tilt: 0.14, spin: 0.16 },
  dota2:    { radius: 6.3, angle: 0.64, scale: 2.86, yOff: 0.52, tilt: 0.08, spin: 0.14 },
  valorant: { radius: 8.85, angle: -2.28, scale: 2.8, yOff: 0.82, tilt: -0.2, spin: 0.19, twinRings: true },
  genshin:  { radius: 9.15, angle: -0.82, scale: 2.95, yOff: 0.85, tilt: 0.14, spin: 0.13 },
};

window.createCosmosEngine = async function createCosmosEngine(canvas, boot, callbacks) {
  if (!canvas || !canUseWebGL()) return null;

  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({
      canvas,
      antialias: true,
      alpha: false,
      powerPreference: 'high-performance',
    });
  } catch (err) {
    console.warn('WebGLRenderer unavailable:', err);
    return null;
  }

  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  renderer.setPixelRatio(dpr);
  renderer.setSize(window.innerWidth, window.innerHeight, false);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.06;

  const scene = new THREE.Scene();
  const fog = new THREE.FogExp2(0x040710, 0.0125);
  scene.fog = fog;

  const camera = new THREE.PerspectiveCamera(39, window.innerWidth / Math.max(1, window.innerHeight), 0.15, 320);
  camera.position.set(1.8, 5.6, 27.5);
  scene.add(camera);

  // Подгружаем Meshopt, RoomEnvironment и селективный HDR Bloom с безопасным откатом.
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
  if (meshoptMod && meshoptMod.MeshoptDecoder) {
    loader.setMeshoptDecoder(meshoptMod.MeshoptDecoder);
  }

  if (roomMod && roomMod.RoomEnvironment) {
    try {
      const pmrem = new THREE.PMREMGenerator(renderer);
      const room = new roomMod.RoomEnvironment();
      const rt = pmrem.fromScene(room, 0.04);
      scene.environment = rt.texture;
      if ('environmentIntensity' in scene) scene.environmentIntensity = 0.54;
      if (typeof room.dispose === 'function') room.dispose();
      pmrem.dispose();
    } catch (_e) {
      // Без PMREM продолжим на базовом студийном свете.
    }
  }

  let composer = null;
  let bloomPass = null;
  if (composerMod && renderPassMod && bloomPassMod && outputPassMod) {
    try {
      composer = new composerMod.EffectComposer(renderer);
      composer.setPixelRatio(dpr);
      composer.setSize(window.innerWidth, window.innerHeight);
      composer.addPass(new renderPassMod.RenderPass(scene, camera));
      bloomPass = new bloomPassMod.UnrealBloomPass(
        new THREE.Vector2(window.innerWidth, window.innerHeight),
        0.34,
        0.52,
        1.05,
      );
      composer.addPass(bloomPass);
      composer.addPass(new outputPassMod.OutputPass());
    } catch (_e) {
      composer = null;
      bloomPass = null;
    }
  }

  // Небо, звёзды и гиперпространственные шлейфы.
  const sky = createSkyDome();
  scene.add(sky.mesh);

  const stars = createStarfield(4200);
  scene.add(stars.points);

  const warp = createWarpLines(260);
  camera.add(warp.lines);

  // Кинематографичный общий свет звёздной системы (глубокий объём без пересвета центра).
  const hemi = new THREE.HemisphereLight(0x9fb8e8, 0x070b14, 0.44);
  scene.add(hemi);

  const keyLight = new THREE.DirectionalLight(0xfff0d4, 2.05);
  keyLight.position.set(-10, 12, 13);
  scene.add(keyLight);

  const solarPoint = new THREE.PointLight(0xffb84d, 18, 34, 1.35);
  solarPoint.position.set(0, 0.6, -0.8);
  scene.add(solarPoint);

  const frontStarFill = new THREE.SpotLight(0xffe8c6, 7.5, 22, 0.58, 0.92, 1.2);
  frontStarFill.position.set(-2.8, 3.6, 8.6);
  frontStarFill.target.position.set(0, 0.45, 0);
  scene.add(frontStarFill);
  scene.add(frontStarFill.target);

  const heroRim = new THREE.DirectionalLight(0xf0c46c, 2.25);
  heroRim.position.set(6, 5.5, -11);
  scene.add(heroRim);

  const shadowTex = createRadialShadowTexture(0.76);
  const glowTex = createSoftGlowTexture();
  const founderMon = createFounderMonument(shadowTex);
  scene.add(founderMon.group);
  scene.add(founderMon.corona.mesh);

  // Наклонная плоскость эклиптики и 4 обитаемые планеты.
  const ecliptic = new THREE.Group();
  ecliptic.rotation.set(0.24, 0, -0.085);
  scene.add(ecliptic);

  const bodies = {
    founder: {
      id: 'founder',
      accent: new THREE.Color('#f0c46c'),
      nebA: new THREE.Color('#c9872b'),
      nebB: new THREE.Color('#19386b'),
      group: founderMon.group,
      spinGroup: founderMon.modelSlot,
      labelOffsetY: 2.95,
    },
  };
  const rayTargets = [founderMon.hit];
  const planets = [];

  for (const w of boot.worlds) {
    const cfg = PLANET_LAYOUT[w.game] || { radius: 8, angle: 0, scale: 2.8, yOff: 0, tilt: 0.1, spin: 0.15 };
    const accent = new THREE.Color(w.accent || '#b8d94e');
    const secondary = new THREE.Color(w.secondary || '#234c6e');

    const trackMat = new THREE.MeshBasicMaterial({
      color: accent,
      transparent: true,
      opacity: 0.19,
      depthWrite: false,
    });
    const track = new THREE.Mesh(new THREE.TorusGeometry(cfg.radius, 0.011, 8, 160), trackMat);
    track.rotation.x = Math.PI / 2;
    track.position.y = cfg.yOff;
    ecliptic.add(track);

    const dust = createOrbitDust(cfg.radius, 220, w.accent);
    dust.points.position.y = cfg.yOff;
    ecliptic.add(dust.points);

    const anchor = new THREE.Group();
    anchor.position.set(Math.cos(cfg.angle) * cfg.radius, cfg.yOff, Math.sin(cfg.angle) * cfg.radius);
    ecliptic.add(anchor);

    const tiltGroup = new THREE.Group();
    tiltGroup.rotation.z = cfg.tilt;
    anchor.add(tiltGroup);

    const spinGroup = new THREE.Group();
    tiltGroup.add(spinGroup);

    // Мягкий объёмный ореол без жёсткого контура сферы (шпили и горы свободны в космосе).
    const aura = createPlanetGlowSprite(glowTex, w.accent, cfg.scale * 1.92);
    anchor.add(aura.sprite);

    // Лёгкое экваториальное кольцо (у Valorant — двойное тактическое).
    const ringMat = new THREE.MeshBasicMaterial({
      color: accent,
      transparent: true,
      opacity: 0.28,
      depthWrite: false,
    });
    const pRing = new THREE.Mesh(new THREE.TorusGeometry(cfg.scale * 0.67, 0.009, 10, 96), ringMat);
    pRing.rotation.x = Math.PI * 0.44;
    pRing.rotation.y = -0.18;
    anchor.add(pRing);

    let pRing2 = null;
    if (cfg.twinRings) {
      pRing2 = new THREE.Mesh(
        new THREE.TorusGeometry(cfg.scale * 0.77, 0.006, 8, 96),
        new THREE.MeshBasicMaterial({ color: secondary, transparent: true, opacity: 0.28, depthWrite: false }),
      );
      pRing2.rotation.x = Math.PI * 0.58;
      pRing2.rotation.y = 0.52;
      anchor.add(pRing2);
    }

    const pLight = new THREE.PointLight(accent, 9.5, cfg.scale * 3.8, 1.45);
    pLight.position.set(-cfg.scale * 0.85, cfg.scale * 0.45, -cfg.scale * 0.75);
    anchor.add(pLight);

    const hit = new THREE.Mesh(
      new THREE.SphereGeometry(cfg.scale * 0.58, 18, 14),
      new THREE.MeshBasicMaterial({ visible: false }),
    );
    hit.userData.bodyId = w.game;
    anchor.add(hit);
    rayTargets.push(hit);

    const entry = {
      id: w.game,
      cfg,
      angle: cfg.angle,
      accent,
      nebA: accent.clone().multiplyScalar(0.72),
      nebB: secondary.clone().multiplyScalar(0.58),
      group: anchor,
      spinGroup,
      trackMat,
      ringMat,
      pRing,
      pRing2,
      dust,
      aura,
      pLight,
      labelOffsetY: cfg.scale * 0.64,
    };
    planets.push(entry);
    bodies[w.game] = entry;
  }

  // Внешний пояс мелких обломков вокруг эклиптики для глубины параллакса.
  const debrisGeo = new THREE.DodecahedronGeometry(0.11, 0);
  const debrisMat = new THREE.MeshStandardMaterial({ color: 0x3b4459, roughness: 0.78, metalness: 0.28 });
  const debrisCount = 58;
  const debris = new THREE.InstancedMesh(debrisGeo, debrisMat, debrisCount);
  const dummy = new THREE.Object3D();
  for (let i = 0; i < debrisCount; i++) {
    const a = (i / debrisCount) * Math.PI * 2 + (Math.random() - 0.5) * 0.22;
    const r = 11.4 + Math.random() * 7.6;
    dummy.position.set(Math.cos(a) * r, (Math.random() - 0.5) * 2.1, Math.sin(a) * r);
    dummy.rotation.set(Math.random() * Math.PI, Math.random() * Math.PI, Math.random() * Math.PI);
    const sc = 0.45 + Math.random() * 1.45;
    dummy.scale.set(sc * 1.25, sc * 0.72, sc);
    dummy.updateMatrix();
    debris.setMatrixAt(i, dummy.matrix);
  }
  debris.instanceMatrix.needsUpdate = true;
  ecliptic.add(debris);

  // Театральный 3D-шоурум «Зал легенд» и интерьеры планет внутри той же сцены.
  const SHOWROOM_Y = -34;
  const showroom = createShowroom(shadowTex, SHOWROOM_Y);
  scene.add(showroom.group);

  // Состояние камеры и интерактива.
  const state = {
    mode: boot.initialGame ? (boot.initialGame === 'founder' ? 'star' : 'world') : 'system',
    focusId: boot.initialGame || 'founder',
    hoveredId: null,
    studio: false,
    studioMix: 0,
    hallMix: 0,
    scrollBelow: 0,
    closeup: false,
    warpPulse: 0.55,
    dragYaw: 0,
    dragPitch: 0,
    targetDragYaw: 0,
    targetDragPitch: 0,
    heroYaw: 0,
    heroPitch: 0.04,
    targetHeroYaw: 0,
    targetHeroPitch: 0.04,
    ptrX: 0,
    ptrY: 0,
    pointerInside: false,
    dragging: false,
    dragMoved: 0,
    lastX: 0,
    lastY: 0,
    activeHeroSlug: null,
    heroSwapAnim: 1,
    heroTargetAccent: new THREE.Color('#ff6b3d'),
    heroCurrentAccent: new THREE.Color('#ff6b3d'),
    curCamPos: camera.position.clone(),
    curLookAt: new THREE.Vector3(0, -0.1, 0),
    curFov: 50,
    curNebA: new THREE.Color('#c9872b'),
    curNebB: new THREE.Color('#19386b'),
    curRim: new THREE.Color('#f0c46c'),
    curFog: new THREE.Color(0x040710),
    loadedCount: 0,
    totalCount: 0,
  };

  function setModelOnSlot(slot, root) {
    while (slot.children.length) slot.remove(slot.children[0]);
    slot.add(root);
  }

  // Загрузка основных 5 GLB-моделей системы (персонажи Tripo v3.1 смотрят вдоль +X → поворачиваем на -90°).
  const CHARACTER_YAW = -Math.PI / 2;
  const systemQueue = [];
  if (boot.founder && boot.founder.modelUrl) {
    systemQueue.push({ id: 'founder', url: boot.founder.modelUrl, size: 4.25, bottom: true, yaw: CHARACTER_YAW });
  }
  for (const w of boot.worlds) {
    if (w.modelUrl) {
      const cfg = PLANET_LAYOUT[w.game];
      systemQueue.push({ id: w.game, url: w.modelUrl, size: cfg ? cfg.scale : 2.85, bottom: false, yaw: 0 });
    }
  }
  state.totalCount = Math.max(1, systemQueue.length);
  const reportProgress = () => {
    const pct = Math.round((state.loadedCount / state.totalCount) * 100);
    if (callbacks && callbacks.onProgress) callbacks.onProgress(pct, state.loadedCount, state.totalCount);
  };
  reportProgress();

  await Promise.all(systemQueue.map(async (item) => {
    try {
      const gltf = await loader.loadAsync(item.url);
      const norm = normalizeModel(gltf.scene, item.size, item.bottom, item.yaw);
      const body = bodies[item.id];
      if (body) setModelOnSlot(body.spinGroup, norm);
    } catch (err) {
      console.warn('GLB load failed:', item.id, err);
    } finally {
      state.loadedCount += 1;
      reportProgress();
    }
  }));

  // Ленивый кэш 3D-статуй «Зала легенд» и полукруглых 3D-арен внутри планет.
  const ARENA_YAW = -Math.PI / 2;
  const heroCache = new Map();
  const arenaCache = new Map();
  let heroReqSeq = 0;
  let arenaReqSeq = 0;

  function normalizeArena(root, targetSpan) {
    root.rotation.y = ARENA_YAW;
    root.updateMatrixWorld(true);
    const box = new THREE.Box3().setFromObject(root);
    const size = new THREE.Vector3();
    const center = new THREE.Vector3();
    box.getSize(size);
    box.getCenter(center);
    const span = Math.max(size.x, size.z, 0.001);
    const scale = targetSpan / span;
    root.scale.setScalar(scale);
    root.position.set(-center.x * scale, -box.min.y * scale - size.y * scale * 0.16, -center.z * scale - 1.15);
    root.traverse((obj) => {
      if (!obj.isMesh || !obj.material) return;
      obj.frustumCulled = false;
      const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
      for (const m of mats) {
        if ('envMapIntensity' in m) m.envMapIntensity = 0.68;
        if (m.map) m.map.colorSpace = THREE.SRGBColorSpace;
        m.needsUpdate = true;
      }
    });
    return root;
  }

  async function setWorldArena(url) {
    const req = ++arenaReqSeq;
    if (!url) {
      setModelOnSlot(showroom.arenaSlot, new THREE.Group());
      return false;
    }
    let sceneObj = arenaCache.get(url);
    if (!sceneObj) {
      if (!state.activeHeroSlug && callbacks && callbacks.onHeroLoading) callbacks.onHeroLoading(true, 'arena');
      try {
        const gltf = await loader.loadAsync(url);
        sceneObj = normalizeArena(gltf.scene, 17.6);
        arenaCache.set(url, sceneObj);
      } catch (err) {
        console.warn('Arena GLB load failed:', url, err);
        if (!state.activeHeroSlug && callbacks && callbacks.onHeroLoading) callbacks.onHeroLoading(false, 'arena');
        return false;
      }
      if (!state.activeHeroSlug && callbacks && callbacks.onHeroLoading) callbacks.onHeroLoading(false, 'arena');
    }
    if (req !== arenaReqSeq) return false;
    setModelOnSlot(showroom.arenaSlot, sceneObj);
    return true;
  }

  async function showHeroModel(slug, url, accentHex) {
    if (accentHex) state.heroTargetAccent.set(accentHex);
    if (!url) {
      setModelOnSlot(showroom.heroTurntable, new THREE.Group());
      state.activeHeroSlug = null;
      return false;
    }
    const req = ++heroReqSeq;
    let sceneObj = heroCache.get(url);
    if (!sceneObj) {
      if (callbacks && callbacks.onHeroLoading) callbacks.onHeroLoading(true, slug);
      try {
        const gltf = await loader.loadAsync(url);
        sceneObj = normalizeModel(gltf.scene, 4.3, true, CHARACTER_YAW);
        heroCache.set(url, sceneObj);
      } catch (err) {
        console.warn('Hero GLB load failed:', slug, err);
        if (callbacks && callbacks.onHeroLoading) callbacks.onHeroLoading(false, slug);
        return false;
      }
      if (callbacks && callbacks.onHeroLoading) callbacks.onHeroLoading(false, slug);
    }
    if (req !== heroReqSeq) return false;
    setModelOnSlot(showroom.heroTurntable, sceneObj);
    state.activeHeroSlug = slug;
    state.heroSwapAnim = 0;
    state.targetHeroYaw = 0;
    state.heroYaw = -0.85;
    state.targetHeroPitch = 0.04;
    state.closeup = false;
    return true;
  }

  // Предзагружаем все героические GLB в фоне, чтобы переключение было мгновенным.
  function preloadHeroModels() {
    const map = boot.heroModels || {};
    Object.values(map).forEach((url) => {
      if (!url || heroCache.has(url)) return;
      loader.loadAsync(url).then((gltf) => {
        if (!heroCache.has(url)) heroCache.set(url, normalizeModel(gltf.scene, 4.3, true, CHARACTER_YAW));
      }).catch(() => {});
    });
  }
  setTimeout(preloadHeroModels, 650);

  // Живая замена модели при перетаскивании .glb в окно браузера.
  async function loadDroppedGlb(objectUrl) {
    const gltf = await loader.loadAsync(objectUrl);
    if (state.hallMix > 0.45) {
      const norm = normalizeModel(gltf.scene, 4.3, true, CHARACTER_YAW);
      setModelOnSlot(showroom.heroTurntable, norm);
      state.heroSwapAnim = 0;
      return 'стенд героя';
    }
    const id = state.focusId || 'founder';
    const body = bodies[id] || bodies.founder;
    const isFounder = body.id === 'founder';
    const size = isFounder ? 4.35 : (body.cfg ? body.cfg.scale : 3.0);
    setModelOnSlot(body.spinGroup, normalizeModel(gltf.scene, size, isFounder, isFounder ? CHARACTER_YAW : 0));
    return body.id;
  }

  // Интерактивность мыши / тача и raycasting.
  const raycaster = new THREE.Raycaster();
  const ndc = new THREE.Vector2();

  function isUiTarget(el) {
    if (!el || !el.closest) return false;
    return Boolean(el.closest('button, a, input, select, textarea, .drawer-bg.open, .modal-bg.open, .below-deck, .topbar'));
  }

  const onPointerMove = (e) => {
    state.ptrX = (e.clientX / Math.max(1, window.innerWidth)) * 2 - 1;
    state.ptrY = -(e.clientY / Math.max(1, window.innerHeight)) * 2 + 1;
    state.pointerInside = true;
    if (state.dragging) {
      const dx = e.clientX - state.lastX;
      const dy = e.clientY - state.lastY;
      state.lastX = e.clientX;
      state.lastY = e.clientY;
      state.dragMoved += Math.hypot(dx, dy);
      if (state.hallMix > 0.45) {
        state.targetHeroYaw += dx * 0.0092;
        state.targetHeroPitch = clamp(state.targetHeroPitch + dy * 0.0052, -0.34, 0.56);
      } else if (state.mode === 'system') {
        state.targetDragYaw = clamp(state.targetDragYaw + dx * 0.0038, -0.78, 0.78);
        state.targetDragPitch = clamp(state.targetDragPitch + dy * 0.0026, -0.32, 0.44);
      } else {
        state.targetDragYaw += dx * 0.0085;
        state.targetDragPitch = clamp(state.targetDragPitch + dy * 0.0048, -0.45, 0.62);
      }
      return;
    }
    if (state.mode === 'system' && !isUiTarget(e.target)) {
      ndc.set(state.ptrX, state.ptrY);
      raycaster.setFromCamera(ndc, camera);
      const hits = raycaster.intersectObjects(rayTargets, false);
      const next = hits.length ? hits[0].object.userData.bodyId : null;
      if (next !== state.hoveredId) {
        state.hoveredId = next;
        document.body.style.cursor = next ? 'pointer' : '';
        if (callbacks && callbacks.onHover) callbacks.onHover(next);
      }
    } else if (state.hoveredId) {
      state.hoveredId = null;
      document.body.style.cursor = '';
      if (callbacks && callbacks.onHover) callbacks.onHover(null);
    }
  };

  const onPointerDown = (e) => {
    if (e.button !== 0 || isUiTarget(e.target)) return;
    if (state.scrollBelow > 0.55) return;
    state.dragging = true;
    state.dragMoved = 0;
    state.lastX = e.clientX;
    state.lastY = e.clientY;
    document.body.classList.add('is-dragging');
  };

  const onPointerUp = (e) => {
    if (!state.dragging) return;
    state.dragging = false;
    document.body.classList.remove('is-dragging');
    if (state.dragMoved < 7 && state.mode === 'system' && !isUiTarget(e.target)) {
      ndc.set(
        (e.clientX / Math.max(1, window.innerWidth)) * 2 - 1,
        -(e.clientY / Math.max(1, window.innerHeight)) * 2 + 1,
      );
      raycaster.setFromCamera(ndc, camera);
      const hits = raycaster.intersectObjects(rayTargets, false);
      if (hits.length && callbacks && callbacks.onSelect) {
        callbacks.onSelect(hits[0].object.userData.bodyId, true);
      }
    }
  };

  const onResize = () => {
    const w = window.innerWidth;
    const h = Math.max(1, window.innerHeight);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    const pr = Math.min(window.devicePixelRatio || 1, 2);
    renderer.setPixelRatio(pr);
    renderer.setSize(w, h, false);
    stars.mat.uniforms.uPixelRatio.value = pr;
    founderMon.embers.mat.uniforms.uPixelRatio.value = pr;
    showroom.dust.mat.uniforms.uPixelRatio.value = pr;
    if (composer) {
      composer.setPixelRatio(pr);
      composer.setSize(w, h);
    }
  };

  window.addEventListener('pointermove', onPointerMove, { passive: true });
  window.addEventListener('pointerdown', onPointerDown);
  window.addEventListener('pointerup', onPointerUp);
  window.addEventListener('resize', onResize);

  const worldPos = new THREE.Vector3();
  const desCam = new THREE.Vector3();
  const desLook = new THREE.Vector3();
  const hallCam = new THREE.Vector3();
  const hallLook = new THREE.Vector3();
  const projVec = new THREE.Vector3();
  const camBackDir = new THREE.Vector3();
  const studioFogColor = new THREE.Color('#cfc8bc');
  const spaceFogColor = new THREE.Color('#040710');
  const studioHemiSky = new THREE.Color('#fffaf1');
  const spaceHemiSky = new THREE.Color('#c2d6ff');
  const studioHemiGnd = new THREE.Color('#6a6054');
  const spaceHemiGnd = new THREE.Color('#0a0f1c');
  const reduced = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  let elapsed = 0;
  let lastNow = performance.now();

  function animate(now) {
    requestAnimationFrame(animate);
    const dt = Math.min((now - lastNow) / 1000, 0.05);
    lastNow = now;
    if (!reduced) elapsed += dt;

    // Сверхплавное вращение орбит в режиме обзора (при фокусе на планете мягко тормозим).
    const orbitSpeed = (state.mode === 'system' && !state.hoveredId && !state.dragging && state.focusId === 'founder') ? 0.022 : 0.002;
    for (const p of planets) {
      if (!reduced) {
        p.angle += orbitSpeed * dt;
        p.spinGroup.rotation.y += p.cfg.spin * dt;
        p.pRing.rotation.z += 0.08 * dt;
        if (p.pRing2) p.pRing2.rotation.z -= 0.11 * dt;
        p.dust.points.rotation.y -= 0.012 * dt;
      }
      const bob = reduced ? 0 : Math.sin(elapsed * 0.9 + p.cfg.angle * 2.1) * 0.14;
      p.group.position.set(
        Math.cos(p.angle) * p.cfg.radius,
        p.cfg.yOff + bob,
        Math.sin(p.angle) * p.cfg.radius,
      );
      const hot = state.hoveredId === p.id || state.focusId === p.id;
      p.trackMat.opacity = damp(p.trackMat.opacity, state.mode === 'system' ? (hot ? 0.62 : 0.16) : 0.04, 5, dt);
      p.ringMat.opacity = damp(p.ringMat.opacity, hot ? 0.68 : 0.24, 5, dt);
      p.aura.mat.opacity = damp(p.aura.mat.opacity, (hot ? 0.62 : 0.34) * (1 - state.studioMix * 0.78), 5, dt);
      p.pLight.intensity = damp(p.pLight.intensity, hot ? 16.5 : 8.5, 4, dt);
    }

    // Дыхание центрального монумента и астролябии.
    if (!reduced) {
      debris.rotation.y += 0.006 * dt;
      founderMon.r1.rotation.z += 0.16 * dt;
      founderMon.r2.rotation.z -= 0.11 * dt;
      founderMon.r3.rotation.z += 0.065 * dt;
      founderMon.group.position.y = Math.sin(elapsed * 0.72) * 0.12;
      if (state.mode !== 'star') {
        founderMon.modelSlot.rotation.y = damp(founderMon.modelSlot.rotation.y, Math.sin(elapsed * 0.42) * 0.18, 3, dt);
      }
    }

    // Плавная инерция вращения.
    const prevDragYaw = state.dragYaw;
    state.dragYaw = damp(state.dragYaw, state.targetDragYaw, 6.2, dt);
    state.dragPitch = damp(state.dragPitch, state.targetDragPitch, 6.2, dt);
    state.heroYaw = damp(state.heroYaw, state.targetHeroYaw, 7.2, dt);
    state.heroPitch = damp(state.heroPitch, state.targetHeroPitch, 7.2, dt);
    state.studioMix = damp(state.studioMix, state.studio ? 1 : 0, 3.6, dt);
    state.warpPulse = damp(state.warpPulse, 0, 2.7, dt);
    state.heroSwapAnim = clamp(state.heroSwapAnim + dt * 1.95, 0, 1);
    const swapEase = 1 - Math.pow(1 - state.heroSwapAnim, 3);

    if (state.mode === 'star') {
      founderMon.modelSlot.rotation.y = damp(founderMon.modelSlot.rotation.y, state.dragYaw + Math.sin(elapsed * 0.4) * 0.06, 7.5, dt);
    } else if (state.mode === 'world') {
      const activePlanet = bodies[state.focusId];
      if (activePlanet && activePlanet.spinGroup) {
        activePlanet.spinGroup.rotation.y += (state.dragYaw - prevDragYaw);
      }
    }

    // Целевая позиция камеры для верхнего мира / системы.
    const aspect = camera.aspect;
    const narrow = aspect < 1.05;
    let desFov = 38;
    const parX = state.ptrX * 0.65;
    const parY = state.ptrY * 0.36;

    if (state.mode === 'system') {
      const f = bodies[state.focusId] || bodies.founder;
      f.group.getWorldPosition(worldPos);
      if (f.id === 'founder') {
        const dist = narrow ? 22.8 : 16.4;
        const az = state.dragYaw + parX * 0.12;
        const el = 0.135 + state.dragPitch + parY * 0.065;
        desCam.set(
          Math.sin(az) * Math.cos(el) * dist,
          Math.sin(el) * dist + 0.35,
          Math.cos(az) * Math.cos(el) * dist,
        );
        desLook.set(0, -0.05, 0);
        desFov = narrow ? 45 : 38;
      } else {
        // Интимный кинематографичный облет выбранной планеты с видом на звезду в глубине.
        const outDir = worldPos.clone().normalize();
        const side = new THREE.Vector3(-outDir.z, 0, outDir.x);
        const dist = (f.cfg ? f.cfg.scale : 3) * (narrow ? 3.25 : 2.38);
        desCam.copy(worldPos)
          .addScaledVector(outDir, dist * 0.92)
          .addScaledVector(side, dist * 0.42 + state.dragYaw * 2.2)
          .add(new THREE.Vector3(parX * 0.4, 0.85 + state.dragPitch * 1.9 + parY * 0.3, 0));
        desLook.copy(worldPos).lerp(new THREE.Vector3(0, 0.2, 0), 0.18);
        desFov = 37;
      }
    } else if (state.mode === 'star') {
      const dist = state.closeup ? 4.85 : (narrow ? 10.6 : 7.85);
      const lift = state.closeup ? 1.38 : (0.18 + state.dragPitch * 2.0);
      const shiftX = narrow || state.closeup ? 0 : -1.55;
      desCam.set(shiftX + parX * 0.38, lift + parY * 0.25, dist);
      desLook.set(shiftX * 0.72, state.closeup ? 1.25 : 0.25, 0);
      desFov = state.closeup ? 31 : 36;
    } else {
      const f = bodies[state.focusId] || planets[0];
      f.group.getWorldPosition(worldPos);
      const dist = (f.cfg ? f.cfg.scale : 3) * (state.closeup ? 1.62 : (narrow ? 3.1 : 2.18));
      const shiftX = narrow ? 0 : -(f.cfg ? f.cfg.scale * 0.56 : 1.65);
      desCam.set(
        worldPos.x + shiftX + parX * 0.34,
        worldPos.y + 0.52 + state.dragPitch * 1.9 + parY * 0.24,
        worldPos.z + dist,
      );
      desLook.set(worldPos.x + shiftX * 0.68, worldPos.y + 0.04, worldPos.z);
      desFov = state.closeup ? 32 : 35;
    }

    // Позиция камеры внутри 3D-шоурума «Зал легенд» или панорамы 3D-арены планеты.
    const hasArenaMesh = showroom.arenaSlot.children.length > 0 && showroom.arenaSlot.children[0].children.length > 0;
    const arenaOnly = !state.activeHeroSlug && hasArenaMesh;
    const hDist = arenaOnly
      ? (state.closeup ? 7.8 : (narrow ? 16.4 : 12.8))
      : (state.closeup ? 4.1 : (narrow ? 10.2 : 7.55));
    const hY = SHOWROOM_Y + (arenaOnly
      ? (state.closeup ? 1.85 : (3.45 + state.heroPitch * 3.8))
      : (state.closeup ? 1.15 : (0.76 + state.heroPitch * 2.6)));
    hallCam.set(parX * 0.35, hY + parY * 0.18, hDist);
    hallLook.set(0, SHOWROOM_Y + (arenaOnly ? -0.35 : (state.closeup ? 1.15 : 0.22)), 0);

    // Плавная интерполяция между планетой наверху и шоурумом внизу.
    const hm = state.hallMix * state.hallMix * (3 - 2 * state.hallMix);
    desCam.lerp(hallCam, hm);
    desLook.lerp(hallLook, hm);
    desFov = lerp(desFov, state.closeup ? 30 : 35, hm);

    // При скролле глубже к каталогу карточек слегка уводим камеру вниз для воздушного перехода.
    desCam.y -= state.scrollBelow * 2.8;

    const camLambda = state.warpPulse > 0.1 ? 3.8 : 4.6;
    state.curCamPos.x = damp(state.curCamPos.x, desCam.x, camLambda, dt);
    state.curCamPos.y = damp(state.curCamPos.y, desCam.y, camLambda, dt);
    state.curCamPos.z = damp(state.curCamPos.z, desCam.z, camLambda, dt);
    state.curLookAt.x = damp(state.curLookAt.x, desLook.x, camLambda + 0.8, dt);
    state.curLookAt.y = damp(state.curLookAt.y, desLook.y, camLambda + 0.8, dt);
    state.curLookAt.z = damp(state.curLookAt.z, desLook.z, camLambda + 0.8, dt);
    state.curFov = damp(state.curFov, desFov + state.warpPulse * 11.5, 4.4, dt);

    camera.position.copy(state.curCamPos);
    camera.lookAt(state.curLookAt);
    if (Math.abs(camera.fov - state.curFov) > 0.01) {
      camera.fov = state.curFov;
      camera.updateProjectionMatrix();
    }

    // Ставим солнечную корону строго за спиной статуи основателя вдоль луча камеры.
    camBackDir.subVectors(founderMon.group.position, camera.position).normalize();
    founderMon.corona.mesh.position.copy(founderMon.group.position)
      .add(new THREE.Vector3(0, 0.55, 0))
      .addScaledVector(camBackDir, 2.35);
    founderMon.corona.mesh.lookAt(camera.position);
    founderMon.corona.mat.uniforms.uTime.value = elapsed;
    founderMon.corona.mat.uniforms.uIntensity.value = (1 - state.studioMix * 0.84) * (1 - hm * 0.9) * (state.mode === 'star' ? (state.closeup ? 0.38 : 0.72) : 0.68);
    founderMon.embers.mat.uniforms.uTime.value = elapsed;
    founderMon.embers.mat.uniforms.uOpacity.value = (1 - state.studioMix * 0.75) * (1 - hm);

    // Анимация и подсветка шоурума «Зал легенд» и 3D-арены планеты.
    state.heroCurrentAccent.lerp(state.heroTargetAccent, 1 - Math.exp(-5 * dt));
    showroom.dais.visible = !arenaOnly;
    showroom.subDais.visible = !arenaOnly;
    showroom.contact.visible = !arenaOnly;
    showroom.beam.mat.uniforms.uTime.value = elapsed;
    showroom.beam.mat.uniforms.uColor.value.copy(state.heroCurrentAccent);
    showroom.beam.mat.uniforms.uOpacity.value = hm * (arenaOnly ? 0.14 : 1) * (1 - state.studioMix * 0.65);
    showroom.dust.mat.uniforms.uTime.value = elapsed;
    showroom.dust.mat.uniforms.uColor.value.copy(state.heroCurrentAccent);
    showroom.dust.mat.uniforms.uOpacity.value = hm * 0.88 * (1 - state.studioMix * 0.65);
    showroom.ringMatA.color.copy(state.heroCurrentAccent).multiplyScalar((arenaOnly ? 0.45 : 2.15) * (0.4 + 0.6 * hm));
    showroom.ringMatB.color.copy(state.heroCurrentAccent);
    showroom.floorMat.color.copy(state.heroCurrentAccent);
    showroom.floorMat.opacity = hm * (arenaOnly ? 0.1 : 0.56) * (1 - state.studioMix * 0.6);
    showroom.keyLight.intensity = hm * (arenaOnly ? 38 : 62);
    showroom.rimLight.intensity = hm * (arenaOnly ? 30 : 44);
    showroom.rimLight.color.copy(state.heroCurrentAccent);
    showroom.fillLight.intensity = hm * (arenaOnly ? 22 : 22);
    showroom.underLight.intensity = hm * (arenaOnly ? 0 : 11);
    showroom.underLight.color.copy(state.heroCurrentAccent);
    showroom.heroTurntable.rotation.y = state.heroYaw + (reduced ? 0 : Math.sin(elapsed * 0.55) * 0.08);
    showroom.heroTurntable.scale.setScalar(0.84 + 0.16 * swapEase);
    showroom.heroTurntable.position.y = -1.91 - (1 - swapEase) * 0.42;
    showroom.arenaSlot.rotation.y = arenaOnly
      ? (state.heroYaw + (reduced ? 0 : Math.sin(elapsed * 0.24) * 0.14))
      : (state.heroYaw * 0.16);

    // Цветовая атмосфера неба, тумана и контрового света.
    const themeBody = bodies[state.focusId] || bodies.founder;
    const tgtNebA = hm > 0.4 ? state.heroCurrentAccent.clone().multiplyScalar(0.62) : themeBody.nebA;
    const tgtNebB = hm > 0.4 ? new THREE.Color('#0c172b') : themeBody.nebB;
    const tgtRim = hm > 0.4 ? state.heroCurrentAccent : themeBody.accent;
    state.curNebA.lerp(tgtNebA, 1 - Math.exp(-3.2 * dt));
    state.curNebB.lerp(tgtNebB, 1 - Math.exp(-3.2 * dt));
    state.curRim.lerp(tgtRim, 1 - Math.exp(-4.0 * dt));

    sky.mat.uniforms.uTime.value = elapsed;
    sky.mat.uniforms.uStudio.value = state.studioMix;
    sky.mat.uniforms.uNebA.value.copy(state.curNebA);
    sky.mat.uniforms.uNebB.value.copy(state.curNebB);
    stars.mat.uniforms.uTime.value = elapsed;
    stars.mat.uniforms.uOpacity.value = 1 - state.studioMix * 0.96;

    state.curFog.copy(spaceFogColor).lerp(studioFogColor, state.studioMix);
    fog.color.copy(state.curFog);
    fog.density = lerp(0.0125, 0.008, state.studioMix);

    hemi.color.copy(spaceHemiSky).lerp(studioHemiSky, state.studioMix);
    hemi.groundColor.copy(spaceHemiGnd).lerp(studioHemiGnd, state.studioMix);
    hemi.intensity = lerp(0.56, 1.12, state.studioMix);
    keyLight.intensity = lerp(2.35, 2.0, state.studioMix);
    heroRim.color.copy(state.curRim);
    heroRim.intensity = lerp(2.15, 0.85, state.studioMix);
    if ('environmentIntensity' in scene) {
      scene.environmentIntensity = lerp(0.54, 0.96, state.studioMix);
    }
    if (bloomPass) {
      bloomPass.strength = lerp(0.32, 0.05, state.studioMix) + state.warpPulse * 0.28;
    }

    warp.mat.opacity = clamp(state.warpPulse * 0.58 * (1 - state.studioMix), 0, 0.65);
    warp.lines.scale.z = 1 + state.warpPulse * 2.8;
    warp.lines.position.z = (elapsed * 44) % 12;

    if (composer) composer.render();
    else renderer.render(scene, camera);

    // Передаём 2D-проекции всех небесных тел для синхронных HUD-выносок.
    if (callbacks && callbacks.onProject) {
      const out = {};
      const w = window.innerWidth;
      const h = window.innerHeight;
      for (const id of Object.keys(bodies)) {
        const b = bodies[id];
        b.group.getWorldPosition(projVec);
        projVec.y += b.labelOffsetY;
        const dist = camera.position.distanceTo(projVec);
        projVec.project(camera);
        out[id] = {
          x: (projVec.x * 0.5 + 0.5) * w,
          y: (-projVec.y * 0.5 + 0.5) * h,
          visible: projVec.z > -1 && projVec.z < 1 && state.mode === 'system' && hm < 0.2,
          depth: dist,
        };
      }
      callbacks.onProject(out);
    }
  }

  requestAnimationFrame(animate);

  return {
    setView(mode, focusId, withWarp) {
      const changed = state.mode !== mode || state.focusId !== focusId;
      state.mode = mode;
      state.focusId = focusId || 'founder';
      state.closeup = false;
      state.targetDragYaw = 0;
      state.targetDragPitch = 0;
      if (withWarp && changed) state.warpPulse = 0.88;
    },
    setScroll(hallMix, scrollBelow) {
      state.hallMix = clamp(hallMix, 0, 1);
      state.scrollBelow = clamp(scrollBelow, 0, 1);
    },
    setStudio(on) {
      state.studio = Boolean(on);
    },
    toggleCloseup() {
      state.closeup = !state.closeup;
      return state.closeup;
    },
    resetOrbit() {
      state.targetDragYaw = 0;
      state.targetDragPitch = 0;
      state.targetHeroYaw = 0;
      state.targetHeroPitch = 0.04;
      state.closeup = false;
    },
    showHeroModel,
    setWorldArena,
    loadDroppedGlb,
    getStats() {
      return {
        mode: state.mode,
        focusId: state.focusId,
        loaded: state.loadedCount,
        total: state.totalCount,
        bloom: Boolean(bloomPass),
        webgl: true,
        activeHero: state.activeHeroSlug,
        hasArena: showroom.arenaSlot.children.length > 0 && showroom.arenaSlot.children[0].children.length > 0,
      };
    },
  };
};

window.dispatchEvent(new Event('cosmos-engine-ready'));
`.replace('__DRACO_PATH__', dracoPath);
}
