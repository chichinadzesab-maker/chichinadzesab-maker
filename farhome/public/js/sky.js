// Sky: real stars (HYG catalog) + a procedural Milky Way aligned to the real galactic plane.
// Both apply special relativity: aberration (stars crowd toward where you're flying)
// and Doppler shift (ahead turns blue & bright, behind turns red & dim).
import * as THREE from 'three';
import { GAL_NORTH, GAL_CENTER } from './astro.js';

const SKY_R = 1.5e6;

// Shared GLSL: relativistic transform of a direction + blackbody colour
const RELATIVITY = /* glsl */`
uniform vec3 uDir;     // unit vector of ship velocity (world)
uniform float uBeta;   // v/c
uniform float uGamma;  // Lorentz factor
uniform mat3 uSkyRot;  // rotates the whole sky (used for the other galaxy)
uniform vec3 uTint;

// Source direction d -> observed direction, returns Doppler factor in D
vec3 aberrate(vec3 d, out float D) {
  D = 1.0;
  if (uBeta < 1e-5) return d;
  float c = dot(d, uDir);
  float cp = (c + uBeta) / (1.0 + uBeta * c);
  vec3 perp = d - uDir * c;
  float pl = length(perp);
  perp = pl > 1e-6 ? perp / pl : vec3(0.0);
  D = uGamma * (1.0 + uBeta * c);
  return uDir * cp + perp * sqrt(max(0.0, 1.0 - cp * cp));
}
// Observed direction -> source direction (inverse aberration)
vec3 unaberrate(vec3 d, out float D) {
  D = 1.0;
  if (uBeta < 1e-5) return d;
  float cp = dot(d, uDir);
  float c = (cp - uBeta) / (1.0 - uBeta * cp);
  vec3 perp = d - uDir * cp;
  float pl = length(perp);
  perp = pl > 1e-6 ? perp / pl : vec3(0.0);
  D = 1.0 / (uGamma * (1.0 - uBeta * cp));
  return uDir * c + perp * sqrt(max(0.0, 1.0 - c * c));
}
// Approximate colour of a blackbody at temperature T (Kelvin), linear RGB
vec3 blackbody(float T) {
  T = clamp(T, 1000.0, 40000.0) / 100.0;
  float r = T <= 66.0 ? 1.0 : clamp(1.292936 * pow(T - 60.0, -0.1332047592), 0.0, 1.0);
  float g = T <= 66.0 ? clamp(0.390081579 * log(T) - 0.631841444, 0.0, 1.0)
                      : clamp(1.129890861 * pow(T - 60.0, -0.0755148492), 0.0, 1.0);
  float b = T >= 66.0 ? 1.0 : (T <= 19.0 ? 0.0 : clamp(0.543206789 * log(T - 10.0) - 1.19625408, 0.0, 1.0));
  vec3 c = vec3(r, g, b);
  return c * c; // sRGB-ish -> linear
}
`;

export function relativityUniforms() {
  return { uDir: { value: new THREE.Vector3(0, 0, -1) }, uBeta: { value: 0 }, uGamma: { value: 1 }, uSkyRot: { value: new THREE.Matrix3() }, uTint: { value: new THREE.Vector3(1, 1, 1) } };
}

export async function createStars(rel) {
  const buf = await (await fetch('data/stars.bin')).arrayBuffer();
  const f = new Float32Array(buf);
  const n = f.length / 5;
  const pos = new Float32Array(n * 3), mag = new Float32Array(n), temp = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    pos[i * 3] = f[i * 5]; pos[i * 3 + 1] = f[i * 5 + 1]; pos[i * 3 + 2] = f[i * 5 + 2];
    mag[i] = f[i * 5 + 3]; temp[i] = f[i * 5 + 4];
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  geo.setAttribute('mag', new THREE.BufferAttribute(mag, 1));
  geo.setAttribute('temp', new THREE.BufferAttribute(temp, 1));
  geo.boundingSphere = new THREE.Sphere(new THREE.Vector3(), SKY_R * 2);

  const mat = new THREE.ShaderMaterial({
    uniforms: { ...rel, uScale: { value: 1 } },
    vertexShader: /* glsl */`
      attribute float mag; attribute float temp;
      uniform float uScale;
      varying vec3 vColor; varying float vAlpha;
      ${RELATIVITY}
      void main() {
        float D;
        vec3 d = aberrate(normalize(uSkyRot * position), D);
        float T = temp * D;                                   // blackbody shifts exactly with Doppler
        float flux = pow(10.0, -0.4 * (mag - 1.0)) * min(pow(D, 2.0), 6.0);
        flux *= smoothstep(700.0, 2600.0, T);                // shifted into infrared -> invisible
        flux *= 1.0 - 0.85 * smoothstep(30000.0, 150000.0, T); // shifted into UV -> fades
        gl_Position = projectionMatrix * modelViewMatrix * vec4(d * ${SKY_R.toFixed(1)}, 1.0);
        gl_PointSize = clamp(1.8 + 3.0 * sqrt(flux), 1.6, 9.0) * uScale;
        vAlpha = clamp(flux * 2.5 + 0.22, 0.0, 1.0);
        vColor = blackbody(T) * (1.0 + min(flux, 8.0) * 0.55) * mix(vec3(1.0), uTint, 0.5);
      }`,
    fragmentShader: /* glsl */`
      varying vec3 vColor; varying float vAlpha;
      void main() {
        vec2 p = gl_PointCoord * 2.0 - 1.0;
        float r = dot(p, p);
        if (r > 1.0) discard;
        float core = exp(-r * 5.0);
        gl_FragColor = vec4(vColor * core, core * vAlpha);
      }`,
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
  });
  const pts = new THREE.Points(geo, mat);
  pts.frustumCulled = false;
  pts.renderOrder = -1;
  return pts;
}

export function createMilkyWay(rel) {
  const gy = new THREE.Vector3(...GAL_NORTH).cross(new THREE.Vector3(...GAL_CENTER)).normalize();
  const mat = new THREE.ShaderMaterial({
    uniforms: {
      ...rel,
      uGN: { value: new THREE.Vector3(...GAL_NORTH) },
      uGC: { value: new THREE.Vector3(...GAL_CENTER) },
      uGY: { value: gy },
      uIntensity: { value: 1.0 },
    },
    vertexShader: /* glsl */`
      varying vec3 vDir;
      void main() { vDir = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
    fragmentShader: /* glsl */`
      varying vec3 vDir;
      uniform vec3 uGN, uGC, uGY; uniform float uIntensity;
      ${RELATIVITY}
      float hash(vec3 p) { p = fract(p * 0.3183099 + 0.1); p *= 17.0; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
      float noise(vec3 x) {
        vec3 i = floor(x); vec3 f = fract(x); f = f * f * (3.0 - 2.0 * f);
        return mix(mix(mix(hash(i), hash(i + vec3(1,0,0)), f.x), mix(hash(i + vec3(0,1,0)), hash(i + vec3(1,1,0)), f.x), f.y),
                   mix(mix(hash(i + vec3(0,0,1)), hash(i + vec3(1,0,1)), f.x), mix(hash(i + vec3(0,1,1)), hash(i + vec3(1,1,1)), f.x), f.y), f.z);
      }
      float fbm(vec3 p) { float a = 0.5, s = 0.0; for (int i = 0; i < 5; i++) { s += a * noise(p); p *= 2.03; a *= 0.5; } return s; }
      void main() {
        float D;
        vec3 d = transpose(uSkyRot) * unaberrate(normalize(vDir), D);
        float b = asin(clamp(dot(d, uGN), -1.0, 1.0));            // galactic latitude
        float l = atan(dot(d, uGY), dot(d, uGC));                 // galactic longitude (0 = centre)
        float n = fbm(d * 7.0);
        float n2 = fbm(d * 23.0 + 4.0);
        float band = exp(-pow(b / (0.10 + 0.05 * n), 2.0)) * (0.55 + 0.45 * n);
        float halo = exp(-pow(b / 0.35, 2.0)) * 0.18;
        float bulge = exp(-(l * l) / 0.35 - (b * b) / 0.05) * 1.3;
        float dust = smoothstep(0.35, 0.75, n2) * exp(-pow(b / 0.045, 2.0)) * smoothstep(1.8, 0.0, abs(l));
        float lum = (band * (0.6 + 0.4 * cos(l * 0.5)) + halo + bulge) * (1.0 - 0.75 * dust);
        vec3 col = mix(vec3(0.55, 0.65, 0.95), vec3(1.0, 0.82, 0.62), clamp(bulge * 1.4 + 0.25, 0.0, 1.0));
        // relativistic shift: ahead -> bluer & brighter, behind -> redder & darker
        float shift = log2(max(D, 1e-3));
        col = mix(col, vec3(0.45, 0.6, 1.2), clamp(shift * 0.35, 0.0, 0.9));
        col = mix(col, vec3(1.0, 0.35, 0.15), clamp(-shift * 0.5, 0.0, 0.9));
        // brighter ahead, but strongly blueshifted light leaves the visible band (UV), redshifted light fades (IR)
        lum *= min(pow(D, 2.0), 3.0) * (1.0 - 0.75 * smoothstep(2.5, 12.0, D)) * smoothstep(0.03, 0.6, D);
        gl_FragColor = vec4(col * uTint * lum * 0.055 * uIntensity, 1.0);
      }`,
    side: THREE.BackSide, depthWrite: false,
  });
  const mesh = new THREE.Mesh(new THREE.SphereGeometry(SKY_R * 1.1, 64, 32), mat);
  mesh.frustumCulled = false;
  mesh.renderOrder = -2;
  return mesh;
}
