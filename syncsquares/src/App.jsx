import { useState, useRef, useEffect, useCallback } from "react";

const CANVAS_SIZE = 460;
const DISPLAY_SIZE = Math.min(720, typeof window !== "undefined" ? window.innerWidth - 40 : 460);
const M = 300;
const MIN_POINTS = 20;
const MAX_D = 0.6;
const MIN_DX = 0.05;
const COVERAGE_WEIGHT = 0.5;

const SHAPE_CALIBRATION = {
  Star:          { E0: 0.000000, sigmaEff: 0.116210 },
  Lightning:     { E0: 0.000000, sigmaEff: 0.114292 },
  Triangle:      { E0: 0.000000, sigmaEff: 0.095142 },
  Parallelogram: { E0: 0.000000, sigmaEff: 0.093289 },
  Arrow:         { E0: 0.000000, sigmaEff: 0.163818 },
  Fish:          { E0: 0.036626, sigmaEff: 0.167115 },
  Diamond:       { E0: 0.000000, sigmaEff: 0.094525 },
};

function normalizeWithParams(points) {
  const xs = points.map(p => p.x);
  const ys = points.map(p => p.y);
  const cx = xs.reduce((a, b) => a + b, 0) / xs.length;
  const cy = ys.reduce((a, b) => a + b, 0) / ys.length;
  let w = Math.max(...xs) - Math.min(...xs);
  if (w < 1e-6) w = 1e-6;
  return { ptsNorm: points.map(p => ({ x: (p.x - cx) / w, y: (p.y - cy) / w })), cx, cy, w };
}

function applyParams(points, cx, cy, w) {
  return points.map(p => ({ x: (p.x - cx) / w, y: (p.y - cy) / w }));
}

function normalizeTemplatePolylines(templatePolylines) {
  const allPts = templatePolylines.flat();
  const { ptsNorm } = normalizeWithParams(allPts);
  let idx = 0;
  return templatePolylines.map(poly => {
    const slice = ptsNorm.slice(idx, idx + poly.length);
    idx += poly.length;
    return slice;
  });
}

function dist(a, b) {
  return Math.sqrt((a.x - b.x) ** 2 + (a.y - b.y) ** 2);
}

function arcLength(pts) {
  let len = 0;
  for (let i = 1; i < pts.length; i++) len += dist(pts[i - 1], pts[i]);
  return len;
}

function buildSegments(polyline) {
  const segs = [];
  for (let i = 0; i < polyline.length - 1; i++) {
    const A = polyline[i];
    const B = polyline[i + 1];
    const dx = B.x - A.x;
    if (Math.abs(dx) < MIN_DX) continue;
    const m = (B.y - A.y) / dx;
    const c = A.y - m * A.x;
    segs.push({ A, B, m, c, xMin: Math.min(A.x, B.x), xMax: Math.max(A.x, B.x) });
  }
  return segs;
}

function residual(p, seg) {
  if (p.x >= seg.xMin && p.x <= seg.xMax) {
    return Math.abs(p.y - (seg.m * p.x + seg.c));
  }
  return Math.min(dist(p, seg.A), dist(p, seg.B));
}

function smooth(pts) {
  if (pts.length < 3) return pts;
  let r = pts.slice();
  for (let pass = 0; pass < 2; pass++) {
    const n = [r[0]];
    for (let i = 1; i < r.length - 1; i++) {
      n.push({ x: (r[i-1].x + r[i].x + r[i+1].x) / 3, y: (r[i-1].y + r[i].y + r[i+1].y) / 3 });
    }
    n.push(r[r.length - 1]);
    r = n;
  }
  return r;
}

function resampleStroke(pts, count) {
  const total = arcLength(pts);
  if (total === 0 || count < 2) return pts.slice(0, Math.max(2, count));
  const step = total / (count - 1);
  const result = [pts[0]];
  let acc = 0, seg = 0;
  for (let k = 1; k < count - 1; k++) {
    const target = k * step;
    while (seg < pts.length - 2) {
      const d = dist(pts[seg], pts[seg + 1]);
      if (acc + d >= target) break;
      acc += d; seg++;
    }
    const d = dist(pts[seg], pts[seg + 1]);
    const t = d > 0 ? (target - acc) / d : 0;
    result.push({
      x: pts[seg].x + t * (pts[seg + 1].x - pts[seg].x),
      y: pts[seg].y + t * (pts[seg + 1].y - pts[seg].y),
    });
  }
  result.push(pts[pts.length - 1]);
  return result;
}

function resampleAll(strokes, total) {
  const smoothed = strokes.map(smooth);
  const lengths = smoothed.map(arcLength);
  const totalLen = lengths.reduce((a, b) => a + b, 0);
  const counts = smoothed.map((_, i) => Math.max(2, Math.floor((lengths[i] / (totalLen || 1)) * total)));
  let remainder = total - counts.reduce((a, b) => a + b, 0);
  const order = smoothed
    .map((_, i) => [((lengths[i] / (totalLen || 1)) * total) - counts[i], i])
    .sort((a, b) => b[0] - a[0]);
  for (let k = 0; k < remainder; k++) counts[order[k][1]]++;
  const pts = [];
  for (let i = 0; i < smoothed.length; i++) pts.push(...resampleStroke(smoothed[i], counts[i]));
  return pts;
}

function computeRawE(normUserPts, segments) {
  const K = segments.length;
  const MIN_HIT = Math.max(4, Math.floor(0.02 * M / K));
  const hitCount = new Array(K).fill(0);
  const distances = [];
  let sumD2 = 0;
  for (let i = 0; i < normUserPts.length; i++) {
    let minD = Infinity, minJ = 0;
    for (let j = 0; j < K; j++) {
      const r = residual(normUserPts[i], segments[j]);
      if (r < minD) { minD = r; minJ = j; }
    }
    distances.push(minD);
    hitCount[minJ]++;
    sumD2 += Math.min(minD, MAX_D) ** 2;
  }
  const E_base = Math.sqrt(sumD2 / normUserPts.length);
  const missing = hitCount.filter(h => h < MIN_HIT).length;
  const missingFraction = missing / K;
  const E = E_base + COVERAGE_WEIGHT * missingFraction;
  return { E, E_base, missingFraction, distances, hitCount };
}

function scoreDrawing(strokes, templatePolylines, shapeName) {
  const valid = strokes.filter(s => s.length > 1);
  if (valid.length === 0) return null;
  const resampled = resampleAll(valid, M);
  if (resampled.length < MIN_POINTS) return null;
  const xs = resampled.map(p => p.x);
  const ys = resampled.map(p => p.y);
  if ((Math.max(...xs) - Math.min(...xs)) < 0.04 && (Math.max(...ys) - Math.min(...ys)) < 0.04) return null;

  const allT = templatePolylines.flat();
  const { ptsNorm: tmplAllNorm, cx, cy, w } = normalizeWithParams(allT);
  let tmplIdx = 0;
  const normPolylines = templatePolylines.map(poly => {
    const slice = tmplAllNorm.slice(tmplIdx, tmplIdx + poly.length);
    tmplIdx += poly.length;
    return slice;
  });

  const normUser = applyParams(resampled, cx, cy, w);
  const segments = normPolylines.flatMap(buildSegments);
  if (segments.length === 0) return null;

  const { E, E_base, missingFraction, distances } = computeRawE(normUser, segments);

  const calib = SHAPE_CALIBRATION[shapeName] || { E0: 0, sigmaEff: 0.12 };
  const E_adj = Math.max(0, E - calib.E0);
  let score = Math.round(100 * Math.exp(-E_adj / calib.sigmaEff));
  if (missingFraction > 0.60) score = Math.min(score, 10);
  score = Math.max(0, Math.min(100, score));

  return { score, E, E_base, missingFraction, P: normUser, distances, alignedQDisplay: normPolylines, rawPts: resampled };
}

function makeDisplayMap(tmplNormPolylines, size) {
  const allPts = tmplNormPolylines.flat();
  const xs = allPts.map(p => p.x);
  const ys = allPts.map(p => p.y);
  const rangeX = Math.max(...xs) - Math.min(...xs);
  const rangeY = Math.max(...ys) - Math.min(...ys);
  const scale = (size * 0.75) / Math.max(rangeX || 1e-6, rangeY || 1e-6);
  const toCanvas = p => ({ x: size / 2 + p.x * scale, y: size / 2 + p.y * scale });
  return { toCanvas, toCanvasPolylines: polys => polys.map(poly => poly.map(toCanvas)) };
}

function errorColor(d) {
  const t = Math.min(d / MAX_D, 1);
  return `rgb(${Math.round(255 * t)},${Math.round(255 * (1 - t))},50)`;
}

function makeStarPoints(cx, cy, outerR, innerR, points) {
  const pts = [];
  for (let i = 0; i < points * 2; i++) {
    const angle = (Math.PI / points) * i - Math.PI / 2;
    const r = i % 2 === 0 ? outerR : innerR;
    pts.push({ x: cx + r * Math.cos(angle), y: cy + r * Math.sin(angle) });
  }
  pts.push(pts[0]);
  return pts;
}

const SHAPES = {
  Star: {
    label: "STAR",
    polylines: () => [makeStarPoints(230, 230, 180, 75, 5)],
  },
  Lightning: {
    label: "LIGHTNING",
    polylines: () => [[
      { x: 280, y: 60 }, { x: 185, y: 240 }, { x: 255, y: 240 },
      { x: 170, y: 400 }, { x: 330, y: 210 }, { x: 255, y: 210 },
      { x: 340, y: 60 }, { x: 280, y: 60 },
    ]],
  },
  Triangle: {
    label: "TRIANGLE",
    polylines: () => [[
      { x: 230, y: 55 }, { x: 60, y: 390 }, { x: 400, y: 390 }, { x: 230, y: 55 },
    ]],
  },
  Parallelogram: {
    label: "PARALLELOGRAM",
    polylines: () => [[
      { x: 310, y: 100 }, { x: 420, y: 360 }, { x: 150, y: 360 }, { x: 40, y: 100 }, { x: 310, y: 100 },
    ]],
  },
  Arrow: {
    label: "ARROW",
    polylines: () => [[
      { x: 60, y: 215 }, { x: 260, y: 200 }, { x: 220, y: 120 },
      { x: 420, y: 230 }, { x: 220, y: 340 }, { x: 260, y: 260 },
      { x: 100, y: 260 }, { x: 60, y: 215 },
    ]],
  },
  Fish: {
    label: "FISH",
    polylines: () => {
      const body = [
        { x: 120, y: 230 }, { x: 150, y: 180 }, { x: 210, y: 155 },
        { x: 280, y: 160 }, { x: 340, y: 185 }, { x: 370, y: 230 },
        { x: 340, y: 275 }, { x: 280, y: 300 }, { x: 210, y: 305 },
        { x: 150, y: 280 }, { x: 120, y: 230 },
      ];
      const tail = [
        { x: 120, y: 230 }, { x: 55, y: 170 }, { x: 75, y: 230 }, { x: 55, y: 290 }, { x: 120, y: 230 },
      ];
      const eye = [
        { x: 320, y: 218 }, { x: 332, y: 230 }, { x: 320, y: 242 }, { x: 308, y: 230 }, { x: 320, y: 218 },
      ];
      return [body, tail, eye];
    },
  },
  Diamond: {
    label: "DIAMOND",
    polylines: () => [[
      { x: 230, y: 55 }, { x: 390, y: 230 }, { x: 230, y: 405 }, { x: 70, y: 230 }, { x: 230, y: 55 },
    ]],
  },
};

const SHAPE_KEYS = Object.keys(SHAPES);

function drawGrid(ctx) {
  ctx.strokeStyle = "rgba(0,255,150,0.08)";
  ctx.lineWidth = 1;
  ctx.setLineDash([]);
  for (let i = 0; i <= 6; i++) {
    const p = (CANVAS_SIZE / 6) * i;
    ctx.beginPath(); ctx.moveTo(p, 0); ctx.lineTo(p, CANVAS_SIZE); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(0, p); ctx.lineTo(CANVAS_SIZE, p); ctx.stroke();
  }
}

function drawPolylines(ctx, polylines, color, lineWidth, dash) {
  ctx.strokeStyle = color;
  ctx.lineWidth = lineWidth;
  ctx.setLineDash(dash || []);
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  for (const poly of polylines) {
    if (poly.length < 2) continue;
    ctx.beginPath();
    ctx.moveTo(poly[0].x, poly[0].y);
    for (let i = 1; i < poly.length; i++) ctx.lineTo(poly[i].x, poly[i].y);
    ctx.stroke();
  }
  ctx.setLineDash([]);
}

function eioq(t) { return t < 0.5 ? 2 * t * t : -1 + (4 - 2 * t) * t; }
function eoc(t) { return 1 - Math.pow(1 - t, 3); }
function lrp(a, b, t) { return a + (b - a) * t; }
function c01(t) { return Math.max(0, Math.min(1, t)); }
function phT(t, s, e) { return c01((t - s) / (e - s)); }

function HowItWorksModal({ open, onClose }) {
  const canvasRef = useRef(null);
  const rafRef = useRef(null);
  const startTimeRef = useRef(null);
  const pausedRef = useRef(false);
  const pausedAtRef = useRef(0);
  const [paused, setPaused] = useState(false);
  const [ended, setEnded] = useState(false);

  const DURATION = 42;
  const VW = 520;
  const VH = 320;

  const tmplSlope = Math.tan(28 * Math.PI / 180);
  const tmplB = VH * 0.52;
  const tmplX0 = VW * 0.08;
  const tmplX1 = VW * 0.92;
  const tmplY = x => tmplSlope * (x - VW / 2) + tmplB;

  const sampleXs = [0.18, 0.28, 0.40, 0.52, 0.64, 0.76].map(f => VW * f);
  const offsets = [14, -22, 19, -16, 21, -18];
  const userPts = sampleXs.map((x, i) => ({
    x,
    y: tmplY(x) + offsets[i] + Math.sin(i * 1.3) * 6,
  }));

  const ZOOM_CX = VW * 0.50;
  const ZOOM_CY = tmplB;
  const ZOOM_MAX = 2.6;

  function getCamera(t) {
    const zIn = phT(t, 7, 10);
    const zOut = phT(t, 28, 31);
    let scale = 1;
    if (zIn < 1) scale = lrp(1, ZOOM_MAX, eioq(zIn));
    else if (zOut > 0) scale = lrp(ZOOM_MAX, 1, eioq(zOut));
    else scale = ZOOM_MAX;
    return { scale, ox: ZOOM_CX, oy: ZOOM_CY };
  }

  function wts(wx, wy, cam) {
    return {
      x: (wx - cam.ox) * cam.scale + VW / 2,
      y: (wy - cam.oy) * cam.scale + VH / 2,
    };
  }

  function drawScene(ctx, t, dpr) {
    ctx.save();
    ctx.scale(dpr, dpr);

    ctx.fillStyle = "#050d1a";
    ctx.fillRect(0, 0, VW, VH);

    ctx.strokeStyle = "rgba(0,255,150,0.06)";
    ctx.lineWidth = 0.5;
    ctx.setLineDash([]);
    for (let i = 0; i <= 8; i++) {
      const px = VW / 8 * i;
      ctx.beginPath(); ctx.moveTo(px, 0); ctx.lineTo(px, VH); ctx.stroke();
    }
    for (let i = 0; i <= 5; i++) {
      const py = VH / 5 * i;
      ctx.beginPath(); ctx.moveTo(0, py); ctx.lineTo(VW, py); ctx.stroke();
    }

    const cam = getCamera(t);

    const pA = c01(phT(t, 0, 2));
    if (pA > 0) {
      const s0 = wts(tmplX0, tmplY(tmplX0), cam);
      const s1 = wts(tmplX1, tmplY(tmplX1), cam);
      ctx.save();
      ctx.globalAlpha = pA;
      ctx.shadowColor = "#00ff96";
      ctx.shadowBlur = 14;
      ctx.strokeStyle = "#00ff96";
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(lrp(s0.x, s1.x, 0.5 - 0.5 * pA), lrp(s0.y, s1.y, 0.5 - 0.5 * pA));
      ctx.lineTo(lrp(s0.x, s1.x, 0.5 + 0.5 * pA), lrp(s0.y, s1.y, 0.5 + 0.5 * pA));
      ctx.stroke();
      ctx.shadowBlur = 0;
      ctx.restore();
      if (pA > 0.7) {
        ctx.save();
        ctx.globalAlpha = (pA - 0.7) / 0.3;
        ctx.fillStyle = "#00ff96";
        ctx.shadowColor = "#00ff96";
        ctx.shadowBlur = 8;
        ctx.font = "bold 11px 'Share Tech Mono', monospace";
        const lp = wts(VW * 0.14, tmplY(VW * 0.14) - 18, cam);
        ctx.fillText("TEMPLATE", lp.x, lp.y);
        ctx.restore();
      }
    }

    const pB = phT(t, 3, 6.5);
    if (pB > 0) {
      const visibleCount = Math.floor(pB * (userPts.length - 1)) + 1;
      ctx.save();
      ctx.globalAlpha = Math.min(pB * 3, 1);
      ctx.shadowColor = "#ffffff";
      ctx.shadowBlur = 10;
      ctx.strokeStyle = "#ffffff";
      ctx.lineWidth = 2;
      ctx.lineCap = "round";
      ctx.lineJoin = "round";
      ctx.beginPath();
      const p0s = wts(userPts[0].x, userPts[0].y, cam);
      ctx.moveTo(p0s.x, p0s.y);
      for (let i = 1; i < visibleCount; i++) {
        const ps = wts(userPts[i].x, userPts[i].y, cam);
        ctx.lineTo(ps.x, ps.y);
      }
      ctx.stroke();
      ctx.shadowBlur = 0;
      ctx.restore();
      if (pB > 0.85) {
        ctx.save();
        ctx.globalAlpha = (pB - 0.85) / 0.15;
        ctx.fillStyle = "#ffffff";
        ctx.shadowColor = "#ffffff";
        ctx.shadowBlur = 6;
        ctx.font = "11px 'Share Tech Mono', monospace";
        const lp2 = wts(VW * 0.72, tmplY(VW * 0.72) - 36, cam);
        ctx.fillText("YOUR DRAWING", lp2.x, lp2.y);
        ctx.restore();
      }
    }

    if (t >= 7 && t <= 32) {
      if (phT(t, 3, 6.5) >= 1) {
        ctx.save();
        ctx.globalAlpha = 0.9;
        ctx.shadowColor = "#ffffff";
        ctx.shadowBlur = 8;
        ctx.strokeStyle = "#ffffff";
        ctx.lineWidth = 2;
        ctx.lineCap = "round";
        ctx.lineJoin = "round";
        ctx.beginPath();
        const p0s = wts(userPts[0].x, userPts[0].y, cam);
        ctx.moveTo(p0s.x, p0s.y);
        for (let i = 1; i < userPts.length; i++) {
          const ps = wts(userPts[i].x, userPts[i].y, cam);
          ctx.lineTo(ps.x, ps.y);
        }
        ctx.stroke();
        ctx.shadowBlur = 0;
        ctx.restore();
      }

      const tmplS0 = wts(tmplX0, tmplY(tmplX0), cam);
      const tmplS1 = wts(tmplX1, tmplY(tmplX1), cam);
      ctx.save();
      ctx.strokeStyle = "#00ff96";
      ctx.shadowColor = "#00ff96";
      ctx.shadowBlur = 12;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(tmplS0.x, tmplS0.y);
      ctx.lineTo(tmplS1.x, tmplS1.y);
      ctx.stroke();
      ctx.shadowBlur = 0;
      ctx.restore();

      const squared = t >= 15;
      const pSquare = phT(t, 15, 18);
      const rc = Math.round(lrp(0, 255, pSquare));
      const gc = Math.round(lrp(229, 220, pSquare));
      const bc = Math.round(lrp(255, 0, pSquare));
      const residualColor = squared ? `rgb(${rc},${gc},${bc})` : "#00e5ff";
      const subscripts = ["\u2081", "\u2082", "\u2083", "\u2084", "\u2085", "\u2086"];

      for (let i = 0; i < userPts.length; i++) {
        const appearT = phT(t, 8 + i * 0.9, 8 + i * 0.9 + 1.2);
        if (appearT <= 0) continue;
        const alpha = Math.min(appearT * 2, 1);
        const ux = userPts[i].x;
        const uy = userPts[i].y;
        const tyv = tmplY(ux);
        const us = wts(ux, uy, cam);
        const ts2 = wts(ux, tyv, cam);

        ctx.save();
        ctx.globalAlpha = alpha;
        ctx.strokeStyle = residualColor;
        ctx.shadowColor = residualColor;
        ctx.shadowBlur = 8;
        ctx.lineWidth = 1.8;
        ctx.setLineDash([4, 3]);
        ctx.beginPath();
        ctx.moveTo(us.x, us.y);
        ctx.lineTo(ts2.x, ts2.y);
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.shadowBlur = 0;
        ctx.fillStyle = residualColor;
        ctx.shadowColor = residualColor;
        ctx.shadowBlur = 6;
        ctx.beginPath();
        ctx.arc(us.x, us.y, 3.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.shadowBlur = 0;
        const label = squared ? `r${subscripts[i]}\u00B2` : `r${subscripts[i]}`;
        ctx.font = "bold 10px 'Share Tech Mono', monospace";
        ctx.fillStyle = residualColor;
        ctx.fillText(label, us.x + (us.x > VW * 0.6 ? -26 : 6), us.y - 6);
        ctx.restore();
      }

      const formulaAlpha = c01(phT(t, 10, 12));
      if (formulaAlpha > 0) {
        const fx = VW * 0.62;
        const fy = VH * 0.08;
        const boxH = squared ? 80 : 56;
        ctx.save();
        ctx.globalAlpha = formulaAlpha * 0.95;
        ctx.fillStyle = "#060f1e";
        ctx.strokeStyle = "#0d2a3a";
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.roundRect(fx - 8, fy - 10, 152, boxH, 4);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = squared ? "#ffd700" : "#00e5ff";
        ctx.font = "10px 'Share Tech Mono', monospace";
        ctx.fillText(
          squared
            ? "r\u1d62\u00B2 = (y\u1d62 \u2212 (mx\u1d62+c))\u00B2"
            : "r\u1d62 = |y\u1d62 \u2212 (mx\u1d62+c)|",
          fx, fy + 8
        );
        if (squared) {
          ctx.fillStyle = "#4a9aaa";
          ctx.fillText("\u2190 squared residual", fx, fy + 28);
          ctx.fillText("magnifies big errors", fx, fy + 44);
          ctx.fillStyle = "#2a6a7a";
          ctx.fillText("OLS: minimise \u03A3 r\u1d62\u00B2", fx, fy + 62);
        } else {
          ctx.fillStyle = "#4a9aaa";
          ctx.fillText("vertical y-distance", fx, fy + 28);
          ctx.fillText("to template line", fx, fy + 44);
        }
        ctx.restore();
      }
    }

    const pRMS = phT(t, 22, 27);
    if (pRMS > 0 && t < 32) {
      const cx2 = VW * 0.5;
      const cy2 = VH * 0.84;
      const glow = Math.sin((t - 22) * 4) * 0.5 + 0.5;
      ctx.save();
      ctx.globalAlpha = eoc(pRMS);
      ctx.shadowColor = "#00ff96";
      ctx.shadowBlur = 8 + glow * 18;
      ctx.fillStyle = "#00ff96";
      ctx.font = "bold 13px 'Share Tech Mono', monospace";
      ctx.textAlign = "center";
      ctx.fillText("E_base = \u221A( (1/M) \u03A3 r\u1d62\u00B2 )", cx2, cy2);
      ctx.shadowBlur = 0;
      ctx.font = "10px 'Share Tech Mono', monospace";
      ctx.fillStyle = "#4a9aaa";
      ctx.fillText("root mean squared error across all M sample points", cx2, cy2 + 18);
      ctx.textAlign = "left";
      ctx.restore();
    }

    const pF = phT(t, 31, 36);
    if (pF > 0) {
      const cam2 = getCamera(t);
      const segW = (tmplX1 - tmplX0) / 5;
      ctx.save();
      ctx.globalAlpha = eoc(pF);
      for (let i = 0; i < 5; i++) {
        const sx = tmplX0 + i * segW;
        const ex = sx + segW;
        const missed = i === 1 || i === 3;
        const ss = wts(sx, tmplY(sx), cam2);
        const se = wts(ex, tmplY(ex), cam2);
        ctx.strokeStyle = missed ? "#ff4444" : "#00ff96";
        ctx.shadowColor = missed ? "#ff4444" : "#00ff96";
        ctx.shadowBlur = missed ? 6 : 10;
        ctx.lineWidth = 3.5;
        ctx.beginPath();
        ctx.moveTo(ss.x, ss.y);
        ctx.lineTo(se.x, se.y);
        ctx.stroke();
        if (missed) {
          ctx.fillStyle = "#ff4444";
          ctx.font = "9px 'Share Tech Mono', monospace";
          const ms = wts((sx + ex) / 2, tmplY((sx + ex) / 2) - 14, cam2);
          ctx.textAlign = "center";
          ctx.fillText("MISSED", ms.x, ms.y);
          ctx.textAlign = "left";
        }
      }
      ctx.shadowBlur = 0;
      ctx.restore();

      const pFormula = phT(t, 33, 36);
      if (pFormula > 0) {
        ctx.save();
        ctx.globalAlpha = eoc(pFormula);
        ctx.fillStyle = "#060f1e";
        ctx.strokeStyle = "#1a3a55";
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.roundRect(VW * 0.06, VH * 0.06, 230, 68, 4);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = "#ffd700";
        ctx.font = "11px 'Share Tech Mono', monospace";
        ctx.fillText("E = E_base + 0.5 \u00D7 missed_frac", VW * 0.09, VH * 0.18);
        ctx.fillStyle = "#00e5ff";
        ctx.fillText("Score = 100 \u00B7 exp(\u2212E / \u03C3)", VW * 0.09, VH * 0.30);
        ctx.restore();
      }
    }

    const pScore = phT(t, 37, 40);
    if (pScore > 0) {
      const pulse = 1 + Math.sin((t - 37) * 5) * 0.03 * (1 - pScore);
      ctx.save();
      ctx.globalAlpha = eoc(pScore);
      ctx.textAlign = "center";
      ctx.font = `bold ${Math.round(34 * pulse)}px 'Share Tech Mono', monospace`;
      ctx.shadowColor = "#00ff96";
      ctx.shadowBlur = 24 + pulse * 8;
      ctx.fillStyle = "#00ff96";
      ctx.fillText("SCORE: 87 / 100", VW / 2, VH * 0.60);
      ctx.shadowBlur = 0;
      ctx.font = "10px 'Share Tech Mono', monospace";
      ctx.fillStyle = "#2a6a7a";
      ctx.fillText("calibrated per shape \u2014 perfect trace \u2192 ~100", VW / 2, VH * 0.60 + 22);
      ctx.textAlign = "left";
      ctx.restore();
    }

    const phaseLabels = [
      [0,  3,  "A  TEMPLATE APPEARS"],
      [3,  7,  "B  YOUR DRAWING"],
      [7,  15, "C  VERTICAL RESIDUALS r\u1d62"],
      [15, 22, "D  SQUARING r\u1d62\u00B2"],
      [22, 30, "E  RMS ERROR"],
      [30, 42, "F  COVERAGE + FINAL SCORE"],
    ];
    for (const [s, e, label] of phaseLabels) {
      if (t >= s && t < e) {
        const alpha = s === 0 ? c01(phT(t, 0, 0.8)) : 1;
        ctx.save();
        ctx.globalAlpha = alpha * 0.65;
        ctx.fillStyle = "#2a6a7a";
        ctx.font = "10px 'Share Tech Mono', monospace";
        ctx.fillText("PHASE " + label, 10, VH - 10);
        ctx.restore();
        break;
      }
    }

    ctx.restore();
  }

  const startLoop = useCallback((ctx, dpr) => {
    if (rafRef.current) cancelAnimationFrame(rafRef.current);
    startTimeRef.current = null;
    pausedRef.current = false;
    pausedAtRef.current = 0;
    setEnded(false);
    setPaused(false);
    const loop = (now) => {
      if (!startTimeRef.current) startTimeRef.current = now;
      if (pausedRef.current) { rafRef.current = requestAnimationFrame(loop); return; }
      const t = Math.min((now - startTimeRef.current) / 1000, DURATION);
      drawScene(ctx, t, dpr);
      if (t >= DURATION) { setEnded(true); return; }
      rafRef.current = requestAnimationFrame(loop);
    };
    rafRef.current = requestAnimationFrame(loop);
  }, []);

  useEffect(() => {
    if (!open) {
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
      return;
    }
    const canvas = canvasRef.current;
    if (!canvas) return;
    const dpr = window.devicePixelRatio || 1;
    canvas.width = VW * dpr;
    canvas.height = VH * dpr;
    canvas.style.width = VW + "px";
    canvas.style.height = VH + "px";
    const ctx = canvas.getContext("2d");
    startLoop(ctx, dpr);
    return () => { if (rafRef.current) cancelAnimationFrame(rafRef.current); };
  }, [open, startLoop]);

  const handlePause = () => {
    if (ended) return;
    if (pausedRef.current) {
      const now = performance.now();
      startTimeRef.current = now - pausedAtRef.current * 1000;
      pausedRef.current = false;
      setPaused(false);
    } else {
      const now = performance.now();
      pausedAtRef.current = (now - startTimeRef.current) / 1000;
      pausedRef.current = true;
      setPaused(true);
    }
  };

  const handleReplay = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const dpr = window.devicePixelRatio || 1;
    const ctx = canvas.getContext("2d");
    startLoop(ctx, dpr);
  };

  if (!open) return null;

  const ctrlBtn = {
    background: "transparent",
    border: "1.5px solid #1a3a55",
    color: "#4a9aaa",
    fontFamily: "'Share Tech Mono', 'Courier New', monospace",
    fontSize: 11,
    letterSpacing: "0.1em",
    padding: "5px 16px",
    cursor: "pointer",
    transition: "all 0.15s",
  };

  return (
    <div
      style={{
        position: "fixed", inset: 0, zIndex: 200,
        background: "rgba(2,6,18,0.88)",
        backdropFilter: "blur(6px)",
        display: "flex", alignItems: "center", justifyContent: "center",
      }}
      onClick={onClose}
    >
      <div
        style={{
          background: "#060f1e",
          border: "1.5px solid #0d2a3a",
          boxShadow: "0 0 60px #00e5ff1a",
          maxWidth: 560,
          width: "calc(100vw - 24px)",
          display: "flex",
          flexDirection: "column",
        }}
        onClick={e => e.stopPropagation()}
      >
        <div style={{
          display: "flex", justifyContent: "space-between", alignItems: "center",
          padding: "12px 16px 10px",
          borderBottom: "1px solid #0d2a3a",
        }}>
          <span style={{
            fontFamily: "'Share Tech Mono', monospace",
            fontSize: 11, letterSpacing: "0.2em", color: "#00e5ff",
          }}>
            ▶ HOW IT WORKS
          </span>
          <button
            onClick={onClose}
            style={{ ...ctrlBtn, border: "none", color: "#2a6a7a", padding: "4px 8px" }}
          >
            CLOSE ✕
          </button>
        </div>

        <div style={{ background: "#050d1a", lineHeight: 0, overflow: "hidden" }}>
          <canvas
            ref={canvasRef}
            style={{ display: "block", width: "100%", maxWidth: VW, height: "auto" }}
          />
        </div>

        <div style={{
          display: "flex", gap: 8, padding: "10px 16px",
          justifyContent: "center",
          borderTop: "1px solid #0d2a3a",
        }}>
          <button
            style={ctrlBtn}
            onClick={handlePause}
            onMouseEnter={e => { e.currentTarget.style.borderColor = "#00e5ff"; e.currentTarget.style.color = "#00e5ff"; }}
            onMouseLeave={e => { e.currentTarget.style.borderColor = "#1a3a55"; e.currentTarget.style.color = "#4a9aaa"; }}
          >
            {paused ? "▶ PLAY" : "⏸ PAUSE"}
          </button>
          <button
            style={ctrlBtn}
            onClick={handleReplay}
            onMouseEnter={e => { e.currentTarget.style.borderColor = "#00e5ff"; e.currentTarget.style.color = "#00e5ff"; }}
            onMouseLeave={e => { e.currentTarget.style.borderColor = "#1a3a55"; e.currentTarget.style.color = "#4a9aaa"; }}
          >
            ↺ REPLAY
          </button>
        </div>
      </div>
    </div>
  );
}

export default function SyncSquares() {
  const [selectedShape, setSelectedShape] = useState("Star");
  const [mode, setMode] = useState("solo");
  const [phase, setPhase] = useState("drawing");
  const [duelPlayer, setDuelPlayer] = useState(1);
  const [scores, setScores] = useState({ p1: null, p2: null });
  const [result, setResult] = useState(null);
  const [p2Result, setP2Result] = useState(null);
  const [showVideo, setShowVideo] = useState(false);

  const canvasRef = useRef(null);
  const strokesRef = useRef([]);
  const currentStrokeRef = useRef(null);
  const isDrawingRef = useRef(false);
  const rafRef = useRef(null);

  const stateRef = useRef({ phase: "drawing", result: null, p2Result: null, mode: "solo", selectedShape: "Star" });
  stateRef.current = { phase, result, p2Result, mode, selectedShape };

  const renderFrame = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    const { phase: p, result: res, p2Result: p2res, mode: m, selectedShape: shape } = stateRef.current;
    const displayResult = p === "result" ? (m === "solo" ? res : p2res || res) : null;

    ctx.fillStyle = "#050d1a";
    ctx.fillRect(0, 0, CANVAS_SIZE, CANVAS_SIZE);
    drawGrid(ctx);

    if (p === "result" && displayResult) {
      const normPolylines = displayResult.alignedQDisplay;
      const dmap = makeDisplayMap(normPolylines, CANVAS_SIZE);
      const canvasPolylines = dmap.toCanvasPolylines(normPolylines);

      ctx.shadowColor = "#00ff96";
      ctx.shadowBlur = 12;
      drawPolylines(ctx, canvasPolylines, "#00ff96", 2.5);
      ctx.shadowBlur = 0;

      ctx.globalAlpha = 0.4;
      drawPolylines(ctx, canvasPolylines, "#00e5ff", 2, [8, 6]);
      ctx.globalAlpha = 1;

      const dotPts = displayResult.rawPts;
      for (let i = 0; i < dotPts.length; i++) {
        ctx.beginPath();
        ctx.arc(dotPts[i].x, dotPts[i].y, 3.5, 0, Math.PI * 2);
        ctx.fillStyle = errorColor(displayResult.distances[i]);
        ctx.fill();
      }
    } else {
      const rawPolylines = SHAPES[shape].polylines();
      const normTmpl = normalizeTemplatePolylines(rawPolylines);
      const dmap = makeDisplayMap(normTmpl, CANVAS_SIZE);
      const tmplCanvasPoly = dmap.toCanvasPolylines(normTmpl);
      ctx.shadowColor = "#00ff96";
      ctx.shadowBlur = 18;
      drawPolylines(ctx, tmplCanvasPoly, "#00ff96", 3);
      ctx.shadowBlur = 0;

      const allStrokes = [...strokesRef.current];
      if (currentStrokeRef.current && currentStrokeRef.current.length > 1) {
        allStrokes.push(currentStrokeRef.current);
      }
      if (allStrokes.length > 0) {
        ctx.shadowColor = "#ffffff";
        ctx.shadowBlur = 6;
        ctx.strokeStyle = "#ffffff";
        ctx.lineWidth = 2.5;
        ctx.lineCap = "round";
        ctx.lineJoin = "round";
        for (const stroke of allStrokes) {
          if (stroke.length < 2) continue;
          ctx.beginPath();
          ctx.moveTo(stroke[0].x, stroke[0].y);
          for (let i = 1; i < stroke.length; i++) ctx.lineTo(stroke[i].x, stroke[i].y);
          ctx.stroke();
        }
        ctx.shadowBlur = 0;
      }
    }

    rafRef.current = requestAnimationFrame(renderFrame);
  }, []);

  useEffect(() => {
    rafRef.current = requestAnimationFrame(renderFrame);
    return () => { if (rafRef.current) cancelAnimationFrame(rafRef.current); };
  }, [renderFrame]);

  const getPos = (e) => {
    const canvas = canvasRef.current;
    const rect = canvas.getBoundingClientRect();
    const scaleX = CANVAS_SIZE / rect.width;
    const scaleY = CANVAS_SIZE / rect.height;
    const src = e.touches ? e.touches[0] : e;
    return { x: (src.clientX - rect.left) * scaleX, y: (src.clientY - rect.top) * scaleY };
  };

  const onPointerDown = (e) => {
    if (stateRef.current.phase !== "drawing") return;
    e.preventDefault();
    currentStrokeRef.current = [getPos(e)];
    isDrawingRef.current = true;
  };

  const onPointerMove = (e) => {
    if (!isDrawingRef.current) return;
    e.preventDefault();
    currentStrokeRef.current.push(getPos(e));
  };

  const onPointerUp = (e) => {
    if (!isDrawingRef.current) return;
    e.preventDefault();
    if (currentStrokeRef.current && currentStrokeRef.current.length > 0) {
      strokesRef.current.push(currentStrokeRef.current);
    }
    currentStrokeRef.current = null;
    isDrawingRef.current = false;
  };

  const resetDrawing = () => {
    strokesRef.current = [];
    currentStrokeRef.current = null;
    isDrawingRef.current = false;
  };

  const handleScoreIt = () => {
    const polylines = SHAPES[selectedShape].polylines();
    const res = scoreDrawing(strokesRef.current, polylines, selectedShape);
    if (!res) { alert("Please draw more! Not enough strokes."); return; }
    if (mode === "solo") {
      setResult(res);
      setScores({ p1: res.score, p2: null });
      setPhase("result");
    } else {
      if (duelPlayer === 1) {
        setResult(res);
        setScores(s => ({ ...s, p1: res.score }));
        setPhase("p2turn");
      } else {
        setP2Result(res);
        setScores(s => ({ ...s, p2: res.score }));
        setPhase("result");
      }
    }
  };

  const handleRetry = () => {
    resetDrawing();
    setPhase("drawing");
    setResult(null);
    setP2Result(null);
    setDuelPlayer(1);
    setScores({ p1: null, p2: null });
  };

  const handleNextShape = () => {
    const idx = SHAPE_KEYS.indexOf(selectedShape);
    setSelectedShape(SHAPE_KEYS[(idx + 1) % SHAPE_KEYS.length]);
    resetDrawing();
    setPhase("drawing");
    setResult(null);
    setP2Result(null);
    setDuelPlayer(1);
    setScores({ p1: null, p2: null });
  };

  const handlePlayer2Turn = () => {
    resetDrawing();
    setDuelPlayer(2);
    setPhase("drawing");
  };

  const displayResult = phase === "result" ? (mode === "solo" ? result : p2Result || result) : null;

  const scoreLabel = () => {
    if (mode === "solo" && phase === "result" && result) return `SCORE: ${result.score}`;
    if (mode === "duel" && phase === "result" && scores.p1 !== null && scores.p2 !== null) {
      if (scores.p1 > scores.p2) return `P1 WINS! ${scores.p1} vs ${scores.p2}`;
      if (scores.p2 > scores.p1) return `P2 WINS! ${scores.p2} vs ${scores.p1}`;
      return `TIE! ${scores.p1} vs ${scores.p2}`;
    }
    return null;
  };

  const canvasLabel = () => {
    if (phase === "drawing" && mode === "duel" && duelPlayer === 2) return "PLAYER 2 — DRAW NOW";
    if (phase === "drawing") return "TRACE THE SHAPE";
    if (phase === "p2turn") return "PLAYER 1 DONE — PLAYER 2 NEXT";
    if (phase === "result") return "RESULT";
    return "";
  };

  const labelText = scoreLabel();

  return (
    <div style={{ minHeight: "100vh", background: "#050d1a" }}>
    <div style={{
      maxWidth: 960,
      margin: "0 auto",
      fontFamily: "'Courier New', Courier, monospace",
      display: "flex",
      flexDirection: "column",
      alignItems: "center",
      padding: "28px 24px 40px",
      color: "#e0f7ff",
      position: "relative",
    }}>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Share+Tech+Mono&display=swap');
        * { box-sizing: border-box; }
        .ss-btn {
          background: transparent;
          border: 1.5px solid #1a3a55;
          color: #4a9aaa;
          font-family: 'Share Tech Mono', 'Courier New', monospace;
          font-size: 11px;
          letter-spacing: 0.12em;
          padding: 7px 14px;
          cursor: pointer;
          transition: all 0.15s;
          text-transform: uppercase;
        }
        .ss-btn:hover { border-color: #00e5ff; color: #00e5ff; box-shadow: 0 0 10px #00e5ff44; }
        .ss-btn.active { background: #003322; border-color: #00ff96; color: #00ff96; box-shadow: 0 0 12px #00ff9644; }
        .ss-btn.mode-btn { padding: 8px 22px; font-size: 12px; }
        .ss-btn.mode-btn.active { background: #001a33; border-color: #00e5ff; color: #00e5ff; box-shadow: 0 0 14px #00e5ff55; }
        .ss-btn.action { border-color: #00ff96; color: #00ff96; padding: 9px 22px; font-size: 12px; }
        .ss-btn.action:hover { background: #003322; box-shadow: 0 0 18px #00ff9666; }
        .ss-btn.action.cyan { border-color: #00e5ff; color: #00e5ff; }
        .ss-btn.action.cyan:hover { background: #001a33; box-shadow: 0 0 18px #00e5ff66; }
        .canvas-wrap { position: relative; border: 1.5px solid #0d2a3a; }
        .canvas-wrap canvas { display: block; touch-action: none; }
        .score-pill {
          position: absolute; top: 10px; right: 12px;
          background: rgba(0,0,0,0.7);
          border: 1px solid #00ff96;
          color: #00ff96;
          font-family: 'Share Tech Mono', monospace;
          font-size: 13px;
          padding: 4px 10px;
          letter-spacing: 0.1em;
          pointer-events: none;
        }
        .video-btn {
          background: transparent;
          border: 1.5px solid #1a3a55;
          color: #4a9aaa;
          font-family: 'Share Tech Mono', 'Courier New', monospace;
          font-size: 11px;
          letter-spacing: 0.14em;
          padding: 6px 16px;
          cursor: pointer;
          transition: all 0.15s;
        }
        .video-btn:hover {
          border-color: #00e5ff;
          color: #00e5ff;
          box-shadow: 0 0 12px #00e5ff33;
        }
      `}</style>

      <HowItWorksModal open={showVideo} onClose={() => setShowVideo(false)} />

      <div style={{ textAlign: "center", marginBottom: 18 }}>
        <div style={{
          fontFamily: "'Share Tech Mono', 'Courier New', monospace",
          fontSize: 32,
          letterSpacing: "0.28em",
          color: "#00e5ff",
          textShadow: "0 0 20px #00e5ff88, 0 0 40px #00e5ff44",
          marginBottom: 4,
        }}>
          SYNC<span style={{ color: "#00ff96", textShadow: "0 0 20px #00ff9688" }}>SQUARES</span>
        </div>
        <div style={{ fontSize: 11, letterSpacing: "0.2em", color: "#2a6a7a", marginBottom: 12 }}>
          LEAST SQUARES ACCURACY
        </div>
        <button className="video-btn" onClick={() => setShowVideo(true)}>
          ▶ HOW IT WORKS
        </button>
      </div>

      <div style={{ display: "flex", gap: 8, flexWrap: "wrap", justifyContent: "center", marginBottom: 14 }}>
        {SHAPE_KEYS.map(k => (
          <button
            key={k}
            className={`ss-btn${selectedShape === k ? " active" : ""}`}
            onClick={() => {
              setSelectedShape(k);
              resetDrawing();
              setPhase("drawing");
              setResult(null);
              setP2Result(null);
              setDuelPlayer(1);
              setScores({ p1: null, p2: null });
            }}
          >
            {SHAPES[k].label}
          </button>
        ))}
      </div>

      <div style={{ display: "flex", gap: 10, marginBottom: 20 }}>
        <button className={`ss-btn mode-btn${mode === "solo" ? " active" : ""}`} onClick={() => { setMode("solo"); handleRetry(); }}>SOLO</button>
        <button className={`ss-btn mode-btn${mode === "duel" ? " active" : ""}`} onClick={() => { setMode("duel"); handleRetry(); }}>2-PLAYER DUEL</button>
      </div>

      {labelText && (
        <div style={{
          fontFamily: "'Share Tech Mono', monospace",
          fontSize: 18,
          letterSpacing: "0.15em",
          color: "#00ff96",
          textShadow: "0 0 16px #00ff9688",
          marginBottom: 12,
        }}>
          {labelText}
        </div>
      )}

      <div style={{ fontSize: 10, letterSpacing: "0.15em", color: "#2a6a7a", marginBottom: 6 }}>
        {canvasLabel()}
      </div>

      <div className="canvas-wrap">
        <canvas
          ref={canvasRef}
          width={CANVAS_SIZE}
          height={CANVAS_SIZE}
          style={{
            width: DISPLAY_SIZE,
            height: "auto",
            cursor: phase === "drawing" ? "crosshair" : "default",
          }}
          onMouseDown={onPointerDown}
          onMouseMove={onPointerMove}
          onMouseUp={onPointerUp}
          onMouseLeave={onPointerUp}
          onTouchStart={onPointerDown}
          onTouchMove={onPointerMove}
          onTouchEnd={onPointerUp}
        />
        {phase === "result" && displayResult && (
          <div className="score-pill">{displayResult.score} / 100</div>
        )}
      </div>

      <div style={{ display: "flex", gap: 10, marginTop: 18, flexWrap: "wrap", justifyContent: "center" }}>
        {phase === "drawing" && (
          <button className="ss-btn action" onClick={handleScoreIt}>SCORE IT</button>
        )}
        {phase === "p2turn" && (
          <button className="ss-btn action cyan" onClick={handlePlayer2Turn}>PLAYER 2 TURN</button>
        )}
        {(phase === "result" || phase === "p2turn") && (
          <>
            <button className="ss-btn action cyan" onClick={handleRetry}>RETRY</button>
            <button className="ss-btn action" onClick={handleNextShape}>NEXT SHAPE</button>
          </>
        )}
      </div>

      {phase === "result" && displayResult && (
        <div style={{
          marginTop: 16,
          fontFamily: "'Share Tech Mono', monospace",
          fontSize: 11,
          color: "#2a6a7a",
          letterSpacing: "0.1em",
          textAlign: "center",
        }}>
          RMS ERROR: {displayResult.E.toFixed(4)} · COVERAGE PENALTY: {(displayResult.missingFraction * COVERAGE_WEIGHT).toFixed(4)}
        </div>
      )}

      {mode === "duel" && phase === "result" && scores.p1 !== null && scores.p2 !== null && (
        <div style={{ display: "flex", gap: 24, marginTop: 12 }}>
          {[["P1", scores.p1], ["P2", scores.p2]].map(([label, sc]) => (
            <div key={label} style={{
              fontFamily: "'Share Tech Mono', monospace",
              fontSize: 13,
              color: sc > (label === "P1" ? scores.p2 : scores.p1) ? "#00ff96" : "#4a9aaa",
              letterSpacing: "0.12em",
            }}>
              {label}: {sc}
            </div>
          ))}
        </div>
      )}
    </div>
    </div>
  );
}