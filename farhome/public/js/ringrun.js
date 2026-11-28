// RING RUN — a hover-kart race through the ice of Saturn's rings.
// Local units: metres. Local +Y = Saturn's pole (the ring plane is local XZ).
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js';
import { createAstronaut } from './surface.js';
import { createGuideRing } from './worlds.js';
import { georgianFlagTexture } from './flag.js';

function mulberry(a) { return () => { a |= 0; a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

// ------------------------------------------------------------------ the kart
export function createKart() {
  const kart = new THREE.Group();
  const paint = new THREE.MeshPhysicalMaterial({ color: 0x0c1a3d, metalness: 0.55, roughness: 0.22, clearcoat: 1, clearcoatRoughness: 0.08 });
  const stripe = new THREE.MeshStandardMaterial({ color: 0xff7a1a, emissive: 0xff5a00, emissiveIntensity: 0.9, roughness: 0.3 });
  const chrome = new THREE.MeshStandardMaterial({ color: 0xdfe5ee, metalness: 1, roughness: 0.12 });
  const dark = new THREE.MeshStandardMaterial({ color: 0x15171c, metalness: 0.4, roughness: 0.5 });
  const glow = new THREE.MeshBasicMaterial({ color: new THREE.Color(0.35, 2.2, 3.2) });
  const add = (geo, mat, x, y, z, parent = kart) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = true; parent.add(m); return m; };

  add(new RoundedBoxGeometry(1.45, 0.34, 2.6, 4, 0.14), paint, 0, 0.45, 0.1);                         // chassis
  const nose = add(new RoundedBoxGeometry(1.1, 0.2, 1.1, 4, 0.09), paint, 0, 0.42, -1.45); nose.rotation.x = 0.16;
  add(new THREE.BoxGeometry(1.5, 0.05, 0.28), stripe, 0, 0.36, -1.98);                                 // front splitter
  for (const sx of [-0.2, 0.2]) add(new THREE.BoxGeometry(0.13, 0.02, 3.6), stripe, sx, 0.625, -0.35); // racing stripes
  for (const sx of [-1, 1]) {
    const pod = add(new THREE.CapsuleGeometry(0.2, 2.0, 6, 16), chrome, sx * 0.86, 0.38, 0.15); pod.rotation.x = Math.PI / 2;
  }
  // hover pods instead of wheels, glowing underneath
  for (const [x, z] of [[-0.82, -1.0], [0.82, -1.0], [-0.82, 1.05], [0.82, 1.05]]) {
    add(new THREE.CylinderGeometry(0.28, 0.32, 0.2, 24), dark, x, 0.18, z);
    const g = add(new THREE.CircleGeometry(0.24, 24), glow, x, 0.075, z); g.rotation.x = Math.PI / 2;
  }
  const under = new THREE.PointLight(0x5fd6ff, 6, 5, 2); under.position.set(0, -0.1, 0); kart.add(under);
  // seat, roll hoop, spoiler
  add(new RoundedBoxGeometry(0.62, 0.5, 0.5, 3, 0.08), dark, 0, 0.82, 0.55);
  const hoop = add(new THREE.TorusGeometry(0.42, 0.045, 10, 24, Math.PI), chrome, 0, 0.62, 0.86);
  for (const sx of [-0.45, 0.45]) add(new THREE.BoxGeometry(0.05, 0.42, 0.06), chrome, sx, 0.84, 1.28);
  add(new THREE.BoxGeometry(1.6, 0.05, 0.36), paint, 0, 1.07, 1.3);
  add(new THREE.BoxGeometry(1.62, 0.02, 0.06), stripe, 0, 1.1, 1.47);
  // twin thrusters with plumes
  const plumeMat = new THREE.ShaderMaterial({
    uniforms: { power: { value: 0.4 }, boost: { value: 0 }, time: { value: 0 } },
    vertexShader: 'varying float vT; varying vec3 vN; varying vec3 vV; void main(){ vT = position.z; vec4 mv = modelViewMatrix * vec4(position,1.0); vN = normalize(normalMatrix*normal); vV = normalize(-mv.xyz); gl_Position = projectionMatrix * mv; }',
    fragmentShader: `uniform float power, boost, time; varying float vT; varying vec3 vN; varying vec3 vV;
      void main(){ float core = pow(abs(dot(normalize(vN), normalize(vV))), 1.6); float fade = pow(1.0 - clamp(vT, 0.0, 1.0), 1.4);
        vec3 c = mix(vec3(0.5, 1.6, 3.0), vec3(2.6, 0.6, 2.4), boost) * (0.85 + 0.15 * sin(time * 50.0 + vT * 20.0));
        gl_FragColor = vec4(c * core * fade * power * 2.0, 1.0); }`,
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
  });
  const plumes = [];
  for (const sx of [-0.42, 0.42]) {
    const n = add(new THREE.CylinderGeometry(0.17, 0.21, 0.42, 20, 1, true), chrome, sx, 0.5, 1.48); n.rotation.x = Math.PI / 2; n.material = chrome;
    const disc = add(new THREE.CircleGeometry(0.15, 20), glow, sx, 0.5, 1.6);
    const pl = new THREE.Mesh(new THREE.ConeGeometry(0.17, 1, 20, 1, true).translate(0, 0.5, 0).rotateX(Math.PI / 2), plumeMat);
    pl.position.set(sx, 0.5, 1.62); kart.add(pl); plumes.push(pl);
  }
  // headlights
  for (const sx of [-0.45, 0.45]) add(new THREE.SphereGeometry(0.07, 12, 8), new THREE.MeshBasicMaterial({ color: new THREE.Color(3, 3, 2.6) }), sx, 0.45, -2.0);
  // antenna with a Georgian pennant
  add(new THREE.CylinderGeometry(0.008, 0.012, 1.3, 6), chrome, 0.55, 1.35, 1.25);
  const pennant = add(new THREE.PlaneGeometry(0.42, 0.28, 8, 4).translate(0.21, 0, 0), new THREE.MeshStandardMaterial({ map: georgianFlagTexture(), side: THREE.DoubleSide }), 0.56, 1.86, 1.25);
  pennant.rotation.y = Math.PI / 2;
  // the pilot, sitting, with a bobbling helmet
  const pilot = createAstronaut();
  pilot.root.scale.setScalar(0.8); pilot.root.position.set(0, 0.0, 0.62); pilot.root.rotation.y = 0;
  kart.add(pilot.root);
  pilot.sit();
  const helmet = pilot.helmet;
  kart.traverse((o) => { if (o.isMesh) o.castShadow = true; });

  let bob = 0, bobV = 0;
  return {
    group: kart,
    update(t, dt, power, boost, jolt) {
      plumeMat.uniforms.power.value = 0.35 + power * 0.9 + boost * 0.6; plumeMat.uniforms.boost.value = boost; plumeMat.uniforms.time.value = t;
      for (const p of plumes) p.scale.set(1, 1, 0.4 + power * 1.0 + boost * 1.5);
      under.intensity = 5 + Math.sin(t * 9) * 1.2;
      // springy helmet: funny bobble when you hit things or boost
      bobV += (-bob * 60 - bobV * 6 + jolt * 40) * dt; bob += bobV * dt;
      helmet.position.y = 1.79 + bob * 0.08; helmet.rotation.z = bob * 0.4;
      pennant.rotation.x = Math.sin(t * 7) * 0.15;
    },
  };
}

// ------------------------------------------------------------------ the race
export function createRingRun({ sunDirLocal, saturnDirLocal, renderer }) {
  const scene = new THREE.Scene();
  const cam = new THREE.PerspectiveCamera(72, innerWidth / innerHeight, 0.1, 6000);
  const rnd = mulberry(77);

  // track: a wobbly loop through the ice, 14 gates
  const N = 14, Rt = 620, pts = [];
  for (let i = 0; i < N; i++) {
    const a = (i / N) * Math.PI * 2;
    const r = Rt + Math.sin(a * 3) * 120 + Math.cos(a * 5) * 50;
    pts.push(new THREE.Vector3(Math.cos(a) * r, Math.sin(a * 4) * 18, Math.sin(a) * r));
  }
  const curve = new THREE.CatmullRomCurve3(pts, true, 'centripetal');
  const gates = pts.map((p, i) => {
    const g = createGuideRing(9);
    const tan = curve.getTangentAt(i / N);
    g.mesh.position.copy(p); g.mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), tan);
    scene.add(g.mesh);
    return { g, p, n: tan.clone(), side: -1 };
  });

  // ice: chunks of all sizes, thick near the track (but never in the racing line)
  const env = (() => {
    const pm = new THREE.PMREMGenerator(renderer), s = new THREE.Scene();
    s.add(new THREE.Mesh(new THREE.SphereGeometry(100, 48, 24), new THREE.ShaderMaterial({
      side: THREE.BackSide, uniforms: { sd: { value: sunDirLocal.clone() }, sat: { value: saturnDirLocal.clone() } },
      vertexShader: 'varying vec3 d; void main(){ d = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
      fragmentShader: `uniform vec3 sd, sat; varying vec3 d; void main(){ vec3 n = normalize(d); float s = max(dot(n, sd), 0.0); float k = max(dot(n, sat), 0.0);
        vec3 c = vec3(0.01, 0.012, 0.02) + vec3(1.0, 0.95, 0.85) * (pow(s, 400.0) * 30.0) + vec3(0.9, 0.75, 0.5) * smoothstep(0.75, 0.95, k) * 0.9
          + vec3(0.6, 0.55, 0.5) * exp(-abs(n.y) * 18.0) * 0.25; gl_FragColor = vec4(c, 1.0); }`,
    })));
    return pm.fromScene(s, 0, 0.1, 1000).texture;
  })();
  scene.environment = env;
  const iceMat = new THREE.MeshPhysicalMaterial({ color: 0xe4efff, roughness: 0.14, metalness: 0.05, clearcoat: 1, clearcoatRoughness: 0.05, envMapIntensity: 1.6, emissive: 0x0b1a30, sheen: 0.4, sheenColor: 0x9fd0ff });
  const chunks = []; // [x, y, z, r]
  const corridorOK = (p, r) => { const t = closestT(p); return curve.getPointAt(t).distanceTo(p) > r + 10; };
  const sampleT = []; for (let i = 0; i < 400; i++) sampleT.push(curve.getPointAt(i / 400));
  function closestT(p) { let best = 0, bd = Infinity; for (let i = 0; i < 400; i++) { const d = sampleT[i].distanceToSquared(p); if (d < bd) { bd = d; best = i; } } return best / 400; }
  for (let i = 0; i < 4200; i++) {
    const t = rnd(), base = curve.getPointAt(t), tan = curve.getTangentAt(t), side = new THREE.Vector3(-tan.z, 0, tan.x).normalize();
    const r = 0.4 + Math.pow(rnd(), 3.2) * 13;
    const lat = (rnd() < 0.5 ? -1 : 1) * (12 + r + Math.pow(rnd(), 1.5) * 160);
    const p = base.clone().addScaledVector(side, lat).add(new THREE.Vector3(0, (rnd() - 0.5) * 70, 0));
    if (rnd() < 0.12) p.addScaledVector(side, -lat + (rnd() - 0.5) * 30); // a few chunks right in the lane: steer!
    if (!corridorOK(p, r * 0.6) && r > 2.5) continue;
    chunks.push([p.x, p.y, p.z, r]);
  }
  for (let i = 0; i < 2600; i++) { // the wider field, for depth
    const a = rnd() * Math.PI * 2, d = 200 + rnd() * 2600, r = 1 + Math.pow(rnd(), 3) * 30;
    const p = new THREE.Vector3(Math.cos(a) * d, (rnd() - 0.5) * 120, Math.sin(a) * d);
    if (corridorOK(p, r + 20)) chunks.push([p.x, p.y, p.z, r]);
  }
  const VAR = 5, m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), sc = new THREE.Vector3(), pv = new THREE.Vector3();
  for (let k = 0; k < VAR; k++) {
    let g = new THREE.IcosahedronGeometry(1, 2); g.deleteAttribute('normal'); g.deleteAttribute('uv'); g = mergeVertices(g);
    const pos = g.attributes.position, v = new THREE.Vector3();
    for (let i = 0; i < pos.count; i++) { v.fromBufferAttribute(pos, i); const n = 1 + 0.32 * Math.sin(v.x * (2.3 + k) + v.y * 3.1) * Math.cos(v.z * (2.7 - k * 0.3) + k); v.multiplyScalar(n); pos.setXYZ(i, v.x, v.y * (0.65 + k * 0.08), v.z); }
    g = g.toNonIndexed(); g.computeVertexNormals(); // faceted = crystalline ice
    const mine = chunks.filter((_, i) => i % VAR === k);
    const inst = new THREE.InstancedMesh(g, iceMat, mine.length);
    mine.forEach(([x, y, z, r], i) => { q.setFromEuler(new THREE.Euler(rnd() * 6, rnd() * 6, rnd() * 6)); inst.setMatrixAt(i, m4.compose(pv.set(x, y, z), q, sc.setScalar(r))); });
    scene.add(inst);
  }
  // glittering ice dust
  const dustN = 9000, dp = new Float32Array(dustN * 3);
  for (let i = 0; i < dustN; i++) { const a = rnd() * 6.283, d = rnd() * 1400; dp.set([Math.cos(a) * d, (rnd() - 0.5) * 90, Math.sin(a) * d], i * 3); }
  const dg = new THREE.BufferGeometry(); dg.setAttribute('position', new THREE.BufferAttribute(dp, 3));
  scene.add(new THREE.Points(dg, new THREE.PointsMaterial({ color: new THREE.Color(1.6, 1.7, 1.9), size: 0.35, transparent: true, opacity: 0.8, depthWrite: false, blending: THREE.AdditiveBlending })));

  // spatial grid for collisions
  const CELL = 30, grid = new Map(), key = (x, y, z) => `${Math.floor(x / CELL)},${Math.floor(y / CELL)},${Math.floor(z / CELL)}`;
  // register every chunk in EVERY cell its sphere (plus the kart's size) overlaps, so hits are never missed
  chunks.forEach((c) => {
    const r = c[3] + 2, lo = (v) => Math.floor((v - r) / CELL), hi = (v) => Math.floor((v + r) / CELL);
    for (let ix = lo(c[0]); ix <= hi(c[0]); ix++) for (let iy = lo(c[1]); iy <= hi(c[1]); iy++) for (let iz = lo(c[2]); iz <= hi(c[2]); iz++) {
      const kk = `${ix},${iy},${iz}`; if (!grid.has(kk)) grid.set(kk, []); grid.get(kk).push(c);
    }
  });
  // glowing racing line through all the gates
  {
    const n = 900, lp = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) { const p = curve.getPointAt(i / n); lp.set([p.x, p.y - 1.5, p.z], i * 3); }
    const lg = new THREE.BufferGeometry(); lg.setAttribute('position', new THREE.BufferAttribute(lp, 3));
    const dot = (() => { const c = document.createElement('canvas'); c.width = c.height = 32; const g = c.getContext('2d'); const rg = g.createRadialGradient(16, 16, 0, 16, 16, 16); rg.addColorStop(0, 'rgba(255,255,255,1)'); rg.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = rg; g.fillRect(0, 0, 32, 32); return new THREE.CanvasTexture(c); })();
    scene.add(new THREE.Points(lg, new THREE.PointsMaterial({ color: new THREE.Color(1.3, 0.75, 0.25), map: dot, size: 0.32, transparent: true, opacity: 0.9, depthWrite: false, blending: THREE.AdditiveBlending })));
  }

  // light
  const sun = new THREE.DirectionalLight(0xfff4e6, 3.2); sun.position.copy(sunDirLocal); scene.add(sun);
  const satLight = new THREE.DirectionalLight(0xd9b88a, 0.5); satLight.position.copy(saturnDirLocal); scene.add(satLight);
  scene.add(new THREE.AmbientLight(0x8fa4c0, 0.12));

  // kart + VEGA's drone alongside
  const kart = createKart(); scene.add(kart.group);
  const drone = new THREE.Mesh(new THREE.SphereGeometry(0.22, 24, 12), new THREE.MeshStandardMaterial({ color: 0x2b3038, metalness: 0.9, roughness: 0.3 }));
  const eye = new THREE.Mesh(new THREE.TorusGeometry(0.11, 0.022, 8, 24), new THREE.MeshBasicMaterial({ color: new THREE.Color(0.4, 1.6, 2.6) })); eye.position.z = -0.2; drone.add(eye);
  scene.add(drone);

  const start = curve.getPointAt(0.975), t0 = gates[0].p.clone().sub(start).setY(0).normalize(), yaw0 = Math.atan2(-t0.x, -t0.z); // face gate 1
  const K = { pos: start.clone(), quat: new THREE.Quaternion(), speed: 0, boost: 1, spin: 0, yawRate: 0, yaw: yaw0, pitch: 0, camYaw: yaw0, camPitch: 0, bank: 0, jolt: 0, hitCd: 0 };
  K.quat.setFromEuler(new THREE.Euler(0, yaw0, 0, 'YXZ'));
  const camPos = new THREE.Vector3();
  const load = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; } };
  const save = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* storage blocked */ } };
  const R = {
    phase: 'count', t: -3.5, gate: 0, hits: 0, time: 0, penalty: 0, medal: null, lastCount: 4,
    best: load('farhome.ringrun.best', null), bestSplits: load('farhome.ringrun.splits', []), splits: [],
    close: 0, orbs: 0, trace: [], traceT: 0, wrongT: 0, lastDist: Infinity, pending: [],
  };
  const qa = new THREE.Quaternion(), fwd = () => new THREE.Vector3(0, 0, -1).applyQuaternion(K.quat);

  // ---- boost orbs along the racing line (slightly off-centre: you have to steer for them)
  const orbGeo = new THREE.IcosahedronGeometry(0.9, 1), orbMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(2.2, 0.8, 3.0), wireframe: true });
  const haloTex = (() => { const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'); const r = g.createRadialGradient(32, 32, 0, 32, 32, 32); r.addColorStop(0, 'rgba(220,140,255,0.9)'); r.addColorStop(1, 'rgba(120,60,255,0)'); g.fillStyle = r; g.fillRect(0, 0, 64, 64); return new THREE.CanvasTexture(c); })();
  const orbs = [];
  for (let i = 0; i < 30; i++) {
    const t = (i + 0.5) / 30, p = curve.getPointAt(t), tan = curve.getTangentAt(t), side = new THREE.Vector3(-tan.z, 0, tan.x).normalize();
    p.addScaledVector(side, Math.sin(i * 2.1) * 6).add(new THREE.Vector3(0, Math.cos(i * 1.7) * 3, 0));
    const m = new THREE.Mesh(orbGeo, orbMat); m.position.copy(p);
    const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: haloTex, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true })); halo.scale.setScalar(4.5); m.add(halo);
    scene.add(m); orbs.push({ m, p, taken: false });
  }

  // ---- ghost kart: replays your best run
  const ghostTrace = load('farhome.ringrun.ghost', null);
  let ghost = null;
  if (ghostTrace?.length > 10) {
    ghost = createKart().group;
    ghost.traverse((o) => { if (o.isMesh) { o.material = new THREE.MeshBasicMaterial({ color: new THREE.Color(0.35, 0.9, 1.6), transparent: true, opacity: 0.22, depthWrite: false }); o.castShadow = false; } });
    ghost.traverse((o) => { if (o.isLight) o.intensity = 0; });
    scene.add(ghost);
  }

  // ---- speed streaks around the camera (a feeling of speed)
  const STREAKS = 90, sp = new Float32Array(STREAKS * 6), streakSeed = [];
  for (let i = 0; i < STREAKS; i++) streakSeed.push(new THREE.Vector3((Math.random() - 0.5) * 30, (Math.random() - 0.5) * 16, -Math.random() * 60));
  const sg = new THREE.BufferGeometry(); sg.setAttribute('position', new THREE.BufferAttribute(sp, 3));
  const streakMat = new THREE.LineBasicMaterial({ color: new THREE.Color(1.4, 1.6, 2.0), transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending });
  const streaks = new THREE.LineSegments(sg, streakMat); streaks.frustumCulled = false; scene.add(streaks);

  // put the kart back at the last gate it passed (or the start), facing the next one
  function respawn() {
    const from = R.gate > 0 ? gates[R.gate - 1].p.clone() : start.clone(), to = gates[Math.min(R.gate, N - 1)].p;
    const d = to.clone().sub(from).setY(0).normalize();
    K.pos.copy(from).addScaledVector(d, 4); K.yaw = K.camYaw = Math.atan2(-d.x, -d.z); K.pitch = 0; K.speed = 0; K.spin = 0; K.yawRate = 0;
    if (R.gate < N) gates[R.gate].side = -1;
    R.wrongT = 0; R.lastDist = Infinity;
  }

  return {
    scene, cam, R, gates, kart, respawn,
    get pos() { return K.pos; },
    setAspect(a) { cam.aspect = a; cam.updateProjectionMatrix(); },
    // inp: { turn, pitch, throttle, boost }   returns events for sounds/voice
    update(dt, inp, now) {
      const ev = {};
      R.t += dt;
      if (R.phase === 'count') {
        const c = Math.ceil(-R.t);
        if (c !== R.lastCount && c >= 0) { R.lastCount = c; ev.count = c; }
        if (R.t >= 0) { R.phase = 'race'; ev.go = true; }
      }
      const racing = R.phase === 'race';
      if (racing) R.time += dt;
      // arcade steering: yaw turns, the nose only climbs/dives while you hold it and levels itself
      // when you let go. No roll on the kart body — it can never end up on its side.
      const k = 1 - Math.exp(-dt * 6);
      const turn = Math.abs(inp.turn) < 0.12 ? 0 : inp.turn;           // dead zone: tiny phone tilts don't steer
      const climb = Math.abs(inp.pitch) < 0.15 ? 0 : inp.pitch;
      K.yawRate += ((-turn * 1.5 + K.spin) - K.yawRate) * k;
      K.spin *= Math.exp(-dt * 3);
      K.yaw += K.yawRate * dt;
      K.pitch += (climb * 0.42 - K.pitch) * Math.min(1, dt * 2.5);       // eases back to level on release
      if (K.pos.y > 38 && K.pitch > 0) K.pitch *= 0.9;                  // soft ceiling / floor of the ring layer
      if (K.pos.y < -38 && K.pitch < 0) K.pitch *= 0.9;
      K.quat.setFromEuler(new THREE.Euler(K.pitch, K.yaw, 0, 'YXZ'));
      const f = fwd();
      // gas / brake / boost — nothing moves unless you press gas
      const boosting = racing && inp.boost && K.boost > 0.02;
      K.boost = THREE.MathUtils.clamp(K.boost + (boosting ? -0.4 : 0.13) * dt, 0, 1);
      const want = !racing ? 0 : inp.throttle * 52 + (boosting ? 36 : 0);
      const decel = inp.brake ? 70 : 18;
      K.speed += THREE.MathUtils.clamp(want - K.speed, -decel * dt, (boosting ? 60 : 24) * dt);
      K.pos.addScaledVector(f, K.speed * dt);
      K.pos.y = THREE.MathUtils.clamp(K.pos.y, -45, 45);
      // collisions with ice — and "close calls" for skimming past without touching
      K.hitCd -= dt;
      const cell = grid.get(key(K.pos.x, K.pos.y, K.pos.z));
      if (cell) for (const c of cell) {
        const dx = K.pos.x - c[0], dy = K.pos.y - c[1], dz = K.pos.z - c[2], d = Math.hypot(dx, dy, dz), min = c[3] * 0.92 + 1.1;
        if (d < min) {
          const n = new THREE.Vector3(dx, dy, dz).divideScalar(d || 1);
          K.pos.addScaledVector(n, min - d);
          c.hit = true;
          if (K.hitCd <= 0) { K.hitCd = 0.6; K.speed *= 0.25; K.spin = (Math.random() < 0.5 ? -1 : 1) * (2.5 + Math.random() * 2); K.jolt = 1; R.hits++; R.penalty += 1.5; ev.hit = c[3]; }
        } else if (racing && d < min + 2.6 && K.speed > 25 && !c.near && c[3] > 1.2) {
          c.near = true; // counted once per chunk, confirmed a moment later if you didn't hit it
          R.pending.push({ c, at: R.t + 0.25 });
        }
      }
      for (let i = R.pending.length - 1; i >= 0; i--) {
        const p = R.pending[i]; if (R.t < p.at) continue;
        R.pending.splice(i, 1);
        if (!p.c.hit) { R.close++; K.boost = Math.min(1, K.boost + 0.12); ev.close = (ev.close || 0) + 1; }
      }
      // boost orbs
      for (const o of orbs) {
        if (o.taken) continue;
        o.m.rotation.y += dt * 2; o.m.rotation.x += dt * 1.3;
        if (racing && o.p.distanceTo(K.pos) < 4) { o.taken = true; o.m.visible = false; K.boost = Math.min(1, K.boost + 0.35); R.orbs++; ev.orb = true; }
      }
      // wrong-way detector: getting farther from the next gate for a while
      if (racing && R.gate < N) {
        const dNext = K.pos.distanceTo(gates[R.gate].p);
        R.wrongT = dNext > R.lastDist + 0.02 && dNext > 60 ? R.wrongT + dt : Math.max(0, R.wrongT - dt * 2);
        R.lastDist = dNext;
      }
      // record this run (for the ghost) ten times a second
      if (racing) { R.traceT += dt; if (R.traceT >= 0.1) { R.traceT = 0; R.trace.push([+K.pos.x.toFixed(1), +K.pos.y.toFixed(1), +K.pos.z.toFixed(1), +K.yaw.toFixed(2)]); } }
      if (ghost) {
        const gi = Math.min(ghostTrace.length - 1, Math.max(0, R.time / 0.1));
        const a = ghostTrace[Math.floor(gi)], b = ghostTrace[Math.min(ghostTrace.length - 1, Math.floor(gi) + 1)], f2 = gi % 1;
        ghost.position.set(a[0] + (b[0] - a[0]) * f2, a[1] + (b[1] - a[1]) * f2, a[2] + (b[2] - a[2]) * f2);
        ghost.rotation.set(0, a[3], 0); ghost.visible = R.phase !== 'count';
      }
      // gates
      if (racing && R.gate < N) {
        const g = gates[R.gate], off = K.pos.clone().sub(g.p), side = Math.sign(off.dot(g.n)), lat = off.clone().addScaledVector(g.n, -off.dot(g.n)).length();
        if (off.length() < 9.5 || (side > 0 && g.side < 0 && lat < 13)) {
          const split = R.time + R.penalty;
          R.splits[R.gate] = split;
          ev.gate = R.gate + 1;
          if (R.bestSplits[R.gate] != null) ev.split = split - R.bestSplits[R.gate]; // − = faster than your best
          K.boost = Math.min(1, K.boost + 0.1);
          R.gate++; R.lastDist = Infinity; R.wrongT = 0;
          if (R.gate < N) gates[R.gate].side = Math.sign(K.pos.clone().sub(gates[R.gate].p).dot(gates[R.gate].n)) || -1;
        }
        g.side = side || g.side;
        if (R.gate >= N) {
          R.phase = 'done'; ev.finish = true;
          R.time += R.penalty; // each ice hit costs 1.5 s
          R.medal = R.time <= 80 ? 'gold' : R.time <= 105 ? 'silver' : 'bronze';
          ev.newBest = !R.best || R.time < R.best;
          if (ev.newBest) { R.best = R.time; save('farhome.ringrun.best', R.time); save('farhome.ringrun.splits', R.splits); save('farhome.ringrun.ghost', R.trace); }
        }
      }
      gates.forEach((g, i) => g.g.setState(i < R.gate ? 'done' : i === R.gate ? 'next' : 'later', now, g.p.distanceTo(K.pos)));
      // model: a small visual lean into turns (looks fun, never affects steering), drone and camera
      K.bank += (-turn * 0.32 - K.spin * 0.08 - K.bank) * k;
      kart.group.position.copy(K.pos);
      kart.group.quaternion.copy(K.quat).multiply(qa.setFromEuler(new THREE.Euler(0, 0, K.bank)));
      kart.update(now, dt, K.speed / 62, boosting ? 1 : 0, K.jolt); K.jolt = 0;
      const flatF = new THREE.Vector3(-Math.sin(K.yaw), 0, -Math.cos(K.yaw));
      const dWant = K.pos.clone().addScaledVector(new THREE.Vector3(-flatF.z, 0, flatF.x), 2.4).add(new THREE.Vector3(0, 1.6 + Math.sin(now * 2) * 0.2, 0));
      drone.position.lerp(dWant, Math.min(1, dt * 4)); drone.lookAt(cam.position); drone.rotateY(Math.PI);
      // chase camera: follows heading smoothly, horizon always level
      K.camYaw += Math.atan2(Math.sin(K.yaw - K.camYaw), Math.cos(K.yaw - K.camYaw)) * Math.min(1, dt * 4);
      K.camPitch += (K.pitch * 0.6 - K.camPitch) * Math.min(1, dt * 3);
      const cf = new THREE.Vector3(-Math.sin(K.camYaw), 0, -Math.cos(K.camYaw));
      camPos.copy(K.pos).addScaledVector(cf, -6.2).add(new THREE.Vector3(0, 2.1 - K.camPitch * 4, 0));
      cam.position.lerp(camPos, Math.min(1, dt * 8));
      const lookAt = K.pos.clone().addScaledVector(cf, 9).add(new THREE.Vector3(0, 0.6 + K.camPitch * 6, 0));
      cam.up.set(0, 1, 0); cam.lookAt(lookAt);
      if (boosting) cam.rotation.z += (Math.random() - 0.5) * 0.004;
      cam.fov += (THREE.MathUtils.clamp(70 + K.speed * 0.28, 70, 94) - cam.fov) * Math.min(1, dt * 3); cam.updateProjectionMatrix();
      // speed streaks: short lines rushing past the camera, stronger when fast
      const camF = new THREE.Vector3(0, 0, -1).applyQuaternion(cam.quaternion), len = 0.6 + K.speed * 0.05;
      streakMat.opacity = THREE.MathUtils.clamp((K.speed - 35) / 60, 0, 0.4) + (boosting ? 0.15 : 0);
      for (let i = 0; i < STREAKS; i++) {
        const s = streakSeed[i]; s.z += K.speed * dt; if (s.z > 4) { s.z -= 64; s.x = (Math.random() - 0.5) * 30; s.y = (Math.random() - 0.5) * 16; if (Math.abs(s.x) < 2.5 && Math.abs(s.y) < 2) s.x += 5; }
        const a = s.clone().applyQuaternion(cam.quaternion).add(cam.position), b = a.clone().addScaledVector(camF, -len);
        sp.set([a.x, a.y, a.z, b.x, b.y, b.z], i * 6);
      }
      sg.attributes.position.needsUpdate = true;
      return { ev, speed: K.speed, boost: K.boost, boosting, next: R.gate < N ? gates[R.gate].p : null, wrongWay: R.wrongT > 2.5 };
    },
    dispose() { scene.traverse((o) => { o.geometry?.dispose(); if (o.material) [].concat(o.material).forEach((m) => m.dispose()); }); env.dispose(); },
  };
}
