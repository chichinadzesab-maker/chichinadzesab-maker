// Converts the HYG star catalog (CSV) into a compact binary file the game loads.
// Run: node tools/build-stars.mjs
// Output: public/data/stars.bin  -> Float32 records [x, y, z, mag, temperatureK]
//         public/data/named-stars.json -> named stars with distance (for later chapters)
//
// World frame used by the whole game (J2000 equatorial):
//   +Y = celestial north pole, +X = RA 0h, -Z = RA 6h
import fs from 'node:fs';
import path from 'node:path';

const root = path.resolve(path.dirname(new URL(import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1')), '..');
const src = path.join(root, 'data-src', 'hyg.csv');
const outDir = path.join(root, 'public', 'data');
fs.mkdirSync(outDir, { recursive: true });

const MAG_LIMIT = 7.0; // naked-eye limit is ~6.5 under perfect skies

function parseLine(line) {
  const out = []; let cur = ''; let q = false;
  for (let i = 0; i < line.length; i++) {
    const c = line[i];
    if (q) { if (c === '"') { if (line[i + 1] === '"') { cur += '"'; i++; } else q = false; } else cur += c; }
    else if (c === '"') q = true;
    else if (c === ',') { out.push(cur); cur = ''; }
    else cur += c;
  }
  out.push(cur);
  return out;
}

// B-V colour index -> effective temperature (Ballesteros 2012)
const bvToTemp = (bv) => 4600 * (1 / (0.92 * bv + 1.7) + 1 / (0.92 * bv + 0.62));

const lines = fs.readFileSync(src, 'utf8').split(/\r?\n/);
const head = parseLine(lines[0]);
const col = Object.fromEntries(head.map((h, i) => [h, i]));

const recs = [];
const named = [];
for (let i = 1; i < lines.length; i++) {
  if (!lines[i]) continue;
  const f = parseLine(lines[i]);
  if (f[col.id] === '0') continue; // skip the Sun
  const mag = parseFloat(f[col.mag]);
  const ra = parseFloat(f[col.rarad]);
  const dec = parseFloat(f[col.decrad]);
  const ci = parseFloat(f[col.ci]);
  const dist = parseFloat(f[col.dist]); // parsecs
  const temp = Number.isFinite(ci) ? Math.min(40000, Math.max(2000, bvToTemp(ci))) : 5800;
  const x = Math.cos(dec) * Math.cos(ra);
  const y = Math.sin(dec);
  const z = -Math.cos(dec) * Math.sin(ra);
  if (mag <= MAG_LIMIT) recs.push(x, y, z, mag, temp);
  const name = f[col.proper];
  if (name && dist > 0 && dist < 100000) {
    named.push({ name, dir: [+x.toFixed(6), +y.toFixed(6), +z.toFixed(6)], ly: +(dist * 3.26156).toFixed(3), mag, temp: Math.round(temp), spect: f[col.spect] });
  }
}

fs.writeFileSync(path.join(outDir, 'stars.bin'), Buffer.from(new Float32Array(recs).buffer));
fs.writeFileSync(path.join(outDir, 'named-stars.json'), JSON.stringify(named));
console.log(`stars.bin: ${recs.length / 5} stars (mag <= ${MAG_LIMIT}); named-stars.json: ${named.length} names`);
