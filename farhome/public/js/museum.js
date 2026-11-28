// The Space Museum: real NASA spacecraft models (NASA 3D Resources), placed where they really are.
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { DRACOLoader } from 'three/addons/loaders/DRACOLoader.js';
import { AU, KM_PER_UNIT, raDecToWorld } from './astro.js';

const D2R = Math.PI / 180;
const yearsSince2025 = (ms) => (ms - Date.UTC(2025, 0, 1)) / 3.15576e10;

// a circular orbit around Earth (inclination i, altitude km, period min) — real size and speed, approximate phase
function earthOrbit(earthPos, ms, altKm, incDeg, periodMin, phase0) {
  const r = (6371 + altKm) / KM_PER_UNIT, u = phase0 + (ms / 60000 / periodMin) * Math.PI * 2, i = incDeg * D2R;
  return earthPos.clone().add(new THREE.Vector3(Math.cos(u) * r, Math.sin(u) * Math.sin(i) * r, -Math.sin(u) * Math.cos(i) * r));
}

// pos(ctx) -> heliocentric world position. ctx = { ms, bodyPos(name), body(name) }
export const EXHIBITS = [
  {
    id: 'iss', name: 'International Space Station', file: 'iss.glb', size: 109, years: '1998 — today', hide: /^(bendedtru|pCylinder)/, // stray parts floating above the station in the source file
    place: 'Orbiting Earth, 420 km up',
    pos: (c) => earthOrbit(c.bodyPos('Earth'), c.ms, 420, 51.64, 92.9, 1.1),
    facts: ['As long as a football field and about 420 tonnes — the biggest thing humans have ever built in space.',
      'It circles Earth every 93 minutes at about 28,000 km/h, so the crew sees 16 sunrises a day.',
      'People have lived on board without a break since November 2000, from five space agencies.'],
    line: 'The International Space Station. A football field of laboratories, racing around Earth every ninety three minutes. Someone has been living up here since the year two thousand.',
  },
  {
    id: 'hubble', name: 'Hubble Space Telescope', file: 'hubble.glb', size: 13.2, years: '1990 — today',
    place: 'Orbiting Earth, about 530 km up',
    pos: (c) => earthOrbit(c.bodyPos('Earth'), c.ms, 530, 28.5, 95.4, 3.7),
    facts: ['Launched on Space Shuttle Discovery on 24 April 1990. It is the size of a school bus.',
      'Its 2.4-metre mirror was ground slightly wrong; astronauts fixed its vision with corrective optics in 1993.',
      'Hubble helped measure how fast the universe is expanding, and so how old it is: about 13.8 billion years.'],
    line: 'Hubble. Launched in 1990 with a flawed mirror, rescued by astronauts, and then it changed astronomy forever.',
  },
  {
    id: 'jwst', name: 'James Webb Space Telescope', file: 'jwst.glb', size: 21, years: '2021 — today',
    place: '1.5 million km from Earth, at the L2 point',
    pos: (c) => { const e = c.bodyPos('Earth'); return e.clone().add(e.clone().normalize().multiplyScalar(1.5e6 / KM_PER_UNIT)); },
    facts: ['Launched on Christmas Day 2021. Its gold-coated mirror is 6.5 metres wide, made of 18 hexagons.',
      'A five-layer sunshield the size of a tennis court keeps it at about −233 °C, cold enough to see faint infrared light.',
      'It can see galaxies that formed only a few hundred million years after the Big Bang.'],
    line: 'The James Webb Space Telescope, hiding behind its sunshield a million and a half kilometres from home, looking back to the first galaxies.',
  },
  {
    id: 'voyager', name: 'Voyager 1', file: 'voyager.glb', size: 13, years: '1977 — today',
    place: 'Interstellar space, beyond the Sun\'s bubble',
    pos: (c) => new THREE.Vector3(...raDecToWorld((17 + 13 / 60) * 15 * D2R, 12.05 * D2R)).multiplyScalar((167 + 3.57 * yearsSince2025(c.ms)) * AU),
    facts: ['Launched on 5 September 1977. It flew past Jupiter in 1979 and Saturn in 1980.',
      'In 1990 it turned around and photographed Earth as a "Pale Blue Dot" from 6 billion km away.',
      'In 2012 it became the first human-made object in interstellar space. It carries a Golden Record of Earth\'s sounds and greetings.'],
    line: 'Voyager one. The farthest thing humans have ever made. It is still talking to us, from more than twenty four billion kilometres away. Look back — the Sun is just a bright star from here.',
  },
  {
    id: 'parker', name: 'Parker Solar Probe', file: 'parker.glb', size: 3, years: '2018 — today',
    place: 'Diving past the Sun',
    pos: (c) => { const e = c.bodyPos('Earth').normalize(); return e.applyAxisAngle(new THREE.Vector3(0, 1, 0), 2.1).multiplyScalar(0.06 * AU); },
    facts: ['Launched in August 2018. In December 2024 it passed just 6.1 million km from the Sun\'s surface — the closest ever.',
      'At that moment it moved at about 690,000 km/h, the fastest any human-made object has ever gone.',
      'Its 11.4-cm carbon-foam shield faces about 1,400 °C while the instruments behind it stay near room temperature.'],
    line: 'Parker Solar Probe. The fastest object humans have ever built, touching the Sun\'s outer atmosphere behind a shield of carbon foam.',
  },
  {
    id: 'juno', name: 'Juno', file: 'juno.glb', size: 20, years: '2011 — today',
    place: 'In polar orbit around Jupiter',
    pos: (c) => { const j = c.bodyPos('Jupiter'), b = c.body('Jupiter'); return j.clone().add(new THREE.Vector3(...b.pole).multiplyScalar(b.R * 1.45)).add(j.clone().negate().normalize().multiplyScalar(b.R * 0.5)); },
    facts: ['Arrived at Jupiter on 4 July 2016 after a five-year trip.',
      'It runs on sunlight alone: three 9-metre solar panels, even though Jupiter gets 25 times less light than Earth.',
      'It carries three small LEGO figures: the astronomer Galileo and the gods Jupiter and Juno.'],
    line: 'Juno, swinging over Jupiter\'s poles on sunlight alone, mapping the storms and the strange heart of the giant.',
  },
  {
    id: 'cassini', name: 'Cassini (memorial)', file: 'cassini.glb', size: 6.8, years: '1997 — 2017',
    place: 'Above Saturn\'s rings, where it once flew',
    pos: (c) => { const s = c.bodyPos('Saturn'), b = c.body('Saturn'); return s.clone().add(s.clone().negate().normalize().multiplyScalar(b.R * 2.1)).add(new THREE.Vector3(...b.pole).multiplyScalar(b.R * 0.35)); },
    facts: ['Cassini orbited Saturn for 13 years, from 2004 to 2017.',
      'It carried Europe\'s Huygens probe, which landed on Titan in 2005 — still the farthest landing ever made.',
      'It discovered ice geysers on the moon Enceladus, then dived into Saturn on 15 September 2017 so it could never contaminate those moons.'],
    line: 'Cassini. It found oceans hiding under ice, and then gave itself to Saturn so those worlds would stay pristine. This is where it used to fly.',
  },
  {
    id: 'perseverance', name: 'Perseverance rover', file: 'perseverance.glb', size: 3, years: '2021 — today', surface: 'Mars',
    place: 'Jezero Crater, Mars', facts: ['Landed on 18 February 2021. It is about the size of a car and weighs about a tonne.',
      'It seals rock samples in tubes for a future mission to bring back to Earth.',
      'It carried Ingenuity, the helicopter that made the first powered flight on another planet in April 2021.'],
    line: 'Perseverance. A car-sized geologist, collecting pieces of an ancient Martian lake bed for us to bring home one day.',
  },
  {
    id: 'apollo', name: 'Apollo 11 Lunar Module "Eagle"', file: 'apollo-lm.glb', size: 9.4, years: '1969', surface: 'Moon',
    place: 'Sea of Tranquility, the Moon', facts: ['Eagle landed on 20 July 1969 with Neil Armstrong and Buzz Aldrin; Michael Collins waited in orbit.',
      'They spent about 21 hours on the surface and walked outside for two and a half hours.',
      'This is how Eagle looked on landing day. Today its lower half still stands here — the top half flew them back up.'],
    line: 'Eagle. The first footsteps on another world were taken right here, in nineteen sixty nine.',
  },
];
export const exhibitById = Object.fromEntries(EXHIBITS.map((e) => [e.id, e]));

// ---- model loading, cached, scaled to real size (units: metres × scale)
const loader = new GLTFLoader();
const draco = new DRACOLoader(); draco.setDecoderPath('/three/examples/jsm/libs/draco/gltf/'); // NASA models are Draco-compressed
loader.setDRACOLoader(draco);
const cache = new Map();
export function loadExhibitModel(ex, unitsPerMetre) {
  const key = `${ex.id}:${unitsPerMetre}`;
  if (!cache.has(key)) {
    cache.set(key, loader.loadAsync(`models/${ex.file}`).then((g) => {
      const root = g.scene;
      if (ex.hide) { const drop = []; root.traverse((o) => { if (o.isMesh && ex.hide.test(o.name)) drop.push(o); }); drop.forEach((o) => o.parent.remove(o)); }
      const box = new THREE.Box3().setFromObject(root), size = box.getSize(new THREE.Vector3()), center = box.getCenter(new THREE.Vector3());
      const s = (ex.size * unitsPerMetre) / Math.max(size.x, size.y, size.z);
      root.position.sub(center.multiplyScalar(s)); root.scale.setScalar(s);
      root.traverse((o) => {
        if (!o.isMesh) return;
        o.castShadow = o.receiveShadow = true;
        for (const m of [].concat(o.material)) { if (m.metalness !== undefined) { m.envMapIntensity = 1.2; if (m.metalness > 0.9 && m.roughness > 0.9) m.metalness = 0.35; if (m.roughness > 0.95) m.roughness = 0.7; } }
      });
      const holder = new THREE.Group(); holder.add(root);
      holder.userData.radius = (ex.size * unitsPerMetre) / 2;
      holder.userData.halfHeight = (size.y * s) / 2;
      return holder;
    }));
  }
  return cache.get(key);
}
