// Earth, Moon and Sun. Textures: Solar System Scope (CC BY 4.0), based on NASA imagery.
import * as THREE from 'three';
import { EARTH_R, MOON_R, SUN_R } from './astro.js';

const loader = new THREE.TextureLoader();
function tex(url, srgb = true) {
  const t = loader.load(url);
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}

export function createEarth() {
  const group = new THREE.Group();
  const sunDir = new THREE.Vector3(1, 0, 0);

  const surface = new THREE.Mesh(
    new THREE.SphereGeometry(EARTH_R, 160, 80),
    new THREE.ShaderMaterial({
      uniforms: {
        dayMap: { value: tex('textures/2k_earth_daymap.jpg') },
        nightMap: { value: tex('textures/2k_earth_nightmap.jpg') },
        cloudMap: { value: (() => { const t = tex('textures/2k_earth_clouds.jpg', false); t.wrapS = THREE.RepeatWrapping; return t; })() },
        sunDir: { value: sunDir },
        cloudShift: { value: 0 },
      },
      vertexShader: /* glsl */`
        varying vec2 vUv; varying vec3 vN; varying vec3 vP;
        void main() {
          vUv = uv;
          vN = normalize(mat3(modelMatrix) * normal);
          vec4 wp = modelMatrix * vec4(position, 1.0);
          vP = wp.xyz;
          gl_Position = projectionMatrix * viewMatrix * wp;
        }`,
      fragmentShader: /* glsl */`
        uniform sampler2D dayMap, nightMap, cloudMap;
        uniform vec3 sunDir; uniform float cloudShift;
        varying vec2 vUv; varying vec3 vN; varying vec3 vP;
        void main() {
          vec3 N = normalize(vN), L = normalize(sunDir), V = normalize(cameraPosition - vP);
          float ndl = dot(N, L);
          vec3 day = texture2D(dayMap, vUv).rgb;
          vec3 night = texture2D(nightMap, vUv).rgb;
          vec2 cuv = vUv + vec2(cloudShift, 0.0);
          float cloud = texture2D(cloudMap, cuv).r;
          float shadow = texture2D(cloudMap, cuv + vec2(0.0015, 0.0)).r;  // cheap cloud shadows
          float light = max(ndl, 0.0);
          float dayAmt = smoothstep(-0.12, 0.18, ndl);

          float ocean = clamp((day.b - day.r) * 9.0, 0.0, 1.0) * (1.0 - cloud);
          vec3 H = normalize(L + V);
          float spec = pow(max(dot(N, H), 0.0), 70.0) * ocean;

          vec3 ground = day * (1.0 - shadow * 0.45);
          vec3 col = mix(ground, vec3(0.95), cloud) * light * 2.4;
          col += vec3(1.0, 0.88, 0.7) * spec * 3.0 * step(0.0, ndl);
          col += pow(night, vec3(1.3)) * vec3(1.0, 0.72, 0.42) * 3.5 * (1.0 - dayAmt) * (1.0 - cloud * 0.85);

          // atmosphere: blue haze toward the limb, warm band at the terminator
          float fres = pow(1.0 - max(dot(N, V), 0.0), 3.0);
          vec3 sky = vec3(0.25, 0.5, 1.0);
          col = mix(col, sky * light * 1.4, fres * 0.35 * smoothstep(-0.1, 0.3, ndl));
          col += sky * fres * smoothstep(-0.2, 0.5, ndl) * 0.45;
          col += vec3(1.0, 0.4, 0.15) * exp(-pow(ndl / 0.06, 2.0)) * 0.04;
          gl_FragColor = vec4(col, 1.0);
        }`,
    }),
  );
  group.add(surface);

  // Outer glow shell: for each pixel, how close does the view ray pass to the planet?
  const shellR = EARTH_R * 1.12;
  const atmo = new THREE.Mesh(
    new THREE.SphereGeometry(shellR, 96, 48),
    new THREE.ShaderMaterial({
      uniforms: { sunDir: { value: sunDir }, center: { value: new THREE.Vector3() } },
      vertexShader: /* glsl */`
        varying vec3 vP;
        void main() { vec4 wp = modelMatrix * vec4(position, 1.0); vP = wp.xyz; gl_Position = projectionMatrix * viewMatrix * wp; }`,
      fragmentShader: /* glsl */`
        uniform vec3 sunDir, center; varying vec3 vP;
        void main() {
          vec3 rd = normalize(vP - cameraPosition);
          float t = max(dot(center - cameraPosition, rd), 0.0);
          vec3 cp = cameraPosition + rd * t;
          float h = (length(cp - center) - ${EARTH_R.toFixed(2)}) / ${(shellR - EARTH_R).toFixed(3)};
          if (h < 0.0) discard;
          float dens = exp(-h * 4.5) * (1.0 - h);
          vec3 L = normalize(sunDir);
          float lit = smoothstep(-0.35, 0.35, dot(normalize(cp - center), L));
          float mie = pow(max(dot(rd, L), 0.0), 12.0);
          vec3 col = vec3(0.28, 0.55, 1.0) * lit * 1.5 + vec3(1.0, 0.6, 0.3) * mie * 2.0 * lit;
          col += vec3(1.0, 0.4, 0.15) * exp(-pow(dot(normalize(cp - center), L) / 0.1, 2.0)) * 0.12;
          gl_FragColor = vec4(col * dens, dens);
        }`,
      side: THREE.BackSide, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    }),
  );
  group.add(atmo);

  return {
    group,
    update(posRel, gmst, earthMs, sunDirWorld) {
      group.position.copy(posRel);
      surface.rotation.y = gmst;                        // real rotation: correct day/night on real continents
      sunDir.copy(sunDirWorld);
      surface.material.uniforms.cloudShift.value = (earthMs / 8.64e7 * 0.01) % 1; // clouds drift slowly
      atmo.material.uniforms.center.value.copy(posRel);
    },
  };
}

export function createMoon() {
  const mesh = new THREE.Mesh(
    new THREE.SphereGeometry(MOON_R, 96, 48),
    new THREE.MeshStandardMaterial({ map: tex('textures/2k_moon.jpg'), roughness: 1, metalness: 0 }),
  );
  return {
    mesh,
    update(posRel, earthRel) {
      mesh.position.copy(posRel);
      mesh.lookAt(earthRel);           // tidally locked: near side faces Earth
      mesh.rotateY(-Math.PI / 2);
    },
  };
}

function glowTexture() {
  const c = document.createElement('canvas'); c.width = c.height = 256;
  const g = c.getContext('2d');
  const grd = g.createRadialGradient(128, 128, 0, 128, 128, 128);
  grd.addColorStop(0, 'rgba(255,255,255,1)');
  grd.addColorStop(0.08, 'rgba(255,240,215,0.85)');
  grd.addColorStop(0.25, 'rgba(255,190,120,0.22)');
  grd.addColorStop(0.6, 'rgba(255,150,80,0.05)');
  grd.addColorStop(1, 'rgba(0,0,0,0)');
  g.fillStyle = grd; g.fillRect(0, 0, 256, 256);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

export function createSun() {
  const group = new THREE.Group();
  const disk = new THREE.Mesh(
    new THREE.SphereGeometry(SUN_R, 64, 32),
    new THREE.MeshBasicMaterial({ map: tex('textures/2k_sun.jpg'), color: new THREE.Color(6, 5.2, 4.2) }),
  );
  const glow = new THREE.Sprite(new THREE.SpriteMaterial({
    map: glowTexture(), color: new THREE.Color(2.2, 1.9, 1.6), blending: THREE.AdditiveBlending, depthWrite: false, transparent: true,
  }));
  glow.scale.setScalar(SUN_R * 16);
  group.add(disk, glow);
  return { group, update(posRel, t) { group.position.copy(posRel); disk.rotation.y = t * 0.02; } };
}
