// FARHOME — game engine: rendering, flight, navigation, story flow.
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { createStars, createMilkyWay, relativityUniforms } from './sky.js';
import { createShip } from './ship.js';
import { createGuideRing } from './worlds.js';
import { CHAPTERS, EREBUS_SKY, EREBUS_TINT, theoMessage } from './chapters.js';
import { Audio } from './audio.js';
import { gp, pollGamepad, setHelp, showHelp } from './gamepad.js';
const HELP_STD = 'Left stick: steer · <b>R2</b>: speed up · <b>L2</b>: slow down<br>□ hold: aim at target · ○ full stop · △ camera · ✕ skip story text';
const HELP_TWIN = '<b>Left stick</b>: steer · <b>Right stick ↑</b> faster · <b>↓</b> slower<br><b>R2</b> start / skip story text · <b>L2</b> full stop · press <b>left stick</b> (hold): aim at target · press <b>right stick</b>: camera';
let helpTwin = null;
setHelp(HELP_STD);

const $ = (id) => document.getElementById(id);
const params = new URLSearchParams(location.search);
const YEAR_MS = 3.15576e10;

// ================================================================ renderer
const renderer = new THREE.WebGLRenderer({ antialias: false, powerPreference: 'high-performance' });
const DPR = Math.min(window.devicePixelRatio, 1.5); // capped resolution keeps the GPU cool
renderer.setPixelRatio(DPR);
renderer.setSize(innerWidth, innerHeight);
renderer.toneMapping = THREE.ACESFilmicToneMapping;
$('view').appendChild(renderer.domElement);

const world = new THREE.Scene();
world.background = new THREE.Color(0);
const worldCam = new THREE.PerspectiveCamera(60, innerWidth / innerHeight, 0.05, 3e6);
const shipScene = new THREE.Scene();
const shipCam = new THREE.PerspectiveCamera(60, innerWidth / innerHeight, 0.1, 600);

const composer = new EffectComposer(renderer);
composer.renderTarget1.samples = composer.renderTarget2.samples = 4;
composer.addPass(new RenderPass(world, worldCam));
const shipPass = new RenderPass(shipScene, shipCam); shipPass.clear = false; shipPass.clearDepth = true;
composer.addPass(shipPass);
composer.addPass(new UnrealBloomPass(new THREE.Vector2(innerWidth, innerHeight), 0.75, 0.55, 0.9));
composer.addPass(new OutputPass());
addEventListener('resize', () => {
  for (const c of [worldCam, shipCam]) { c.aspect = innerWidth / innerHeight; c.updateProjectionMatrix(); }
  renderer.setSize(innerWidth, innerHeight); composer.setSize(innerWidth, innerHeight);
});

// ================================================================ sky + ship
const rel = relativityUniforms();
world.add(createMilkyWay(rel));
const starsReady = createStars(rel).then((s) => { s.material.uniforms.uScale.value = DPR; world.add(s); });

const ship = createShip(); shipScene.add(ship.group);
const shipSun = new THREE.DirectionalLight(0xfff3e6, 3.4); shipScene.add(shipSun);
shipScene.add(new THREE.AmbientLight(0x9fb4ff, 0.08));
const pmrem = new THREE.PMREMGenerator(renderer);
function buildEnv(lightDir, color) {
  const env = new THREE.Scene();
  env.add(new THREE.Mesh(new THREE.SphereGeometry(100, 48, 24), new THREE.ShaderMaterial({
    side: THREE.BackSide, uniforms: { sd: { value: lightDir.clone() }, c: { value: new THREE.Color(color) } },
    vertexShader: 'varying vec3 d; void main(){ d = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
    fragmentShader: `uniform vec3 sd; uniform vec3 c; varying vec3 d; void main(){ float s = max(dot(normalize(d), sd), 0.0);
      gl_FragColor = vec4(vec3(0.012,0.016,0.03) + c * (pow(s, 600.0) * 20.0 + pow(s, 8.0) * 0.12), 1.0); }`,
  })));
  if (shipScene.environment) shipScene.environment.dispose();
  shipScene.environment = pmrem.fromScene(env, 0, 0.1, 1000).texture;
}

// ================================================================ state
const S = {
  pos: new THREE.Vector3(), quat: new THREE.Quaternion(),
  speed: 0, throttle: 0, yawRate: 0, pitchRate: 0, bank: 0,
  years: 0, shipSec: 0, startMs: Date.now(),
  get earthMs() { return this.startMs + this.years * YEAR_MS + this.shipSec * 1000; },
  fxBeta: 0, fxBetaTarget: 0,
  locked: false, playing: false, view: 0,
};

// ================================================================ input
const keys = new Set();
addEventListener('keydown', (e) => {
  keys.add(e.code);
  if (e.code === 'KeyV') S.view = (S.view + 1) % 3;
  if (e.code === 'KeyC') { const img = document.querySelector('#connect img'); if (img) img.src = 'qr.svg?' + Date.now(); fetch('info.json').then((r) => r.json()).then((i) => { for (const el of document.querySelectorAll('.padUrl')) el.textContent = i.padUrl; }).catch(() => {}); $('connect').classList.toggle('hidden'); }
  if (e.code === 'KeyH') $('hud').classList.toggle('hidden');
  if (e.code === 'KeyM') Audio.toggleMusic();
  if (e.code === 'KeyN') Audio.toggleVoice();
  if (e.code === 'Space') { S.throttle = 0; kbThrottle = 0; e.preventDefault(); }
  if (/^Digit\d$/.test(e.code)) kbThrottle = (Number(e.code.slice(5)) || 10) / 10;
});
addEventListener('keyup', (e) => keys.delete(e.code));
let kbThrottle = 0;
const pad = { p: 0, r: 0, th: 0, al: false, at: 0 };
let ws;
function connectWs() {
  ws = new WebSocket(`${location.protocol === 'https:' ? 'wss' : 'ws'}://${location.host}/ws?role=game`);
  ws.onmessage = (e) => {
    let m; try { m = JSON.parse(e.data); } catch { return; }
    if (m.t === 'in') { pad.p = m.p; pad.r = m.r; pad.th = m.th; pad.al = !!m.al; pad.at = performance.now(); }
    if (m.t === 'btn' && m.b === 'view') S.view = (S.view + 1) % 3;
    if (m.t === 'btn' && m.b === 'ok') cardSkip?.();
    if (m.t === 'pads') {
      const on = m.n > 0;
      $('padStatus').textContent = on ? 'Phone connected' : 'Phone: press C to connect';
      $('padStatus').classList.toggle('on', on);
      if (on) $('connect').classList.add('hidden');
    }
  };
  ws.onclose = () => setTimeout(connectWs, 1500);
}
connectWs();
const sendPad = (o) => { if (ws && ws.readyState === 1) ws.send(JSON.stringify(o)); };
fetch('info.json').then((r) => r.json()).then((i) => { for (const el of document.querySelectorAll('.padUrl')) el.textContent = i.padUrl; }).catch(() => {});

// ================================================================ the game API used by chapters
let chapter = null, chapterIndex = -1, group = null, gen = 0;
let waiters = [], tickers = [], cubes = [];
let clock = 0;
let target = null; // { fn, label }
const tmp = new THREE.Vector3();

const G = {
  S,
  dev: params,
  stopShip() { S.throttle = 0; kbThrottle = 0; pad.th = 0; sendPad({ t: 'reset' }); },
  get group() { return group; },
  rel: (p) => tmp.copy(p).sub(S.pos).clone(),
  setPose(fwd, up) {
    const m = new THREE.Matrix4().lookAt(new THREE.Vector3(), fwd, up);
    S.quat.setFromRotationMatrix(m); camQ.copy(S.quat);
  },
  wait(sec) { const end = clock + sec; return G.until(() => clock >= end); },
  until(fn) { return new Promise((resolve) => waiters.push({ fn, resolve, gen })); },
  say(who, text, sec = 6) {
    $('who').textContent = who; $('say').textContent = text;
    Audio.say(who, text);
    $('dialog').classList.toggle('theo', who.startsWith('Theo'));
    $('dialog').classList.remove('hidden');
    clearTimeout(G._sayT); G._sayT = setTimeout(() => $('dialog').classList.add('hidden'), sec * 1000);
  },
  objective(text, fn, hint = '', label = 'TARGET') {
    $('objText').textContent = text; $('objHint').textContent = hint; $('objHint').classList.remove('flash');
    target = fn ? { fn, label } : null;
    offTargetSince = clock;
  },
  setTitle(num, name) { $('chapter').textContent = `Chapter ${num} · ${name}`; },
  addYears(y) { S.years += y; },
  theoAge: () => 10 + S.years,
  buzz(ms) { sendPad({ t: 'buzz', ms }); },
  zoneAlert(text) { $('zone').textContent = text ? `TIME DILATION ZONE · ${text}` : ''; $('zone').classList.toggle('hidden', !text); },

  // render the (empty) sky into a cubemap, so lensing shaders can bend it
  skyCube(rot, tint) {
    const rt = new THREE.WebGLCubeRenderTarget(1024, { type: THREE.HalfFloatType, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter });
    const cam = new THREE.CubeCamera(1, 4e6, rt);
    const saved = { rot: rel.uSkyRot.value.clone(), tint: rel.uTint.value.clone(), beta: rel.uBeta.value };
    rel.uSkyRot.value.copy(rot); rel.uTint.value.copy(tint); rel.uBeta.value = 0;
    if (group) group.visible = false;
    cam.update(renderer, world);
    if (group) group.visible = true;
    rel.uSkyRot.value.copy(saved.rot); rel.uTint.value.copy(saved.tint); rel.uBeta.value = saved.beta;
    cubes.push(rt);
    return rt.texture;
  },

  // fly through a chain of rings; resolves when the last one is passed
  flyRings(points, radius, text, hint) {
    const rings = points.map((p, i) => {
      const r = createGuideRing(radius);
      const next = points[i + 1] ? points[i + 1].clone().sub(p) : p.clone().sub(points[i - 1] || S.pos);
      const normal = next.normalize();
      r.mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), normal);
      group.add(r.mesh);
      return { r, p, normal, side: Math.sign(S.pos.clone().sub(p).dot(normal)) || -1 };
    });
    let idx = 0;
    G.objective(text, () => points[Math.min(idx, points.length - 1)], hint, `RING 1/${points.length}`);
    return new Promise((resolve) => {
      const myGen = gen;
      tickers.push(() => {
        if (myGen !== gen || idx >= rings.length) return true;
        rings.forEach((x, i) => { x.r.setState(i < idx ? 'done' : i === idx ? 'next' : 'later', clock, S.pos.distanceTo(x.p)); x.r.mesh.position.copy(G.rel(x.p)); });
        const cur = rings[idx];
        const off = S.pos.clone().sub(cur.p);
        const side = Math.sign(off.dot(cur.normal));
        const lateral = off.clone().addScaledVector(cur.normal, -off.dot(cur.normal)).length();
        const passed = off.length() < radius || (side !== cur.side && side > 0 && lateral < radius * 2.2);
        cur.side = side || cur.side;
        if (passed) {
          idx++; G.buzz(25); Audio.ping(idx >= rings.length ? 1320 : 990);
          if (idx < rings.length) { target.label = `RING ${idx + 1}/${rings.length}`; rings[idx].side = Math.sign(S.pos.clone().sub(rings[idx].p).dot(rings[idx].normal)) || -1; }
          else { rings.forEach((x) => x.r.setState('done', clock)); resolve(); return true; }
        }
        return false;
      });
    });
  },

  // point at a far target, go full thrust, engage the cruise drive, cut to the next chapter
  async cruiseTo(fn, label, { lines, years, next }) {
    const aligned = (lim) => tmp.copy(fn()).sub(S.pos).normalize().dot(fwd()) > lim;
    G.objective(`Hold ALIGN to point at ${label[0] + label.slice(1).toLowerCase()}`, fn, 'Phone: hold ALIGN · Keyboard: hold F', label);
    await G.until(() => aligned(0.995));
    G.objective('Push THRUST to FULL — engage the cruise drive', fn, 'Keep pointing at the target', label);
    await G.until(() => S.throttle > 0.95 && aligned(0.97));
    S.locked = true; S.lockTarget = fn; S.fxBetaTarget = 0.96;
    G.objective('Cruise drive engaged', fn, '', label);
    G.say('VEGA', 'Cruise drive engaged. Watch the stars — they crowd ahead of us when we approach light speed.', 5);
    G.buzz([100, 50, 300]);
    Audio.whoosh(6);
    await G.wait(5);
    await G.transition({ lines, next, years });
  },

  async transition({ lines, next, years = 0, flash = false }) {
    await card(lines, { white: flash, onBlack: () => { S.years += years; loadChapter(next); } });
  },

  async ending() {
    S.locked = true; S.lockTarget = () => new THREE.Vector3();
    const age = Math.floor(G.theoAge());
    const shipMin = Math.floor(S.shipSec / 60);
    await card([
      { t: 'FARHOME', c: 'big' },
      'The Ardent touches down on a shore of dark green forest.',
      'Among the beacon\'s data, one last message from Earth — older than you can bear to think about.',
      { t: `"${theoMessage(age)}"`, c: 'quote' },
      { t: `— Theo, recorded at age ${age}`, c: 'small' },
    ], { hold: true, onBlack: () => {} });
    await card([
      { t: 'Journey complete', c: 'big' },
      `You lived ${shipMin} minutes of this journey. Earth lived ${S.years.toFixed(1)} years.`,
      'That isn\'t science fiction. Time really does run slower when you move fast, or sit deep in gravity — GPS satellites correct for it every day.',
      { t: 'Made with real data: HYG star catalog · Solar System Scope / NASA imagery · live orbital positions', c: 'small' },
      { t: 'PLAY AGAIN', c: 'button' },
    ], { hold: true });
  },
};
const fwd = () => new THREE.Vector3(0, 0, -1).applyQuaternion(S.quat);
let offTargetSince = 0;
let cardSkip = null;
let cardOpen = false;

// full-screen story card; resolves when finished (or skipped)
function card(lines, { white = false, onBlack = null, hold = false } = {}) {
  cardOpen = true;
  return new Promise((resolve) => {
    const el = $('card');
    el.className = white ? 'white' : '';
    el.innerHTML = '';
    let done = false, timers = [];
    const ps = lines.map((l) => {
      const o = typeof l === 'string' ? { t: l } : l;
      if (o.c === 'button') { const b = document.createElement('button'); b.textContent = o.t; b.onclick = () => location.reload(); el.appendChild(b); return b; }
      const p = document.createElement('p'); p.textContent = o.t; if (o.c) p.className = o.c; el.appendChild(p); return p;
    });
    const skip = document.createElement('div'); skip.className = 'skip'; skip.textContent = 'click to continue'; el.appendChild(skip);
    setTimeout(() => { if (white) el.className = ''; onBlack?.(); }, 1300);
    ps.forEach((p, i) => timers.push(setTimeout(() => p.classList.add('on'), 1400 + i * 2300)));
    const finish = () => {
      if (done) return; done = true; timers.forEach(clearTimeout); cardSkip = null; cardOpen = false;
      if (!hold || lines.at(-1)?.c !== 'button') el.classList.add('hidden');
      resolve();
    };
    const total = 1400 + ps.length * 2300 + 2200;
    if (!hold) timers.push(setTimeout(finish, total));
    let clicks = 0;
    cardSkip = () => { clicks++; if (clicks === 1 && ps.some((p) => !p.classList.contains('on'))) ps.forEach((p) => p.classList.add('on')); else finish(); };
    el.onclick = (e) => { if (e.target.tagName !== 'BUTTON') cardSkip?.(); };
    requestAnimationFrame(() => el.classList.remove('hidden'));
  });
}

function disposeGroup(g) {
  g.traverse((o) => { o.geometry?.dispose(); if (o.material) [].concat(o.material).forEach((m) => m.dispose()); });
  world.remove(g);
}

function loadChapter(i) {
  gen++; waiters = []; tickers = []; target = null;
  if (group) disposeGroup(group);
  cubes.forEach((c) => c.dispose()); cubes = [];
  group = new THREE.Group(); world.add(group);
  chapterIndex = i;
  const erebusSky = i >= 2;
  rel.uSkyRot.value.copy(erebusSky ? EREBUS_SKY : new THREE.Matrix3());
  rel.uTint.value.copy(erebusSky ? EREBUS_TINT : new THREE.Vector3(1, 1, 1));
  S.speed = 0; S.throttle = 0; kbThrottle = 0; S.locked = false; S.fxBetaTarget = 0; S.fxBeta = 0;
  sendPad({ t: 'reset' });
  sendPad({ t: 'mode', align: ['ALIGN', 'hold to aim at target'], act: null, ok: 'NEXT ▸', thr: 'FULL' });
  G.objective('', null);
  $('dialog').classList.add('hidden');
  chapter = CHAPTERS[i](G);
  G.setTitle(...chapter.title);
  G.zoneAlert(null);
  shipSun.color.set(chapter.lightColor);
  buildEnv(chapter.light(), chapter.lightColor);
  const myGen = gen;
  chapter.script().catch((e) => console.error(e)).finally(() => { if (myGen === gen) {} });
}

// ================================================================ start
starsReady.then(() => { $('begin').disabled = false; $('begin').textContent = 'BEGIN'; });
$('begin').onclick = async () => {
  Audio.init();
  $('intro').classList.add('hidden');
  $('connect').classList.add('hidden');
  const dev = params.get('ch');
  if (dev != null) {
    S.years = [0, 2.1, 2.1, 59][+dev] || 0;
    loadChapter(+dev); S.playing = true; $('hud').classList.remove('hidden'); return;
  }
  await card([
    'Earth, 2071.',
    'The air is thinning. Every year there is a little less of it to breathe.',
    'Forty years ago, something appeared beside Saturn — a sphere that looks into another galaxy. They call it the Gate.',
    'Probes went through. One of them is still calling, from a world near a black hole.',
    'You are the pilot of the Ardent. Your son Theo is ten years old.',
    { t: 'You promised him you would come back.', c: 'quote' },
  ], { onBlack: () => loadChapter(0) });
  S.playing = true;
  $('hud').classList.remove('hidden');
};

// ================================================================ main loop
const camQ = new THREE.Quaternion();
const VIEWS = [
  { off: new THREE.Vector3(0, 5.2, 27), tilt: -0.14 },
  { off: new THREE.Vector3(0, 9, 52), tilt: -0.14 },
  { off: new THREE.Vector3(0, 1.2, -9.5), tilt: 0 },
];
const qa = new THREE.Quaternion();
let last = performance.now(), hudT = 0, alertUntil = 0, lastYearsShown = -1;

window.FARHOME = { S, G };
function frame(now) {
  requestAnimationFrame(frame);
  if (now - last < 1000 / 61) return;              // cap at 60 fps
  const dt = Math.min((now - last) / 1000, 0.05);
  last = now;
  // ---------------- game controller buttons
  pollGamepad();
  if (gp.live) {
    // Twin USB pad: right stick = buttons 1-4 (↑ faster, ↓ slower, → aim, ← camera), R2 = go / skip, L2 = stop
    const B = gp.twin ? { go: ['r2', 'start'], view: 'r3', stop: 'l2' } : { go: ['cross', 'start'], view: 'triangle', stop: 'circle' };
    if (gp.twin !== helpTwin) { helpTwin = gp.twin; setHelp(gp.twin ? HELP_TWIN : HELP_STD); showHelp(); }
    if (B.go.some((b) => gp.down.has(b))) { if (!$('intro').classList.contains('hidden')) { if (!$('begin').disabled) $('begin').click(); } else cardSkip?.(); }
    if (gp.down.has(B.view)) S.view = (S.view + 1) % 3;
    if (gp.held.has(B.stop)) { S.throttle = 0; kbThrottle = 0; }
    if (!gp.twin && (gp.down.has('l3') || gp.down.has('r3'))) showHelp();
  }
  if (!chapter) { composer.render(); return; }
  if (!cardOpen) clock += dt;
  if (S.playing && !cardOpen) S.shipSec += dt;

  // ---------------- input (+pitch = nose up, +turn = right)
  const padLive = now - pad.at < 600;
  let pitch = 0, turn = 0, align = keys.has('KeyF');
  if (keys.has('ArrowUp')) pitch += 1; if (keys.has('ArrowDown')) pitch -= 1;
  if (keys.has('ArrowLeft') || keys.has('KeyA')) turn -= 1; if (keys.has('ArrowRight') || keys.has('KeyD')) turn += 1;
  if (keys.has('KeyW')) kbThrottle = Math.min(1, kbThrottle + dt * 0.5);
  if (keys.has('KeyS')) kbThrottle = Math.max(0, kbThrottle - dt * 0.8);
  if (gp.live) { // R2 opens the throttle, L2 closes it; it stays where you leave it
    kbThrottle = THREE.MathUtils.clamp(kbThrottle + (gp.rt * 0.7 - gp.lt * 1.1) * dt, 0, 1);
    pitch -= gp.ly; turn += gp.lx; align ||= gp.held.has(gp.twin ? 'l3' : 'square');
  }
  if (padLive) { pitch += pad.p; turn += pad.r; align ||= pad.al; S.throttle = pad.th; kbThrottle = pad.th; } else S.throttle = kbThrottle;
  pitch = THREE.MathUtils.clamp(pitch, -1, 1); turn = THREE.MathUtils.clamp(turn, -1, 1);
  if (S.locked || !S.playing || cardOpen) { pitch = 0; turn = 0; }

  // ---------------- rotation: yaw + pitch in the ship's own frame, auto-levelled
  const k = 1 - Math.exp(-dt * 5);
  S.yawRate += (-turn * 0.8 - S.yawRate) * k;
  S.pitchRate += (pitch * 0.65 - S.pitchRate) * k;
  qa.setFromEuler(new THREE.Euler(S.pitchRate * dt, S.yawRate * dt, 0, 'YXZ'));
  S.quat.multiply(qa);
  const f = fwd();
  const cUp = chapter.up();
  const right = new THREE.Vector3().crossVectors(f, cUp);
  if (right.lengthSq() > 0.04) {
    const wantUp = right.normalize().clone().cross(f);
    const curUp = new THREE.Vector3(0, 1, 0).applyQuaternion(S.quat);
    const ang = Math.atan2(f.dot(new THREE.Vector3().crossVectors(curUp, wantUp)), curUp.dot(wantUp));
    S.quat.premultiply(qa.setFromAxisAngle(f, ang * Math.min(1, dt * 2)));
  }
  // auto-align toward the target
  const tgt = S.locked ? S.lockTarget : target && align ? target.fn : null;
  if (tgt) {
    const want = tmp.copy(tgt()).sub(S.pos).normalize();
    const axis = new THREE.Vector3().crossVectors(f, want);
    const ang = Math.acos(THREE.MathUtils.clamp(f.dot(want), -1, 1));
    if (ang > 1e-4) {
      if (axis.lengthSq() < 1e-8) axis.set(0, 1, 0).applyQuaternion(S.quat);
      S.quat.premultiply(qa.setFromAxisAngle(axis.normalize(), Math.min(ang, dt * 1.3)));
    }
  }
  S.quat.normalize();

  // ---------------- speed
  const vmax = chapter.vmax;
  const want = S.locked ? vmax : vmax * Math.pow(S.throttle, 1.6);
  const accel = want > S.speed ? vmax * 0.6 : vmax * 1.4;
  S.speed += THREE.MathUtils.clamp(want - S.speed, -accel * dt, accel * dt);
  S.pos.addScaledVector(fwd(), S.speed * dt);

  // ---------------- collisions
  for (const [c, r] of chapter.solids()) {
    const m = r * 0.02 + 0.4;
    if (S.pos.distanceTo(c) < r + m) {
      S.pos.sub(c).setLength(r + m).add(c);
      if (now > alertUntil) { alertUntil = now + 2500; S.speed *= 0.4; G.buzz([80, 60, 80]); }
    }
  }
  $('alert').textContent = 'PULL UP — TOO CLOSE';
  $('alert').classList.toggle('hidden', now > alertUntil);

  // ---------------- relativity effect (cruise / slingshot)
  S.fxBeta += (S.fxBetaTarget - S.fxBeta) * Math.min(1, dt * 0.6);
  rel.uDir.value.copy(fwd()); rel.uBeta.value = S.fxBeta; rel.uGamma.value = 1 / Math.sqrt(1 - S.fxBeta ** 2);

  // ---------------- chapter + story
  chapter.update(dt, clock);
  for (let i = tickers.length - 1; i >= 0; i--) if (tickers[i]()) tickers.splice(i, 1);
  for (let i = waiters.length - 1; i >= 0; i--) {
    const w = waiters[i];
    if (w.gen !== gen) { waiters.splice(i, 1); continue; }
    if (w.fn()) { waiters.splice(i, 1); w.resolve(); }
  }

  // ---------------- cameras & ship
  camQ.slerp(S.quat, 1 - Math.exp(-dt * 5));
  const v = VIEWS[S.view];
  const shake = S.fxBeta * 0.004;
  shipCam.position.copy(v.off).applyQuaternion(camQ);
  shipCam.quaternion.copy(camQ).multiply(qa.setFromEuler(new THREE.Euler(v.tilt + (Math.random() - 0.5) * shake, (Math.random() - 0.5) * shake, 0)));
  S.bank += (-turn * 0.55 - S.bank) * k;
  ship.group.quaternion.copy(S.quat).multiply(qa.setFromEuler(new THREE.Euler(S.pitchRate * 0.15, 0, S.bank)));
  ship.group.visible = S.view !== 2;
  worldCam.quaternion.copy(shipCam.quaternion);
  worldCam.updateMatrixWorld();
  const L = chapter.light(); shipSun.position.copy(L);
  ship.update(now / 1000, Math.max(S.speed / vmax, 0.04));
  Audio.setThrottle(S.locked ? 1 : S.speed / vmax);
  Audio.setIntensity(chapterIndex === 2 ? (S.fxBetaTarget > 0 ? 1 : 0.5) : S.locked ? 0.6 : 0);

  // ---------------- HUD
  updateTarget(f);
  const kms = S.speed * chapter.kmPerUnit;
  $('speed').textContent = S.fxBeta > 0.05 ? `${S.fxBeta.toFixed(3)} c` : kms < 1000 ? `${kms.toFixed(0)} km/s` : `${Math.round(kms).toLocaleString('en-US')} km/s`;
  $('thrBar').style.width = `${(S.speed / vmax) * 100}%`;
  $('thrSet').style.left = `calc(${S.throttle * 100}% - 1px)`;
  if (Math.abs(S.years - lastYearsShown) > 0.004) {
    $('years').textContent = fmtYears(S.years);
    $('theo').textContent = Math.floor(G.theoAge());
    if (lastYearsShown >= 0 && S.years - lastYearsShown > 0.02) { $('years').classList.remove('pulse'); void $('years').offsetWidth; $('years').classList.add('pulse'); }
    lastYearsShown = S.years;
  }
  const m = Math.floor(S.shipSec / 60), s = Math.floor(S.shipSec % 60);
  $('shipTime').textContent = `${m}:${String(s).padStart(2, '0')}`;
  hudT += dt;
  if (hudT > 0.2) {
    hudT = 0;
    sendPad({ t: 'hud', v: $('speed').textContent, obj: $('objText').textContent, tgt: !!target });
  }
  composer.render();
}
requestAnimationFrame(frame);

function fmtYears(y) {
  if (y < 1 / 12) return `${Math.floor(y * 365.25)} days`;
  const yy = Math.floor(y), mo = Math.floor((y - yy) * 12);
  return yy ? `${yy} yr ${mo} mo` : `${mo} months`;
}

// target diamond on screen, or an arrow at the edge pointing to it
function updateTarget(f) {
  const el = $('target');
  if (!target) { el.classList.add('hidden'); return; }
  el.classList.remove('hidden');
  const p = target.fn();
  const relp = p.clone().sub(S.pos);
  const dist = relp.length();
  const c = relp.clone().applyMatrix4(worldCam.matrixWorldInverse);
  const behind = c.z > 0;
  c.applyMatrix4(worldCam.projectionMatrix);
  let x = behind ? -c.x : c.x, y = behind ? -c.y : c.y;
  const edge = behind || Math.abs(x) > 0.9 || Math.abs(y) > 0.85;
  if (edge) { const s = 0.85 / Math.max(Math.abs(x), Math.abs(y), 1e-6); x *= s; y *= s; if (behind && Math.abs(x) < 0.2 && Math.abs(y) < 0.2) y = -0.85; }
  el.classList.toggle('edge', edge);
  const sx = (x * 0.5 + 0.5) * innerWidth, sy = (-y * 0.5 + 0.5) * innerHeight;
  el.style.transform = `translate(${sx}px, ${sy}px)`;
  el.querySelector('.arrow').style.transform = `rotate(${Math.atan2(x, y)}rad)`;
  $('tLabel').textContent = target.label;
  $('tDist').textContent = fmtDist(dist * chapter.kmPerUnit);
  // nudge players who are lost
  const facing = relp.normalize().dot(f);
  if (facing > 0.8) offTargetSince = clock;
  if (clock - offTargetSince > 6 && !$('objHint').classList.contains('flash')) {
    $('objHint').textContent = 'Lost? Hold ALIGN on the phone (or F) to turn toward the target';
    $('objHint').classList.add('flash');
  }
}
function fmtDist(km) {
  if (km < 1e4) return `${Math.round(km).toLocaleString('en-US')} km`;
  if (km < 1e8) return `${(km / 1e3).toFixed(0)}k km`;
  return `${(km / 1.496e8).toFixed(2)} AU`;
}
