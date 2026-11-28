import StageShell from "./StageShell";
import { PyramidIllustration } from "@/components/Illustrations";

const STAGES = [
  { label:"Explainer", href:"/stereometry/pyramid/explainer" },
  { label:"Problem",   href:"/stereometry/pyramid/problem" },
];

const TERMS = [
  { sym:"A",  name:"Apex",         formula:"h = slant altitude · cos θ",  def:"The single vertex at the top. All lateral edges meet here." },
  { sym:"h",  name:"Height",       formula:"h = √(d_base² − r²)",         def:"The perpendicular distance from apex to base. Always hits the centre." },
  { sym:"l",  name:"Slant height", formula:"l = √(h² + r²)",              def:"Distance from apex to midpoint of a base edge. Used in surface area." },
  { sym:"V",  name:"Volume",       formula:"V = ⅓ · A_base · h",          def:"One-third of the prism with the same base and height." },
];

export default function PyramidExplainer() {
  return (
    <StageShell
      breadcrumb="/geometry"
      code="GEO · 03"
      topic="The Pyramid"
      stages={STAGES}
      currentStage={0}
    >
      <div className="max-w-6xl mx-auto px-6 py-12 grid grid-cols-1 lg:grid-cols-2 gap-12 items-start">
        {/* Left */}
        <div className="flex flex-col gap-6">
          <div className="bg-white border-2 border-[#1A1A1A] rounded-2xl card-shadow overflow-hidden">
            <div className="flex items-center justify-between px-5 py-3 border-b-2 border-[#1A1A1A]">
              <span className="text-[10px] font-mono uppercase tracking-widest text-[#888]">Explainer · The Pyramid</span>
              <div className="flex gap-1.5">
                <span className="w-3 h-3 rounded-full bg-[#F5A623] border border-[#D4891A]" />
                <span className="w-3 h-3 rounded-full bg-[#EF4444]" />
              </div>
            </div>
            <div className="p-8 h-64 flex items-center justify-center bg-[#FAFAF8]">
              <PyramidIllustration />
            </div>
            <div className="px-6 py-4 border-t-2 border-[#1A1A1A] bg-[#FAFAF8]">
              <div className="hand text-2xl text-[#1A1A1A]">V = ⅓ · A · h</div>
            </div>
          </div>

          <div className="bg-[#0F0F1A] border-2 border-[#1A1A1A] rounded-xl p-5">
            <p className="text-[10px] font-mono uppercase tracking-widest text-[#F5A623] mb-2">Key Insight</p>
            <p className="text-[#999] text-sm leading-relaxed">
              Three identical pyramids fill one rectangular prism of the same base and height.
              That's why the⅓ appears in the volume formula — it's not arbitrary, it's geometric.
            </p>
          </div>
        </div>

        {/* Right */}
        <div>
          <h2 className="text-2xl font-black text-[#1A1A1A] mb-2">What you're looking at</h2>
          <p className="text-[#666] text-sm leading-relaxed mb-7">
            A square pyramid. The dashed lines are hidden edges — the back base edges and the height line from apex to centre.
          </p>
          <div className="flex flex-col gap-4">
            {TERMS.map(({ sym, name, formula, def }) => (
              <div key={sym} className="bg-white border-2 border-[#1A1A1A] rounded-xl card-shadow-sm p-5">
                <div className="flex items-start justify-between gap-4 mb-2">
                  <span className="font-black text-[#1A1A1A]">{name}</span>
                  <div className="hand text-xl text-[#F5A623] leading-none shrink-0">{formula}</div>
                </div>
                <p className="text-sm text-[#666] leading-relaxed">{def}</p>
              </div>
            ))}
          </div>
        </div>
      </div>
    </StageShell>
  );
}
