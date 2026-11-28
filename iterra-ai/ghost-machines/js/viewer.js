// 3D machine viewer: clickable parts + numbered pins + camera fly-to.
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { DRACOLoader } from 'three/addons/loaders/DRACOLoader.js';

const draco = new DRACOLoader().setDecoderPath('vendor/three/addons/libs/draco/gltf/');
const gltfLoader = new GLTFLoader().setDRACOLoader(draco);
const cache = new Map();

function groundTexture(kind) {
  const c = document.createElement('canvas'); c.width = c.height = 512;
  const g = c.getContext('2d');
  const base = kind === 'mars' ? [176, 98, 58] : [128, 128, 128];
  g.fillStyle = `rgb(${base})`; g.fillRect(0, 0, 512, 512);
  // speckles + craters / pebbles
  for (let i = 0; i < 9000; i++) {
    const v = (Math.random() - 0.5) * 50;
    g.fillStyle = `rgba(${base[0] + v},${base[1] + v * 0.8},${base[2] + v * 0.6},0.6)`;
    g.fillRect(Math.random() * 512, Math.random() * 512, 1 + Math.random() * 2, 1 + Math.random() * 2);
  }
  for (let i = 0; i < (kind === 'mars' ? 140 : 40); i++) {
    const x = Math.random() * 512, y = Math.random() * 512, r = kind === 'mars' ? 1 + Math.random() * 4 : 4 + Math.random() * 18;
    g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2);
    g.fillStyle = kind === 'mars' ? 'rgba(60,30,20,0.55)' : 'rgba(40,40,40,0.25)'; g.fill();
    if (kind !== 'mars') { g.beginPath(); g.arc(x - r * 0.15, y - r * 0.15, r * 0.85, 0, Math.PI * 2); g.fillStyle = 'rgba(200,200,200,0.12)'; g.fill(); }
  }
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(5, 5); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  return t;
}

function radialAlpha() {
  const c = document.createElement('canvas'); c.width = c.height = 256;
  const g = c.getContext('2d'); const grd = g.createRadialGradient(128, 128, 20, 128, 128, 128);
  grd.addColorStop(0, '#fff'); grd.addColorStop(0.55, '#fff'); grd.addColorStop(1, '#000');
  g.fillStyle = grd; g.fillRect(0, 0, 256, 256); return new THREE.CanvasTexture(c);
}

function stars() {
  const g = new THREE.BufferGeometry(); const p = [];
  for (let i = 0; i < 2000; i++) { const v = new THREE.Vector3().randomDirection().multiplyScalar(40 + Math.random() * 20); if (v.y > -5) p.push(v.x, v.y, v.z); }
  g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3));
  return new THREE.Points(g, new THREE.PointsMaterial({ color: 0xffffff, size: 0.12, transparent: true, opacity: 0.85 }));
}

// Small hand-made props for things left next to Eagle (not part of the NASA model).
function makeProp(kind) {
  const g = new THREE.Group();
  const metal = new THREE.MeshStandardMaterial({ color: 0xd8d8d8, metalness: 0.6, roughness: 0.35 });
  const gold = new THREE.MeshStandardMaterial({ color: 0xd9a441, metalness: 0.8, roughness: 0.3 });
  const panel = new THREE.MeshStandardMaterial({ color: 0x1b2a5a, metalness: 0.4, roughness: 0.3, emissive: 0x0a1030 });
  if (kind === 'easep') {
    const box = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.12, 0.14), gold); box.position.y = 0.08; g.add(box);
    for (const s of [-1, 1]) { const p = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.01, 0.14), panel); p.position.set(s * 0.19, 0.12, 0); p.rotation.z = s * -0.15; g.add(p); }
    const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.004, 0.004, 0.14), metal); mast.position.set(0.04, 0.2, 0); g.add(mast);
  } else {
    const legs = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.07, 0.16), metal); legs.position.y = 0.035; g.add(legs);
    const face = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.02, 0.22), metal); face.position.y = 0.09; face.rotation.x = -0.45; g.add(face);
    const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d');
    x.fillStyle = '#9aa'; x.fillRect(0, 0, 128, 128);
    for (let i = 0; i < 10; i++) for (let j = 0; j < 10; j++) { x.beginPath(); x.arc(7 + i * 12.6, 7 + j * 12.6, 5, 0, 7); x.fillStyle = '#334'; x.fill(); }
    const top = new THREE.Mesh(new THREE.PlaneGeometry(0.25, 0.21), new THREE.MeshStandardMaterial({ map: new THREE.CanvasTexture(c), metalness: 0.7, roughness: 0.2 }));
    top.position.set(0, 0.101, 0.004); top.rotation.x = -Math.PI / 2 - 0.45; g.add(top);
  }
  g.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
  return g;
}

export function createViewer(root, { onPart }) {
  const wrap = root.querySelector('.viewer-canvas');
  const pinLayer = root.querySelector('.pins');
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.05;
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  wrap.appendChild(renderer.domElement);

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(38, 1, 0.01, 200);
  const controls = new OrbitControls(camera, renderer.domElement);
  controls.enableDamping = true; controls.minDistance = 0.35; controls.maxDistance = 8; controls.maxPolarAngle = Math.PI * 0.495;

  const hemi = new THREE.HemisphereLight(0xffffff, 0x444444, 1.2); scene.add(hemi);
  const sun = new THREE.DirectionalLight(0xffffff, 2.8); sun.position.set(4, 6, 3); sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048); Object.assign(sun.shadow.camera, { left: -3, right: 3, top: 3, bottom: -3, near: 0.5, far: 20 }); sun.shadow.bias = -0.0005;
  scene.add(sun);
  const starPts = stars(); scene.add(starPts);
  const alpha = radialAlpha();
  const grounds = {
    moon: new THREE.Mesh(new THREE.CircleGeometry(7, 64), new THREE.MeshStandardMaterial({ map: groundTexture('moon'), roughness: 1, alphaMap: alpha, transparent: true })),
    mars: new THREE.Mesh(new THREE.CircleGeometry(7, 64), new THREE.MeshStandardMaterial({ map: groundTexture('mars'), roughness: 1, alphaMap: alpha, transparent: true })),
  };
  for (const g of Object.values(grounds)) { g.rotation.x = -Math.PI / 2; g.receiveShadow = true; g.visible = false; scene.add(g); }

  let model = null, props = [], machine = null, parts = [], pins = [], selected = null, spinNodes = [];
  const raycaster = new THREE.Raycaster();
  let anim = null;

  function resize() {
    const w = wrap.clientWidth, h = wrap.clientHeight; if (!w || !h) return;
    renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix();
  }
  new ResizeObserver(resize).observe(wrap);

  function clear() {
    if (model) scene.remove(model);
    props.forEach((p) => scene.remove(p)); props = [];
    pinLayer.innerHTML = ''; pins = []; parts = []; selected = null; spinNodes = [];
  }

  function nodeBox(names) {
    const box = new THREE.Box3();
    for (const n of names) { const o = model.getObjectByName(n); if (o) box.union(new THREE.Box3().setFromObject(o)); }
    return box;
  }

  async function load(m) {
    clear(); machine = m;
    root.dataset.ground = m.ground;
    grounds.moon.visible = m.ground === 'moon'; grounds.mars.visible = m.ground === 'mars';
    starPts.visible = m.ground !== 'mars';
    hemi.color.set(m.ground === 'mars' ? 0xffe2c8 : 0xffffff); hemi.groundColor.set(m.ground === 'mars' ? 0x6a3a22 : 0x333333);
    hemi.intensity = m.ground === 'space' ? 0.7 : 1.2;
    sun.color.set(m.ground === 'mars' ? 0xffe8d0 : 0xffffff);

    let gltf = cache.get(m.model);
    if (!gltf) { gltf = await gltfLoader.loadAsync(m.model); cache.set(m.model, gltf); }
    model = gltf.scene.clone(true);
    // normalise: biggest side = 2 units, sitting on y = 0
    model.position.set(0, 0, 0); model.scale.setScalar(1); model.updateMatrixWorld(true);
    const box = new THREE.Box3().setFromObject(model); const size = box.getSize(new THREE.Vector3()); const c = box.getCenter(new THREE.Vector3());
    const s = 2 / Math.max(size.x, size.y, size.z); model.scale.setScalar(s);
    model.position.set(-c.x * s, -box.min.y * s, -c.z * s);
    model.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; o.material = o.material.clone(); o.userData.baseEmissive = o.material.emissive?.clone(); } });
    scene.add(model); model.updateMatrixWorld(true);

    // parts
    for (const p of m.parts) {
      const part = { ...p, objs: [], home: new Map() };
      if (p.nodes) {
        for (const n of p.nodes) { const o = model.getObjectByName(n); if (o) { part.objs.push(o); o.traverse((x) => (x.userData.partId = p.id)); } }
        const b = nodeBox(p.pinNodes || p.nodes); part.anchor = b.isEmpty() ? new THREE.Vector3() : b.getCenter(new THREE.Vector3());
        part.anchor.y = Math.max(part.anchor.y, b.max.y - 0.01);
        if (p.at) part.anchor.set(...p.at);
      } else part.anchor = new THREE.Vector3(...p.at);
      if (p.prop) { const pr = makeProp(p.prop); pr.position.set(p.at[0], 0, p.at[2]); pr.scale.setScalar(0.85); pr.traverse((x) => (x.userData.partId = p.id)); scene.add(pr); props.push(pr); part.objs.push(pr); part.anchor = new THREE.Vector3(p.at[0], p.at[1], p.at[2]); }
      if (p.spin) spinNodes = part.objs.filter((o) => /rotors|parts/.test(o.name));
      parts.push(part);
    }
    parts.forEach((part, i) => {
      const b = document.createElement('button');
      b.className = 'pin'; b.innerHTML = `<span>${i + 1}</span>`; b.title = part.name;
      b.setAttribute('aria-label', `Part ${i + 1}: ${part.name}`);
      b.addEventListener('click', (e) => { e.stopPropagation(); select(part.id); });
      pinLayer.appendChild(b); pins.push(b); part.pin = b;
    });

    // camera
    const v = m.view;
    controls.target.set(...v.target); camera.position.set(...v.pos);
    controls.maxPolarAngle = m.ground === 'space' ? Math.PI : Math.PI * 0.495;
    controls.update(); resize();
    return parts;
  }

  function setHighlight(part, on) {
    for (const o of part?.objs || []) o.traverse((x) => {
      if (!x.isMesh || !x.material.emissive) return;
      if (on) { x.material.emissive.set(0x5ef2d6); x.material.emissiveIntensity = 0.55; }
      else { x.material.emissive.copy(x.userData.baseEmissive || new THREE.Color(0)); x.material.emissiveIntensity = 1; }
    });
  }

  function flyTo(target, dist) {
    const dir = camera.position.clone().sub(controls.target).normalize();
    const fromT = controls.target.clone(), fromP = camera.position.clone();
    const toT = target.clone(), toP = target.clone().add(dir.multiplyScalar(dist));
    if (machine.ground !== 'space') toP.y = Math.max(toP.y, 0.12);
    const t0 = performance.now();
    anim = () => { const t = Math.min(1, (performance.now() - t0) / 900); const e = 1 - Math.pow(1 - t, 3);
      controls.target.lerpVectors(fromT, toT, e); camera.position.lerpVectors(fromP, toP, e); if (t >= 1) anim = null; };
  }

  function select(id, { fly = true } = {}) {
    const part = parts.find((p) => p.id === id); if (!part) return;
    if (selected) { setHighlight(selected, false); selected.pin.classList.remove('active'); }
    selected = part; setHighlight(part, true); part.pin.classList.add('active', 'seen');
    if (fly) flyTo(part.anchor, part.zoom || (machine.ground === 'space' ? 1.1 : 1.35));
    onPart?.(part);
  }

  // InSight: move instruments from the deck to the ground, like the real arm did.
  const DEPLOY = { SEIS: [0.06, 0.62], WTS: [0.06, 0.62], HP3_v3d_baked: [-0.28, 0.6] };
  let deployed = false;
  function deploy() {
    if (deployed || !model) return false; deployed = true;
    const moves = [];
    for (const [name, [x, z]] of Object.entries(DEPLOY)) {
      const o = model.getObjectByName(name); if (!o) continue;
      const b = new THREE.Box3().setFromObject(o); const c = b.getCenter(new THREE.Vector3());
      const lift = name === 'WTS' ? 0 : 0;
      const delta = new THREE.Vector3(x - c.x, -b.min.y + lift, z - c.z);
      const startWorld = o.getWorldPosition(new THREE.Vector3());
      moves.push({ o, startWorld, endWorld: startWorld.clone().add(delta), delay: name === 'WTS' ? 1400 : name === 'HP3_v3d_baked' ? 2600 : 0 });
    }
    const t0 = performance.now();
    const step = () => {
      let done = true;
      for (const mv of moves) {
        const t = Math.min(1, Math.max(0, (performance.now() - t0 - mv.delay) / 1300)); if (t < 1) done = false;
        const e = t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
        const p = mv.startWorld.clone().lerp(mv.endWorld, e); p.y += Math.sin(e * Math.PI) * 0.35;
        mv.o.parent.worldToLocal(p); mv.o.position.copy(p);
      }
      model.updateMatrixWorld(true);
      for (const part of parts) if (part.deploy) { const b = nodeBox(part.nodes); part.anchor = b.getCenter(new THREE.Vector3()); part.anchor.y = b.max.y - 0.01; }
      if (!done) requestAnimationFrame(step);
    };
    step();
    return true;
  }

  // click on the model
  let down = null;
  renderer.domElement.addEventListener('pointerdown', (e) => (down = [e.clientX, e.clientY]));
  renderer.domElement.addEventListener('pointerup', (e) => {
    if (!down || Math.hypot(e.clientX - down[0], e.clientY - down[1]) > 6) return;
    const r = renderer.domElement.getBoundingClientRect();
    raycaster.setFromCamera(new THREE.Vector2(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1), camera);
    const hits = raycaster.intersectObjects([model, ...props].filter(Boolean), true);
    const hit = hits.find((h) => h.object.userData.partId);
    if (hit) select(hit.object.userData.partId);
    else if (hits.length) { // nearest pin to hit point
      let best = null, bd = 0.35;
      for (const p of parts) { const d = p.anchor.distanceTo(hits[0].point); if (d < bd) { bd = d; best = p; } }
      if (best) select(best.id);
    }
  });
  renderer.domElement.addEventListener('pointermove', (e) => {
    if (!model) return;
    const r = renderer.domElement.getBoundingClientRect();
    raycaster.setFromCamera(new THREE.Vector2(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1), camera);
    const hit = raycaster.intersectObjects([model, ...props], true).find((h) => h.object.userData.partId);
    renderer.domElement.style.cursor = hit ? 'pointer' : 'grab';
  });

  const tmp = new THREE.Vector3();
  let running = false;
  function loop() {
    if (!running) return;
    requestAnimationFrame(loop);
    anim?.();
    controls.update();
    const t = performance.now() / 1000;
    spinNodes.forEach((o, i) => (o.rotation.y += (i % 2 ? -1 : 1) * (selected?.spin ? 0.45 : 0.0)));
    if (machine?.ground === 'space' && model && !anim) model.rotation.y = Math.sin(t * 0.15) * 0.08;
    renderer.render(scene, camera);
    const w = wrap.clientWidth, h = wrap.clientHeight;
    for (const p of parts) {
      tmp.copy(p.anchor).project(camera);
      const vis = tmp.z < 1;
      p.pin.style.transform = `translate(${(tmp.x * 0.5 + 0.5) * w}px, ${(-tmp.y * 0.5 + 0.5) * h}px)`;
      p.pin.hidden = !vis;
    }
  }

  return {
    load: async (m) => { deployed = false; const r = await load(m); return r; },
    select, deploy, get deployed() { return deployed; },
    start() { if (!running) { running = true; resize(); loop(); } },
    stop() { running = false; },
    resetView() { if (machine) { const v = machine.view; const fromT = controls.target.clone(), fromP = camera.position.clone(); const toT = new THREE.Vector3(...v.target), toP = new THREE.Vector3(...v.pos); const t0 = performance.now(); anim = () => { const t = Math.min(1, (performance.now() - t0) / 900); const e = 1 - Math.pow(1 - t, 3); controls.target.lerpVectors(fromT, toT, e); camera.position.lerpVectors(fromP, toP, e); if (t >= 1) anim = null; }; } },
    get parts() { return parts; },
    // dev helper: 3D point on the model under a screen position (used to place pins)
    pick(x, y) {
      const r = renderer.domElement.getBoundingClientRect();
      raycaster.setFromCamera(new THREE.Vector2(((x - r.left) / r.width) * 2 - 1, -((y - r.top) / r.height) * 2 + 1), camera);
      const h = raycaster.intersectObjects([model, ...props], true)[0];
      return h ? [h.point.x, h.point.y, h.point.z].map((v) => +v.toFixed(3)).concat(h.object.name) : null;
    },
  };
}
