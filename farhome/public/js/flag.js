// The Georgian flag (საქართველოს დროშა): white field, red St George's cross, four red Bolnisi crosses.
// Drawn in code, then hung on a pole. The cloth behaves like the world it's planted on.
import * as THREE from 'three';

const RED = '#e8112d';

function bolnisiCross(g, cx, cy, r) {
  // four arms that flare out toward their ends with curved sides (Bolnur-katskhuri cross)
  const w0 = r * 0.2, w1 = r * 0.62;
  g.fillStyle = RED;
  for (let k = 0; k < 4; k++) {
    g.save(); g.translate(cx, cy); g.rotate((k * Math.PI) / 2);
    g.beginPath();
    g.moveTo(-w0 / 2, 0);
    g.quadraticCurveTo(-w0 / 2, -r * 0.62, -w1 / 2, -r);
    g.lineTo(w1 / 2, -r);
    g.quadraticCurveTo(w0 / 2, -r * 0.62, w0 / 2, 0);
    g.closePath(); g.fill();
    g.restore();
  }
  g.fillRect(cx - w0 / 2, cy - w0 / 2, w0, w0);
}

export function georgianFlagTexture() {
  const W = 900, H = 600, c = document.createElement('canvas'); c.width = W; c.height = H;
  const g = c.getContext('2d');
  g.fillStyle = '#ffffff'; g.fillRect(0, 0, W, H);
  const t = H * 0.2;                                   // St George's cross
  g.fillStyle = RED; g.fillRect(0, (H - t) / 2, W, t); g.fillRect((W - t) / 2, 0, t, H);
  const qx = (W - t) / 4, qy = (H - t) / 4;           // centres of the four quarters
  for (const [x, y] of [[qx, qy], [W - qx, qy], [qx, H - qy], [W - qx, H - qy]]) bolnisiCross(g, x, y, H * 0.115);
  // subtle fabric weave so it reads as cloth, not paper
  const img = g.getImageData(0, 0, W, H);
  for (let i = 0; i < img.data.length; i += 4) { const n = (Math.random() - 0.5) * 10 + ((i / 4) % 3 === 0 ? -3 : 0); img.data[i] += n; img.data[i + 1] += n; img.data[i + 2] += n; }
  g.putImageData(img, 0, 0);
  const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8;
  return tex;
}

let sharedTex = null;
/** wind: 0 = airless (Apollo-style rod holds it out), 1 = Martian breeze, 2 = Venus' slow heavy air */
export function createFlag(wind) {
  sharedTex ||= georgianFlagTexture();
  const group = new THREE.Group();
  const metal = new THREE.MeshStandardMaterial({ color: 0xc9ced6, metalness: 0.9, roughness: 0.3 });
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.026, 2.5, 12), metal);
  pole.position.y = 1.25; pole.castShadow = true; group.add(pole);
  const knob = new THREE.Mesh(new THREE.SphereGeometry(0.04, 12, 8), metal); knob.position.y = 2.52; group.add(knob);
  if (wind === 0) { // no air on the Moon: like Apollo, a horizontal rod keeps the flag open
    const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 1.55, 8), metal);
    rod.rotation.z = Math.PI / 2; rod.position.set(0.775, 2.44, 0); group.add(rod);
  }
  const FW = 1.5, FH = 1.0;
  const geo = new THREE.PlaneGeometry(FW, FH, 30, 20); geo.translate(FW / 2, 0, 0);
  const base = Float32Array.from(geo.attributes.position.array);
  const cloth = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ map: sharedTex, side: THREE.DoubleSide, roughness: 0.85 }));
  cloth.position.set(0.02, 2.44 - FH / 2, 0); cloth.castShadow = true; group.add(cloth);
  const p = geo.attributes.position;
  let t = Math.random() * 10, rise = 0;
  function shape(dt) {
    t += dt;
    for (let i = 0; i < p.count; i++) {
      const x = base[i * 3], y = base[i * 3 + 1], u = x / FW;
      let z, dy = 0;
      if (wind === 0) z = Math.sin(x * 9 + y * 3) * 0.025 * u + Math.sin(x * 23) * 0.008;           // frozen Apollo crinkles
      else if (wind === 1) { z = Math.sin(x * 5 - t * 5 + y * 1.5) * 0.09 * u + Math.sin(x * 11 - t * 8) * 0.025 * u; dy = -u * u * 0.06; }
      else { z = Math.sin(x * 3 - t * 1.6) * 0.06 * u; dy = -u * u * 0.32 * (1 + 0.1 * Math.sin(t)); } // thick air: droops & sways
      p.setXYZ(i, x * (wind === 2 ? 0.93 : 1), y + dy, z);
    }
    p.needsUpdate = true; geo.computeVertexNormals();
  }
  shape(0);
  return {
    group,
    plantAnim() { rise = 0.001; },
    update(dt) {
      if (rise > 0 && rise < 1) { rise = Math.min(1, rise + dt * 1.6); group.position.y = group.userData.ground - (1 - rise) * (1 - rise) * 2.4; }
      if (wind !== 0) shape(dt);
    },
  };
}
