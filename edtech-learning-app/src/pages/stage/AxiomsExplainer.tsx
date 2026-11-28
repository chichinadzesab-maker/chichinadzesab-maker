import StageShell from "./StageShell";
import { AxiomsIllustration } from "@/components/Illustrations";

const TERMS = [
  { name:"Point",  sym:"P",  def:"A location. No size, no dimension." },
  { name:"Line",   sym:"ℓ",  def:"A straight path with no endpoints, extending infinitely in both directions." },
  { name:"Plane",  sym:"π",  def:"A flat surface with no thickness, extending infinitely in all directions." },
  { name:"Axiom",  sym:"⊢",  def:"A statement taken as true without proof — the rules space must obey." },
];

export default function AxiomsExplainer() {
  return (
    <StageShell
      breadcrumb="/geometry"
      code="GEO · 01"
      topic="Axioms"
      stages={[{ label:"Explainer", href:"" }]}
      currentStage={0}
    >
      <div className="max-w-6xl mx-auto px-6 py-12 grid grid-cols-1 lg:grid-cols-2 gap-12">

        {/* Left: interactive illustration */}
        <div className="flex flex-col gap-6">
          <div className="bg-white border-2 border-[#1A1A1A] rounded-2xl card-shadow overflow-hidden">
            <div className="flex items-center justify-between px-5 py-3 border-b-2 border-[#1A1A1A]">
              <span className="text-[10px] font-mono uppercase tracking-widest text-[#888]">Explainer · Axioms</span>
              <div className="flex gap-1.5">
                <span className="w-3 h-3 rounded-full bg-[#F5A623] border border-[#D4891A]" />
                <span className="w-3 h-3 rounded-full bg-[#EF4444]" />
              </div>
            </div>
            <div className="p-8 h-64 flex items-center justify-center bg-[#FAFAF8]">
              <div className="w-full h-full">
                <AxiomsIllustration />
              </div>
            </div>
            <div className="px-6 py-4 border-t-2 border-[#1A1A1A] bg-[#FAFAF8]">
              <div className="hand text-xl text-[#1A1A1A]">
                Two distinct lines meet in at most one point.
              </div>
            </div>
          </div>

          <div className="bg-white border-2 border-[#1A1A1A] rounded-2xl card-shadow p-6">
            <h3 className="text-sm font-black text-[#1A1A1A] uppercase tracking-wider mb-4">Core Axioms of Geometry</h3>
            <ul className="space-y-3">
              {["Through any two points, there is exactly one line.",
                "A line contains at least two points.",
                "Through any three non-collinear points, there is exactly one plane.",
                "If two points lie in a plane, the line through them lies in that plane.",
              ].map((a, i) => (
                <li key={i} className="flex gap-3 text-sm text-[#444] leading-relaxed">
                  <span className="font-mono text-[#F5A623] font-bold shrink-0 mt-0.5">{i+1}.</span>
                  <span>{a}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>

        {/* Right: definitions */}
        <div className="flex flex-col gap-4">
          <h2 className="text-2xl font-black text-[#1A1A1A]">What you're looking at</h2>
          <p className="text-[#666] text-sm leading-relaxed mb-2">
            Two lines crossing at a single point P. Move either line — the intersection moves with it.
            These are the building blocks of all geometry.
          </p>
          {TERMS.map(({ name, sym, def }) => (
            <div key={name} className="bg-[#FAFAF8] border-2 border-[#E5DDD0] rounded-xl p-5 flex gap-4">
              <div className="hand text-3xl text-[#F5A623] w-10 shrink-0">{sym}</div>
              <div>
                <div className="font-black text-[#1A1A1A] mb-1">{name}</div>
                <div className="text-sm text-[#666] leading-relaxed">{def}</div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </StageShell>
  );
}
