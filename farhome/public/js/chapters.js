// FARHOME — the story. An original journey inspired by the science of interstellar travel.
// Each chapter: setup(G) builds the scene and returns { update(dt, t), script() }.
// script() is a simple async sequence: say things, set objectives, wait until done, move on.
import * as THREE from 'three';
import { EARTH_R, MOON_R, SUN_R, AU, sunPosition, moonPosition, earthRotation, saturnFromEarth, sunFromSaturn, SATURN_POLE, SATURN_R_KM, KM_PER_UNIT } from './astro.js';
import { createEarth, createMoon, createSun } from './bodies.js';
import { createSaturn, createWormhole, createBlackHole, createPlanet, createStar, createBeacon } from './worlds.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const A = (a) => new THREE.Vector3(a[0], a[1], a[2]);
export const EREBUS_SKY = new THREE.Matrix3().setFromMatrix4(new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(1.1, 2.3, 0.4)));
export const EREBUS_TINT = V(1.0, 0.86, 0.74);

// Theo's messages depend on how old he is when he records them
export function theoMessage(age) {
  if (age < 13) return 'You\'re on the news every night. I measured the dust on my window — three millimetres. Is Saturn as big as they say?';
  if (age < 18) return 'I got into the engineering school. They let me work on the air towers on weekends. The sky was blue for a whole day last week.';
  if (age < 26) return 'I finished school. Top of the class. Grandma passed in the winter — she kept your photo by the window until the end.';
  if (age < 35) return 'I build the oxygen towers now. Hundreds of them. They buy us time. I don\'t know how much. I still send these, even when you don\'t answer.';
  if (age < 50) return 'My daughter asked about you today. I told her you\'re out past the stars, finding us a home. She drew you a picture of a ship.';
  if (age < 70) return 'I\'m older now than you were when you left. Strange thing to say. The towers held. Most of us are still here. Waiting.';
  return 'I\'m an old man now. The kids in town think you\'re a legend. If you find somewhere green… plant something for me.';
}

// ======================================================================== I · DEPARTURE
function departure(G) {
  const { S } = G;
  const earth = createEarth(); const moon = createMoon(); const sun = createSun();
  G.group.add(earth.group, moon.mesh, sun.group);
  const sunLight = new THREE.DirectionalLight(0xffffff, 3.2); G.group.add(sunLight);
  const ms = () => S.earthMs;
  const sat = () => A(saturnFromEarth(ms()));

  // start high above the day/night line, Earth filling the lower view
  const s = A(sunPosition(ms())).normalize(), up = V(0, 1, 0);
  const side = new THREE.Vector3().crossVectors(s, up).normalize();
  const dir = s.clone().multiplyScalar(Math.cos(1.95)).addScaledVector(side, Math.sin(1.95)).addScaledVector(up, 0.25).normalize();
  S.pos.copy(dir).multiplyScalar(EARTH_R * 2.7);
  const toEarth = S.pos.clone().negate().normalize();
  const tangent = new THREE.Vector3().crossVectors(toEarth, up).normalize();
  const fwd0 = toEarth.clone().multiplyScalar(Math.cos(0.75)).addScaledVector(tangent, Math.sin(0.75)).normalize();
  G.setPose(fwd0, toEarth.clone().negate());

  // ring path: curve from where we're facing toward the real direction of Saturn
  const ringPts = []; let p = S.pos.clone(); const sDir = sat().normalize();
  for (let i = 1; i <= 5; i++) {
    const d = fwd0.clone().lerp(sDir, i / 5).normalize();
    p = p.clone().addScaledVector(d, 34); ringPts.push(p);
  }

  return {
    title: ['I', 'Departure'], vmax: 22, kmPerUnit: KM_PER_UNIT,
    up: () => S.pos.clone().normalize(),
    light: () => A(sunPosition(ms())).sub(S.pos).normalize(), lightColor: 0xfff3e6,
    solids: () => [[V(0, 0, 0), EARTH_R], [A(moonPosition(ms())), MOON_R]],
    update(dt, t) {
      const sunP = A(sunPosition(ms())), moonP = A(moonPosition(ms()));
      earth.update(G.rel(V(0, 0, 0)), earthRotation(ms()), ms(), sunP.clone().normalize());
      moon.update(G.rel(moonP), G.rel(V(0, 0, 0)));
      sun.update(G.rel(sunP), t);
      sunLight.position.copy(sunP).sub(S.pos).normalize();
    },
    async script() {
      await G.wait(1.5);
      G.say('Theo · age 10', 'You said the Gate is just a door. So come back through it, okay? I\'ll keep the plants alive.', 8);
      await G.wait(8.5);
      G.say('VEGA', 'Hello, Captain. I\'m VEGA, the ship\'s mind. Let\'s get you moving. Push the thrust up.', 6);
      G.objective('Push THRUST up to fly forward', null, 'Phone: slide the left bar up · Keyboard: W');
      await G.until(() => S.speed > 2);
      G.say('VEGA', 'Good. Now steer through the rings. Tilt the phone the way you want to turn.', 6);
      await G.flyRings(ringPts, 6, 'Steer through the glowing rings', 'Phone: tilt to steer · Keyboard: arrows or WASD');
      G.say('VEGA', 'Nicely flown. That bright dot is Saturn — really there, tonight. The Gate is waiting beside it.', 7);
      const satTarget = () => S.pos.clone().addScaledVector(sat().normalize(), 5000);
      await G.cruiseTo(satTarget, 'SATURN', {
        lines: ['Cruise drive engaged.', 'Cryosleep.', '— 2 years, 1 month later —'], years: 2.1, next: 1,
      });
    },
  };
}

// ======================================================================== II · THE GATE
function gate(G) {
  const { S } = G;
  const R = SATURN_R_KM / KM_PER_UNIT;                        // ~91 units
  const sunDir = A(sunFromSaturn(S.earthMs));
  const pole = A(SATURN_POLE);
  const saturn = createSaturn(R, SATURN_POLE, sunDir.toArray());
  G.group.add(saturn.group);
  const sunFar = createStar(40, [1, 0.95, 0.85]); G.group.add(sunFar.group);
  const sunPos = sunDir.clone().multiplyScalar(9.5 * AU * 0.02); // drawn closer than real (same direction)

  // geometry in Saturn's frame
  const e1 = new THREE.Vector3().crossVectors(pole, sunDir).normalize();     // across, in the ring plane
  const sunInPlane = new THREE.Vector3().crossVectors(e1, pole).normalize();
  const start = sunInPlane.clone().multiplyScalar(1500).addScaledVector(pole, 140).addScaledVector(e1, -500);
  const gatePos = sunInPlane.clone().multiplyScalar(-150).addScaledVector(e1, 420).addScaledVector(pole, 60);
  const ctrl = sunInPlane.clone().multiplyScalar(260).addScaledVector(e1, 120).addScaledVector(pole, 22);
  S.pos.copy(start);
  G.setPose(ctrl.clone().sub(start).normalize(), pole);
  const ringPts = [];
  for (let i = 1; i <= 5; i++) {
    const t = i / 6;
    ringPts.push(start.clone().multiplyScalar((1 - t) ** 2).addScaledVector(ctrl, 2 * (1 - t) * t).addScaledVector(gatePos, t * t));
  }
  const own = G.skyCube(new THREE.Matrix3(), V(1, 1, 1));
  const other = G.skyCube(EREBUS_SKY, EREBUS_TINT, true);
  const worm = createWormhole(22, own, other); G.group.add(worm.mesh);

  return {
    title: ['II', 'The Gate'], vmax: 70, kmPerUnit: KM_PER_UNIT,
    up: () => pole.clone(),
    light: () => sunDir.clone(), lightColor: 0xfff3e6,
    solids: () => [[V(0, 0, 0), R]],
    update(dt, t) {
      saturn.update(G.rel(V(0, 0, 0)));
      sunFar.update(sunPos.clone().sub(S.pos));
      worm.update(G.rel(gatePos), t);
    },
    async script() {
      await G.wait(1);
      G.say('VEGA', 'Saturn. One and a half billion kilometres from home. Those rings are ice — some pieces the size of houses.', 7);
      await G.wait(7.5);
      G.say('Theo · age 12', theoMessage(12), 9);
      await G.flyRings(ringPts, 14, 'Follow the rings to the Gate', 'Hold ALIGN if you lose the next ring');
      G.say('VEGA', 'There it is. A sphere, not a hole. You\'re seeing another galaxy through it.', 6);
      G.objective('Fly into the Gate', () => gatePos, 'Steer straight into the sphere', 'GATE');
      await G.until(() => S.pos.distanceTo(gatePos) < 22 * 0.85);
      await G.transition({ lines: ['Through the Gate.', 'Signals from Earth will reach us — slowly, in bursts.'], next: 2, flash: true });
    },
  };
}

// ======================================================================== III–IV · EREBUS
function erebus(G) {
  const { S } = G;
  const rs = 40;
  const n = V(0.12, 1, 0.18).normalize();                   // disk normal
  const cube = G.skyCube(EREBUS_SKY, EREBUS_TINT);
  const bh = createBlackHole(rs, cube, n.toArray()); G.group.add(bh.mesh);
  const tethysPos = V(330, 70, -60);
  const tethysR = 16, zoneR = 75;
  const tethys = createPlanet(tethysR, 'ocean'); G.group.add(tethys.group);
  const beaconDir = tethysPos.clone().negate().normalize().add(V(0, 0.8, 0)).normalize();
  const beaconPos = tethysPos.clone().addScaledVector(beaconDir, tethysR + 1.6);
  const beacon = createBeacon(0.8); G.group.add(beacon.group);
  const halcyonDir = V(-0.6, 0.15, 0.78).normalize();
  const halcyon = createStar(60, [1, 0.9, 0.75]); G.group.add(halcyon.group);

  S.pos.set(-150, 160, 1350);
  G.setPose(V(0, 0, 0).sub(S.pos).normalize(), n);
  let inZone = false, beaconTaken = false, slingEnd = 0;

  // slingshot path: an arc around the black hole, ~5 rs, just above the disk
  const sling = [];
  const a0 = Math.atan2(tethysPos.z, tethysPos.x);
  for (let i = 0; i < 6; i++) {
    const a = a0 - 0.5 - i * 0.55;
    sling.push(V(Math.cos(a) * rs * 5.2, rs * 1.3, Math.sin(a) * rs * 5.2));
  }

  return {
    title: ['III', 'Erebus'], vmax: 70, kmPerUnit: 1000,
    up: () => n.clone(),
    light: () => S.pos.clone().negate().normalize(), lightColor: 0xffd9a8,
    solids: () => [[V(0, 0, 0), rs * 2.2], [tethysPos, tethysR]],
    update(dt, t) {
      bh.update(G.rel(V(0, 0, 0)), t);
      tethys.update(G.rel(tethysPos), tethysPos.clone().negate().normalize(), t);
      beacon.group.visible = !beaconTaken;
      beacon.update(G.rel(beaconPos), beaconDir, t);
      halcyon.update(halcyonDir.clone().multiplyScalar(60000));
      const d = S.pos.distanceTo(tethysPos);
      inZone = d < zoneR;
      if (inZone) G.addYears(dt * 0.33);
      if (slingEnd && S.years < slingEnd) G.addYears(Math.min(dt * 5, slingEnd - S.years)); // decades pass during the slingshot                       // 1 second here ≈ 4 months on Earth
      G.zoneAlert(inZone ? '1 second here = 4 months on Earth' : null);
    },
    async script() {
      const y0 = S.years;
      if (G.dev.has('sling')) { beaconTaken = true; S.pos.set(330, 170, -60); G.setPose(sling[0].clone().sub(S.pos).normalize(), n); return slingshot(); }
      await G.wait(1.5);
      G.say('VEGA', 'Erebus. A spinning black hole, a hundred million times the mass of the Sun.', 7);
      await G.wait(7.5);
      G.say('VEGA', 'The bright arc over the top is the far side of its disk. Its gravity bends the light up and over, toward us.', 8);
      await G.wait(8.5);
      G.say('VEGA', 'The probe signal comes from Tethys — an ocean world. It orbits so close that time down there runs slow.', 8);
      G.objective('Fly to Tethys', () => tethysPos, 'The ocean world near the black hole', 'TETHYS');
      await G.until(() => S.pos.distanceTo(tethysPos) < zoneR + 5);
      G.say('VEGA', 'Entering the time zone. Every second we spend here, four months pass on Earth. Be quick, Captain.', 7);
      G.objective('Grab the beacon', () => beaconPos, 'Fly into the orange light on the surface', 'BEACON');
      G.buzz([60, 60, 60]);
      await G.until(() => S.pos.distanceTo(beaconPos) < 4);
      beaconTaken = true; G.buzz([30, 30, 200]);
      G.say('VEGA', 'Got it! Now climb — get us out of here.', 4);
      const exitP = tethysPos.clone().add(S.pos.clone().sub(tethysPos).setLength(zoneR + 40)); // fixed point outside the zone
      const exitPt = () => exitP;
      G.objective('Escape the time zone', exitPt, 'Fly away from the planet', 'EXIT');
      await G.until(() => S.pos.distanceTo(tethysPos) > zoneR);
      G.zoneAlert(null);
      G.stopShip();
      G.objective('Hold position', null, 'Messages from Earth are arriving');
      const lost = S.years - y0;
      G.say('VEGA', `We're out. That cost us ${lost.toFixed(1)} years of Earth time. Messages are arriving… a lot of them.`, 7);
      await G.wait(7.5);
      const age = Math.floor(G.theoAge());
      G.say(`Theo · age ${Math.max(13, age - 4)}`, theoMessage(Math.max(13, age - 4)), 9); await G.wait(9.5);
      G.say(`Theo · age ${age}`, theoMessage(age), 9); await G.wait(9.5);

      await slingshot();
    },
  };
  async function slingshot() {
      G.setTitle('IV', 'Slingshot');
      G.say('VEGA', 'The beacon points to a living world — Halcyon\'s planet. But we don\'t have the fuel to reach it.', 7);
      await G.wait(7.5);
      G.say('VEGA', 'Unless Erebus throws us. A slingshot past the edge of the horizon. It will cost us decades on Earth.', 8);
      await G.wait(8);
      S.fxBetaTarget = 0.55;
      const startYears = S.years;
      slingEnd = startYears + 51;
      const ringsDone = G.flyRings(sling, 22, 'Slingshot around Erebus — fly through every ring', 'Stay close. Don\'t touch the dark.');
      await ringsDone;
      slingEnd = 0;
      G.addYears(startYears + 51 - S.years);
      S.fxBetaTarget = 0;
      G.buzz([80, 40, 80, 40, 200]);
      G.say('VEGA', 'We made it. Erebus threw us clear. Fifty-one years have passed on Earth.', 7);
      await G.wait(7.5);
      G.say(`Theo · age ${Math.floor(G.theoAge())}`, theoMessage(G.theoAge()), 10);
      await G.wait(10);
      await G.cruiseTo(() => S.pos.clone().addScaledVector(halcyonDir, 5000), 'HALCYON', {
        lines: ['Cruise drive engaged.', 'Cryosleep.', '— 3 years later —'], years: 3, next: 3,
      });
  }
}

// ======================================================================== V · FARHOME
function farhome(G) {
  const { S } = G;
  const R = 70;
  const planet = createPlanet(R, 'terra'); G.group.add(planet.group);
  const starDir = V(0.35, 0.35, 0.87).normalize();
  const star = createStar(120, [1, 0.92, 0.8]); G.group.add(star.group);
  S.pos.set(-200, 120, 900);
  G.setPose(V(0, 0, 0).sub(S.pos).normalize(), V(0, 1, 0));
  const entry = starDir.clone().add(V(0, 0.5, 0.6)).normalize().multiplyScalar(R * 1.03);
  const pts = [];
  for (let i = 1; i <= 4; i++) pts.push(S.pos.clone().lerp(entry.clone().multiplyScalar(1.6), i / 5));

  return {
    title: ['V', 'Farhome'], vmax: 50, kmPerUnit: 91,
    up: () => S.pos.clone().normalize(),
    light: () => starDir.clone(), lightColor: 0xfff0dd,
    solids: () => [[V(0, 0, 0), R * 0.99]],
    update(dt, t) {
      planet.update(G.rel(V(0, 0, 0)), starDir, t);
      star.update(starDir.clone().multiplyScalar(30000));
    },
    async script() {
      await G.wait(1.5);
      G.say('VEGA', 'Captain… look. Oxygen, twenty-one percent. Liquid water. Forests — or something like them.', 8);
      await G.wait(8.5);
      G.say('VEGA', 'Take us down.', 3);
      await G.flyRings(pts, 16, 'Approach the planet', 'Follow the rings in');
      G.objective('Enter the atmosphere', () => entry, 'Fly down to the glowing horizon', 'LANDING');
      await G.until(() => S.pos.length() < R * 1.06);
      await G.ending();
    },
  };
}

export const CHAPTERS = [departure, gate, erebus, farhome];
