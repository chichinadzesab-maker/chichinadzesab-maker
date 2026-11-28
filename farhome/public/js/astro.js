// Real astronomy, low-precision (good to ~0.01° for the Sun, ~0.3° for the Moon).
// Formulas: Astronomical Almanac / Meeus, simplified.
//
// World frame (shared by the whole game): Earth-centred, J2000 equatorial.
//   +Y = celestial north pole, +X = RA 0h (vernal equinox), -Z = RA 6h.
// Scale: 1 unit = 637.1 km (Earth radius = 10 units).

export const KM_PER_UNIT = 637.1;
export const C_KMS = 299792.458;
export const C = C_KMS / KM_PER_UNIT;             // speed of light in units/second (~470.6)
export const AU = 149597870.7 / KM_PER_UNIT;      // ~234,810 units
export const EARTH_R = 6371 / KM_PER_UNIT;        // 10
export const MOON_R = 1737.4 / KM_PER_UNIT;
export const SUN_R = 695700 / KM_PER_UNIT;

const D2R = Math.PI / 180;
const days = (ms) => ms / 86400000 + 2440587.5 - 2451545.0; // days since J2000.0

// ecliptic (lon, lat in radians) -> world unit vector
function eclToWorld(lon, lat, eps) {
  const x = Math.cos(lat) * Math.cos(lon);
  const y = Math.cos(lat) * Math.sin(lon);
  const z = Math.sin(lat);
  const ye = y * Math.cos(eps) - z * Math.sin(eps);
  const ze = y * Math.sin(eps) + z * Math.cos(eps);
  return [x, ze, -ye];
}
// equatorial RA/Dec (radians) -> world unit vector
export function raDecToWorld(ra, dec) {
  return [Math.cos(dec) * Math.cos(ra), Math.sin(dec), -Math.cos(dec) * Math.sin(ra)];
}

/** Geocentric Sun position in world units. */
export function sunPosition(ms) {
  const n = days(ms);
  const L = (280.460 + 0.9856474 * n) * D2R;
  const g = (357.528 + 0.9856003 * n) * D2R;
  const lon = L + (1.915 * Math.sin(g) + 0.020 * Math.sin(2 * g)) * D2R;
  const eps = (23.439 - 0.0000004 * n) * D2R;
  const rAU = 1.00014 - 0.01671 * Math.cos(g) - 0.00014 * Math.cos(2 * g);
  const d = eclToWorld(lon, 0, eps);
  return d.map((v) => v * rAU * AU);
}

/** Geocentric Moon position in world units. */
export function moonPosition(ms) {
  const n = days(ms);
  const Lp = (218.316 + 13.176396 * n) * D2R;   // mean longitude
  const M = (134.963 + 13.064993 * n) * D2R;    // Moon mean anomaly
  const Ms = (357.529 + 0.98560028 * n) * D2R;  // Sun mean anomaly
  const D = (297.850 + 12.190749 * n) * D2R;    // mean elongation
  const F = (93.272 + 13.229350 * n) * D2R;     // argument of latitude
  const lon = Lp + (6.289 * Math.sin(M) - 1.274 * Math.sin(M - 2 * D) + 0.658 * Math.sin(2 * D)
    + 0.214 * Math.sin(2 * M) - 0.186 * Math.sin(Ms) - 0.114 * Math.sin(2 * F)) * D2R;
  const lat = (5.128 * Math.sin(F)) * D2R;
  const km = 385001 - 20905 * Math.cos(M) - 3699 * Math.cos(2 * D - M) - 2956 * Math.cos(2 * D);
  const eps = (23.439 - 0.0000004 * n) * D2R;
  return eclToWorld(lon, lat, eps).map((v) => (v * km) / KM_PER_UNIT);
}

/** Greenwich Mean Sidereal Time in radians = how far Earth has turned. */
export function earthRotation(ms) {
  const n = days(ms);
  return (((280.46061837 + 360.98564736629 * n) % 360) + 360) % 360 * D2R;
}

// Keplerian elements (JPL "Approximate Positions of the Planets", J2000, valid 1800–2050)
// [a AU, e, I°, L°, long.peri°, long.node°] and their rates per century
const SATURN = {
  el: [9.53667594, 0.05386179, 2.48599187, 49.95424423, 92.59887831, 113.66242448],
  rate: [-0.00125060, -0.00050991, 0.00193609, 1222.49362201, -0.41897216, -0.28867794],
};
export const EARTH_EL = {
  el: [1.00000261, 0.01671123, -0.00001531, 100.46457166, 102.93768193, 0],
  rate: [0.00000562, -0.00004392, -0.01294668, 35999.37244981, 0.32327364, 0],
};
export function helio(p, ms) {
  const T = days(ms) / 36525;
  const [a, e, I, L, wbar, node] = p.el.map((v, i) => v + p.rate[i] * T);
  let M = ((L - wbar) % 360) * D2R;
  let E = M; for (let k = 0; k < 8; k++) E = E - (E - e * Math.sin(E) - M) / (1 - e * Math.cos(E));
  const xp = a * (Math.cos(E) - e), yp = a * Math.sqrt(1 - e * e) * Math.sin(E);
  const w = (wbar - node) * D2R, O = node * D2R, i = I * D2R;
  const x = (Math.cos(w) * Math.cos(O) - Math.sin(w) * Math.sin(O) * Math.cos(i)) * xp + (-Math.sin(w) * Math.cos(O) - Math.cos(w) * Math.sin(O) * Math.cos(i)) * yp;
  const y = (Math.cos(w) * Math.sin(O) + Math.sin(w) * Math.cos(O) * Math.cos(i)) * xp + (-Math.sin(w) * Math.sin(O) + Math.cos(w) * Math.cos(O) * Math.cos(i)) * yp;
  const z = Math.sin(w) * Math.sin(i) * xp + Math.cos(w) * Math.sin(i) * yp;
  const eps = 23.43928 * D2R; // ecliptic -> world (equatorial)
  return [x, y * Math.sin(eps) + z * Math.cos(eps), -(y * Math.cos(eps) - z * Math.sin(eps))];
}
/** Saturn relative to Earth, in world units (real, for the current date). */
export function saturnFromEarth(ms) {
  const s = helio(SATURN, ms), e = helio(EARTH_EL, ms);
  return s.map((v, i) => (v - e[i]) * AU);
}
/** Sun direction as seen from Saturn (unit vector). */
export function sunFromSaturn(ms) {
  const s = helio(SATURN, ms); const l = Math.hypot(...s);
  return s.map((v) => -v / l);
}
// Saturn's north pole (IAU): RA 40.589°, Dec 83.537°
export const SATURN_POLE = raDecToWorld(40.589 * D2R, 83.537 * D2R);
export const SATURN_R_KM = 58232;

// Galactic frame (for drawing the Milky Way in the right place)
export const GAL_NORTH = raDecToWorld(192.85948 * D2R, 27.12825 * D2R);
export const GAL_CENTER = raDecToWorld(266.40499 * D2R, -28.93617 * D2R);

/** Nicely formatted distance. */
export function fmtDist(units) {
  const km = units * KM_PER_UNIT;
  if (km < 1e6) return `${Math.round(km).toLocaleString('en-US')} km`;
  if (km < 0.05 * 149597870.7) return `${(km / 1e6).toFixed(2)} M km`;
  return `${(km / 149597870.7).toFixed(3)} AU`;
}
export function fmtSpeed(beta) {
  const kms = beta * C_KMS;
  if (beta < 0.01) return `${kms < 100 ? kms.toFixed(1) : Math.round(kms).toLocaleString('en-US')} km/s`;
  return `${beta.toFixed(beta > 0.99 ? 4 : 3)} c`;
}
