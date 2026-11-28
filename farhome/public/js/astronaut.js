// A detailed EVA spacesuit astronaut (modelled loosely on modern NASA EMU / xEMU suits).
// Built from code: shaped hard upper torso, life-support backpack, helmet with clear bubble and gold sun visor,
// chest control module, bearing rings, two-part arms and legs that bend at elbows and knees, gloves, boots,
// and a Georgian flag patch on the left shoulder.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { georgianFlagTexture } from './flag.js';

// woven-fabric texture with seams, so the suit reads as cloth, not plastic
let fabricTex = null;
function fabric() {
  if (fabricTex) return fabricTex;
  const c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d');
  g.fillStyle = '#e9e7e1'; g.fillRect(0, 0, 256, 256);
  const img = g.getImageData(0, 0, 256, 256);
  for (let y = 0; y < 256; y++) for (let x = 0; x < 256; x++) {
    const i = (y * 256 + x) * 4, weave = ((x >> 1) + (y >> 1)) % 2 ? 6 : -6, n = (Math.random() - 0.5) * 10;
    img.data[i] += weave + n; img.data[i + 1] += weave + n; img.data[i + 2] += weave + n - 2;
  }
  g.putImageData(img, 0, 0);
  g.strokeStyle = 'rgba(120,118,110,.45)'; g.lineWidth = 2; g.setLineDash([5, 4]);
  for (const y of [40, 128, 210]) { g.beginPath(); g.moveTo(0, y); g.lineTo(256, y); g.stroke(); }
  for (const x of [64, 192]) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, 256); g.stroke(); }
  fabricTex = new THREE.CanvasTexture(c); fabricTex.colorSpace = THREE.SRGBColorSpace; fabricTex.wrapS = fabricTex.wrapT = THREE.RepeatWrapping;
  return fabricTex;
}

export function createAstronaut() {
  const suit = new THREE.MeshStandardMaterial({ color: 0xf2f0ea, roughness: 0.88, map: fabric() });
  const hard = new THREE.MeshStandardMaterial({ color: 0xf6f5f0, roughness: 0.45, metalness: 0.05 });   // fibreglass torso shell
  const metal = new THREE.MeshStandardMaterial({ color: 0xb9bec6, roughness: 0.28, metalness: 0.95 }); // aluminium bearings
  const dark = new THREE.MeshStandardMaterial({ color: 0x2c2f35, roughness: 0.7, metalness: 0.2 });
  const glove = new THREE.MeshStandardMaterial({ color: 0x8a8f96, roughness: 0.8 });
  const visor = new THREE.MeshPhysicalMaterial({ color: 0xd6a646, metalness: 1, roughness: 0.06, clearcoat: 1, clearcoatRoughness: 0.03, emissive: 0x1a0f02 });
  const bubble = new THREE.MeshPhysicalMaterial({ color: 0xffffff, metalness: 0, roughness: 0.02, transparent: true, opacity: 0.18, clearcoat: 1, depthWrite: false });
  const red = new THREE.MeshStandardMaterial({ color: 0xc8202c, roughness: 0.6 });
  const led = (c) => new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(2) });

  const root = new THREE.Group();
  const add = (geo, mat, x, y, z, parent = root) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = true; m.receiveShadow = true; parent.add(m); return m; };

  // ---- torso: hard upper torso shell (wider at the chest), soft lower torso, waist bearing
  const torsoPts = [[0.0, 0], [0.2, 0.0], [0.22, 0.12], [0.25, 0.3], [0.27, 0.42], [0.25, 0.5], [0.16, 0.56], [0.0, 0.57]].map(([r, y]) => new THREE.Vector2(r, y));
  const torso = add(new THREE.LatheGeometry(torsoPts, 32), hard, 0, 1.06, 0); torso.scale.set(1.05, 1, 0.78);
  add(new THREE.CylinderGeometry(0.2, 0.18, 0.2, 28), suit, 0, 0.98, 0).scale.z = 0.8;                       // soft lower torso
  add(new THREE.TorusGeometry(0.195, 0.022, 10, 36), metal, 0, 1.07, 0).rotation.x = Math.PI / 2;             // waist bearing
  add(new THREE.CylinderGeometry(0.185, 0.17, 0.1, 24), suit, 0, 0.86, 0).scale.z = 0.85;                     // brief/hips
  // chest display & control module with buttons and LEDs
  const dcm = add(new RoundedBoxGeometry(0.3, 0.13, 0.09, 3, 0.02), dark, 0, 1.38, -0.21);
  for (let i = 0; i < 4; i++) add(new THREE.CylinderGeometry(0.012, 0.012, 0.02, 10), [metal, red, metal, metal][i], -0.09 + i * 0.06, 0.02, -0.05, dcm).rotation.x = Math.PI / 2;
  add(new THREE.BoxGeometry(0.06, 0.03, 0.01), led(0x2bff88), 0.08, -0.03, -0.047, dcm);
  add(new THREE.BoxGeometry(0.03, 0.03, 0.01), led(0xff9a2b), -0.1, -0.03, -0.047, dcm);
  // hoses from the chest module into the suit
  for (const s of [-1, 1]) {
    const hose = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([new THREE.Vector3(s * 0.12, 1.34, -0.24), new THREE.Vector3(s * 0.2, 1.24, -0.25), new THREE.Vector3(s * 0.22, 1.12, -0.18)]), 16, 0.016, 8), dark);
    hose.castShadow = true; root.add(hose);
  }
  // ---- life-support backpack (PLSS)
  const pack = add(new RoundedBoxGeometry(0.5, 0.66, 0.22, 4, 0.05), hard, 0, 1.33, 0.26);
  add(new RoundedBoxGeometry(0.44, 0.18, 0.06, 3, 0.02), suit, 0, -0.18, 0.12, pack);
  for (let i = 0; i < 5; i++) add(new THREE.BoxGeometry(0.34, 0.012, 0.01), dark, 0, 0.12 + i * 0.035, 0.115, pack); // vents
  add(new THREE.CylinderGeometry(0.03, 0.03, 0.1, 10), metal, 0.2, 0.36, 0.0, pack);                                 // antenna base
  // ---- helmet: neck ring, white shell, gold visor, clear bubble, helmet lights
  add(new THREE.TorusGeometry(0.15, 0.03, 12, 36), metal, 0, 1.62, -0.01).rotation.x = Math.PI / 2;
  const helmet = new THREE.Group(); helmet.position.set(0, 1.79, -0.02); root.add(helmet);
  add(new THREE.SphereGeometry(0.19, 32, 24), hard, 0, 0, 0.02, helmet).scale.set(1, 1.04, 1.02);
  const vis = add(new THREE.SphereGeometry(0.183, 40, 24, Math.PI * 1.12, Math.PI * 0.76, Math.PI * 0.2, Math.PI * 0.5), visor, 0, -0.005, -0.01, helmet);
  vis.rotation.y = 0; // front (−z) facing
  add(new THREE.SphereGeometry(0.2, 32, 24, 0, Math.PI * 2, 0, Math.PI * 0.7), bubble, 0, 0, -0.005, helmet);
  for (const s of [-1, 1]) {
    const lamp = add(new RoundedBoxGeometry(0.06, 0.05, 0.08, 2, 0.01), dark, s * 0.17, 0.08, -0.06, helmet);
    add(new THREE.CircleGeometry(0.018, 16), led(0xfff6dd), 0, 0, -0.041, lamp).rotation.y = Math.PI;
  }
  // ---- Georgian flag patch on the left shoulder
  const patch = add(new THREE.PlaneGeometry(0.11, 0.075), new THREE.MeshStandardMaterial({ map: georgianFlagTexture(), roughness: 0.8 }), -0.285, 1.47, -0.02);
  patch.rotation.y = -Math.PI / 2 + 0.25;

  // ---- limbs with real joints: shoulder/hip -> elbow/knee -> wrist/ankle
  function limb(x, y, upperLen, lowerLen, r, isLeg) {
    const top = new THREE.Group(); top.position.set(x, y, 0); root.add(top);
    add(new THREE.TorusGeometry(r * 1.05, 0.016, 8, 24), metal, 0, -0.02, 0, top).rotation.x = Math.PI / 2;   // bearing
    add(new THREE.CapsuleGeometry(r, upperLen - r * 2, 6, 14), suit, 0, -upperLen / 2, 0, top);
    const mid = new THREE.Group(); mid.position.y = -upperLen; top.add(mid);
    add(new THREE.SphereGeometry(r * 0.95, 14, 10), suit, 0, 0, 0, mid);                                       // elbow / knee
    add(new THREE.CapsuleGeometry(r * 0.92, lowerLen - r * 2, 6, 14), suit, 0, -lowerLen / 2, 0, mid);
    if (isLeg) {
      const boot = add(new RoundedBoxGeometry(r * 2.3, 0.12, 0.3, 3, 0.03), dark, 0, -lowerLen - 0.02, -0.05, mid);
      add(new RoundedBoxGeometry(r * 2.4, 0.04, 0.32, 2, 0.01), new THREE.MeshStandardMaterial({ color: 0x15171b, roughness: 0.95 }), 0, -0.07, 0, boot);
    } else {
      add(new THREE.TorusGeometry(r * 0.95, 0.014, 8, 20), [red, metal][x < 0 ? 0 : 1], 0, -lowerLen + 0.03, 0, mid).rotation.x = Math.PI / 2; // wrist ring
      const hand = add(new RoundedBoxGeometry(0.085, 0.12, 0.05, 3, 0.02), glove, 0, -lowerLen - 0.06, 0, mid);
      add(new THREE.CapsuleGeometry(0.016, 0.05, 4, 8), glove, x < 0 ? 0.045 : -0.045, 0.02, -0.01, hand).rotation.z = x < 0 ? -0.6 : 0.6; // thumb
    }
    return { top, mid };
  }
  const armL = limb(-0.32, 1.5, 0.3, 0.28, 0.082, false), armR = limb(0.32, 1.5, 0.3, 0.28, 0.082, false);
  const legL = limb(-0.115, 0.85, 0.42, 0.4, 0.102, true), legR = limb(0.115, 0.85, 0.42, 0.4, 0.102, true);
  armL.top.rotation.z = 0.14; armR.top.rotation.z = -0.14;

  let phase = 0, seated = false;
  return {
    root, helmet,
    /** sit (for the kart): legs forward, knees bent, hands on the yoke */
    sit() {
      seated = true;
      for (const l of [legL, legR]) { l.top.rotation.x = -1.45; l.mid.rotation.x = 1.25; }
      for (const a of [armL, armR]) { a.top.rotation.x = -0.9; a.mid.rotation.x = -0.6; }
    },
    animate(dt, speed, airborne) {
      if (seated) return;
      phase += dt * (2.2 + speed * 3.0);
      const sw = airborne ? 0.25 : Math.min(1, speed / 1.6) * 0.55, s = Math.sin(phase);
      legL.top.rotation.x = s * sw; legR.top.rotation.x = -s * sw;
      legL.mid.rotation.x = Math.max(0, -Math.cos(phase)) * sw * 1.4 + (airborne ? 0.5 : 0);   // knee bends on the back-swing
      legR.mid.rotation.x = Math.max(0, Math.cos(phase)) * sw * 1.4 + (airborne ? 0.5 : 0);
      armL.top.rotation.x = -s * sw * 0.7; armR.top.rotation.x = s * sw * 0.7;
      armL.mid.rotation.x = -0.35 - Math.max(0, s) * sw * 0.4; armR.mid.rotation.x = -0.35 - Math.max(0, -s) * sw * 0.4;
      root.position.y += 0; // body bob is applied by the caller's ground height
      torso.rotation.y = s * sw * 0.06;
    },
  };
}
