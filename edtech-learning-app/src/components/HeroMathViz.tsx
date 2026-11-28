import { useState, useEffect, useRef } from "react";

type Vec3 = [number, number, number];

const VERTS: Vec3[] = [
  [-1,-1,-1],[1,-1,-1],[1,1,-1],[-1,1,-1],   // back (indices 0-3)
  [-1,-1, 1],[1,-1, 1],[1,1, 1],[-1,1, 1],   // front (indices 4-7)
];

const EDGES: [number,number][] = [
  [0,1],[1,2],[2,3],[3,0], // back face
  [4,5],[5,6],[6,7],[7,4], // front face
  [0,4],[1,5],[2,6],[3,7], // connectors
];

// Face diagonal on bottom face (v3→v6): (-1,1,-1)→(1,1,1)
// Space diagonal (v0→v6): (-1,-1,-1)→(1,1,1)
const FACE_DIAG: [number,number] = [3, 6];
const SPACE_DIAG: [number,number] = [0, 6];

const TILT = 0.35; // fixed X-axis tilt (radians)
const W = 300, H = 220, CX = W / 2, CY = H / 2, SCALE = 72;

function transform(v: Vec3, ry: number): Vec3 {
  let [x, y, z] = v;
  const cy = Math.cos(ry), sy = Math.sin(ry);
  [x, z] = [x*cy - z*sy, x*sy + z*cy];
  const cx = Math.cos(TILT), sx = Math.sin(TILT);
  [y, z] = [y*cx - z*sx, y*sx + z*cx];
  return [x, y, z];
}

function project(v: Vec3) {
  const [x, y, z] = v;
  const d = 3.8;
  const p = d / (d + z + 2);
  return { x: CX + x * SCALE * p, y: CY + y * SCALE * p, z };
}

export default function HeroMathViz() {
  const [angle, setAngle] = useState(0.4);
  const rafRef = useRef<number | null>(null);
  const prevRef = useRef<number | null>(null);

  useEffect(() => {
    const tick = (t: number) => {
      if (prevRef.current !== null) {
        setAngle(a => a + (t - prevRef.current!) * 0.00038);
      }
      prevRef.current = t;
      rafRef.current = requestAnimationFrame(tick);
    };
    rafRef.current = requestAnimationFrame(tick);
    return () => { if (rafRef.current) cancelAnimationFrame(rafRef.current); };
  }, []);

  const transformed = VERTS.map(v => transform(v, angle));
  const pts = transformed.map(project);

  const sortedEdges = [...EDGES]
    .map(([a, b]) => ({ a, b, z: (pts[a].z + pts[b].z) / 2 }))
    .sort((x, y) => x.z - y.z);

  return (
    <div className="w-full max-w-lg bg-white border-2 border-[#1A1A1A] rounded-2xl overflow-hidden" style={{ boxShadow: "6px 6px 0 #1A1A1A" }}>
      {/* Header bar */}
      <div className="flex items-center justify-between px-5 py-3 border-b-2 border-[#1A1A1A]">
        <span className="text-[10px] font-mono font-semibold uppercase tracking-widest text-[#888]">
          Explainer · The Box
        </span>
        <div className="flex gap-1.5">
          <span className="w-3 h-3 rounded-full bg-[#F5A623] border border-[#D4891A]" />
          <span className="w-3 h-3 rounded-full bg-[#EF4444] border border-[#C53030]" />
        </div>
      </div>

      {/* 3-D cube SVG */}
      <div className="bg-[#FAFAF8] flex items-center justify-center select-none">
        <svg width={W} height={H} viewBox={`0 0 ${W} ${H}`}>
          {/* Regular edges — back ones dashed/faded */}
          {sortedEdges.map(({ a, b, z }) => {
            const back = z < 0;
            return (
              <line
                key={`e${a}-${b}`}
                x1={pts[a].x} y1={pts[a].y}
                x2={pts[b].x} y2={pts[b].y}
                stroke="#1A1A1A"
                strokeWidth={back ? 1.3 : 2.2}
                strokeDasharray={back ? "4 3" : undefined}
                strokeOpacity={back ? 0.3 : 1}
                strokeLinecap="round"
              />
            );
          })}

          {/* Face diagonal — amber */}
          <line
            x1={pts[FACE_DIAG[0]].x} y1={pts[FACE_DIAG[0]].y}
            x2={pts[FACE_DIAG[1]].x} y2={pts[FACE_DIAG[1]].y}
            stroke="#F5A623" strokeWidth={3} strokeLinecap="round"
          />

          {/* Space diagonal — green */}
          <line
            x1={pts[SPACE_DIAG[0]].x} y1={pts[SPACE_DIAG[0]].y}
            x2={pts[SPACE_DIAG[1]].x} y2={pts[SPACE_DIAG[1]].y}
            stroke="#22C55E" strokeWidth={3} strokeLinecap="round"
          />

          {/* Vertex dots */}
          {pts.map((pt, i) => (
            <circle
              key={`v${i}`}
              cx={pt.x} cy={pt.y}
              r={pt.z > 0 ? 5 : 3.5}
              fill="white"
              stroke="#1A1A1A"
              strokeWidth={pt.z > 0 ? 2.2 : 1.5}
            />
          ))}
        </svg>
      </div>

      {/* Footer — legend + formula */}
      <div className="px-5 py-4 border-t-2 border-[#1A1A1A] bg-[#FAFAF8]">
        <div className="flex items-center gap-5 mb-3">
          <span className="flex items-center gap-2 text-[10px] font-mono uppercase tracking-widest text-[#777]">
            <span className="inline-block w-7 h-1.5 rounded-full bg-[#F5A623]" />
            Face
          </span>
          <span className="flex items-center gap-2 text-[10px] font-mono uppercase tracking-widest text-[#777]">
            <span className="inline-block w-7 h-1.5 rounded-full bg-[#22C55E]" />
            Space
          </span>
          <span className="text-[10px] font-mono uppercase tracking-widest text-[#777]">
            Drag to Rotate
          </span>
        </div>
        {/* Handwritten formula */}
        <div className="hand text-[1.7rem] text-[#1A1A1A] leading-none tracking-wide">
          d = √(a² + b² + c²)
        </div>
      </div>
    </div>
  );
}
