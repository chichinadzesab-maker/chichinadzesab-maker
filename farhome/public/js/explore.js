// FARHOME · Solar System Explorer — fly anywhere, warp between planets, land and walk.
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { createStars, createMilkyWay, relativityUniforms } from './sky.js';
import { createShip } from './ship.js';
import { createEarth, createMoon, createSun } from './bodies.js';
import { createSaturn } from './worlds.js';
import { BODIES, helioAU, createTexturedPlanet, createDot } from './planets.js';
import { createSurface, WORLDS } from './surface.js';
import { AU, C, KM_PER_UNIT, moonPosition, earthRotation, SUN_R } from './astro.js';
import { Audio } from './audio.js';
import { createVega } from './vega.js';
import { EXHIBITS, exhibitById, loadExhibitModel } from './museum.js';
import { createRingRun } from './ringrun.js';
import { gp, pollGamepad, setHelp, showHelp } from './gamepad.js';

const $ = (id) => document.getElementById(id);
const V = (a) => new THREE.Vector3(a[0], a[1], a[2]);

// ================================================================ renderer
const renderer = new THREE.WebGLRenderer({ antialias: false, powerPreference: 'high-performance' });
const DPR = Math.min(devicePixelRatio, 1.5);
renderer.setPixelRatio(DPR);
renderer.setSize(innerWidth, innerHeight);
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
$('view').appendChild(renderer.domElement);

const world = new THREE.Scene(); world.background = new THREE.Color(0);
const worldCam = new THREE.PerspectiveCamera(60, innerWidth / innerHeight, 0.05, 1e8);
const shipScene = new THREE.Scene();
const shipCam = new THREE.PerspectiveCamera(60, innerWidth / innerHeight, 0.1, 600);
const composer = new EffectComposer(renderer);
composer.renderTarget1.samples = composer.renderTarget2.samples = 4;
const backPass = new RenderPass(world, worldCam);
const frontPass = new RenderPass(shipScene, shipCam); frontPass.clear = false; frontPass.clearDepth = true;
const bloom = new UnrealBloomPass(new THREE.Vector2(innerWidth, innerHeight), 0.7, 0.5, 0.9);
composer.addPass(backPass); composer.addPass(frontPass); composer.addPass(bloom); composer.addPass(new OutputPass());
addEventListener('resize', () => {
  for (const c of [worldCam, shipCam]) { c.aspect = innerWidth / innerHeight; c.updateProjectionMatrix(); }
  surf?.setAspect(innerWidth / innerHeight); race?.setAspect(innerWidth / innerHeight);
  renderer.setSize(innerWidth, innerHeight); composer.setSize(innerWidth, innerHeight);
});

// ================================================================ the Solar System
const rel = relativityUniforms();
world.add(createMilkyWay(rel));
const starsReady = createStars(rel).then((s) => { s.material.uniforms.uScale.value = DPR; world.add(s); });
const sun = createSun(); world.add(sun.group);
const sunLight = new THREE.DirectionalLight(0xffffff, 3.2); world.add(sunLight);
world.add(new THREE.AmbientLight(0xffffff, 0.012));

const now = () => Date.now();
function bodyPos(b, ms = now()) {
  if (b.name === 'Moon') return V(helioAU('Earth', ms)).multiplyScalar(AU).add(V(moonPosition(ms)));
  return V(helioAU(b.name, ms)).multiplyScalar(AU);
}
for (const b of BODIES) {
  if (b.special === 'earth') b.obj = createEarth();
  else if (b.special === 'moon') b.obj = createMoon();
  else if (b.special === 'saturn') {
    const sd = bodyPos(b).negate().normalize();
    b.obj = createSaturn(b.R, b.pole, sd.toArray());
  } else b.obj = createTexturedPlanet(b);
  b.mesh = b.obj.group || b.obj.mesh;
  world.add(b.mesh);
  b.dot = createDot(b.dot); world.add(b.dot);
}
const byName = Object.fromEntries(BODIES.map((b) => [b.name, b]));

// ================================================================ ship + state
const ship = createShip(); shipScene.add(ship.group);
const shipSun = new THREE.DirectionalLight(0xfff3e6, 3.4); shipScene.add(shipSun);
shipScene.add(new THREE.AmbientLight(0x9fb4ff, 0.08));
{
  const pm = new THREE.PMREMGenerator(renderer), env = new THREE.Scene();
  env.add(new THREE.Mesh(new THREE.SphereGeometry(100, 32, 16), new THREE.MeshBasicMaterial({ color: 0x080c16, side: THREE.BackSide })));
  shipScene.environment = pm.fromScene(env).texture;
}

const camQ = new THREE.Quaternion();
const qa = new THREE.Quaternion();
const S = {
  pos: new THREE.Vector3(), quat: new THREE.Quaternion(), speed: 0, throttle: 0, yawRate: 0, pitchRate: 0, bank: 0, view: 0,
  mode: 'intro', sel: 4, fxBeta: 0, ex: null, free: true, hyper: 0,
};
// start in high Earth orbit, Earth below and to the side
{
  const e = byName.Earth, ep = bodyPos(e), sd = ep.clone().negate().normalize(), up = new THREE.Vector3(0, 1, 0);
  const side = new THREE.Vector3().crossVectors(sd, up).normalize();
  const off = sd.clone().multiplyScalar(Math.cos(1.95)).addScaledVector(side, Math.sin(1.95)).addScaledVector(up, 0.25).normalize().multiplyScalar(e.R * 2.7);
  S.pos.copy(ep).add(off);
  const toE = off.clone().negate().normalize(), tan = new THREE.Vector3().crossVectors(toE, up).normalize();
  setPose(toE.clone().multiplyScalar(Math.cos(0.75)).addScaledVector(tan, Math.sin(0.75)), off.clone().normalize());
}
function setPose(fwd, up) { S.quat.setFromRotationMatrix(new THREE.Matrix4().lookAt(new THREE.Vector3(), fwd, up)); camQ.copy(S.quat); }
const fwdVec = () => new THREE.Vector3(0, 0, -1).applyQuaternion(S.quat);

// ================================================================ input
const keys = new Set();
const once = new Set();
addEventListener('keydown', (e) => {
  if (e.target.tagName === 'INPUT') return;
  if (e.code === 'Enter' && S.mode !== 'intro' && S.mode !== 'race') { openChat(); e.preventDefault(); return; }
  if (e.code === 'KeyR' && !e.repeat && S.mode !== 'intro' && S.mode !== 'race') startListening();
  if (!keys.has(e.code)) once.add(e.code);
  keys.add(e.code);
  if (e.code === 'Space' && S.mode !== 'intro') e.preventDefault();
});
addEventListener('keyup', (e) => { keys.delete(e.code); if (e.code === 'KeyR') stopListening(); });
let mouseX = 0, mouseY = 0;
renderer.domElement.addEventListener('click', () => { if (S.mode === 'surface') renderer.domElement.requestPointerLock?.(); });
addEventListener('wheel', (e) => { if (S.mode === 'surface' && surf) surf.zoom(e.deltaY * 0.004); }, { passive: true });
addEventListener('mousemove', (e) => { if (document.pointerLockElement) { mouseX += e.movementX; mouseY += e.movementY; } });
const pad = { p: 0, r: 0, th: 0, al: false, at: 0, btn: new Set() };
let ws;
function connectWs() {
  ws = new WebSocket(`${location.protocol === 'https:' ? 'wss' : 'ws'}://${location.host}/ws?role=game`);
  ws.onmessage = (e) => {
    let m; try { m = JSON.parse(e.data); } catch { return; }
    if (m.t === 'in') Object.assign(pad, { p: m.p, r: m.r, th: m.th, al: !!m.al, at: performance.now() });
    if (m.t === 'btn') pad.btn.add(m.b);
    if (m.t === 'ask' && m.text) askVega(m.text);
    if (m.t === 'pads') { const on = m.n > 0; $('padStatus').textContent = on ? 'Phone connected' : 'Phone: press C to connect'; $('padStatus').classList.toggle('on', on); if (on) { $('connect').classList.add('hidden'); padMode(); } }
  };
  ws.onclose = () => setTimeout(connectWs, 1500);
}
connectWs();
const sendPad = (o) => { if (ws?.readyState === 1) ws.send(JSON.stringify(o)); };
let lastPadMode = '';
function padMode() {
  const b = BODIES[S.sel];
  const m = S.mode === 'surface'
    ? { t: 'mode', align: ['JUMP', 'tap to jump'], act: surf?.nearLander() ? 'BOARD' : 'PLANT FLAG', ok: 'TIME ▸', thr: 'RUN' }
    : S.mode === 'race' ? { t: 'mode', align: ['BOOST', 'hold to boost'], act: race?.R.phase === 'done' ? 'RACE AGAIN' : 'QUIT', ok: 'RESPAWN ↩', thr: 'GAS' }
      : S.mode === 'exhibit' ? { t: 'mode', align: ['—', ''], act: 'LEAVE', ok: 'NEXT ▸', thr: 'FULL' }
        : S.free ? { t: 'mode', align: ['HYPER', 'hold for hyperdrive'], act: (() => { const n = nearestBody(); return n.d < n.b.R * 10 ? actionLabel(n.b) : null; })(), ok: 'TARGET ▸', thr: 'FULL' }
          : { t: 'mode', align: ['ALIGN', 'hold to aim at target'], act: S.ex ? 'VISIT' : actionLabel(b), ok: 'TARGET ▸', thr: 'FULL' };
  const k = JSON.stringify(m); if (k !== lastPadMode || !arguments.length) { lastPadMode = k; sendPad(m); }
}
fetch('info.json').then((r) => r.json()).then((i) => { for (const el of document.querySelectorAll('.padUrl')) el.textContent = i.padUrl; }).catch(() => {});

// ---------------------------------------------------------------- game controller (PlayStation / Xbox / generic)
// Buttons are turned into the same keys the keyboard uses, so every mode works without extra code paths.
// Sticks and triggers are read directly in each mode's frame function (gp.lx, gp.ly, gp.rt ...).
const GP_MAP = {
  space: { cross: 'KeyE', circle: 'Space', square: 'KeyF', triangle: 'KeyV', l1: 'KeyQ', r1: 'ShiftLeft', start: 'Digit0', up: 'ArrowUp', down: 'ArrowDown', left: 'ArrowLeft', right: 'ArrowRight' },
  surface: { cross: 'Space', circle: 'KeyE', square: 'KeyF', triangle: 'KeyV', r1: 'ShiftLeft', up: 'KeyT', down: 'KeyG' },
  race: { cross: 'Space', r1: 'ShiftLeft', square: 'KeyQ', triangle: 'KeyB', start: 'Escape', left: 'ArrowLeft', right: 'ArrowRight' },
  raceDone: { cross: 'Enter', circle: 'Escape', start: 'Escape' },
  exhibit: { cross: 'BracketRight', r1: 'BracketRight', l1: 'BracketLeft', circle: 'Escape', up: 'ArrowUp', down: 'ArrowDown', left: 'ArrowLeft', right: 'ArrowRight' },
};
const GP_HELP = {
  space: 'Left stick: steer · <b>R2</b>: speed up · <b>L2</b>: slow down · ○ full stop<br>✕ warp / land / race · □ hold: aim at target · <b>R1</b> hold: hyperdrive<br><b>L1</b> next target · <b>OPTIONS</b> free flight · △ camera · <b>SHARE</b> hold: talk to VEGA',
  surface: 'Left stick: walk · Right stick: look · ✕ jump · <b>R1</b>/<b>R2</b> run<br>□ plant the Georgian flag · ○ board the ship · △ camera · D-pad ↑↓ move the Sun · <b>SHARE</b> hold: talk to VEGA',
  race: '<b>R2</b> gas · <b>L2</b> brake · Left stick: steer, climb / dive<br>✕ or <b>R1</b> boost · □ respawn · △ horn · <b>OPTIONS</b> quit',
  exhibit: 'Sticks: orbit the model · ✕ / <b>R1</b> next · <b>L1</b> previous · ○ leave · <b>SHARE</b> hold: talk to VEGA',
};
// Twin USB Gamepad (PS2-style, digital): the right stick IS buttons 1-4 (1 up, 2 right, 3 down, 4 left).
// The right stick ONLY does speed: up = faster / gas / run, down = slower / brake (read as gp.rt / gp.lt).
// Every action is on a real button: R2 = "do it", L2 = stop / leave, R1, L1, START, SELECT, stick presses (l3 / r3).
const GP_MAP_TWIN = {
  space: { r2: 'KeyE', l2: 'Space', r1: 'ShiftLeft', l1: 'KeyQ', start: 'Digit0', l3: 'KeyF', r3: 'KeyV' },
  surface: { r1: 'Space', r2: 'KeyE', l1: 'KeyF', r3: 'KeyV', l2: 'KeyT', start: 'KeyG' },
  race: { r2: 'KeyW', l2: 'KeyS', r1: 'ShiftLeft', l1: 'KeyQ', r3: 'KeyB', start: 'Escape' },
  raceDone: { r2: 'Enter', start: 'Escape', l2: 'Escape' },
  exhibit: { r1: 'BracketRight', l1: 'BracketLeft', l2: 'Escape', start: 'Escape' },
};
const GP_HELP_TWIN = {
  space: '<b>Left stick</b>: steer · <b>Right stick ↑</b> faster · <b>↓</b> slower<br><b>R2</b> warp / land / race · <b>L2</b> full stop · <b>R1</b> hold: hyperdrive · <b>L1</b> next planet<br><b>START</b> free flight · <b>SELECT</b> hold: talk to VEGA · press <b>left stick</b> (hold): aim at target · press <b>right stick</b>: camera',
  surface: '<b>Left stick</b>: walk ↑↓, turn ←→ · <b>Right stick ↑</b>: run<br><b>R1</b> jump · <b>R2</b> board the ship · <b>L1</b> plant the flag · <b>L2 / START</b> move the Sun · press <b>right stick</b>: camera · <b>SELECT</b> hold: talk to VEGA',
  race: '<b>Right stick ↑</b> or <b>R2</b>: gas · <b>↓</b> or <b>L2</b>: brake · <b>Left stick</b>: steer, climb / dive<br><b>R1</b> boost · <b>L1</b> respawn · press <b>right stick</b>: horn · <b>START</b> quit · after the race: <b>R2</b> again',
  exhibit: '<b>Left stick</b>: orbit the model · <b>R1</b> next · <b>L1</b> previous · <b>L2</b> leave',
};
const gpHeld = new Set();
let gpTalking = false, gpHelpMode = '';
function gamepadInput() {
  pollGamepad();
  for (const c of gpHeld) keys.delete(c);
  gpHeld.clear();
  if (!gp.live || document.activeElement?.tagName === 'INPUT') return;
  if (S.mode === 'intro') { if (['cross', 'start', 'r2'].some((b) => gp.down.has(b)) && !$('start').disabled) $('start').click(); return; }
  const mode = S.mode === 'race' ? (race?.R.phase === 'done' ? 'raceDone' : 'race') : S.mode;
  const map = (gp.twin ? GP_MAP_TWIN : GP_MAP)[mode] || {};
  for (const [btn, code] of Object.entries(map)) {
    if (gp.held.has(btn)) { keys.add(code); gpHeld.add(code); }
    if (gp.down.has(btn)) once.add(code);
  }
  const helpKey = mode === 'raceDone' ? 'race' : mode, HELP = gp.twin ? GP_HELP_TWIN : GP_HELP;
  if (HELP[helpKey] && helpKey + gp.twin !== gpHelpMode) { gpHelpMode = helpKey + gp.twin; setHelp(HELP[helpKey]); showHelp(); } // new mode → show its controls
  if (!gp.twin && (gp.down.has('l3') || gp.down.has('r3'))) showHelp();
  // SHARE / View held = push-to-talk with VEGA
  const talk = gp.held.has('select') && S.mode !== 'race';
  if (talk && !gpTalking) startListening();
  if (!talk && gpTalking) stopListening();
  gpTalking = talk;
}

// ================================================================ HUD helpers
let sayT;
function say(text, sec = 8, who = 'VEGA') {
  $('who').textContent = who; $('say').textContent = text; $('dialog').classList.remove('hidden');
  Audio.say(who, text);
  clearTimeout(sayT); sayT = setTimeout(() => $('dialog').classList.add('hidden'), sec * 1000);
}
const fmtKm = (km) => km < 1e5 ? `${Math.round(km).toLocaleString('en-US')} km` : km < 1e8 ? `${(km / 1e6).toFixed(km < 1e6 ? 2 : 1)} million km` : `${(km / 149597870.7).toFixed(2)} AU`;
const fmtLight = (km) => { const s = km / 299792.458; return s < 120 ? `${s.toFixed(1)} light-seconds` : s < 7200 ? `${(s / 60).toFixed(1)} light-minutes` : `${(s / 3600).toFixed(1)} light-hours`; };
function actionLabel(b) {
  const d = S.pos.distanceTo(bodyPos(b));
  if (d > b.R * 10) return 'WARP';
  if (b.land) return 'LAND';
  if (b.name === 'Saturn') return 'RACE';
  return null;
}
function nearestBody() {
  let best = null;
  for (const b of BODIES) { const d = S.pos.distanceTo(bodyPos(b)); if (!best || d / b.R < best.d / best.b.R) best = { b, d }; }
  return best;
}
function selectFree() {
  if (S.mode !== 'space') return;
  S.free = true; S.ex = null; renderList(); renderInfo(); Audio.ping(540); padMode();
}
function renderList() {
  $('list').innerHTML = `<div class="row${S.free ? ' sel' : ''}" data-free="1"><i class="free"></i><kbd>0</kbd>Free flight<span>no target</span></div>`
    + BODIES.map((b, i) => `<div class="row${i === S.sel && !S.ex && !S.free ? ' sel' : ''}" data-i="${i}"><i style="background:rgb(${b.dot.material.color.toArray().map((v) => Math.min(255, v * 150) | 0)})"></i><kbd>${b.key}</kbd>${b.name}<span id="d${i}"></span></div>`).join('')
    + `<div class="label" style="margin:12px 0 6px">Space museum</div>`
    + EXHIBITS.map((e) => `<div class="row ex${S.ex === e.id ? ' sel' : ''}" data-ex="${e.id}"><i class="sq"></i>${e.name.replace(' (memorial)', '').replace('Apollo 11 Lunar Module "Eagle"', 'Apollo 11 "Eagle"')}<span>${e.surface || ''}</span></div>`).join('');
  for (const row of $('list').children) {
    if (row.dataset.free) row.onclick = () => selectFree();
    if (row.dataset.i) row.onclick = () => select(+row.dataset.i);
    if (row.dataset.ex) row.onclick = () => selectExhibit(row.dataset.ex);
  }
}
function renderInfo() {
  if (S.free) {
    const n = nearestBody(), sunAU = S.pos.length() / AU;
    $('info').innerHTML = `<div class="label">Free flight</div><h2>No destination</h2><p>Fly anywhere you like. Hold <kbd>Shift</kbd> (phone: <b>HYPER</b>) to spool up the hyperdrive — it brakes by itself near planets. Fly close to any world and press <kbd>E</kbd> to land.</p>
      <div class="stats"><span>Nearest world</span><b>${n.b.name}</b><span>Distance to it</span><b>${fmtKm((n.d - n.b.R) * KM_PER_UNIT)}</b><span>From the Sun</span><b>${sunAU.toFixed(3)} AU</b><span>Light from the Sun takes</span><b>${fmtLight(S.pos.length() * KM_PER_UNIT)}</b></div>`;
    return;
  }
  if (S.ex) {
    const e = exhibitById[S.ex], km = exPos(e).distanceTo(bodyPos(byName.Earth)) * KM_PER_UNIT;
    $('info').innerHTML = `<div class="label">Space museum · ${e.years}</div><h2>${e.name}</h2><p>${e.facts[0]}</p>
      <div class="stats"><span>Where</span><b>${e.place}</b>${e.surface ? '' : `<span>From Earth now</span><b>${fmtKm(km)}</b>`}</div><p class="trip">Press E to visit</p>`;
    return;
  }
  const b = BODIES[S.sel];
  const sunKm = bodyPos(b).length() * KM_PER_UNIT;
  const earthKm = bodyPos(b).distanceTo(bodyPos(byName.Earth)) * KM_PER_UNIT;
  $('info').innerHTML = `<div class="label">Destination</div><h2>${b.name}</h2><p>${b.facts}</p>
    <div class="stats"><span>Diameter</span><b>${Math.round(b.r * 2).toLocaleString('en-US')} km</b>
    <span>From the Sun now</span><b>${fmtKm(sunKm)}</b>
    ${b.name !== 'Earth' ? `<span>From Earth now</span><b>${fmtKm(earthKm)}</b><span>Radio signal takes</span><b>${fmtLight(earthKm)}</b>` : ''}
    ${b.land ? `<span>Landing site</span><b>${b.land.site}</b><span>Gravity</span><b>${b.land.g} m/s² (Earth 9.81)</b>` : ''}</div>
    ${b.trip ? `<p class="trip">${b.trip}</p>` : ''}`;
}
function select(i) {
  if (S.mode !== 'space') return;
  S.sel = (i + BODIES.length) % BODIES.length; S.ex = null; S.free = false; renderList(); renderInfo(); Audio.ping(660); padMode();
}

// ================================================================ warp
let warp = null;
function arrivalOffset(b) {
  const sd = bodyPos(b).negate().normalize(), up = new THREE.Vector3(0, 1, 0);
  const side = new THREE.Vector3().crossVectors(sd, up).normalize();
  const k = b.special === 'saturn' ? 5.2 : b.gas ? 3.6 : 3.2;
  return sd.multiplyScalar(0.72).addScaledVector(side, 0.62).addScaledVector(up, 0.28).normalize().multiplyScalar(b.R * k);
}
// warp to anything: dest() = where we stop, look() = what we face on arrival
function warpTo(name, dest, look, onArrive) {
  const dist = S.pos.distanceTo(dest());
  const T = THREE.MathUtils.clamp(5 + 2.4 * Math.log10(Math.max(dist, 10) / 500), 6, 17);
  warp = { name, dest, look, onArrive, from: S.pos.clone(), t: 0, T, phase: 'align', km: dist * KM_PER_UNIT };
  S.mode = 'warp';
  $('warpTxt').textContent = `${name} · ${fmtKm(warp.km)} · light needs ${fmtLight(warp.km).replace(' light-', ' ')}`;
  say(`Plotting a course to ${name}. ${fmtKm(warp.km)}. Even light would need ${fmtLight(warp.km).replace('light-', '')} to get there. Hold on.`, 7);
}
function startWarp() {
  const b = BODIES[S.sel], off = arrivalOffset(b);
  warpTo(b.name, () => bodyPos(b).add(off), () => bodyPos(b), () => { say(`Arrived at ${b.name}. ${b.facts} ${b.land ? 'Press E to land.' : b.name === 'Saturn' ? 'Press E for the ring race!' : ''}`, 12); });
}
const ease = (u) => (u < 0.5 ? 4 * u * u * u : 1 - Math.pow(-2 * u + 2, 3) / 2);

// ================================================================ landing & surface
let surf = null;
function showCard(html) { $('card').innerHTML = html; $('card').classList.remove('hidden'); }
async function land() {
  const b = BODIES[S.sel];
  S.mode = 'landing';
  Audio.whoosh(4);
  showCard(`<div class="mid">Entry · Descent · Landing</div><div class="big">${b.name.toUpperCase()}</div><p>${b.land.site}</p><p style="color:#8693ad;font-size:15px">${b.land.note}</p>`);
  $('space').classList.add('hidden'); $('target').classList.add('hidden');
  await new Promise((r) => setTimeout(r, 1400));
  surf = createSurface(b.name, renderer);
  surf.setAspect(innerWidth / innerHeight);
  backPass.scene = surf.back; backPass.camera = surf.backCam;
  frontPass.scene = surf.scene; frontPass.camera = surf.cam;
  bloom.strength = 0.45;
  const W = WORLDS[b.name];
  $('sInfo').innerHTML = `<div class="label">On the surface</div><h2>${b.name.toUpperCase()}</h2><div class="site">${b.land.site}</div>
    <div class="stats"><span>Gravity</span><span>${b.land.g} m/s² — ${(b.land.g / 9.81 * 100).toFixed(0)}% of Earth</span>
    <span>Your jump</span><span>${surf.jumpHeight.toFixed(2)} m high (on Earth: ${(2.6 * 2.6 / 19.62).toFixed(2)} m)</span>
    <span>Temperature</span><span>${b.land.temp}</span><span>Air</span><span>${b.land.air}</span></div><p>${b.land.note}</p>`;
  await new Promise((r) => setTimeout(r, 2200));
  $('card').classList.add('hidden');
  S.mode = 'surface';
  $('surface').classList.remove('hidden');
  padMode();
  setTimeout(() => say(landingLine(b), 9), 3000);
}
function landingLine(b) {
  return {
    Moon: 'Touchdown. Look up — that blue marble is home, three hundred and eighty thousand kilometres away. Try jumping: you weigh one sixth of what you do on Earth.',
    Mars: 'Welcome to Jezero Crater. This was a lake three and a half billion years ago. Press T and G to move the Sun — Martian sunsets are blue.',
    Mercury: 'Mercury. The Sun is three times larger here and seven times brighter. No air, so the shadows are pitch black.',
    Venus: 'Venus. Four hundred and sixty five degrees, crushing pressure, orange light through endless cloud. Your suit is pure fiction — enjoy it.',
    Earth: 'Welcome home. Stepantsminda, Georgia, in the Caucasus. Those snowy peaks lead up to Mount Kazbek. Breathe in — this is the only air in the Solar System made for you.',
  }[b.name] + ({ Mars: ' And look ahead: that is Perseverance, the real rover, parked just in front of us.', Moon: ' Ahead of us stands Eagle, the Apollo 11 lander.' }[b.name] || '') + ' Press F to plant our flag.';
}
function takeOffDone() {
  backPass.scene = world; backPass.camera = worldCam;
  frontPass.scene = shipScene; frontPass.camera = shipCam;
  bloom.strength = 0.7; renderer.toneMappingExposure = 1;
  surf.dispose(); surf = null;
  document.exitPointerLock?.();
  const b = BODIES[S.sel];
  S.pos.copy(bodyPos(b)).add(arrivalOffset(b));
  setPose(bodyPos(b).sub(S.pos).normalize().applyAxisAngle(new THREE.Vector3(0, 1, 0), 0.5), new THREE.Vector3(0, 1, 0));
  S.speed = 0; S.throttle = 0; kbThrottle = 0; sendPad({ t: 'reset' });
  $('surface').classList.add('hidden'); $('space').classList.remove('hidden');
  S.mode = 'space'; padMode();
  say(`Back in orbit around ${b.name}. Pick the next destination.`, 5);
}

// ================================================================ start
starsReady.then(() => { $('start').disabled = false; $('start').textContent = 'START'; });
$('start').onclick = () => {
  Audio.init();
  $('intro').classList.add('hidden');
  $('space').classList.remove('hidden');
  S.mode = 'space';
  renderList(); renderInfo(); padMode();
  say('Explorer mode. Every planet is where it really is today. Pick a destination, or just tell me where to go — press Enter to type or hold R to talk.', 9);
  // VEGA's AI brain is on by default (free, local); set localStorage 'farhome.brain' = '0' to keep it off
  let auto = true; try { auto = localStorage.getItem('farhome.brain') !== '0'; } catch { /* blocked */ }
  if (auto) enableBrain(); else brainUI();
};

// ================================================================ loop
let last = performance.now(), kbThrottle = 0, hudT = 0;
const VIEWS = [{ off: new THREE.Vector3(0, 5.2, 27), tilt: -0.14 }, { off: new THREE.Vector3(0, 9, 52), tilt: -0.14 }, { off: new THREE.Vector3(0, 1.2, -9.5), tilt: 0 }];

const refreshQR = () => { const img = document.querySelector('#connect img'); if (img) img.src = 'qr.svg?' + Date.now(); fetch('info.json').then((r) => r.json()).then((i) => { for (const el of document.querySelectorAll('.padUrl')) el.textContent = i.padUrl; }).catch(() => {}); };
function frame(t) {
  requestAnimationFrame(frame);
  if (t - last < 1000 / 61) return;
  const dt = Math.min((t - last) / 1000, 0.05); last = t;
  gamepadInput();
  const padLive = t - pad.at < 600;
  const pressed = (code, btn) => once.has(code) || (btn && pad.btn.has(btn));
  if (pressed('KeyC')) { refreshQR(); $('connect').classList.toggle('hidden'); }
  if (pressed('KeyM')) Audio.toggleMusic();
  if (pressed('KeyN')) Audio.toggleVoice();

  if (S.mode === 'surface' || (S.mode === 'landing' && surf)) surfaceFrame(dt, padLive, pressed);
  else if (S.mode === 'race' && race) raceFrame(dt, t, padLive, pressed);
  else spaceFrame(dt, t, padLive, pressed);

  once.clear(); pad.btn.clear(); mouseX = mouseY = 0;
  hudT += dt; if (hudT > 0.25) { hudT = 0; padMode(true); }
  composer.render();
}
requestAnimationFrame(frame);

function surfaceFrame(dt, padLive, pressed) {
  if (!surf) return;
  $('target').classList.add('hidden');
  if (S.mode !== 'surface') { surf.update(dt, { forward: 0, strafe: 0, lookX: 0, lookY: 0 }); return; }
  const k = (c) => (keys.has(c) ? 1 : 0);
  const inp = {
    forward: k('KeyW') - k('KeyS') + (padLive ? -pad.p : 0) - gp.ly,
    strafe: THREE.MathUtils.clamp(k('KeyD') - k('KeyA') + (gp.twin ? 0 : gp.lx), -1, 1),
    lookX: mouseX * 0.0025 + (k('ArrowRight') - k('ArrowLeft')) * dt * 1.8 + (padLive ? pad.r * dt * 2.0 : 0) + (gp.twin ? gp.lx * dt * 2.0 : gp.rx * Math.abs(gp.rx) * dt * 2.6),
    lookY: mouseY * 0.002 + (k('ArrowDown') - k('ArrowUp')) * dt * 1.2 + gp.ry * Math.abs(gp.ry) * dt * 1.7,
    jump: keys.has('Space') || (padLive && pad.al),
    run: keys.has('ShiftLeft') || keys.has('ShiftRight') || (padLive && pad.th > 0.5) || gp.rt > 0.5,
    toggleView: pressed('KeyV', 'view') || (surfToggleView ? !(surfToggleView = false) : false),
    onLand: () => Audio.thud(),
  };
  inp.forward = THREE.MathUtils.clamp(inp.forward, -1, 1);
  if (pressed('KeyT', 'ok')) surf.timeStep(0.12);
  if (pressed('KeyG')) surf.timeStep(-0.12);
  if (pressed('KeyE', 'act') && !surf.autoReturn) {
    if (surf.board()) { Audio.whoosh(5); say('Boarding. Engines to full — returning to orbit.', 5); }
    else if (pad.btn.has('act')) plantFlagNow(); // phone ACTION away from the ship = plant a flag
  }
  if (pressed('KeyF')) plantFlagNow();
  if (keys.has('Equal') || keys.has('NumpadAdd')) surf.zoom(-dt * 6);
  if (keys.has('Minus') || keys.has('NumpadSubtract')) surf.zoom(dt * 6);
  const r = surf.update(dt, inp);
  Audio.setThrottle(r.power);
  if (surf.phase === 'ascend' && !surf._leaving) { surf._leaving = true; setTimeout(takeOffDone, 6000); }
  const d = surf.distToLander();
  $('sPrompt').textContent = surf.phase !== 'walk' ? '' : surf.nearLander() ? 'Press E (phone: BOARD) to return to orbit · F to plant a flag' : `Your ship: ${Math.round(d)} m · F: plant the Georgian flag`;
  // museum pieces on the surface: walk up to them
  const near = surf.phase === 'walk' ? surf.nearExhibit() : null;
  if (near) {
    if (!near.seen) { near.seen = true; say(near.e.line, 9); }
    if ($('sEx').dataset.id !== near.e.id) {
      $('sEx').dataset.id = near.e.id;
      $('sEx').innerHTML = `<div class="label">Space museum · ${near.e.years}</div><h3>${near.e.name}</h3><ol>${near.e.facts.map((f) => `<li>${f}</li>`).join('')}</ol>`;
    }
    $('sEx').classList.remove('hidden');
  } else $('sEx').classList.add('hidden');
}

function spaceFrame(dt, t, padLive, pressed) {
  const ms = now();
  // ---------------- input
  if (S.mode === 'space') {
    for (const b of BODIES) if (pressed(`Digit${b.key}`)) select(BODIES.indexOf(b));
    if (pressed('Digit0')) selectFree();
    if (pressed('KeyQ') || pad.btn.has('ok')) { if (S.free) select(0); else if (S.sel === BODIES.length - 1 && !S.ex) selectFree(); else select(S.sel + 1); }
    if (pressed('KeyV', 'view')) S.view = (S.view + 1) % 3;
    if (pressed('KeyE', 'act')) {
      if (S.free) { // free flight: act on whatever world we're close to
        const n = nearestBody();
        if (n.d > n.b.R * 10) say('We\'re in open space. Fly close to a planet, then press E to land — or hold Shift for the hyperdrive.', 6);
        else { S.sel = BODIES.indexOf(n.b); const lbl = actionLabel(n.b); if (lbl === 'LAND') land(); else if (lbl === 'RACE') startRace(); else say(`${n.b.name} has no solid surface to land on.`, 5); }
      } else if (S.ex) { const r = startExhibit(exhibitById[S.ex]); if (r) say(r, 6); }
      else {
        const lbl = actionLabel(BODIES[S.sel]);
        if (lbl === 'WARP') startWarp(); else if (lbl === 'LAND') land(); else if (lbl === 'RACE') startRace();
        else say(`${BODIES[S.sel].name} has no solid surface to land on — just deeper and deeper clouds until the pressure would crush the ship.`, 7);
      }
    }
  } else if (S.mode === 'exhibit') {
    if (pressed('KeyE', 'act') || pressed('Escape')) exitExhibit();
    else if (pressed('BracketRight', 'ok')) nextExhibit(1);
    else if (pressed('BracketLeft')) nextExhibit(-1);
  }
  let pitch = 0, turn = 0, align = keys.has('KeyF');
  if (keys.has('ArrowUp')) pitch += 1; if (keys.has('ArrowDown')) pitch -= 1;
  if (keys.has('ArrowLeft') || keys.has('KeyA')) turn -= 1; if (keys.has('ArrowRight') || keys.has('KeyD')) turn += 1;
  if (keys.has('KeyW')) kbThrottle = Math.min(1, kbThrottle + dt * 0.5);
  if (keys.has('KeyS')) kbThrottle = Math.max(0, kbThrottle - dt * 0.8);
  if (gp.live) { // controller: R2 opens the throttle, L2 closes it (it stays where you leave it); stick up = nose up
    kbThrottle = THREE.MathUtils.clamp(kbThrottle + (gp.rt * 0.7 - gp.lt * 1.1) * dt, 0, 1);
    pitch -= gp.ly; turn += gp.lx;
  }
  if (keys.has('Space')) kbThrottle = 0;
  if (padLive) { pitch += pad.p; turn += pad.r; align ||= pad.al; S.throttle = pad.th; kbThrottle = pad.th; } else S.throttle = kbThrottle;
  pitch = THREE.MathUtils.clamp(pitch, -1, 1); turn = THREE.MathUtils.clamp(turn, -1, 1);
  if (S.mode !== 'space') { pitch = turn = 0; align = false; }

  // ---------------- rotation (same feel as the story)
  const k = 1 - Math.exp(-dt * 5);
  S.yawRate += (-turn * 0.8 - S.yawRate) * k;
  S.pitchRate += (pitch * 0.65 - S.pitchRate) * k;
  S.quat.multiply(qa.setFromEuler(new THREE.Euler(S.pitchRate * dt, S.yawRate * dt, 0, 'YXZ')));
  let f = fwdVec();
  const right = new THREE.Vector3().crossVectors(f, new THREE.Vector3(0, 1, 0));
  if (right.lengthSq() > 0.04) {
    const wantUp = right.normalize().clone().cross(f), curUp = new THREE.Vector3(0, 1, 0).applyQuaternion(S.quat);
    const ang = Math.atan2(f.dot(new THREE.Vector3().crossVectors(curUp, wantUp)), curUp.dot(wantUp));
    S.quat.premultiply(qa.setFromAxisAngle(f, ang * Math.min(1, dt * 2)));
  }
  const sel = BODIES[S.sel];
  let aimAt = null;
  if (S.mode === 'space' && align && !S.free) aimAt = bodyPos(sel);
  if (S.mode === 'warp') aimAt = warp.phase === 'align' || ease(warp.t / warp.T) < 0.8 ? warp.dest() : warp.look();
  if (aimAt) turnToward(aimAt, dt * (S.mode === 'warp' ? 1.6 : 1.3));
  S.quat.normalize(); f = fwdVec();

  // ---------------- movement
  if (S.mode === 'space') {
    const vmax = 40; // units/s ≈ 25,000 km/s for local flying
    // HYPERDRIVE (free travel between worlds): hold Shift / phone HYPER. It spools up over a few seconds
    // to ~130× light speed, and automatically brakes near planets so you never overshoot them.
    const hyperHeld = keys.has('ShiftLeft') || keys.has('ShiftRight') || (padLive && pad.al && S.free);
    S.hyper = THREE.MathUtils.clamp((S.hyper || 0) + (hyperHeld ? dt * 0.28 : -dt * 0.9), 0, 1);
    const n = nearestBody();
    const toward = bodyPos(n.b).sub(S.pos).normalize().dot(f) > 0.2; // only brake when heading toward the planet
    const safe = toward ? Math.max(vmax, ((n.d - n.b.R) / 1.6)) : Infinity; // never faster than "reach the surface in 1.6 s"
    const hyperSpeed = vmax * Math.pow(10, S.hyper * 3.2);
    const want = S.hyper > 0.01 ? Math.min(hyperSpeed, safe) : vmax * Math.pow(S.throttle, 2);
    const rate = S.hyper > 0.01 || S.speed > vmax * 1.5 ? Math.max(vmax, S.speed) * 2.5 : vmax;
    S.speed += THREE.MathUtils.clamp(want - S.speed, -rate * 1.2 * dt, rate * 0.5 * dt);
    S.pos.addScaledVector(f, S.speed * dt);
    const starFx = S.speed > C ? Math.min(0.92, Math.log10(S.speed / C) * 0.45) : 0;
    S.fxBeta += (starFx - S.fxBeta) * Math.min(1, dt * 2);
    if (S.hyper > 0.05 && !S.hyperSaid) { S.hyperSaid = true; Audio.whoosh(4); }
    if (S.hyper === 0) S.hyperSaid = false;
  } else if (S.mode === 'warp') {
    warp.t += dt;
    if (warp.phase === 'align') {
      const want = warp.dest().sub(S.pos).normalize();
      if (f.dot(want) > 0.995 || warp.t > 3) { warp.phase = 'go'; warp.t = 0; warp.from = S.pos.clone(); Audio.whoosh(warp.T); $('warp').classList.remove('hidden'); }
    } else {
      const u = Math.min(1, warp.t / warp.T);
      const prev = S.pos.clone();
      S.pos.copy(warp.from).lerp(warp.dest(), ease(u));
      S.speed = prev.distanceTo(S.pos) / dt;
      S.fxBeta = Math.min(0.96, Math.sin(Math.PI * u) * 1.15);
      if (u >= 1) {
        S.mode = 'space'; S.speed = 0; S.throttle = 0; kbThrottle = 0; sendPad({ t: 'reset' }); S.fxBeta = 0;
        $('warp').classList.add('hidden');
        const w = warp; warp = null;
        padMode(); w.onArrive();
      }
    }
  }
  if (S.mode === 'exhibit' && exhibit) S.pos.copy(exPos(exhibit.ex)); // ride along with the spacecraft
  // collisions
  else for (const b of BODIES) {
    const c = bodyPos(b, ms), r = b.R * 1.02 + 0.3;
    if (S.pos.distanceTo(c) < r) { S.pos.sub(c).setLength(r).add(c); S.speed *= 0.5; }
  }
  if (S.pos.length() < SUN_R * 3) S.pos.setLength(SUN_R * 3);
  rel.uDir.value.copy(f); rel.uBeta.value = S.fxBeta; rel.uGamma.value = 1 / Math.sqrt(1 - S.fxBeta ** 2);

  updateBodies(ms, t);

  // ---------------- camera
  camQ.slerp(S.quat, 1 - Math.exp(-dt * 5));
  const v = VIEWS[S.view], shake = S.fxBeta * 0.004;
  shipCam.position.copy(v.off).applyQuaternion(camQ);
  shipCam.quaternion.copy(camQ).multiply(qa.setFromEuler(new THREE.Euler(v.tilt + (Math.random() - 0.5) * shake, (Math.random() - 0.5) * shake, 0)));
  S.bank += (-turn * 0.55 - S.bank) * k;
  ship.group.quaternion.copy(S.quat).multiply(qa.setFromEuler(new THREE.Euler(S.pitchRate * 0.15, 0, S.bank)));
  ship.group.visible = S.view !== 2;
  worldCam.quaternion.copy(shipCam.quaternion); worldCam.updateMatrixWorld();
  const power = S.mode === 'warp' ? 1 : S.speed / 40;
  ship.update(t / 1000, Math.max(Math.min(power, 1), 0.04));
  Audio.setThrottle(Math.min(1, power)); Audio.setIntensity(S.mode === 'warp' ? 0.8 : 0);
  if (S.mode === 'exhibit' && exhibit) { exhibitCamera(dt, padLive); ship.group.visible = false; $('target').classList.add('hidden'); return; }

  // ---------------- HUD
  if (S.mode === 'intro') return;
  if (S.free) { // free flight: no target, just the nearest world and the speed
    const n = nearestBody(), close = n.d < n.b.R * 10, lbl = close ? actionLabel(n.b) : null;
    const kms2 = S.speed * KM_PER_UNIT;
    $('speed').textContent = kms2 > 299792 ? `${(kms2 / 299792.458).toFixed(kms2 > 3e6 ? 0 : 1)}× light speed` : `${Math.round(kms2).toLocaleString('en-US')} km/s`;
    $('thrBar').style.width = `${Math.min(1, S.hyper > 0.01 ? 0.5 + S.hyper * 0.5 : S.speed / 40) * 100}%`;
    $('prompt').innerHTML = S.mode !== 'space' ? '' : lbl === 'LAND' ? `Press <kbd>E</kbd> to land on ${n.b.name}<small>${n.b.land.site}</small>`
      : lbl === 'RACE' ? `Press <kbd>E</kbd> for RING RUN<small>Saturn's rings are right here</small>`
        : `Free flight<small><kbd>W</kbd> thrust · steer with arrows / tilt · hold <kbd>Shift</kbd> (phone: HYPER) for the hyperdrive · nearest: ${n.b.name}, ${fmtKm((n.d - n.b.R) * KM_PER_UNIT)}</small>`;
    S.infoT = (S.infoT || 0) + dt; if (S.infoT > 1) { S.infoT = 0; renderInfo(); }
    for (let i = 0; i < BODIES.length; i++) { const el = $(`d${i}`); if (el) el.textContent = fmtKm(bodyPos(BODIES[i], ms).distanceTo(S.pos) * KM_PER_UNIT).replace(' million', 'M'); }
    $('target').classList.add('hidden');
    return;
  }
  if (S.ex) { // a museum piece is selected
    const e = exhibitById[S.ex], p = e.surface ? bodyPos(byName[e.surface], ms) : exPos(e);
    $('prompt').innerHTML = S.mode !== 'space' ? '' : `Press <kbd>E</kbd> to visit ${e.name}<small>${e.place}</small>`;
    updateTarget(p, p.distanceTo(S.pos), e.name.split(' (')[0]);
    return;
  }
  const selPos = bodyPos(sel, ms), dSel = selPos.distanceTo(S.pos);
  const kms = S.speed * KM_PER_UNIT;
  $('speed').textContent = S.mode === 'warp' ? `${(kms / 299792.458).toFixed(0)}× light speed` : kms < 1000 ? `${kms.toFixed(0)} km/s` : `${Math.round(kms).toLocaleString('en-US')} km/s`;
  $('thrBar').style.width = `${Math.min(1, S.mode === 'warp' ? 1 : S.speed / 40) * 100}%`;
  for (let i = 0; i < BODIES.length; i++) { const el = $(`d${i}`); if (el) el.textContent = fmtKm(bodyPos(BODIES[i], ms).distanceTo(S.pos) * KM_PER_UNIT).replace(' million', 'M'); }
  const lbl = actionLabel(sel);
  $('prompt').innerHTML = S.mode !== 'space' ? '' :
    lbl === 'WARP' ? `Press <kbd>E</kbd> to warp to ${sel.name}<small>Phone: WARP · pick another destination with 1–9 or TARGET ▸</small>`
      : lbl === 'LAND' ? `Press <kbd>E</kbd> to land on ${sel.name}<small>${sel.land.site}</small>`
        : lbl === 'RACE' ? `Press <kbd>E</kbd> for RING RUN<small>A kart race through the ice of Saturn's rings</small>`
        : `You are at ${sel.name}<small>${sel.name === 'Earth' ? 'Pick a destination to explore' : 'A gas giant — no surface to land on. Fly around, then pick a new destination.'}</small>`;
  updateTarget(selPos, dSel, sel.name);
}

function updateBodies(ms, t) {
  sun.update(S.pos.clone().negate(), t / 1000);
  let nearest = null, nd = Infinity;
  for (const b of BODIES) {
    const p = bodyPos(b, ms), relp = p.clone().sub(S.pos), d = relp.length();
    const lightDir = p.clone().negate().normalize();
    if (b.special === 'earth') b.obj.update(relp, earthRotation(ms), ms, lightDir);
    else if (b.special === 'moon') b.obj.update(relp, bodyPos(byName.Earth, ms).sub(S.pos));
    else if (b.special === 'saturn') b.obj.update(relp);
    else b.obj.update(relp, lightDir, ms);
    const angular = b.R / d;
    b.mesh.visible = angular > 0.0006;
    b.dot.visible = angular < 0.004;
    b.dot.position.copy(relp).setLength(Math.min(d, 5e6));
    if (d / b.R < nd) { nd = d / b.R; nearest = { b, p }; }
  }
  sunLight.position.copy(nearest.p).negate().normalize();
  shipSun.position.copy(S.pos).negate().normalize();
}

function turnToward(p, rate) {
  const f = fwdVec(), want = p.clone().sub(S.pos).normalize();
  const axis = new THREE.Vector3().crossVectors(f, want), ang = Math.acos(THREE.MathUtils.clamp(f.dot(want), -1, 1));
  if (ang < 1e-4) return;
  if (axis.lengthSq() < 1e-8) axis.set(0, 1, 0).applyQuaternion(S.quat);
  S.quat.premultiply(qa.setFromAxisAngle(axis.normalize(), Math.min(ang, rate)));
}

function updateTarget(p, dist, name) {
  const el = $('target'); el.classList.remove('hidden');
  const c = p.clone().sub(S.pos).applyMatrix4(worldCam.matrixWorldInverse);
  const behind = c.z > 0; c.applyMatrix4(worldCam.projectionMatrix);
  let x = behind ? -c.x : c.x, y = behind ? -c.y : c.y;
  const edge = behind || Math.abs(x) > 0.9 || Math.abs(y) > 0.85;
  if (edge) { const s = 0.85 / Math.max(Math.abs(x), Math.abs(y), 1e-6); x *= s; y *= s; }
  el.classList.toggle('edge', edge);
  el.style.transform = `translate(${(x * 0.5 + 0.5) * innerWidth}px, ${(-y * 0.5 + 0.5) * innerHeight}px)`;
  el.querySelector('.arrow').style.transform = `rotate(${Math.atan2(x, y)}rad)`;
  $('tLabel').textContent = name.toUpperCase();
  $('tDist').textContent = fmtKm(dist * KM_PER_UNIT);
}

// ================================================================ VEGA — assistant + autopilot agent
const waitFor = (fn, ms = 120000) => new Promise((res) => { const t0 = performance.now(); const id = setInterval(() => { if (fn() || performance.now() - t0 > ms) { clearInterval(id); res(); } }, 100); });
let agentBusy = false;
function agentRun(task) {
  if (agentBusy) return false;
  agentBusy = true;
  task().catch((e) => console.error(e)).finally(() => { agentBusy = false; });
  return true;
}
async function doWarp(b) {
  await waitFor(() => S.mode === 'space');
  select(BODIES.indexOf(b));
  if (S.pos.distanceTo(bodyPos(b)) > b.R * 10) { startWarp(); await waitFor(() => S.mode === 'space' && !warp); }
}
async function doLand(b) {
  await waitFor(() => S.mode === 'space');
  select(BODIES.indexOf(b));
  land();
  await waitFor(() => S.mode === 'surface');
}
async function doTakeOff() {
  if (S.mode !== 'surface' || !surf) return;
  surf.autoReturn = true;
  await waitFor(() => S.mode === 'space');
}
const CLAUDE_ACTS = { warp_to: 'warpTo', land_on: 'land', take_off: 'takeOff', stop_ship: 'stop', set_time_of_day: 'setTime', toggle_view: 'view' };
const SUN_PRESETS = { sunrise: 0.03, dawn: 0.03, morning: 0.45, noon: 1.25, midday: 1.25, afternoon: 0.6, sunset: 0.03, dusk: 0.0, evening: 0.12, night: -0.22 };
let surfToggleView = false;

const vegaApi = {
  state() {
    const here = BODIES.map((b) => ({ b, d: S.pos.distanceTo(bodyPos(b)) / b.R })).sort((a, c) => a.d - c.d)[0];
    const where = S.mode === 'surface' ? `We're standing on ${BODIES[S.sel].name}, at ${BODIES[S.sel].land.site}.`
      : here.d < 15 ? `We're in orbit around ${here.b.name}, ${fmtKm((here.d - 1) * here.b.R * KM_PER_UNIT)} above it, about ${(S.pos.length() / AU).toFixed(2)} AU from the Sun.`
        : `We're in deep space, ${(S.pos.length() / AU).toFixed(2)} AU from the Sun. Nearest planet: ${here.b.name}.`;
    const kms = S.speed * KM_PER_UNIT;
    return {
      mode: S.mode, where, target: BODIES[S.sel].name,
      speedText: S.mode === 'warp' ? 'We\'re in warp — far faster than light, which is pure game magic.' : `We're moving at ${Math.round(kms).toLocaleString('en-US')} km/s.`,
    };
  },
  distanceText(name) {
    const b = byName[name], km = S.pos.distanceTo(bodyPos(b)) * KM_PER_UNIT;
    const ek = name === 'Earth' ? 0 : bodyPos(b).distanceTo(bodyPos(byName.Earth)) * KM_PER_UNIT;
    return `${name} is ${fmtKm(km)} from us right now — light needs ${fmtLight(km)} to cross that.${ek ? ` From Earth it's ${fmtKm(ek)}.` : ''}`;
  },
  tripText(name) {
    const b = byName[name], km = S.pos.distanceTo(bodyPos(b)) * KM_PER_UNIT;
    return `At light speed it would take ${fmtLight(km).replace('light-', '')}. ${b.trip || ''} With my warp drive, about fifteen seconds.`;
  },
  gravityText(name) {
    const g = { Mercury: 3.7, Venus: 8.87, Earth: 9.81, Moon: 1.62, Mars: 3.71, Jupiter: 24.79, Saturn: 10.44, Uranus: 8.69, Neptune: 11.15 }[name];
    return `Gravity on ${name} is ${g} m/s², ${Math.round(g / 9.81 * 100)}% of Earth's. A 50 kg person would feel like ${Math.round(50 * g / 9.81)} kg${g < 4 ? ' — great for jumping!' : '.'}`;
  },
  factsText(name) { const b = byName[name]; return `${b.name}: ${b.facts} It's ${Math.round(b.r * 2).toLocaleString('en-US')} km across.`; },

  async act(cmd) {
    if (cmd.name) cmd = { act: CLAUDE_ACTS[cmd.name], ...(cmd.input || {}) };
    const b = cmd.body ? byName[cmd.body] : null;
    if (S.mode === 'race' && cmd.act !== 'race' && cmd.act !== 'stop') exitRace();
    const exhibitWas = S.mode === 'exhibit' && !!exhibit;
    if (S.mode === 'exhibit' && cmd.act !== 'exhibit') exitExhibit();
    switch (cmd.act) {
      case 'flag': return plantFlagNow();
      case 'free': if (S.mode === 'space') selectFree(); return 'Free flight. No destination, no rules — fly wherever you like. Hold Shift for the hyperdrive.';
      case 'race': {
        if (S.mode === 'race') return 'We\'re already racing! Eyes on the ice.';
        if (agentBusy) return 'Hold on — I\'m already flying us somewhere.';
        const sat = byName.Saturn;
        agentRun(async () => { if (S.mode === 'surface') await doTakeOff(); await doWarp(sat); await waitFor(() => S.mode === 'space'); startRace(); });
        return S.pos.distanceTo(bodyPos(sat)) < sat.R * 10 && S.mode === 'space' ? 'Ring Run, coming up!' : 'Setting course for Saturn\'s rings. The kart is fuelled.';
      }
      case 'exhibit': {
        const list = EXHIBITS;
        const ex = cmd.id && exhibitById[cmd.id] ? exhibitById[cmd.id] : null;
        if (!ex && exhibitWas) { nextExhibit(1); return 'Next exhibit.'; }
        if (!ex) {
          if (S.mode === 'space') selectExhibit('voyager');
          return `Welcome to the space museum: ${list.map((e) => e.name.split(' (')[0].replace(' Lunar Module', '')).join(', ')}. Every one is a real NASA model, placed where it really is. Which one?`;
        }
        if (S.mode === 'exhibit' && exhibit?.ex === ex) return `We're looking at it right now.`;
        if (agentBusy) return 'Hold on — I\'m already flying us somewhere.';
        if (ex.surface) { if (S.mode === 'space') S.ex = ex.id; return startExhibit(ex); }
        agentRun(async () => { if (S.mode === 'surface') await doTakeOff(); if (S.mode === 'exhibit') exitExhibit(); await waitFor(() => S.mode === 'space'); S.ex = ex.id; renderList(); renderInfo(); warpTo(ex.name, () => exPos(ex), () => exPos(ex), () => enterExhibit(ex)); await waitFor(() => S.mode === 'exhibit'); });
        return null;
      }
      case 'warpTo': {
        if (!b) return null;
        if (S.mode === 'warp' || agentBusy) return 'Hold on — I\'m already flying us somewhere.';
        if (S.mode === 'surface') { agentRun(async () => { await doTakeOff(); await doWarp(b); }); return `First we take off, then I set course for ${b.name}.`; }
        if (S.pos.distanceTo(bodyPos(b)) < b.R * 10) { select(BODIES.indexOf(b)); return `We're already at ${b.name}.`; }
        agentRun(() => doWarp(b));
        return `Autopilot engaged. Course set for ${b.name}.`;
      }
      case 'land': {
        const t = b || BODIES[S.sel];
        if (!t.land) return t.name === 'Earth' ? 'Landing on Earth is for the end of the story — out here, pick the Moon, Mars, Mercury or Venus.' : `We can't land on ${t.name}: it's a gas giant with no solid surface. The pressure would crush the ship long before we found anything to stand on.`;
        if (agentBusy) return 'Hold on — I\'m already flying us somewhere.';
        if (S.mode === 'surface') {
          if (BODIES[S.sel] === t) return `We're already standing on ${t.name}.`;
          agentRun(async () => { await doTakeOff(); await doWarp(t); await doLand(t); });
          return `Taking off, then warping to ${t.name} and landing at ${t.land.site}.`;
        }
        const far = S.pos.distanceTo(bodyPos(t)) > t.R * 10;
        agentRun(async () => { if (far) await doWarp(t); await doLand(t); });
        return far ? `Autopilot engaged: warping to ${t.name}, then landing at ${t.land.site}.` : `Taking us down to ${t.land.site}.`;
      }
      case 'takeOff':
        if (S.mode !== 'surface') return 'We\'re already in space.';
        agentRun(doTakeOff);
        return 'Walking you back to the ship. Then we lift off.';
      case 'stop':
        S.throttle = 0; kbThrottle = 0; sendPad({ t: 'reset' });
        return 'All stop.';
      case 'setTime': {
        if (S.mode !== 'surface' || !surf) return 'Time of day only matters on the ground — let\'s land somewhere first.';
        surf.setSunEl(SUN_PRESETS[cmd.time] ?? 0.6);
        const mars = BODIES[S.sel].name === 'Mars' && /sun(set|rise)|dawn|dusk/.test(cmd.time);
        return mars ? 'Moving the Sun to the horizon. Look toward it — on Mars the glow turns blue.' : `Setting the Sun for ${cmd.time}.`;
      }
      case 'view':
        if (S.mode === 'surface') surfToggleView = true; else S.view = (S.view + 1) % 3;
        return 'Switching view.';
      case 'select':
        if (!b) return null; select(BODIES.indexOf(b)); return `Target set: ${b.name}.`;
      case 'music':
        if (Audio.toggleMusic() !== cmd.on) Audio.toggleMusic();
        return cmd.on ? 'Music on.' : 'Music off.';
    }
    return null;
  },
};
const vega = createVega(vegaApi);

async function askVega(text) {
  text = text.trim(); if (!text) return;
  $('who').textContent = 'You'; $('say').textContent = text; $('dialog').classList.remove('hidden');
  $('vegaOrb').classList.add('think');
  const answer = await vega.ask(text);
  $('vegaOrb').classList.remove('think');
  say(answer, Math.max(6, answer.length / 14));
  surf?.droneTalk?.(answer.length / 14);
}

// ---- typing
function openChat() {
  $('chat').classList.remove('hidden');
  const inp = $('chatIn'); inp.value = ''; inp.focus();
  keys.clear();
}
$('chatIn').addEventListener('keydown', (e) => {
  if (e.key === 'Enter') { const v = e.target.value; $('chat').classList.add('hidden'); e.target.blur(); askVega(v); }
  if (e.key === 'Escape') { $('chat').classList.add('hidden'); e.target.blur(); }
  e.stopPropagation();
});
$('vegaOrb').onclick = () => openChat();

// ---- talking (Chrome speech recognition; the browser sends the audio to its speech service)
const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
let rec = null;
function startListening() {
  if (!SR) { say('Voice input needs Chrome. Press Enter to type instead.', 5); return; }
  Audio.stopVoice();
  rec = new SR(); rec.lang = 'en-US'; rec.interimResults = true;
  let finalText = '';
  rec.onresult = (e) => { finalText = [...e.results].map((r) => r[0].transcript).join(' '); $('chatHint').textContent = `“${finalText}”`; };
  rec.onend = () => { $('vegaOrb').classList.remove('listen'); $('chatHint').textContent = ''; if (finalText) askVega(finalText); };
  rec.onerror = () => { $('chatHint').textContent = 'Microphone not available — press Enter to type.'; };
  rec.start(); $('vegaOrb').classList.add('listen'); $('chatHint').textContent = 'Listening…';
}
function stopListening() { rec?.stop(); }

// ================================================================ SPACE MUSEUM
const exCtx = () => ({ ms: now(), bodyPos: (n) => bodyPos(byName[n]), body: (n) => byName[n] });
const exPos = (ex) => ex.pos(exCtx());
let exhibit = null; // { ex, model, az, el, dist, factT }
const museumLight = new THREE.DirectionalLight(0xdfe8ff, 0.7); museumLight.visible = false; shipScene.add(museumLight); // soft key light from the viewer
function selectExhibit(id) {
  if (S.mode !== 'space') return;
  S.ex = id; S.free = false; renderList(); renderInfo(); Audio.ping(720); padMode();
}
function startExhibit(ex) {
  if (ex.surface) { // Perseverance / Eagle live on the ground: land there
    agentRun(async () => { const b = byName[ex.surface]; await doWarp(b); await doLand(b); });
    return `${ex.name} is on the surface of ${ex.surface}. Taking us down to it.`;
  }
  warpTo(ex.name, () => exPos(ex), () => exPos(ex), () => enterExhibit(ex));
  return null;
}
async function enterExhibit(ex) {
  S.mode = 'exhibit'; S.speed = 0;
  // start the camera on the sunlit side, a little off the sun line, so the craft is lit like a museum piece
  const sd = S.pos.clone().negate().normalize(), side = new THREE.Vector3().crossVectors(sd, new THREE.Vector3(0, 1, 0)).normalize();
  const cd = sd.multiplyScalar(0.8).addScaledVector(side, 0.75).add(new THREE.Vector3(0, 0.25, 0)).normalize();
  exhibit = { ex, model: null, az: Math.atan2(cd.x, cd.z), el: Math.asin(cd.y), dist: 5, factT: 0 };
  museumLight.visible = true; bloom.strength = 0.35; renderer.toneMappingExposure = 0.85;
  ship.group.visible = false;
  $('space').classList.add('hidden');
  renderExhibitPanel(ex);
  $('exhibit').classList.remove('hidden');
  say(ex.line, 12);
  const m = await loadExhibitModel(ex, 0.1); // ship scene: 1 unit = 10 m
  if (!exhibit || exhibit.ex !== ex) return;
  exhibit.model = m; exhibit.dist = Math.max(1.2, m.userData.radius * 3.1);
  shipScene.add(m);
  padMode();
}
function exitExhibit() {
  if (!exhibit) return;
  if (exhibit.model) shipScene.remove(exhibit.model);
  exhibit = null; museumLight.visible = false; bloom.strength = 0.7; renderer.toneMappingExposure = 1;
  ship.group.visible = true;
  $('exhibit').classList.add('hidden'); $('space').classList.remove('hidden');
  S.mode = 'space'; padMode();
}
function nextExhibit(dir) {
  const list = EXHIBITS.filter((e) => !e.surface);
  const i = list.indexOf(exhibit.ex), next = list[(i + dir + list.length) % list.length];
  exitExhibit(); S.ex = next.id; renderList(); renderInfo();
  warpTo(next.name, () => exPos(next), () => exPos(next), () => enterExhibit(next));
}
function renderExhibitPanel(ex) {
  const km = Math.max(0, exPos(ex).distanceTo(bodyPos(byName.Earth)) * KM_PER_UNIT - 6371); // from Earth's surface
  $('exhibit').innerHTML = `<div class="label">Space Museum · ${ex.years}</div><h2>${ex.name}</h2><div class="where">${ex.place}</div>
    <div class="live"><span>Distance from Earth right now</span><b>${fmtKm(km)}</b><span>Radio signal from here takes</span><b>${fmtLight(km)}</b></div>
    <ol>${ex.facts.map((f, i) => `<li style="animation-delay:${1 + i * 1.6}s">${f}</li>`).join('')}</ol>
    <div class="nav"><kbd>←</kbd><kbd>→</kbd> orbit · <kbd>[</kbd> <kbd>]</kbd> previous / next exhibit · <kbd>E</kbd> leave</div>`;
}
function exhibitCamera(dt, padLive) {
  const k = (c) => (keys.has(c) ? 1 : 0);
  exhibit.az += dt * 0.12 + (k('ArrowRight') + k('KeyD') - k('ArrowLeft') - k('KeyA') + (padLive ? pad.r : 0) + gp.lx + gp.rx) * dt * 1.2;
  exhibit.el = THREE.MathUtils.clamp(exhibit.el + (k('ArrowUp') + k('KeyW') - k('ArrowDown') - k('KeyS') + (padLive ? pad.p : 0) - gp.ly - gp.ry) * dt * 0.9, -1.2, 1.3);
  const d = exhibit.dist;
  shipCam.position.set(Math.sin(exhibit.az) * Math.cos(exhibit.el) * d, Math.sin(exhibit.el) * d, Math.cos(exhibit.az) * Math.cos(exhibit.el) * d);
  shipCam.up.set(0, 1, 0); shipCam.lookAt(0, 0, 0);
  museumLight.position.copy(shipCam.position).normalize().add(new THREE.Vector3(0, 0.6, 0));
  worldCam.quaternion.copy(shipCam.quaternion); worldCam.updateMatrixWorld();
  if (exhibit.model) exhibit.model.rotation.y += dt * 0.03;
}

// ================================================================ FLAG
function plantFlagNow() {
  if (!surf || surf.phase !== 'walk') return 'We need to be standing on a planet first. Land somewhere and I\'ll plant it.';
  if (!surf.plantFlag()) return null;
  Audio.thud(); Audio.ping(990);
  const n = surf.flagCount(), w = BODIES[S.sel].name;
  const line = n === 1 ? `The flag of Georgia now flies on ${w === 'Earth' ? 'the slopes of Kazbek' : w}. Gaumarjos!` : `Georgian flag number ${n} on ${w}. ${w === 'Moon' || w === 'Mercury' ? 'No wind here — it will stay exactly like that.' : 'Looking good.'}`;
  say(line, 6);
  return line;
}

// ================================================================ RING RUN (kart race in Saturn's rings)
let race = null, raceQ = new THREE.Quaternion(), raceQuip = 0, racePos0 = null;
const QUIPS = ['Ice!', 'That one was bigger than us.', 'I\'m detecting rocks. Many rocks.', 'Careful, I just had the hull polished.', 'Boing.', 'Was that a shortcut?'];
function startRace(retry = false) {
  const b = byName.Saturn, sp = bodyPos(b), pole = new THREE.Vector3(...b.pole);
  const sunDir = sp.clone().negate().normalize();
  const sunIn = sunDir.clone().addScaledVector(pole, -sunDir.dot(pole)).normalize();
  racePos0 = sp.clone().addScaledVector(sunIn, b.R * 1.85).addScaledVector(pole, 0.0016);
  S.pos.copy(racePos0);
  raceQ.setFromUnitVectors(new THREE.Vector3(0, 1, 0), pole);
  const inv = raceQ.clone().invert();
  race = createRingRun({ sunDirLocal: sunDir.clone().applyQuaternion(inv), saturnDirLocal: sp.clone().sub(racePos0).normalize().applyQuaternion(inv), renderer });
  race.setAspect(innerWidth / innerHeight);
  frontPass.scene = race.scene; frontPass.camera = race.cam;
  S.mode = 'race'; kbThrottle = 0;
  sendPad({ t: 'calibrate' }); sendPad({ t: 'reset' }); // phone: current tilt = straight ahead, gas at zero
  $('space').classList.add('hidden'); $('race').classList.remove('hidden');
  $('rResult').classList.add('hidden');
  if (!retry) say('Ring Run! Fly through all fourteen gates and follow the golden line. Grab the purple orbs for boost, skim the ice for close calls, and beat your ghost. Every hit costs one and a half seconds.', 8);
  padMode();
}
function restartRace() { if (race) { race.dispose(); race = null; } startRace(true); }
function exitRace() {
  if (!race) return;
  race.dispose(); race = null;
  frontPass.scene = shipScene; frontPass.camera = shipCam;
  const b = byName.Saturn; S.pos.copy(bodyPos(b)).add(arrivalOffset(b));
  setPose(bodyPos(b).sub(S.pos).normalize(), new THREE.Vector3(0, 1, 0));
  $('race').classList.add('hidden'); $('raceBig').classList.add('hidden'); $('rResult').classList.add('hidden'); $('space').classList.remove('hidden');
  S.mode = 'space'; S.speed = 0; kbThrottle = 0; sendPad({ t: 'reset' }); padMode();
}
const fmtTime = (s) => `${Math.floor(s / 60)}:${(s % 60).toFixed(2).padStart(5, '0')}`;
function raceFrame(dt, t, padLive, pressed) {
  const k = (c) => (keys.has(c) ? 1 : 0);
  // keyboard: W = gas (hold), S = brake, A/D or ←/→ = steer, ↑/↓ = climb/dive, Space = boost
  const gasKey = k('KeyW'), brakeKey = k('KeyS');
  const inp = {
    turn: THREE.MathUtils.clamp(k('ArrowRight') + k('KeyD') - k('ArrowLeft') - k('KeyA') + (padLive ? pad.r : 0) + gp.lx, -1, 1),
    pitch: THREE.MathUtils.clamp(k('ArrowUp') - k('ArrowDown') + (padLive ? pad.p : 0) - gp.ly, -1, 1),
    throttle: brakeKey || gp.lt > 0.3 ? 0 : Math.max(gasKey, padLive ? pad.th : 0, gp.rt),
    brake: !!brakeKey || gp.lt > 0.3,
    boost: keys.has('Space') || keys.has('ShiftLeft') || (padLive && pad.al),
  };
  if (pressed('KeyB')) Audio.horn();
  if (race.R.phase === 'done') { // results screen
    if (pressed('Enter', 'act') || pressed('KeyR')) { restartRace(); return; }
    if (pressed('Escape')) { exitRace(); return; }
  } else {
    if (pressed('Escape') || pressed('KeyE', 'act')) { exitRace(); return; }
    if (pressed('KeyQ', 'ok')) { race.respawn(); Audio.whoosh(1); raceToast('RESPAWN', '#6fd3ff'); }
  }
  const r = race.update(dt, inp, t / 1000);
  const ev = r.ev;
  if (ev.count !== undefined) { Audio.ping(ev.count ? 660 : 1320); bigText(ev.count ? String(ev.count) : 'GO!'); }
  if (ev.go) { Audio.ping(1320); bigText('GO!'); setTimeout(() => $('raceBig').classList.add('hidden'), 800); }
  if (ev.gate) { Audio.ping(880 + ev.gate * 30); sendPad({ t: 'buzz', ms: 25 }); }
  if (ev.split !== undefined) { const s = ev.split; $('rSplit').textContent = `${s < 0 ? '−' : '+'}${Math.abs(s).toFixed(2)} s`; $('rSplit').className = s < 0 ? 'faster' : 'slower'; clearTimeout(splitT); splitT = setTimeout(() => $('rSplit').className = 'hidden', 2200); }
  if (ev.orb) { Audio.ping(1760); raceToast('+ BOOST', '#d36bff'); sendPad({ t: 'buzz', ms: 20 }); }
  if (ev.close) { Audio.ping(1320); raceToast(race.R.close % 5 === 0 ? `${race.R.close} CLOSE CALLS!` : 'CLOSE CALL!', '#ffb35c'); }
  $('rWrong').classList.toggle('hidden', !r.wrongWay);
  if (ev.hit) { Audio.boing(); sendPad({ t: 'buzz', ms: [60, 30, 60] }); if (t - raceQuip > 7000) { raceQuip = t; say(QUIPS[Math.floor(Math.random() * QUIPS.length)], 3); } }
  if (ev.finish) {
    const R = race.R;
    const medal = { gold: '🥇', silver: '🥈', bronze: '🥉' }[R.medal];
    bigText(`${medal} ${fmtTime(R.time)}`);
    say(`Finish! ${R.medal} medal. ${ev.newBest ? 'New record — your ghost will race you next time!' : `Your best is ${Math.round(R.best)} seconds.`}`, 7);
    Audio.ping(1567); setTimeout(() => Audio.ping(2093), 180);
    setTimeout(() => $('raceBig').classList.add('hidden'), 2500);
    $('rResult').innerHTML = `<div class="medal">${medal}</div><h2>${R.medal.toUpperCase()}</h2><div class="rt">${fmtTime(R.time)}</div>
      <div class="rs"><span>Ice hits</span><b>${R.hits} (+${R.penalty.toFixed(1)} s)</b><span>Close calls</span><b>${R.close}</b><span>Boost orbs</span><b>${R.orbs} / 30</b><span>Best</span><b>${fmtTime(R.best)}${ev.newBest ? ' · NEW!' : ''}</b></div>
      <div class="rk"><kbd>Enter</kbd> race again · <kbd>Esc</kbd> leave<br><small>Phone: ACTION = race again</small></div>`;
    $('rResult').classList.remove('hidden'); padMode();
  }
  // world behind: Saturn and the rings as seen from inside the B ring
  S.pos.copy(racePos0);
  updateBodies(now(), t);
  worldCam.quaternion.copy(raceQ).multiply(race.cam.quaternion); worldCam.updateMatrixWorld();
  // HUD
  const R = race.R;
  $('rTime').textContent = fmtTime(Math.max(0, R.phase === 'done' ? R.time : R.time + R.penalty));
  $('rHits').textContent = R.hits ? `${R.hits} hits · +${R.penalty.toFixed(1)} s` : 'clean!';
  $('rGate').textContent = `${Math.min(R.gate + 1, race.gates.length)} / ${race.gates.length}`;
  $('rSpeed').textContent = `${Math.round(r.speed * 3.6)} km/h`;
  $('rBoost').style.width = `${r.boost * 100}%`;
  $('rBoost').classList.toggle('on', r.boosting);
  $('rBest').textContent = R.best ? fmtTime(R.best) : '—';
  Audio.setThrottle(Math.min(1, r.speed / 70));
  if (r.next) placeTargetLocal(r.next, race.cam, `GATE ${R.gate + 1}`, `${Math.round(r.next.distanceTo(race.pos))} m`);
  else $('target').classList.add('hidden');
}
let splitT = 0, toastT = 0;
function raceToast(s, color) { const el = $('rToast'); el.textContent = s; el.style.color = color; el.classList.remove('hidden'); el.style.animation = 'none'; void el.offsetWidth; el.style.animation = ''; clearTimeout(toastT); toastT = setTimeout(() => el.classList.add('hidden'), 900); }
function bigText(s) { $('raceBig').textContent = s; $('raceBig').classList.remove('hidden'); $('raceBig').style.animation = 'none'; void $('raceBig').offsetWidth; $('raceBig').style.animation = ''; }
function placeTargetLocal(p, cam, label, dist) {
  const el = $('target'); el.classList.remove('hidden');
  const c = p.clone().applyMatrix4(cam.matrixWorldInverse); const behind = c.z > 0; c.applyMatrix4(cam.projectionMatrix);
  let x = behind ? -c.x : c.x, y = behind ? -c.y : c.y;
  const edge = behind || Math.abs(x) > 0.9 || Math.abs(y) > 0.85;
  if (edge) { const s = 0.85 / Math.max(Math.abs(x), Math.abs(y), 1e-6); x *= s; y *= s; }
  el.classList.toggle('edge', edge);
  el.style.transform = `translate(${(x * 0.5 + 0.5) * innerWidth}px, ${(-y * 0.5 + 0.5) * innerHeight}px)`;
  el.querySelector('.arrow').style.transform = `rotate(${Math.atan2(x, y)}rad)`;
  $('tLabel').textContent = label; $('tDist').textContent = dist;
}

// ================================================================ VEGA's AI brain (local, free)
function brainUI() {
  const b = vega.brain;
  const txt = { off: 'AI brain: OFF · click to switch on (free, runs on your GPU, ~2 GB download once)', loading: `Loading AI brain… ${Math.round(b.progress * 100)}%`, on: 'AI brain: ON · improvising', error: 'AI brain failed to load — using the onboard library', unsupported: 'This browser has no WebGPU — AI brain unavailable' }[b.status];
  $('brainBtn').textContent = txt; $('brainBtn').className = b.status;
}
async function enableBrain() {
  if (vega.brain.status === 'on' || vega.brain.status === 'loading') return;
  try { localStorage.setItem('farhome.brain', '1'); } catch { /* blocked */ }
  const st = vega.enableBrain(() => brainUI()); brainUI();
  const s = await st; brainUI();
  if (s === 'on') say('My AI brain is online. Talk to me normally — I can improvise now.', 6);
  else if (s === 'unsupported') say('Your browser has no WebGPU, so my AI brain can\'t run here. Chrome or Edge on this laptop should work.', 7);
  else if (s === 'error') say('My AI brain could not load. I\'ll keep using my onboard library.', 6);
}
$('brainBtn').onclick = enableBrain;
