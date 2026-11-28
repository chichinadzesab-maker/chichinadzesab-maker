// Objects for chapters II–V: Saturn, the Gate (wormhole), the black hole Erebus,
// procedural planets, guide rings and the data beacon.
import * as THREE from 'three';

const loader = new THREE.TextureLoader();
const NOISE = /* glsl */`
float hash(vec3 p) { p = fract(p * 0.3183099 + 0.1); p *= 17.0; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
float noise(vec3 x) {
  vec3 i = floor(x); vec3 f = fract(x); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(mix(hash(i), hash(i + vec3(1,0,0)), f.x), mix(hash(i + vec3(0,1,0)), hash(i + vec3(1,1,0)), f.x), f.y),
             mix(mix(hash(i + vec3(0,0,1)), hash(i + vec3(1,0,1)), f.x), mix(hash(i + vec3(0,1,1)), hash(i + vec3(1,1,1)), f.x), f.y), f.z);
}
float fbm(vec3 p) { float a = 0.5, s = 0.0; for (int i = 0; i < 6; i++) { s += a * noise(p); p *= 2.02; a *= 0.5; } return s; }
`;
// rotate v around unit axis k by angle a
const ROT = /* glsl */`vec3 rotAxis(vec3 v, vec3 k, float a) { return v * cos(a) + cross(k, v) * sin(a) + k * dot(k, v) * (1.0 - cos(a)); }`;

// ------------------------------------------------------------------ Saturn
export function createSaturn(radius, pole, sunDir) {
  const group = new THREE.Group();
  const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), new THREE.Vector3(...pole));
  const tex = loader.load('textures/2k_saturn.jpg'); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8;
  const ringTex = loader.load('textures/2k_saturn_ring_alpha.png'); ringTex.colorSpace = THREE.SRGBColorSpace;
  const inner = radius * (74500 / 58232), outer = radius * (140220 / 58232);
  const uni = { sunDir: { value: new THREE.Vector3(...sunDir) }, center: { value: new THREE.Vector3() }, pole: { value: new THREE.Vector3(...pole) } };

  const planet = new THREE.Mesh(new THREE.SphereGeometry(radius, 128, 64), new THREE.ShaderMaterial({
    uniforms: { map: { value: tex }, ...uni },
    vertexShader: `varying vec2 vUv; varying vec3 vN; varying vec3 vP;
      void main(){ vUv = uv; vN = normalize(mat3(modelMatrix) * normal); vec4 w = modelMatrix * vec4(position,1.0); vP = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`,
    fragmentShader: `uniform sampler2D map; uniform vec3 sunDir, center, pole; varying vec2 vUv; varying vec3 vN; varying vec3 vP;
      void main(){
        vec3 N = normalize(vN), L = normalize(sunDir), V = normalize(cameraPosition - vP);
        float ndl = max(dot(N, L), 0.0);
        // shadow of the rings on the planet: where does the ray toward the Sun cross the ring plane?
        float sh = 1.0; float dn = dot(L, pole);
        if (abs(dn) > 1e-3) { float t = -dot(vP - center, pole) / dn; if (t > 0.0) { float r = length(vP - center + L * t);
          if (r > ${inner.toFixed(2)} && r < ${outer.toFixed(2)}) sh = 0.45; } }
        vec3 col = texture2D(map, vUv).rgb * ndl * 1.15 * sh;
        col += vec3(0.9, 0.8, 0.6) * pow(1.0 - max(dot(N, V), 0.0), 4.0) * ndl * 0.15;
        gl_FragColor = vec4(col, 1.0);
      }`,
  }));
  planet.quaternion.copy(q);

  const ringGeo = new THREE.RingGeometry(inner, outer, 256, 1);
  ringGeo.rotateX(-Math.PI / 2);
  const ring = new THREE.Mesh(ringGeo, new THREE.ShaderMaterial({
    uniforms: { map: { value: ringTex }, R: { value: radius }, ...uni },
    vertexShader: `varying vec3 vP; varying vec3 vL; void main(){ vL = position; vec4 w = modelMatrix * vec4(position,1.0); vP = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`,
    fragmentShader: `uniform sampler2D map; uniform vec3 sunDir, center; uniform float R; varying vec3 vP; varying vec3 vL;
      void main(){
        float u = (length(vL.xz) - ${inner.toFixed(2)}) / ${(outer - inner).toFixed(2)};
        vec4 t = texture2D(map, vec2(u, 0.5));
        vec3 L = normalize(sunDir);
        // planet's shadow on the rings
        vec3 o = vP - center; float b = dot(o, L); float c = dot(o, o) - R * R;
        float shadow = (b < 0.0 && b * b - c > 0.0) ? 0.08 : 1.0;
        gl_FragColor = vec4(t.rgb * 0.95 * shadow, t.a * 0.95);
      }`,
    transparent: true, side: THREE.DoubleSide, depthWrite: false,
  }));
  ring.quaternion.copy(q);
  group.add(planet, ring);
  return { group, update(posRel) { group.position.copy(posRel); uni.center.value.copy(posRel); } };
}

// ------------------------------------------------------------------ sky cubemaps (for lensing)
export function makeCube(size = 1024) {
  const rt = new THREE.WebGLCubeRenderTarget(size, { type: THREE.HalfFloatType, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter });
  const cam = new THREE.CubeCamera(1, 4e6, rt);
  return { rt, cam };
}

// ------------------------------------------------------------------ the Gate (wormhole)
export function createWormhole(radius, ownCube, otherCube) {
  const mat = new THREE.ShaderMaterial({
    uniforms: { own: { value: ownCube }, other: { value: otherCube }, center: { value: new THREE.Vector3() }, R: { value: radius }, time: { value: 0 } },
    vertexShader: `varying vec3 vP; void main(){ vec4 w = modelMatrix * vec4(position,1.0); vP = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`,
    fragmentShader: `uniform samplerCube own, other; uniform vec3 center; uniform float R, time; varying vec3 vP;
      ${ROT}
      void main(){
        vec3 rd = normalize(vP - cameraPosition);
        vec3 oc = center - cameraPosition;
        float along = dot(oc, rd);
        vec3 perp = oc - rd * along;
        float b = clamp(length(perp) / R, 0.0, 1.0);          // 0 = centre, 1 = edge
        vec3 axis = normalize(cross(rd, oc) + 1e-6);
        // the far universe, magnified toward the centre
        vec3 dOther = rotAxis(rd, axis, -1.4 * b * b);
        vec3 col = textureCube(other, dOther).rgb * 1.4;
        // our own sky, bent into an Einstein ring near the edge
        vec3 dOwn = rotAxis(rd, axis, 2.6 * pow(b, 6.0));
        float edge = smoothstep(0.72, 1.0, b);
        col = mix(col, textureCube(own, dOwn).rgb, edge);
        col += vec3(0.5, 0.75, 1.3) * exp(-pow((1.0 - b) * 14.0, 2.0)) * 1.6;
        float a = smoothstep(1.0, 0.97, b);
        gl_FragColor = vec4(col, a);
      }`,
    transparent: true, depthWrite: false,
  });
  const mesh = new THREE.Mesh(new THREE.SphereGeometry(radius, 96, 48), mat);
  return { mesh, update(posRel, t) { mesh.position.copy(posRel); mat.uniforms.center.value.copy(posRel); mat.uniforms.time.value = t; } };
}

// ------------------------------------------------------------------ black hole (ray-traced light bending)
// Light paths are integrated through Schwarzschild spacetime (units of the Schwarzschild radius rs):
//   d²x/dλ² = -1.5 · h² · x / r⁵   (h = |x × v|, conserved)
// A thin accretion disk (inner edge 3 rs) glows with Doppler beaming on the approaching side.
export function createBlackHole(rs, cube, diskNormal) {
  const R = rs * 22;
  const mat = new THREE.ShaderMaterial({
    uniforms: { sky: { value: cube }, center: { value: new THREE.Vector3() }, rs: { value: rs }, R: { value: R }, time: { value: 0 },
      n: { value: new THREE.Vector3(...diskNormal).normalize() } },
    vertexShader: `varying vec3 vP; void main(){ vec4 w = modelMatrix * vec4(position,1.0); vP = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`,
    fragmentShader: /* glsl */`
      uniform samplerCube sky; uniform vec3 center, n; uniform float rs, R, time; varying vec3 vP;
      ${NOISE}
      vec3 blackbody(float T) {
        T = clamp(T, 1000.0, 40000.0) / 100.0;
        float r = T <= 66.0 ? 1.0 : clamp(1.292936 * pow(T - 60.0, -0.1332047592), 0.0, 1.0);
        float g = T <= 66.0 ? clamp(0.390081579 * log(T) - 0.631841444, 0.0, 1.0) : clamp(1.129890861 * pow(T - 60.0, -0.0755148492), 0.0, 1.0);
        float b = T >= 66.0 ? 1.0 : (T <= 19.0 ? 0.0 : clamp(0.543206789 * log(T - 10.0) - 1.19625408, 0.0, 1.0));
        return vec3(r, g, b) * vec3(r, g, b);
      }
      void main() {
        vec3 rd = normalize(vP - cameraPosition);
        vec3 ro = (cameraPosition - center) / rs;
        float Rr = R / rs;
        float b = dot(ro, rd), c = dot(ro, ro) - Rr * Rr, h = b * b - c;
        if (h < 0.0) discard;
        float t0 = max(-b - sqrt(h), 0.0);
        vec3 p = ro + rd * t0, v = rd;
        float h2 = dot(cross(p, v), cross(p, v));
        vec3 col = vec3(0.0); float trans = 1.0;
        vec3 e1 = normalize(cross(n, abs(n.y) < 0.9 ? vec3(0,1,0) : vec3(1,0,0))), e2 = cross(n, e1);
        for (int i = 0; i < 360; i++) {
          float r = length(p);
          if (r < 1.0) { trans = 0.0; break; }                       // fell into the horizon
          if (r > Rr + 0.01 && dot(p, v) > 0.0) break;                 // escaped
          float dt = clamp(0.06 * r, 0.015, 0.9);
          vec3 prev = p;
          v += -1.5 * h2 * p / pow(r, 5.0) * dt;
          p += v * dt;
          float d0 = dot(prev, n), d1 = dot(p, n);
          if (d0 * d1 < 0.0) {                                          // crossed the disk plane
            vec3 q = mix(prev, p, d0 / (d0 - d1)); float rq = length(q);
            if (rq > 2.6 && rq < 13.0) {
              float ang = atan(dot(q, e2), dot(q, e1));
              float omega = 1.4 / pow(rq, 1.5);
              float bands = fbm(vec3(rq * 3.2, cos(ang - time * omega) * 2.0, sin(ang - time * omega) * 2.0));
              float dens = smoothstep(2.6, 3.4, rq) * smoothstep(13.0, 6.0, rq) * (0.45 + 0.9 * bands);
              vec3 vel = normalize(cross(n, q));
              float beta = clamp(sqrt(0.5 / (rq - 1.0)), 0.0, 0.7);
              float gam = 1.0 / sqrt(1.0 - beta * beta);
              float D = 1.0 / (gam * (1.0 - beta * dot(vel, -normalize(v))));
              float T = 9000.0 * pow(3.0 / rq, 0.75) * D;
              vec3 dc = blackbody(T) * min(pow(D, 2.0), 1.8) * dens * 0.75;
              float a = clamp(dens, 0.0, 0.95);
              col += trans * dc * a; trans *= 1.0 - a;
              if (trans < 0.02) break;
            }
          }
        }
        col += trans * textureCube(sky, normalize(v)).rgb;
        gl_FragColor = vec4(col, 1.0);
      }`,
    side: THREE.BackSide, depthWrite: false,
  });
  const mesh = new THREE.Mesh(new THREE.SphereGeometry(R, 96, 48), mat);
  mesh.renderOrder = 1;
  return { mesh, R, update(posRel, t) { mesh.position.copy(posRel); mat.uniforms.center.value.copy(posRel); mat.uniforms.time.value = t; } };
}

// ------------------------------------------------------------------ procedural planets
export function createPlanet(radius, kind) {
  const uni = { lightDir: { value: new THREE.Vector3(1, 0, 0) }, time: { value: 0 }, lightCol: { value: new THREE.Color(1, 0.9, 0.8) } };
  const surface = new THREE.Mesh(new THREE.SphereGeometry(radius, 160, 80), new THREE.ShaderMaterial({
    uniforms: uni,
    vertexShader: `varying vec3 vN; varying vec3 vP; varying vec3 vO;
      void main(){ vO = normalize(position); vN = normalize(mat3(modelMatrix) * normal); vec4 w = modelMatrix * vec4(position,1.0); vP = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`,
    fragmentShader: /* glsl */`
      uniform vec3 lightDir, lightCol; uniform float time; varying vec3 vN; varying vec3 vP; varying vec3 vO;
      ${NOISE}
      void main(){
        vec3 N = normalize(vN), L = normalize(lightDir), V = normalize(cameraPosition - vP);
        float ndl = dot(N, L), lit = max(ndl, 0.0);
        vec3 H = normalize(L + V);
        vec3 col;
        ${kind === 'ocean' ? `
          // endless ocean with continent-sized swells
          float sw = fbm(vO * 3.0 + vec3(time * 0.02, 0.0, time * 0.015));
          float wave = sin(dot(vO, vec3(0.0, 1.0, 0.3)) * 60.0 + sw * 12.0 - time * 0.6) * 0.5 + 0.5;
          vec3 deep = vec3(0.01, 0.06, 0.12), shallow = vec3(0.05, 0.28, 0.36);
          col = mix(deep, shallow, sw * 0.8 + wave * 0.3) * lit * 2.0;
          col += lightCol * pow(max(dot(N, H), 0.0), 90.0) * (0.6 + wave) * 2.2 * step(0.0, ndl);
          float cl = smoothstep(0.55, 0.8, fbm(vO * 5.0 + vec3(time * 0.01)));
          col = mix(col, vec3(0.9) * lit * 2.0, cl * 0.7);
        ` : `
          // a living world: continents, forests, deserts, ice, clouds
          float h = fbm(vO * 2.2 + 3.1);
          float land = smoothstep(0.50, 0.53, h);
          float lat = abs(vO.y);
          vec3 forest = vec3(0.06, 0.16, 0.05), plains = vec3(0.22, 0.26, 0.10), desert = vec3(0.45, 0.36, 0.22);
          float dry = fbm(vO * 4.0 + 9.0);
          vec3 ground = mix(mix(forest, plains, smoothstep(0.45, 0.6, dry)), desert, smoothstep(0.62, 0.72, dry) * (1.0 - lat));
          ground = mix(ground, vec3(0.85, 0.9, 0.95), smoothstep(0.78, 0.86, lat + h * 0.15));
          vec3 sea = mix(vec3(0.01, 0.05, 0.14), vec3(0.03, 0.18, 0.28), smoothstep(0.42, 0.5, h));
          col = mix(sea, ground, land) * lit * 2.2;
          col += lightCol * pow(max(dot(N, H), 0.0), 60.0) * (1.0 - land) * 1.6 * step(0.0, ndl);
          float cl = smoothstep(0.52, 0.75, fbm(vO * 4.5 + vec3(time * 0.004, 0.0, 0.0)));
          col = mix(col, vec3(0.95) * lit * 2.2, cl * 0.85);
        `}
        float fres = pow(1.0 - max(dot(N, V), 0.0), 3.0);
        col += vec3(0.3, 0.55, 1.0) * fres * smoothstep(-0.2, 0.5, ndl) * 0.6;
        gl_FragColor = vec4(col, 1.0);
      }`,
  }));
  // atmosphere glow
  const shellR = radius * 1.08;
  const atmo = new THREE.Mesh(new THREE.SphereGeometry(shellR, 96, 48), new THREE.ShaderMaterial({
    uniforms: { lightDir: uni.lightDir, center: { value: new THREE.Vector3() } },
    vertexShader: `varying vec3 vP; void main(){ vec4 w = modelMatrix * vec4(position,1.0); vP = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`,
    fragmentShader: `uniform vec3 lightDir, center; varying vec3 vP;
      void main(){
        vec3 rd = normalize(vP - cameraPosition);
        float t = max(dot(center - cameraPosition, rd), 0.0);
        vec3 cp = cameraPosition + rd * t;
        float h = (length(cp - center) - ${radius.toFixed(3)}) / ${(shellR - radius).toFixed(3)};
        if (h < 0.0) discard;
        float dens = exp(-h * 4.0) * (1.0 - h);
        float lit = smoothstep(-0.35, 0.35, dot(normalize(cp - center), normalize(lightDir)));
        gl_FragColor = vec4(vec3(0.3, 0.6, 1.0) * lit * 1.6 * dens, dens);
      }`,
    side: THREE.BackSide, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
  }));
  const group = new THREE.Group(); group.add(surface, atmo);
  return {
    group,
    update(posRel, lightDirWorld, t) {
      group.position.copy(posRel); atmo.material.uniforms.center.value.copy(posRel);
      uni.lightDir.value.copy(lightDirWorld); uni.time.value = t; surface.rotation.y = t * 0.003;
    },
  };
}

// ------------------------------------------------------------------ a distant star (light source)
export function createStar(radius, color) {
  const c = document.createElement('canvas'); c.width = c.height = 256;
  const g = c.getContext('2d'); const grd = g.createRadialGradient(128, 128, 0, 128, 128, 128);
  grd.addColorStop(0, 'rgba(255,255,255,1)'); grd.addColorStop(0.1, 'rgba(255,240,220,0.8)');
  grd.addColorStop(0.3, 'rgba(255,200,150,0.15)'); grd.addColorStop(1, 'rgba(0,0,0,0)');
  g.fillStyle = grd; g.fillRect(0, 0, 256, 256);
  const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace;
  const group = new THREE.Group();
  group.add(new THREE.Mesh(new THREE.SphereGeometry(radius, 32, 16), new THREE.MeshBasicMaterial({ color: new THREE.Color(...color).multiplyScalar(6) })));
  const glow = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, color: new THREE.Color(...color).multiplyScalar(2), blending: THREE.AdditiveBlending, depthWrite: false }));
  glow.scale.setScalar(radius * 18); group.add(glow);
  return { group, update(posRel) { group.position.copy(posRel); } };
}

// ------------------------------------------------------------------ guide rings
export function createGuideRing(radius) {
  const mat = new THREE.MeshBasicMaterial({ color: new THREE.Color(0.4, 1.2, 2.0), transparent: true, opacity: 0.9, blending: THREE.AdditiveBlending, depthWrite: false });
  const mesh = new THREE.Mesh(new THREE.TorusGeometry(radius, radius * 0.035, 12, 96), mat);
  const ticks = new THREE.Mesh(new THREE.TorusGeometry(radius * 1.14, radius * 0.014, 6, 64, Math.PI * 0.6), mat);
  const ticks2 = ticks.clone(); ticks2.rotation.z = Math.PI; ticks.add(ticks2);
  mesh.add(ticks);
  return {
    mesh,
    setState(s, t, dist = 1e9) { // 'next' | 'later' | 'done'
      mesh.visible = s !== 'done';
      const near = THREE.MathUtils.clamp((dist / radius - 1.2) / 4, 0.12, 1); // fade as you fly through
      const pulse = (s === 'next' ? 1.6 + Math.sin(t * 5) * 0.6 : 0.35) * near;
      mat.color.setRGB(0.4 * pulse, 1.2 * pulse, 2.0 * pulse);
      ticks.rotation.z = t * 0.6;
    },
  };
}

// ------------------------------------------------------------------ data beacon
export function createBeacon(size) {
  const group = new THREE.Group();
  const core = new THREE.Mesh(new THREE.OctahedronGeometry(size, 0), new THREE.MeshBasicMaterial({ color: new THREE.Color(4, 2.4, 0.8) }));
  const beam = new THREE.Mesh(new THREE.CylinderGeometry(size * 0.12, size * 0.12, size * 60, 8, 1, true),
    new THREE.MeshBasicMaterial({ color: new THREE.Color(1.5, 0.9, 0.3), transparent: true, opacity: 0.35, blending: THREE.AdditiveBlending, depthWrite: false }));
  beam.position.y = size * 30;
  group.add(core, beam);
  return { group, update(posRel, up, t) { group.position.copy(posRel); group.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), up); core.rotation.y = t * 2; core.scale.setScalar(1 + Math.sin(t * 6) * 0.15); } };
}
