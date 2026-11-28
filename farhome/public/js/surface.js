// Walking on another world: procedural terrain, rocks, sky, light, gravity, astronaut, lander.
// Units: metres. The terrain is generated from the same height function the player walks on.
import * as THREE from 'three';
import { createStars, createMilkyWay, relativityUniforms } from './sky.js';
import { createShip } from './ship.js';
import { mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js';
import { createFlag } from './flag.js';
import { createAstronaut } from './astronaut.js';
import { EXHIBITS, loadExhibitModel } from './museum.js';

// ------------------------------------------------------------------ deterministic noise
function mulberry(a) { return () => { a |= 0; a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
function makeNoise(seed) {
  const rnd = mulberry(seed), p = new Uint8Array(512), perm = [...Array(256).keys()];
  for (let i = 255; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [perm[i], perm[j]] = [perm[j], perm[i]]; }
  for (let i = 0; i < 512; i++) p[i] = perm[i & 255];
  const fade = (t) => t * t * t * (t * (t * 6 - 15) + 10);
  const g = (ix, iy, dx, dy) => { const a = p[p[ix & 255] + (iy & 255)] * 0.0245437; return Math.cos(a) * dx + Math.sin(a) * dy; };
  const n2 = (x, y) => {
    const X = Math.floor(x), Y = Math.floor(y), xf = x - X, yf = y - Y, u = fade(xf), v = fade(yf);
    const a = g(X, Y, xf, yf) + u * (g(X + 1, Y, xf - 1, yf) - g(X, Y, xf, yf));
    const b = g(X, Y + 1, xf, yf - 1) + u * (g(X + 1, Y + 1, xf - 1, yf - 1) - g(X, Y + 1, xf, yf - 1));
    return (a + v * (b - a)) * 1.45;
  };
  const fbm = (x, y, o = 5) => { let s = 0, a = 0.5, f = 1; for (let i = 0; i < o; i++) { s += a * n2(x * f, y * f); f *= 2.03; a *= 0.5; } return s; };
  const ridge = (x, y, o = 4) => { let s = 0, a = 0.5, f = 1; for (let i = 0; i < o; i++) { s += a * (1 - Math.abs(n2(x * f, y * f))); f *= 2.1; a *= 0.5; } return s; };
  return { n2, fbm, ridge };
}
const hash = (i, j, s) => { const v = Math.sin(i * 127.1 + j * 311.7 + s * 74.7) * 43758.5453; return v - Math.floor(v); };
function craters(x, z, cell, density, seed, depthK = 0.2) {
  let h = 0; const cx = Math.floor(x / cell), cz = Math.floor(z / cell);
  for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) {
    const a = cx + i, b = cz + j;
    if (hash(a, b, seed) > density) continue;
    const px = (a + hash(a, b, seed + 1)) * cell, pz = (b + hash(a, b, seed + 2)) * cell;
    const r = cell * (0.1 + 0.32 * hash(a, b, seed + 3) ** 2);
    const d = Math.hypot(x - px, z - pz) / r;
    if (d < 1) h += r * depthK * (d * d - 1);
    if (d < 2.2) h += r * depthK * 0.32 * Math.exp(-(((d - 1) / 0.28) ** 2));
  }
  return h;
}

// ------------------------------------------------------------------ the worlds
export const WORLDS = {
  Moon: {
    seed: 11, exposure: 0.95, g: 1.62, airless: true, sunSize: 0.0047, sunI: 3.6, sunEl: 0.42, sunCol: 0xffffff,
    ground: ['#8b8884', '#6a6865'], rock: '#5f5d5a', hemi: [0x202020, 0x302e2c, 0.12], earthInSky: true,
    height: (N, x, z) => 16 * N.fbm(x / 700, z / 700) + 5 * N.fbm(x / 160, z / 160, 4)
      + craters(x, z, 260, 0.55, 1) + craters(x, z, 75, 0.5, 2) + craters(x, z, 24, 0.42, 3),
    rocks: 2200, rockFlat: 0.7,
  },
  Mercury: {
    seed: 23, exposure: 0.85, g: 3.7, airless: true, sunSize: 0.0123, sunI: 7, sunEl: 0.28, sunCol: 0xfff6ea,
    ground: ['#7e766d', '#5b544d'], rock: '#56504a', hemi: [0x1a1a1a, 0x2a2622, 0.1],
    height: (N, x, z) => 26 * N.fbm(x / 900, z / 900) + 14 * N.ridge(x / 500, z / 500, 3) - 7
      + craters(x, z, 320, 0.6, 4) + craters(x, z, 90, 0.5, 5) + craters(x, z, 28, 0.4, 6),
    rocks: 1800, rockFlat: 0.7,
  },
  Mars: {
    seed: 37, exposure: 0.9, g: 3.71, sunSize: 0.0031, sunI: 2.6, sunEl: 0.55, sunCol: 0xfff1dc,
    sky: { zenith: [0.22, 0.13, 0.08], horizon: [0.60, 0.40, 0.25], sunset: [0.30, 0.45, 0.75], halo: [0.40, 0.55, 0.85], haloPow: 6, density: 1 },
    fog: 0.00032, ground: ['#a65a36', '#7e4128'], rock: '#3f312b', hemi: [0xc99a74, 0x5a2f1d, 0.55],
    height: (N, x, z) => 45 * N.fbm(x / 1300, z / 1300) + 14 * N.ridge(x / 420, z / 420, 4) - 7 + 2.5 * N.fbm(x / 60, z / 60, 3)
      + craters(x, z, 520, 0.3, 7, 0.14) + craters(x, z, 90, 0.18, 8, 0.12),
    rocks: 2600, rockFlat: 0.6,
  },
  Earth: {
    seed: 61, exposure: 0.9, g: 9.81, sunSize: 0.0047, sunI: 3.0, sunEl: 0.62, sunCol: 0xfff3df, size: 9000, edgeDrop: 1400, snow: 520,
    sky: { zenith: [0.06, 0.18, 0.50], horizon: [0.50, 0.66, 0.86], sunset: [0.95, 0.48, 0.22], halo: [1.0, 0.86, 0.62], haloPow: 10, density: 1 },
    fog: 0.00011, ground: ['#557a2e', '#3b5a22'], rock: '#6f6b66', hemi: [0x9cc4ff, 0x3a4a22, 0.75],
    height: (N, x, z) => { const d = Math.hypot(x, z), m = THREE.MathUtils.smoothstep(d, 380, 2600);
      return 5 * N.fbm(x / 260, z / 260) + 1.6 * N.fbm(x / 55, z / 55, 3) + m * (1250 * N.ridge(x / 1700 + 3, z / 1700 - 2, 5) - 330); },
    rocks: 900, rockFlat: 0.6,
  },
  Venus: {
    seed: 51, exposure: 1.15, g: 8.87, sunSize: 0.0, sunI: 0.9, sunEl: 0.9, sunCol: 0xffb070,
    sky: { zenith: [0.42, 0.26, 0.10], horizon: [0.72, 0.46, 0.20], sunset: [0.72, 0.46, 0.20], halo: [0.9, 0.6, 0.3], haloPow: 2, density: 1 },
    fog: 0.0016, ground: ['#8a6844', '#634a33'], rock: '#5a4532', hemi: [0xd08a45, 0x3a2414, 1.1],
    height: (N, x, z) => 9 * N.fbm(x / 1500, z / 1500) + 1.5 * N.fbm(x / 90, z / 90, 3),
    rocks: 2400, rockFlat: 0.22,
  },
};

// ------------------------------------------------------------------ textures
function detailTextures(seed) {
  const S = 256, N = makeNoise(seed + 99);
  const h = new Float32Array(S * S);
  // tileable: sample noise on a torus-like wrap by blending
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
    const u = x / S, v = y / S; let s = 0, a = 1, f = 4;
    for (let o = 0; o < 6; o++) {
      const P = f; // periodic gradient noise via wrapping lattice
      const xx = u * P, yy = v * P;
      const X = Math.floor(xx), Y = Math.floor(yy), fx = xx - X, fy = yy - Y;
      const lat = (i, j) => hash(((i % P) + P) % P, ((j % P) + P) % P, seed + o);
      const sm = (t) => t * t * (3 - 2 * t);
      const a0 = lat(X, Y), b0 = lat(X + 1, Y), c0 = lat(X, Y + 1), d0 = lat(X + 1, Y + 1);
      const n = a0 + (b0 - a0) * sm(fx) + (c0 - a0) * sm(fy) + (a0 - b0 - c0 + d0) * sm(fx) * sm(fy);
      s += a * n; a *= 0.55; f *= 2;
    }
    h[y * S + x] = s;
  }
  let mn = Infinity, mx = -Infinity; for (const v of h) { mn = Math.min(mn, v); mx = Math.max(mx, v); }
  const col = document.createElement('canvas'); col.width = col.height = S;
  const nor = document.createElement('canvas'); nor.width = nor.height = S;
  const ci = col.getContext('2d').createImageData(S, S), ni = nor.getContext('2d').createImageData(S, S);
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
    const i = y * S + x, v = (h[i] - mn) / (mx - mn);
    const c = 175 + v * 80; ci.data.set([c, c, c, 255], i * 4);
    const dx = h[y * S + ((x + 1) % S)] - h[y * S + ((x - 1 + S) % S)];
    const dy = h[((y + 1) % S) * S + x] - h[((y - 1 + S) % S) * S + x];
    const k = 3.2 / (mx - mn); const nx = -dx * k, ny = -dy * k, nz = 1, l = Math.hypot(nx, ny, nz);
    ni.data.set([(nx / l * 0.5 + 0.5) * 255, (ny / l * 0.5 + 0.5) * 255, (nz / l * 0.5 + 0.5) * 255, 255], i * 4);
  }
  col.getContext('2d').putImageData(ci, 0, 0); nor.getContext('2d').putImageData(ni, 0, 0);
  const mk = (c, srgb) => { const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; if (srgb) t.colorSpace = THREE.SRGBColorSpace; return t; };
  return { map: mk(col, true), normal: mk(nor, false) };
}

// ------------------------------------------------------------------ astronaut
// the astronaut lives in astronaut.js (detailed EVA suit)
export { createAstronaut };

// ------------------------------------------------------------------ sky dome (parametric scattering)
function createSkyDome(W, sunDir) {
  const s = W.sky || { zenith: [0, 0, 0], horizon: [0, 0, 0], sunset: [0, 0, 0], halo: [1, 1, 1], haloPow: 400, density: 0 };
  const mat = new THREE.ShaderMaterial({
    uniforms: {
      sunDir: { value: sunDir }, zenith: { value: new THREE.Vector3(...s.zenith) }, horizon: { value: new THREE.Vector3(...s.horizon) },
      sunset: { value: new THREE.Vector3(...s.sunset) }, halo: { value: new THREE.Vector3(...s.halo) },
      haloPow: { value: s.haloPow }, density: { value: s.density }, sunSize: { value: W.sunSize }, sunI: { value: W.sunI },
    },
    vertexShader: 'varying vec3 vDir; void main(){ vDir = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
    fragmentShader: `
      uniform vec3 sunDir, zenith, horizon, sunset, halo; uniform float haloPow, density, sunSize, sunI; varying vec3 vDir;
      void main(){
        vec3 d = normalize(vDir); vec3 L = normalize(sunDir);
        float h = d.y, alt = L.y;
        float day = smoothstep(-0.18, 0.22, alt);
        vec3 sky = mix(horizon, zenith, pow(clamp(h, 0.0, 1.0), 0.45));
        float dusk = (1.0 - smoothstep(0.0, 0.35, alt)) * smoothstep(-0.25, 0.02, alt);
        vec2 dh = normalize(d.xz + 1e-5), lh = normalize(L.xz + 1e-5);
        float toward = max(dot(dh, lh), 0.0);
        sky = mix(sky, sky * vec3(0.7, 0.55, 0.45), dusk * (1.0 - toward));
        float mu = max(dot(d, L), 0.0);
        vec3 col = sky * day * density * 1.0;
        col += halo * (pow(mu, haloPow) * (0.35 + dusk * 1.6) + pow(mu, haloPow * 12.0) * 0.6) * density * smoothstep(-0.2, 0.05, alt) * 0.8;
        col *= mix(0.35, 1.0, smoothstep(-0.3, 0.0, h));
        float disk = smoothstep(cos(sunSize * 1.15), cos(sunSize * 0.85), dot(d, L));
        col += vec3(1.0, 0.97, 0.92) * disk * sunI * 18.0 * (1.0 - density * 0.25);
        gl_FragColor = vec4(col, 1.0);
      }`,
    side: THREE.BackSide, depthWrite: false,
  });
  const m = new THREE.Mesh(new THREE.SphereGeometry(1000, 64, 32), mat); m.renderOrder = -3;
  return m;
}

// ------------------------------------------------------------------ build a surface
export function createSurface(bodyName, renderer) {
  const W = WORLDS[bodyName];
  const N = makeNoise(W.seed);
  const SIZE = W.size || 3200, SEG = 400, HALF = SIZE / 2;
  const H = (x, z) => {
    let h = W.height(N, x, z);
    const e = Math.max(Math.abs(x), Math.abs(z));
    const t = THREE.MathUtils.smoothstep(e, HALF * 0.72, HALF);
    return h - t * t * (W.edgeDrop || 260); // drop the far edge below the horizon
  };
  // flatten a landing pad at the origin
  const pad0 = W.height(N, 0, 0);
  const Hpad = (x, z) => { const d = Math.hypot(x, z); const k = THREE.MathUtils.smoothstep(d, 18, 45); return pad0 * (1 - k) + H(x, z) * k; };

  const sunDir = new THREE.Vector3(Math.cos(W.sunEl) * 0.8, Math.sin(W.sunEl), Math.cos(W.sunEl) * -0.6).normalize();

  // ---------- back scene: sky, stars, Earth in the lunar sky
  const back = new THREE.Scene();
  const backCam = new THREE.PerspectiveCamera(65, innerWidth / innerHeight, 1, 3e6);
  const dome = createSkyDome(W, sunDir); back.add(dome);
  if (W.airless) {
    const rel = relativityUniforms();
    back.add(createMilkyWay(rel));
    createStars(rel).then((s) => { s.material.uniforms.uScale.value = Math.min(devicePixelRatio, 1.5); back.add(s); });
  }
  if (W.earthInSky) {
    const t = new THREE.TextureLoader().load('textures/2k_earth_daymap.jpg'); t.colorSpace = THREE.SRGBColorSpace;
    const earth = new THREE.Mesh(new THREE.SphereGeometry(1660, 64, 32), new THREE.MeshStandardMaterial({ map: t, roughness: 1, emissive: 0x0a1428 }));
    earth.position.set(0.25, 0.62, -0.74).normalize().multiplyScalar(1e5);
    back.add(earth);
    const l = new THREE.DirectionalLight(0xffffff, 3); l.position.copy(sunDir); back.add(l);
    const glow = new THREE.Sprite(new THREE.SpriteMaterial({ color: new THREE.Color(0.25, 0.45, 1.0), blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, opacity: 0.35 }));
    glow.position.copy(earth.position); glow.scale.setScalar(4200); back.add(glow);
  }

  // ---------- front scene: terrain, rocks, lander, astronaut
  const scene = new THREE.Scene();
  const cam = new THREE.PerspectiveCamera(65, innerWidth / innerHeight, 0.1, 6000);
  if (W.fog) scene.fog = new THREE.FogExp2(new THREE.Color(...W.sky.horizon).multiplyScalar(0.95), W.fog);

  const tex = detailTextures(W.seed);
  const geo = new THREE.PlaneGeometry(SIZE, SIZE, SEG, SEG); geo.rotateX(-Math.PI / 2);
  const pos = geo.attributes.position;
  const colors = new Float32Array(pos.count * 3);
  const snowC = new THREE.Color('#eef3f8'), c1 = new THREE.Color(W.ground[0]), c2 = new THREE.Color(W.ground[1]), cr = new THREE.Color(W.rock), tmpC = new THREE.Color();
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i), z = pos.getZ(i);
    pos.setY(i, Hpad(x, z));
  }
  geo.computeVertexNormals();
  const nrm = geo.attributes.normal;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i), z = pos.getZ(i);
    const slope = 1 - nrm.getY(i);
    const patch = N.fbm(x / 450 + 7, z / 450 - 3, 4) * 0.5 + 0.5;
    tmpC.copy(c1).lerp(c2, THREE.MathUtils.clamp(patch * 1.3 - 0.15, 0, 1));
    tmpC.lerp(cr, THREE.MathUtils.smoothstep(slope, 0.12, 0.35));
    if (W.snow) tmpC.lerp(snowC, THREE.MathUtils.smoothstep(pos.getY(i) + N.n2(x / 90, z / 90) * 60, W.snow, W.snow + 90) * (1 - THREE.MathUtils.smoothstep(slope, 0.45, 0.75) * 0.6));
    const v = 0.9 + 0.2 * (N.n2(x / 23, z / 23) * 0.5 + 0.5);
    colors.set([tmpC.r * v, tmpC.g * v, tmpC.b * v], i * 3);
  }
  geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  const tile = W.size ? 26 : 9; // bigger worlds use a bigger detail tile (no shimmer on far mountains)
  for (const t of [tex.map, tex.normal]) t.repeat.set(SIZE / tile, SIZE / tile);
  const terrain = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ vertexColors: true, map: tex.map, normalMap: tex.normal, normalScale: new THREE.Vector2(1.4, 1.4), roughness: 0.97, metalness: 0 }));
  terrain.receiveShadow = true;
  scene.add(terrain);

  // rocks: a few hand-made shapes, thousands of copies
  const rnd = mulberry(W.seed * 7);
  const rockMat = new THREE.MeshStandardMaterial({ color: W.rock, roughness: 0.92, normalMap: tex.normal, normalScale: new THREE.Vector2(0.8, 0.8) });
  const variants = 4, per = Math.floor(W.rocks * 1.6 / variants);
  for (let k = 0; k < variants; k++) {
    let rg = mergeVertices(new THREE.IcosahedronGeometry(1, 3).deleteAttribute('normal').deleteAttribute('uv'));
    const rp = rg.attributes.position, vtx = new THREE.Vector3();
    const RN = makeNoise(W.seed + k * 13);
    for (let i = 0; i < rp.count; i++) {
      vtx.fromBufferAttribute(rp, i);
      const d = 1 + 0.38 * RN.fbm(vtx.x * 1.3 + vtx.z * 0.7 + k, vtx.y * 1.3 - vtx.z * 0.5, 3);
      vtx.multiplyScalar(d); vtx.y *= W.rockFlat; rp.setXYZ(i, vtx.x, vtx.y, vtx.z);
    }
    rg.computeVertexNormals();
    const inst = new THREE.InstancedMesh(rg, rockMat, per);
    const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), sc = new THREE.Vector3(), p = new THREE.Vector3();
    for (let i = 0; i < per; i++) {
      const a = rnd() * Math.PI * 2, r = 7 + Math.pow(rnd(), 1.7) * 1150; // denser near the landing site
      const x = Math.cos(a) * r, z = Math.sin(a) * r;
      const s = 0.06 + Math.pow(rnd(), 4.5) * 2.6;
      sc.set(s * (0.8 + rnd() * 0.5), s, s * (0.8 + rnd() * 0.5));
      q.setFromEuler(new THREE.Euler((rnd() - 0.5) * 0.4, rnd() * 6.28, (rnd() - 0.5) * 0.4));
      const clear = Math.min(Math.hypot(x, z) - 16, Math.hypot(x - 14, z - 9) - 3, Math.hypot(x - 40, z - 3) - 12); // keep pad, spawn and exhibit clear
      p.set(x, Hpad(x, z) - s * 0.3 - (clear < s * 1.6 ? 50 : 0), z);
      inst.setMatrixAt(i, m4.compose(p, q, sc));
    }
    inst.castShadow = true; inst.receiveShadow = true;
    scene.add(inst);
  }

  // light
  const sun = new THREE.DirectionalLight(W.sunCol, W.sunI);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  Object.assign(sun.shadow.camera, { left: -45, right: 45, top: 45, bottom: -45, near: 1, far: 400 });
  sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.04;
  scene.add(sun, sun.target);
  scene.add(new THREE.HemisphereLight(W.hemi[0], W.hemi[1], W.hemi[2]));

  // lander: the Ardent standing on its engine, with legs
  const lander = new THREE.Group();
  const ship = createShip();
  ship.group.rotation.x = Math.PI / 2;           // engine down, nose up
  ship.group.scale.setScalar(2.2);
  ship.group.position.y = 7.2 * 2.2 + 1.2;
  lander.add(ship.group);
  const legMat = new THREE.MeshStandardMaterial({ color: 0x8a9099, metalness: 0.8, roughness: 0.4 });
  for (let i = 0; i < 4; i++) {
    const a = i * Math.PI / 2 + Math.PI / 4;
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.25, 0.35, 15, 8), legMat);
    leg.position.set(Math.cos(a) * 6.2, 6.5, Math.sin(a) * 6.2);
    leg.rotation.z = Math.cos(a) * 0.45; leg.rotation.x = -Math.sin(a) * 0.45;
    leg.castShadow = true; lander.add(leg);
    const foot = new THREE.Mesh(new THREE.CylinderGeometry(1.2, 1.4, 0.4, 16), legMat);
    foot.position.set(Math.cos(a) * 9.4, 0.2, Math.sin(a) * 9.4); foot.castShadow = true; lander.add(foot);
  }
  lander.traverse((o) => { if (o.isMesh) { o.castShadow = true; } });
  scene.add(lander);
  const landerBase = new THREE.Vector3(0, pad0, 0);

  // ---- Georgian flags you plant stay here (saved in this browser, per world)
  const WIND = { Moon: 0, Mercury: 0, Mars: 1, Venus: 2, Earth: 1 }[bodyName] ?? 1;
  const FLAG_KEY = `farhome.flags.${bodyName}`;
  const flags = [];
  const saveFlags = () => { try { localStorage.setItem(FLAG_KEY, JSON.stringify(flags.map((f) => f.data))); } catch { /* storage blocked */ } };
  function addFlag(x, z, yaw, anim) {
    const f = createFlag(WIND), gy = Hpad(x, z) - 0.06;
    f.group.position.set(x, gy, z); f.group.userData.ground = gy; f.group.rotation.y = yaw;
    f.data = [+x.toFixed(2), +z.toFixed(2), +yaw.toFixed(3)];
    scene.add(f.group); flags.push(f); if (anim) f.plantAnim();
  }
  try { for (const [x, z, yaw] of JSON.parse(localStorage.getItem(FLAG_KEY) || '[]')) addFlag(x, z, yaw, false); } catch { /* none yet */ }

  // ---- museum pieces that live on this world (Perseverance on Mars, Eagle on the Moon)
  const surfEx = EXHIBITS.filter((e) => e.surface === bodyName).map((e) => ({ e, x: 40, z: 3, seen: false })); // just ahead of where you step out
  for (const sx of surfEx) loadExhibitModel(sx.e, 1).then((m) => {
    m.position.set(sx.x, Hpad(sx.x, sx.z) + m.userData.halfHeight - 0.05, sx.z); m.rotation.y = 2.3; scene.add(m); sx.model = m;
  });

  // dust kicked up at touchdown
  const dustN = 400, dustGeo = new THREE.BufferGeometry(), dustPos = new Float32Array(dustN * 3), dustVel = [];
  for (let i = 0; i < dustN; i++) { const a = Math.random() * 6.28, s = 4 + Math.random() * 14; dustVel.push([Math.cos(a) * s, 0.5 + Math.random() * 3, Math.sin(a) * s]); }
  dustGeo.setAttribute('position', new THREE.BufferAttribute(dustPos, 3));
  const puff = (() => { const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'); const r = g.createRadialGradient(32, 32, 0, 32, 32, 32); r.addColorStop(0, 'rgba(255,255,255,0.9)'); r.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = r; g.fillRect(0, 0, 64, 64); return new THREE.CanvasTexture(c); })();
  const dustMat = new THREE.PointsMaterial({ color: new THREE.Color(W.ground[0]).multiplyScalar(1.1), map: puff, size: 5, transparent: true, opacity: 0, depthWrite: false });
  const dust = new THREE.Points(dustGeo, dustMat); dust.frustumCulled = false; dust.visible = false; scene.add(dust);

  // VEGA's drone body: a hovering sphere with a glowing eye ring
  const drone = new THREE.Group();
  const dBody = new THREE.Mesh(new THREE.SphereGeometry(0.26, 32, 16), new THREE.MeshStandardMaterial({ color: 0x2b3038, metalness: 0.85, roughness: 0.3 }));
  const eyeMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(0.25, 0.9, 1.5) });
  const eye = new THREE.Mesh(new THREE.TorusGeometry(0.13, 0.025, 8, 32), eyeMat); eye.position.z = -0.235;
  const pupil = new THREE.Mesh(new THREE.CircleGeometry(0.05, 24), eyeMat); pupil.position.z = -0.255; pupil.rotation.y = Math.PI;
  const band = new THREE.Mesh(new THREE.TorusGeometry(0.265, 0.018, 8, 48), new THREE.MeshStandardMaterial({ color: 0xd9dde3, metalness: 0.6, roughness: 0.35 })); band.rotation.x = Math.PI / 2;
  for (const sgn of [-1, 1]) { const fin = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.03, 0.12), dBody.material); fin.position.x = sgn * 0.33; drone.add(fin); }
  drone.add(dBody, eye, pupil, band);
  drone.traverse((o) => { if (o.isMesh) o.castShadow = true; });
  const droneLight = new THREE.PointLight(0x6fd3ff, 0.6, 6, 2); drone.add(droneLight);
  scene.add(drone); drone.visible = false;
  let talkUntil = 0;

  // astronaut
  const astro = createAstronaut();
  scene.add(astro.root);
  const P = { pos: new THREE.Vector3(14, 0, 9), vy: 0, yaw: -1.7, camYaw: -1.7, camPitch: 0.18, camDist: 5.5, ground: true, fp: false, speed: 0 };
  P.pos.y = Hpad(P.pos.x, P.pos.z);

  // ---------- state machine: descend -> walk -> ascend
  let phase = 'descend', t = 0, dustT = -1;
  const DESCENT = 8;
  const jumpV = 2.6;

  function setSun(el) {
    sunDir.set(Math.cos(el) * 0.8, Math.sin(el), Math.cos(el) * -0.6).normalize();
    const day = THREE.MathUtils.smoothstep(sunDir.y, -0.12, 0.15);
    sun.intensity = W.sunI * day;
    renderer.toneMappingExposure = W.exposure * (W.airless ? 1 : 0.45 + 0.55 * day);
  }
  let sunEl = W.sunEl; setSun(sunEl);

  const api = {
    back, backCam, scene, cam, world: W,
    get phase() { return phase; },
    jumpHeight: (jumpV * jumpV) / (2 * W.g),
    nearLander: () => Math.hypot(P.pos.x - landerBase.x, P.pos.z - landerBase.z) < 16,
    distToLander: () => Math.hypot(P.pos.x - landerBase.x, P.pos.z - landerBase.z),
    timeStep(d) { sunEl = THREE.MathUtils.clamp(sunEl + d, -0.25, 1.45); setSun(sunEl); },
    get sunEl() { return sunEl; },
    setSunEl(el) { sunEl = THREE.MathUtils.clamp(el, -0.25, 1.45); setSun(sunEl); },
    autoReturn: false,
    zoom(d) { P.camDist = THREE.MathUtils.clamp(P.camDist + d, 1.8, 14); },
    flagCount: () => flags.length,
    plantFlag() {
      if (phase !== 'walk') return false;
      const fx = P.pos.x - Math.sin(P.yaw) * 1.4, fz = P.pos.z - Math.cos(P.yaw) * 1.4;
      addFlag(fx, fz, P.camYaw, true); saveFlags();
      return true;
    },
    surfaceExhibits: surfEx,
    nearExhibit() { return surfEx.find((sx) => Math.hypot(P.pos.x - sx.x, P.pos.z - sx.z) < 11) || null; },
    droneTalk(sec) { talkUntil = t + sec; },
    board() { if (phase === 'walk' && api.nearLander()) { phase = 'ascend'; t = 0; astro.root.visible = false; return true; } return false; },
    update(dt, inp) {
      t += dt;
      // lander animation
      let power = 0;
      if (phase === 'descend') {
        const u = Math.min(1, t / DESCENT);
        const e = 1 - Math.pow(1 - u, 2.6);
        lander.position.set(landerBase.x, landerBase.y + (1 - e) * 420, landerBase.z);
        power = 0.35 + (1 - u) * 0.65;
        astro.root.visible = false;
        if (u >= 1) { phase = 'land'; t = 0; dustT = 0; }
      } else if (phase === 'land') {
        lander.position.copy(landerBase); power = Math.max(0, 0.4 - t * 0.4);
        if (t > 1.6) { phase = 'walk'; astro.root.visible = true; }
      } else if (phase === 'ascend') {
        const u = Math.min(1, t / 6);
        lander.position.set(landerBase.x, landerBase.y + u * u * 600, landerBase.z);
        power = 1;
        if (t < 0.1) dustT = 0;
      } else lander.position.copy(landerBase);
      ship.update(t, power);
      for (const f of flags) f.update(dt);

      // dust burst
      if (dustT >= 0) {
        dustT += dt;
        for (let i = 0; i < dustN; i++) {
          const v = dustVel[i], spread = (1 - Math.exp(-dustT * 1.1)) / 1.1;
          dustPos[i * 3] = landerBase.x + v[0] * spread;
          dustPos[i * 3 + 1] = landerBase.y + 0.4 + v[1] * 1.2 * (1 - Math.exp(-dustT)) * Math.exp(-dustT * 0.35);
          dustPos[i * 3 + 2] = landerBase.z + v[2] * spread;
        }
        dustGeo.attributes.position.needsUpdate = true;
        dust.visible = true;
        dustMat.opacity = Math.max(0, 0.5 * (1 - dustT / 5));
        if (dustT > 5) { dustT = -1; dust.visible = false; }
      }

      // player
      if (phase === 'walk' && api.autoReturn) {
        const to = new THREE.Vector3(landerBase.x - P.pos.x, 0, landerBase.z - P.pos.z);
        if (to.length() < 14) { api.autoReturn = false; api.board(); }
        else {
          let d = Math.atan2(-to.x, -to.z) - P.camYaw; d = Math.atan2(Math.sin(d), Math.cos(d));
          P.camYaw += d * Math.min(1, dt * 3);
          inp = { ...inp, forward: Math.abs(d) < 0.8 ? 1 : 0.2, strafe: 0, run: true, lookX: 0, lookY: 0, jump: false };
        }
      }
      if (phase === 'walk') {
        P.camYaw -= inp.lookX; P.camPitch = THREE.MathUtils.clamp(P.camPitch + inp.lookY, -0.6, 1.1);
        const fwd = new THREE.Vector3(-Math.sin(P.camYaw), 0, -Math.cos(P.camYaw));
        const right = new THREE.Vector3(-fwd.z, 0, fwd.x);
        const move = fwd.multiplyScalar(inp.forward).addScaledVector(right, inp.strafe);
        const lowG = W.g < 4 ? 1.35 : 1;
        const target = Math.min(1, move.length()) * (inp.run ? 3.4 : 1.6) * lowG;
        P.speed += (target - P.speed) * Math.min(1, dt * (P.ground ? 6 : 1.5));
        if (move.lengthSq() > 0.001) { move.normalize(); P.yaw = Math.atan2(-move.x, -move.z); P.pos.addScaledVector(move, P.speed * dt); }
        if (inp.jump && P.ground) { P.vy = jumpV; P.ground = false; }
        P.vy -= W.g * dt; P.pos.y += P.vy * dt;
        const gh = Hpad(P.pos.x, P.pos.z);
        if (P.pos.y <= gh) { if (!P.ground && P.vy < -1.2) inp.onLand?.(); P.pos.y = gh; P.vy = 0; P.ground = true; }
        // don't walk through the museum pieces
        for (const sx of surfEx) { const ex = P.pos.x - sx.x, ez = P.pos.z - sx.z, el = Math.hypot(ex, ez), rr = sx.e.size * 0.42; if (el < rr) { P.pos.x = sx.x + ex / el * rr; P.pos.z = sx.z + ez / el * rr; } }
        // don't walk through the lander
        const dx = P.pos.x - landerBase.x, dz = P.pos.z - landerBase.z, dl = Math.hypot(dx, dz);
        if (dl < 5.5) { P.pos.x = landerBase.x + dx / dl * 5.5; P.pos.z = landerBase.z + dz / dl * 5.5; }
        const lim = HALF * 0.68; P.pos.x = THREE.MathUtils.clamp(P.pos.x, -lim, lim); P.pos.z = THREE.MathUtils.clamp(P.pos.z, -lim, lim);
        astro.root.position.copy(P.pos);
        let dy = P.yaw - astro.root.rotation.y; dy = Math.atan2(Math.sin(dy), Math.cos(dy));
        astro.root.rotation.y += dy * Math.min(1, dt * 10);
        astro.animate(dt, P.speed, !P.ground);
        if (inp.toggleView) P.fp = !P.fp;
        astro.root.visible = !P.fp;
      }

      // drone hovers beside the astronaut, eye on the camera; it brightens when VEGA talks
      if (phase === 'walk' || phase === 'ascend') {
        drone.visible = true;
        const side = new THREE.Vector3(Math.cos(P.camYaw), 0, -Math.sin(P.camYaw));
        const want = P.pos.clone().addScaledVector(side, 1.3).add(new THREE.Vector3(0, 2.2 + Math.sin(t * 1.7) * 0.12, 0));
        drone.position.lerp(want, Math.min(1, dt * 2.5));
        drone.lookAt(cam.position); drone.rotateY(Math.PI);
        const talking = t < talkUntil, k = talking ? 1.6 + Math.sin(t * 18) * 0.8 : 1;
        eyeMat.color.setRGB(0.25 * k, 0.9 * k, 1.5 * k); droneLight.intensity = talking ? 1.0 : 0.35;
      }

      // camera
      if (phase === 'walk') {
        const head = P.pos.clone().add(new THREE.Vector3(0, P.fp ? 1.62 : 1.5, 0));
        if (P.fp) {
          cam.position.copy(head);
          cam.rotation.set(-P.camPitch * 0.8, P.camYaw, 0, 'YXZ');
        } else {
          const dist = P.camDist;
          const off = new THREE.Vector3(Math.sin(P.camYaw) * Math.cos(P.camPitch), Math.sin(P.camPitch), Math.cos(P.camYaw) * Math.cos(P.camPitch)).multiplyScalar(dist);
          cam.position.copy(head).add(off);
          const gh = Hpad(cam.position.x, cam.position.z) + 0.5;
          if (cam.position.y < gh) cam.position.y = gh;
          cam.lookAt(head);
        }
      } else {
        // cinematic: watch the lander from where the astronaut will stand
        const eye = new THREE.Vector3(42, 0, 30); eye.y = Hpad(eye.x, eye.z) + 3;
        cam.position.lerp(eye, phase === 'descend' && t < 0.1 ? 1 : 0.05);
        cam.lookAt(lander.position.clone().add(new THREE.Vector3(0, 18, 0)));
      }
      backCam.quaternion.copy(cam.quaternion);
      dome.material.uniforms.sunDir.value.copy(sunDir);

      // shadows follow the player
      const focus = phase === 'walk' ? P.pos : landerBase;
      sun.target.position.copy(focus);
      sun.position.copy(focus).addScaledVector(sunDir, 200);
      return { power };
    },
    setAspect(a) { for (const c of [cam, backCam]) { c.aspect = a; c.updateProjectionMatrix(); } },
    dispose() {
      for (const s of [scene, back]) s.traverse((o) => { o.geometry?.dispose(); if (o.material) [].concat(o.material).forEach((m) => { m.map?.dispose(); m.normalMap?.dispose(); m.dispose(); }); });
    },
  };
  return api;
}
