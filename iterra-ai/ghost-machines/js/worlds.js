// The Signal Map: Moon / Mars globes with beacons at real landing coordinates,
// plus a (not-to-scale) deep space map. A year slider turns beacons on and into "ghosts".
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { MACHINES } from './data.js';

const NOW_YEAR = 2026.87;

export function latLonToVec(lat, lon, r = 1) {
  const phi = ((lon + 180) / 360) * Math.PI * 2;
  const la = THREE.MathUtils.degToRad(lat);
  return new THREE.Vector3(-Math.cos(phi) * Math.cos(la) * r, Math.sin(la) * r, Math.sin(phi) * Math.cos(la) * r);
}

export function machineState(m, year) {
  if (year < m.start) return 'future';
  if (m.end == null || year < m.end) return 'active';
  return m.status === 'helping' ? 'helping' : 'ghost';
}

function starfield(count = 2500, radius = 60) {
  const g = new THREE.BufferGeometry();
  const pos = new Float32Array(count * 3);
  const col = new Float32Array(count * 3);
  for (let i = 0; i < count; i++) {
    const v = new THREE.Vector3().randomDirection().multiplyScalar(radius * (0.6 + Math.random() * 0.4));
    pos.set([v.x, v.y, v.z], i * 3);
    const t = Math.random();
    const c = new THREE.Color().setHSL(0.58 + t * 0.1, 0.5, 0.75 + Math.random() * 0.25);
    col.set([c.r, c.g, c.b], i * 3);
  }
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  return new THREE.Points(g, new THREE.PointsMaterial({ size: 0.12, vertexColors: true, transparent: true, opacity: 0.9, depthWrite: false }));
}

function atmosphere(color, scale = 1.06, power = 3.0, strength = 1.2) {
  const mat = new THREE.ShaderMaterial({
    uniforms: { c: { value: new THREE.Color(color) }, p: { value: power }, s: { value: strength } },
    vertexShader: `varying vec3 vN; varying vec3 vV; void main(){ vec4 mv = modelViewMatrix*vec4(position,1.); vN=normalize(normalMatrix*normal); vV=normalize(-mv.xyz); gl_Position=projectionMatrix*mv; }`,
    fragmentShader: `uniform vec3 c; uniform float p; uniform float s; varying vec3 vN; varying vec3 vV; void main(){ float f = pow(1.0 - abs(dot(vN, vV)), p) * s; gl_FragColor = vec4(c, f); }`,
    transparent: true, blending: THREE.AdditiveBlending, side: THREE.BackSide, depthWrite: false,
  });
  const m = new THREE.Mesh(new THREE.SphereGeometry(1, 64, 64), mat);
  m.scale.setScalar(scale);
  return m;
}

function glowSprite(color, size) {
  const c = document.createElement('canvas'); c.width = c.height = 128;
  const g = c.getContext('2d');
  const grd = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  grd.addColorStop(0, color); grd.addColorStop(0.25, color.replace('1)', '0.5)')); grd.addColorStop(1, 'rgba(0,0,0,0)');
  g.fillStyle = grd; g.fillRect(0, 0, 128, 128);
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(c), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
  s.scale.setScalar(size);
  return s;
}

function orbitRing(r, color = 0x5a6ea8, opacity = 0.45) {
  const pts = [];
  for (let i = 0; i <= 128; i++) { const a = (i / 128) * Math.PI * 2; pts.push(new THREE.Vector3(Math.cos(a) * r, 0, Math.sin(a) * r)); }
  return new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), new THREE.LineBasicMaterial({ color, transparent: true, opacity }));
}

const polar = (r, deg, y = 0) => new THREE.Vector3(Math.cos(THREE.MathUtils.degToRad(deg)) * r, y, -Math.sin(THREE.MathUtils.degToRad(deg)) * r);

export function createMap(root, { onSelect, onHover }) {
  const canvasWrap = root.querySelector('.map-canvas');
  const overlay = root.querySelector('.beacons');
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  canvasWrap.appendChild(renderer.domElement);

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(40, 1, 0.05, 200);
  camera.position.set(0, 0.4, 3.4);
  scene.add(camera);
  const controls = new OrbitControls(camera, renderer.domElement);
  controls.enableDamping = true; controls.enablePan = false;
  controls.minDistance = 1.9; controls.maxDistance = 6;
  controls.autoRotate = true; controls.autoRotateSpeed = 0.35;
  let idleT = null;
  controls.addEventListener('start', () => { controls.autoRotate = false; clearTimeout(idleT); });
  controls.addEventListener('end', () => { idleT = setTimeout(() => (controls.autoRotate = true), 6000); });

  scene.add(starfield());
  scene.add(new THREE.AmbientLight(0xffffff, 0.18));
  const sunLight = new THREE.DirectionalLight(0xffffff, 2.6);
  sunLight.position.set(-2, 1.2, 3); camera.add(sunLight);

  const loader = new THREE.TextureLoader();
  const groups = {};
  const anchors = {}; // machine id -> Object3D

  // Globes
  for (const w of ['moon', 'mars']) {
    const g = new THREE.Group();
    const tex = loader.load(w === 'moon' ? 'tex/2k_moon.jpg' : 'tex/2k_mars.jpg');
    tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8;
    const globe = new THREE.Mesh(new THREE.SphereGeometry(1, 96, 96), new THREE.MeshStandardMaterial({ map: tex, roughness: 1, metalness: 0 }));
    g.add(globe);
    g.add(atmosphere(w === 'mars' ? '#ff8a5c' : '#9fb4ff', w === 'mars' ? 1.035 : 1.03, w === 'mars' ? 3.2 : 4.0, w === 'mars' ? 0.55 : 0.4));
    for (const m of MACHINES.filter((x) => x.world === w)) {
      const a = new THREE.Object3D(); a.position.copy(latLonToVec(m.lat, m.lon, 1.0)); a.userData.normal = a.position.clone().normalize();
      globe.add(a); anchors[m.id] = a;
    }
    g.userData.globe = globe;
    g.visible = false; scene.add(g); groups[w] = g;
  }

  // Deep space (not to scale)
  {
    const g = new THREE.Group();
    const sun = new THREE.Mesh(new THREE.SphereGeometry(0.35, 48, 48), new THREE.MeshBasicMaterial({ color: 0xffd27a }));
    g.add(sun); g.add(glowSprite('rgba(255,200,110,1)', 2.6));
    const P = {
      earth: polar(1.6, 200), mars: polar(2.3, 150), vesta: polar(3.0, 95), ceres: polar(3.4, 60), jupiter: polar(4.8, 20),
    };
    const R = { earth: 1.6, mars: 2.3, jupiter: 4.8 };
    for (const [k, r] of Object.entries(R)) g.add(orbitRing(r));
    // asteroid belt
    const bg = new THREE.BufferGeometry(); const bp = [];
    for (let i = 0; i < 1400; i++) { const a = Math.random() * Math.PI * 2; const r = 2.8 + Math.random() * 0.9; bp.push(Math.cos(a) * r, (Math.random() - 0.5) * 0.12, Math.sin(a) * r); }
    bg.setAttribute('position', new THREE.Float32BufferAttribute(bp, 3));
    g.add(new THREE.Points(bg, new THREE.PointsMaterial({ color: 0x8c8aa0, size: 0.025, transparent: true, opacity: 0.8 })));
    const planet = (pos, r, color, label) => {
      const m = new THREE.Mesh(new THREE.SphereGeometry(r, 32, 32), new THREE.MeshStandardMaterial({ color, roughness: 0.8, emissive: color, emissiveIntensity: 0.25 }));
      m.position.copy(pos); g.add(m);
      const a = new THREE.Object3D(); a.position.copy(pos); a.userData.label = label; a.userData.offsetY = r; g.add(a);
      return a;
    };
    const tags = [planet(P.earth, 0.09, 0x3d7bff, 'Earth'), planet(P.mars, 0.06, 0xd0603a, 'Mars'), planet(P.vesta, 0.035, 0xaaa59a, 'Vesta'),
      planet(P.ceres, 0.05, 0xb7b2a8, 'Ceres'), planet(P.jupiter, 0.22, 0xd9b48a, 'Jupiter')];
    g.userData.tags = tags;

    const far = (deg, y) => polar(6.6, deg, y);
    const paths = {
      pioneer: { keys: [[1972.17, P.earth], [1973.92, P.jupiter], [2026.9, far(-18, -0.3)]], color: 0xffb547 },
      voyager: { keys: [[1977.68, P.earth], [1979.18, polar(4.8, 35)], [2026.9, far(62, 1.6)]], color: 0x5ef2d6 },
      dawn: { keys: [[2007.74, P.earth], [2011.54, P.vesta], [2012.68, P.vesta], [2015.18, P.ceres], [2030, P.ceres]], color: 0xffb547 },
      kepler: { keys: [[2009.18, P.earth], [2018.83, polar(1.6, 235)], [2030, polar(1.6, 262)]], color: 0xffb547, ring: true },
    };
    for (const [k, p] of Object.entries(paths)) {
      const pts = p.ring ? [] : p.keys.map((x) => x[1]);
      if (p.ring) for (let i = 0; i <= 30; i++) pts.push(polar(1.6, 200 + (62 * i) / 30));
      const curve = new THREE.CatmullRomCurve3(pts, false, 'centripetal');
      const line = new THREE.Line(new THREE.BufferGeometry().setFromPoints(curve.getPoints(160)),
        new THREE.LineDashedMaterial({ color: p.color, dashSize: 0.12, gapSize: 0.08, transparent: true, opacity: 0.55 }));
      line.computeLineDistances(); g.add(line);
      const a = new THREE.Object3D(); g.add(a); p.anchor = a;
    }
    g.userData.paths = paths;
    anchors.pioneer10 = paths.pioneer.anchor; anchors.voyager1 = paths.voyager.anchor;
    anchors.dawn = paths.dawn.anchor; anchors.kepler = paths.kepler.anchor;
    g.visible = false; scene.add(g); groups.deep = g;
  }

  // HTML beacons
  const beaconEls = {};
  for (const m of MACHINES) {
    const b = document.createElement('button');
    b.className = 'beacon'; b.dataset.id = m.id; b.dataset.world = m.world;
    b.innerHTML = `<span class="ring"></span><span class="ring r2"></span><span class="dot"></span><span class="b-label">${m.name}</span>`;
    b.setAttribute('aria-label', `${m.full}. ${m.when}. ${m.statusText}`);
    b.addEventListener('click', () => onSelect(m));
    b.addEventListener('mouseenter', () => onHover?.(m, b));
    b.addEventListener('focus', () => onHover?.(m, b));
    b.addEventListener('mouseleave', () => onHover?.(null));
    overlay.appendChild(b); beaconEls[m.id] = b;
  }
  const tagEls = groups.deep.userData.tags.map((t) => {
    const s = document.createElement('span'); s.className = 'space-tag'; s.textContent = t.userData.label; overlay.appendChild(s); return s;
  });

  let world = 'moon';
  let year = NOW_YEAR;

  function lerpKeys(keys, y) {
    if (y <= keys[0][0]) return keys[0][1].clone();
    for (let i = 1; i < keys.length; i++) {
      if (y <= keys[i][0]) { const t = (y - keys[i - 1][0]) / (keys[i][0] - keys[i - 1][0]); return keys[i - 1][1].clone().lerp(keys[i][1], t); }
    }
    return keys[keys.length - 1][1].clone();
  }

  function setWorld(w) {
    world = w;
    for (const k in groups) groups[k].visible = k === w;
    for (const [id, el] of Object.entries(beaconEls)) el.hidden = el.dataset.world !== w;
    tagEls.forEach((t) => (t.hidden = w !== 'deep'));
    root.dataset.world = w;
    if (w === 'deep') {
      controls.minDistance = 4; controls.maxDistance = 22; controls.autoRotateSpeed = 0.15;
      camera.position.set(0, 8.2, 10.5); controls.target.set(0.9, 0, -0.6);
    } else {
      controls.minDistance = 1.9; controls.maxDistance = 6; controls.autoRotateSpeed = 0.35;
      controls.target.set(0, 0, 0);
      camera.position.set(0, 0.35, 3.3);
      // turn globe so the first machine faces us
      const first = MACHINES.find((m) => m.world === w);
      const v = latLonToVec(first.lat, first.lon);
      groups[w].userData.globe.rotation.set(0, Math.atan2(-v.x, v.z) + (w === 'mars' ? -0.75 : 0.15), 0);
    }
    controls.update();
    applyYear();
  }

  function applyYear() {
    for (const m of MACHINES) {
      const el = beaconEls[m.id];
      const st = machineState(m, year);
      el.dataset.state = st;
    }
    const p = groups.deep.userData.paths;
    p.pioneer.anchor.position.copy(lerpKeys(p.pioneer.keys, year));
    p.voyager.anchor.position.copy(lerpKeys(p.voyager.keys, year));
    p.dawn.anchor.position.copy(lerpKeys(p.dawn.keys, year));
    p.kepler.anchor.position.copy(lerpKeys(p.kepler.keys, year));
  }

  function setYear(y) { year = y; applyYear(); }

  function focusMachine(m) {
    if (m.world !== world || world === 'deep') return;
    const globe = groups[world].userData.globe;
    const v = latLonToVec(m.lat, m.lon);
    const target = Math.atan2(-v.x, v.z);
    const start = globe.rotation.y; let d = target - start; d = Math.atan2(Math.sin(d), Math.cos(d));
    controls.autoRotate = false; clearTimeout(idleT); idleT = setTimeout(() => (controls.autoRotate = true), 8000);
    const camStart = camera.position.clone(); const camEnd = new THREE.Vector3(0, Math.sin(THREE.MathUtils.degToRad(m.lat)) * 2.6, 2.6).setLength(camStart.length());
    const t0 = performance.now();
    const step = () => { const t = Math.min(1, (performance.now() - t0) / 900); const e = 1 - Math.pow(1 - t, 3);
      globe.rotation.y = start + d * e; camera.position.lerpVectors(camStart, camEnd, e); if (t < 1) requestAnimationFrame(step); };
    step();
  }

  const tmp = new THREE.Vector3(); const camDir = new THREE.Vector3(); const wn = new THREE.Vector3();
  function resize() {
    const w = canvasWrap.clientWidth, h = canvasWrap.clientHeight;
    if (!w || !h) return;
    renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix();
  }
  new ResizeObserver(resize).observe(canvasWrap);

  let running = true;
  function project(obj, el, extraY = 0, checkBack = false) {
    obj.getWorldPosition(tmp);
    let visible = true;
    if (checkBack) {
      wn.copy(obj.userData.normal).applyQuaternion(obj.parent.getWorldQuaternion(new THREE.Quaternion()));
      camDir.copy(camera.position).sub(tmp).normalize();
      visible = wn.dot(camDir) > 0.08;
    }
    tmp.y += extraY;
    tmp.project(camera);
    const w = canvasWrap.clientWidth, h = canvasWrap.clientHeight;
    el.style.transform = `translate(${(tmp.x * 0.5 + 0.5) * w}px, ${(-tmp.y * 0.5 + 0.5) * h}px)`;
    el.classList.toggle('behind', !visible);
  }
  function loop() {
    if (!running) return;
    requestAnimationFrame(loop);
    controls.update();
    if (world !== 'deep') groups[world].userData.globe.rotation.y += 0.0;
    renderer.render(scene, camera);
    for (const m of MACHINES) if (m.world === world) project(anchors[m.id], beaconEls[m.id], 0, world !== 'deep');
    if (world === 'deep') groups.deep.userData.tags.forEach((t, i) => project(t, tagEls[i], -t.userData.offsetY - 0.05));
  }
  resize(); setWorld('moon'); loop();
  window.__mapReady = true;

  return {
    setWorld, setYear, focusMachine, resize,
    pause() { running = false; }, resume() { if (!running) { running = true; resize(); loop(); } },
    get year() { return year; }, NOW_YEAR,
  };
}
