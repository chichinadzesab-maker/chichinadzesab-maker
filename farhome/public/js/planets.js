// Solar System data (real) + a textured planet renderer for the Explorer mode.
import * as THREE from 'three';
import { helio, EARTH_EL, raDecToWorld, KM_PER_UNIT } from './astro.js';

const D2R = Math.PI / 180;
// JPL "Approximate Positions of the Planets" (J2000): [a AU, e, I°, L°, ϖ°, Ω°] + rates per century
const EL = {
  Mercury: { el: [0.38709927, 0.20563593, 7.00497902, 252.25032350, 77.45779628, 48.33076593], rate: [0.00000037, 0.00001906, -0.00594749, 149472.67411175, 0.16047689, -0.12534081] },
  Venus: { el: [0.72333566, 0.00677672, 3.39467605, 181.97909950, 131.60246718, 76.67984255], rate: [0.00000390, -0.00004107, -0.00078890, 58517.81538729, 0.00268329, -0.27769418] },
  Earth: EARTH_EL,
  Mars: { el: [1.52371034, 0.09339410, 1.84969142, -4.55343205, -23.94362959, 49.55953891], rate: [0.00001847, 0.00007882, -0.00813131, 19140.30268499, 0.44441088, -0.29257343] },
  Jupiter: { el: [5.20288700, 0.04838624, 1.30439695, 34.39644051, 14.72847983, 100.47390909], rate: [-0.00011607, -0.00013253, -0.00183714, 3034.74612775, 0.21252668, 0.20469106] },
  Saturn: { el: [9.53667594, 0.05386179, 2.48599187, 49.95424423, 92.59887831, 113.66242448], rate: [-0.00125060, -0.00050991, 0.00193609, 1222.49362201, -0.41897216, -0.28867794] },
  Uranus: { el: [19.18916464, 0.04725744, 0.77263783, 313.23810451, 170.95427630, 74.01692503], rate: [-0.00196176, -0.00004397, -0.00242939, 428.48202785, 0.40805281, 0.04240589] },
  Neptune: { el: [30.06992276, 0.00859048, 1.77004347, -55.12002969, 44.96476227, 131.78422574], rate: [0.00026291, 0.00005105, 0.00035372, 218.45945325, -0.32241464, -0.01262724] },
};
export const helioAU = (name, ms) => helio(EL[name], ms);

const pole = (ra, dec) => raDecToWorld(ra * D2R, dec * D2R);
// km, hours (negative = spins backwards), IAU pole (RA, Dec)
export const BODIES = [
  { key: '1', name: 'Mercury', r: 2439.7, tex: '2k_mercury.jpg', pole: pole(281.01, 61.42), day: 1407.6, dot: [0.8, 0.75, 0.7],
    land: { site: 'Caloris Planitia', g: 3.7, temp: '+430 °C by day, −180 °C at night', air: 'None — a vacuum', note: 'The Sun looks three times bigger than from Earth.' },
    facts: 'The smallest planet and closest to the Sun. A year lasts 88 days, but one sunrise-to-sunrise lasts 176 days.', trip: 'MESSENGER needed 6.6 years and six flybys to slow down enough to orbit it.' },
  { key: '2', name: 'Venus', r: 6051.8, tex: '2k_venus_atmosphere.jpg', pole: pole(272.76, 67.16), day: -5832.5, atmo: [1.0, 0.8, 0.5], atmoK: 1.4, thick: true, dot: [1, 0.95, 0.8],
    land: { site: 'Navka Planitia, near Venera 13', g: 8.87, temp: '+465 °C, day and night', air: '92× Earth\'s pressure, carbon dioxide, sulfuric-acid clouds', note: 'Venera 13 survived 127 minutes here in 1982.' },
    facts: 'Wrapped in thick clouds of sulfuric acid. The hottest planet, hotter than Mercury, because its CO₂ atmosphere traps heat.', trip: 'Venus Express took 153 days to get here.' },
  { key: '3', name: 'Earth', r: 6371, special: 'earth', pole: [0, 1, 0], day: 23.934, dot: [0.5, 0.7, 1],
    land: { site: 'Stepantsminda, Georgia — below Mount Kazbek', g: 9.81, temp: 'about +15 °C on a summer day', air: 'Nitrogen and oxygen: the only air in the Solar System you can breathe', note: 'Home. Mount Kazbek, 5,054 m, towers over this Caucasus valley.' },
    facts: 'Home. The only place we know of with life — and the only planet not named after a god.', trip: '' },
  { key: '4', name: 'Moon', r: 1737.4, special: 'moon', pole: pole(269.99, 66.54), day: 655.7, dot: [0.85, 0.85, 0.85],
    land: { site: 'Mare Tranquillitatis, near Apollo 11', g: 1.62, temp: '+120 °C by day, −130 °C at night', air: 'None — a vacuum', note: 'Earth hangs almost still in the lunar sky.' },
    facts: 'Our Moon always shows Earth the same face. Twelve people have walked on it.', trip: 'Apollo 11 took just over 3 days to get here.' },
  { key: '5', name: 'Mars', r: 3389.5, tex: '2k_mars.jpg', pole: pole(317.68, 52.89), day: 24.62, atmo: [0.95, 0.6, 0.42], atmoK: 0.45, dot: [1, 0.55, 0.35],
    land: { site: 'Jezero Crater, near Perseverance', g: 3.71, temp: '−60 °C on average', air: 'Thin carbon dioxide, 0.6% of Earth\'s pressure', note: 'On Mars the sky is butterscotch by day — and sunsets are blue.' },
    facts: 'The red planet: rusty iron dust, the tallest volcano in the Solar System, and a canyon as long as the USA.', trip: 'Perseverance took 203 days to get here.' },
  { key: '6', name: 'Jupiter', r: 69911, tex: '2k_jupiter.jpg', pole: pole(268.06, 64.50), day: 9.93, atmo: [0.95, 0.85, 0.7], atmoK: 0.6, gas: true, dot: [1, 0.9, 0.75],
    facts: 'More than twice as massive as all the other planets combined. The Great Red Spot is a storm bigger than Earth.', trip: 'Juno took 5 years to get here.' },
  { key: '7', name: 'Saturn', r: 58232, special: 'saturn', pole: pole(40.59, 83.54), day: 10.66, dot: [1, 0.92, 0.7],
    facts: 'Its rings are mostly water ice, some pieces as big as houses, yet they are only about 10 metres thick.', trip: 'Cassini took 6.7 years to get here.' },
  { key: '8', name: 'Uranus', r: 25362, tex: '2k_uranus.jpg', pole: pole(257.31, -15.18), day: -17.24, atmo: [0.6, 0.9, 1.0], atmoK: 0.7, gas: true, dot: [0.6, 0.9, 1],
    facts: 'Knocked on its side long ago, it rolls around the Sun. Each pole gets 42 years of daylight, then 42 years of night.', trip: 'Voyager 2 took 8.5 years to get here.' },
  { key: '9', name: 'Neptune', r: 24622, tex: '2k_neptune.jpg', pole: pole(299.36, 43.46), day: 16.11, atmo: [0.4, 0.6, 1.0], atmoK: 0.8, gas: true, dot: [0.45, 0.6, 1],
    facts: 'The windiest planet: storms here reach 2,100 km/h. It was found by mathematics before anyone saw it.', trip: 'Voyager 2 took 12 years to get here.' },
];
for (const b of BODIES) b.R = b.r / KM_PER_UNIT; // radius in world units

// ------------------------------------------------------------- textured planet (space view)
const loader = new THREE.TextureLoader();
export function createTexturedPlanet(def) {
  const tex = loader.load(`textures/${def.tex}`); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8;
  const R = def.R;
  const uni = { map: { value: tex }, lightDir: { value: new THREE.Vector3(1, 0, 0) }, atmo: { value: new THREE.Color(...(def.atmo || [0, 0, 0])) }, atmoK: { value: def.atmoK || 0 } };
  const surface = new THREE.Mesh(new THREE.SphereGeometry(R, 160, 80), new THREE.ShaderMaterial({
    uniforms: uni,
    vertexShader: `varying vec2 vUv; varying vec3 vN; varying vec3 vP;
      void main(){ vUv = uv; vN = normalize(mat3(modelMatrix) * normal); vec4 w = modelMatrix * vec4(position,1.0); vP = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`,
    fragmentShader: `uniform sampler2D map; uniform vec3 lightDir, atmo; uniform float atmoK; varying vec2 vUv; varying vec3 vN; varying vec3 vP;
      void main(){
        vec3 N = normalize(vN), L = normalize(lightDir), V = normalize(cameraPosition - vP);
        float ndl = dot(N, L);
        float wrap = ${def.thick ? '0.3' : '0.0'};
        float lit = clamp((ndl + wrap) / (1.0 + wrap), 0.0, 1.0);
        float mu = max(dot(N, V), 0.0);
        vec3 col = texture2D(map, vUv).rgb * lit * ${def.gas || def.thick ? '1.7' : '2.1'};
        ${def.gas ? 'col *= mix(0.45, 1.0, pow(mu, 0.45));' : ''}
        float fres = pow(1.0 - mu, 3.0);
        col += atmo * fres * smoothstep(-0.25, 0.5, ndl) * atmoK;
        gl_FragColor = vec4(col, 1.0);
      }`,
  }));
  const group = new THREE.Group(); group.add(surface);
  if (def.atmoK) {
    const shellR = R * (def.gas ? 1.03 : def.thick ? 1.06 : 1.035);
    const atmo = new THREE.Mesh(new THREE.SphereGeometry(shellR, 96, 48), new THREE.ShaderMaterial({
      uniforms: { lightDir: uni.lightDir, center: { value: new THREE.Vector3() }, atmo: uni.atmo, atmoK: uni.atmoK },
      vertexShader: `varying vec3 vP; void main(){ vec4 w = modelMatrix * vec4(position,1.0); vP = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`,
      fragmentShader: `uniform vec3 lightDir, center, atmo; uniform float atmoK; varying vec3 vP;
        void main(){
          vec3 rd = normalize(vP - cameraPosition);
          float t = max(dot(center - cameraPosition, rd), 0.0);
          vec3 cp = cameraPosition + rd * t;
          float h = (length(cp - center) - ${R.toFixed(4)}) / ${(shellR - R).toFixed(4)};
          if (h < 0.0) discard;
          float dens = exp(-h * 4.0) * (1.0 - h);
          float lit = smoothstep(-0.35, 0.35, dot(normalize(cp - center), normalize(lightDir)));
          gl_FragColor = vec4(atmo * lit * 1.3 * atmoK * dens, dens);
        }`,
      side: THREE.BackSide, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    }));
    group.add(atmo);
    group.userData.atmo = atmo;
  }
  const tilt = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), new THREE.Vector3(...def.pole));
  const spin = new THREE.Quaternion();
  return {
    group,
    update(posRel, lightDirWorld, ms) {
      group.position.copy(posRel);
      uni.lightDir.value.copy(lightDirWorld);
      if (group.userData.atmo) group.userData.atmo.material.uniforms.center.value.copy(posRel);
      const ang = ((ms / 3.6e6) / def.day) * Math.PI * 2;
      surface.quaternion.copy(spin.setFromAxisAngle(new THREE.Vector3(...def.pole), ang % (Math.PI * 2)).multiply(tilt));
    },
  };
}

// a bright dot so far-away planets stay visible as "stars"
export function createDot(color) {
  const c = document.createElement('canvas'); c.width = c.height = 64;
  const g = c.getContext('2d'); const grd = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  grd.addColorStop(0, 'rgba(255,255,255,1)'); grd.addColorStop(0.25, 'rgba(255,255,255,0.6)'); grd.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = grd; g.fillRect(0, 0, 64, 64);
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(c), color: new THREE.Color(...color).multiplyScalar(1.6), sizeAttenuation: false, depthWrite: false, blending: THREE.AdditiveBlending }));
  s.scale.setScalar(0.014);
  return s;
}
