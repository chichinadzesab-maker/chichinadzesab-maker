// The ship "ARDENT" — an original design built from code (no downloaded model).
// Ship-scene units: 1 unit = 10 m. Forward = -Z.
import * as THREE from 'three';

function mat(color, metalness, roughness, extra = {}) {
  return new THREE.MeshStandardMaterial({ color, metalness, roughness, ...extra });
}

// Small procedural "panel lines" texture so the hull isn't a flat colour
function panelTexture() {
  const c = document.createElement('canvas'); c.width = c.height = 256;
  const g = c.getContext('2d');
  g.fillStyle = '#d9dde3'; g.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 70; i++) {
    const v = 200 + Math.random() * 40 | 0;
    g.fillStyle = `rgb(${v},${v + 2},${v + 6})`;
    g.fillRect(Math.random() * 256, Math.random() * 256, 20 + Math.random() * 70, 10 + Math.random() * 40);
  }
  g.strokeStyle = 'rgba(60,66,76,.55)'; g.lineWidth = 1.5;
  for (let i = 0; i <= 256; i += 32) { g.beginPath(); g.moveTo(i, 0); g.lineTo(i, 256); g.stroke(); g.beginPath(); g.moveTo(0, i); g.lineTo(256, i); g.stroke(); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8;
  return t;
}

export function createShip() {
  const ship = new THREE.Group();
  const panels = panelTexture();
  const hull = mat(0xffffff, 0.35, 0.45, { map: panels });
  const dark = mat(0x2a2f38, 0.6, 0.5);
  const gold = mat(0xd8a640, 1.0, 0.32);
  const solar = mat(0x16224a, 0.7, 0.25, { emissive: 0x050a1a });
  const radiator = mat(0x3a3d42, 0.4, 0.6, { emissive: 0x2a0a02 });
  const glass = new THREE.MeshStandardMaterial({ color: 0x0c1520, metalness: 1, roughness: 0.08, emissive: 0x5fc8ff, emissiveIntensity: 0.6 });
  const warm = new THREE.MeshBasicMaterial({ color: new THREE.Color(1.1, 0.75, 0.4) });

  const along = (geo) => geo.rotateX(Math.PI / 2); // cylinder axis Y -> Z

  // spine
  ship.add(new THREE.Mesh(along(new THREE.CylinderGeometry(0.22, 0.22, 11, 16)), dark));
  // truss beams around the spine
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2 + Math.PI / 4;
    const beam = new THREE.Mesh(along(new THREE.BoxGeometry(0.08, 0.08, 9)), mat(0x8a909a, 0.8, 0.4));
    beam.position.set(Math.cos(a) * 0.45, Math.sin(a) * 0.45, 0.8);
    ship.add(beam);
  }

  // command module (front)
  const cm = new THREE.Mesh(along(new THREE.CapsuleGeometry(0.75, 1.6, 8, 24)), hull);
  cm.position.z = -6; ship.add(cm);
  const nose = new THREE.Mesh(along(new THREE.ConeGeometry(0.75, 1.2, 24)).rotateY(Math.PI), hull);
  nose.position.z = -7.7; ship.add(nose);
  const win = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.18, 0.5), glass);
  win.position.set(0, 0.62, -6.9); win.rotation.x = -0.35; ship.add(win);

  // rotating habitat ring (artificial gravity)
  const ring = new THREE.Group();
  ring.position.z = -2.6;
  ring.add(new THREE.Mesh(new THREE.TorusGeometry(3.1, 0.36, 20, 120), hull));
  const lights = new THREE.Mesh(new THREE.TorusGeometry(2.76, 0.05, 6, 120), warm);
  ring.add(lights);
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    const spoke = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 3.1, 8), dark);
    spoke.position.set(Math.cos(a) * 1.55, Math.sin(a) * 1.55, 0);
    spoke.rotation.z = a - Math.PI / 2;
    ring.add(spoke);
    const pod = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.9, 0.95), hull);
    pod.position.set(Math.cos(a) * 3.1, Math.sin(a) * 3.1, 0);
    pod.rotation.z = a;
    ring.add(pod);
  }
  const hub = new THREE.Mesh(along(new THREE.CylinderGeometry(0.55, 0.55, 0.9, 24)), hull);
  ring.add(hub);
  ship.add(ring);

  // fuel tanks (gold foil)
  for (let i = 0; i < 3; i++) {
    const a = (i / 3) * Math.PI * 2;
    const tank = new THREE.Mesh(along(new THREE.CapsuleGeometry(0.55, 2.2, 6, 20)), gold);
    tank.position.set(Math.cos(a) * 0.85, Math.sin(a) * 0.85, 2.4);
    ship.add(tank);
  }

  // solar wings (±X) and radiators (±Y)
  for (const s of [-1, 1]) {
    const arm = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.08, 0.08), dark);
    arm.position.set(s * 1.0, 0, 0.3); ship.add(arm);
    for (let k = 0; k < 2; k++) {
      const p = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.04, 1.3), solar);
      p.position.set(s * (2.9 + k * 2.75), 0, 0.3); ship.add(p);
    }
    const rad = new THREE.Mesh(new THREE.BoxGeometry(0.04, 2.6, 2.4), radiator);
    rad.position.set(0, s * 1.9, 4.1); ship.add(rad);
  }

  // engine bell
  const bellPts = [];
  for (let i = 0; i <= 12; i++) { const t = i / 12; bellPts.push(new THREE.Vector2(0.45 + 0.75 * t * t, t * 1.6)); }
  const bell = new THREE.Mesh(new THREE.LatheGeometry(bellPts, 40).rotateX(Math.PI / 2), mat(0x3b3f46, 0.9, 0.35, { side: THREE.DoubleSide }));
  bell.position.z = 5.4; ship.add(bell);

  // exhaust plume (additive shader, length & brightness follow throttle)
  const plumeGeo = new THREE.ConeGeometry(1.15, 1, 40, 1, true).translate(0, 0.5, 0).rotateX(Math.PI / 2);
  // after this: base at z=0, tip at z=+1
  const plumeMat = new THREE.ShaderMaterial({
    uniforms: { uPower: { value: 0 }, uTime: { value: 0 } },
    vertexShader: /* glsl */`
      varying float vT; varying vec3 vN; varying vec3 vV;
      void main() {
        vT = position.z;
        vec4 mv = modelViewMatrix * vec4(position, 1.0);
        vN = normalize(normalMatrix * normal); vV = normalize(-mv.xyz);
        gl_Position = projectionMatrix * mv;
      }`,
    fragmentShader: /* glsl */`
      uniform float uPower, uTime; varying float vT; varying vec3 vN; varying vec3 vV;
      void main() {
        float core = pow(abs(dot(normalize(vN), normalize(vV))), 2.0);
        float fade = pow(1.0 - clamp(vT, 0.0, 1.0), 1.6);
        float flicker = 0.9 + 0.1 * sin(uTime * 40.0 + vT * 30.0);
        vec3 col = mix(vec3(1.4, 1.6, 2.4), vec3(0.25, 0.45, 1.6), vT) * 3.0;
        gl_FragColor = vec4(col * core * fade * uPower * flicker, 1.0);
      }`,
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
  });
  const plume = new THREE.Mesh(plumeGeo, plumeMat);
  plume.position.z = 6.9; ship.add(plume);
  const engineLight = new THREE.PointLight(0x8fb8ff, 0, 30, 2);
  engineLight.position.z = 8; ship.add(engineLight);

  // navigation lights
  const navR = new THREE.Mesh(new THREE.SphereGeometry(0.09, 8, 8), new THREE.MeshBasicMaterial({ color: new THREE.Color(6, 0.3, 0.2) }));
  const navG = new THREE.Mesh(new THREE.SphereGeometry(0.09, 8, 8), new THREE.MeshBasicMaterial({ color: new THREE.Color(0.2, 6, 0.6) }));
  navR.position.set(-8.3, 0, 0.3); navG.position.set(8.3, 0, 0.3); ship.add(navR, navG);

  return {
    group: ship,
    update(t, power) {
      ring.rotation.z = t * 0.35;
      plumeMat.uniforms.uTime.value = t;
      plumeMat.uniforms.uPower.value = power;
      plume.scale.set(0.55 + 0.45 * power, 0.55 + 0.45 * power, 1.5 + power * 8);
      plume.visible = power > 0.01;
      engineLight.intensity = power * 60;
      const blink = (t % 1.6) < 0.12;
      navR.visible = navG.visible = blink;
    },
  };
}
