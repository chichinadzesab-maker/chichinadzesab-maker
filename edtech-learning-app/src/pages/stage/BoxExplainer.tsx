import HeroMathViz from "@/components/HeroMathViz";
import StageShell from "./StageShell";

const STAGES = [
  { label:"Explainer", href:"/stereometry/box/explainer" },
  { label:"Problem",   href:"/stereometry/box/problem" },
  { label:"Game",      href:"/stereometry/box/game" },
];

const TERMS = [
  { sym:"a",             label:"Edge",          formula:"a, b, c",       def:"The three distinct edge lengths of a rectangular box." },
  { sym:"d_f",           label:"Face diagonal", formula:"d_f = √(a²+b²)",def:"The diagonal of any rectangular face — crosses through the face." },
  { sym:"d",             label:"Space diagonal", formula:"d = √(a²+b²+c²)",def:"The diagonal through the interior — longest line inside the box." },
];

export default function BoxExplainer() {
  return (
    <StageShell
      breadcrumb="/geometry"
      code="GEO · 02"
      topic="The Box"
      stages={STAGES}
      currentStage={0}
    >
      <div className="max-w-6xl mx-auto px-6 py-12 grid grid-cols-1 lg:grid-cols-2 gap-12 items-start">

        {/* Left: animated viz */}
        <HeroMathViz />

        {/* Right: definitions */}
        <div>
          <h2 className="text-2xl font-black text-[#1A1A1A] mb-2">What you're looking at</h2>
          <p className="text-[#666] text-sm leading-relaxed mb-7">
            A rectangular box with edges a, b, c. Two kinds of diagonal live inside it —
            one flat on a face, one slicing through the middle of everything.
          </p>

          <div className="flex flex-col gap-4">
            {TERMS.map(({ sym, label, formula, def }) => (
              <div key={sym} className="bg-white border-2 border-[#1A1A1A] rounded-xl card-shadow-sm p-5">
                <div className="flex items-start justify-between gap-4 mb-2">
                  <span className="font-black text-[#1A1A1A]">{label}</span>
                  <div className="hand text-2xl text-[#1A1A1A] leading-none shrink-0">{formula}</div>
                </div>
                <p className="text-sm text-[#666] leading-relaxed">{def}</p>
              </div>
            ))}
          </div>

          <div className="mt-8 bg-[#0F0F1A] border-2 border-[#1A1A1A] rounded-xl p-5">
            <p className="text-[10px] font-mono uppercase tracking-widest text-[#F5A623] mb-2">Key Insight</p>
            <p className="text-white text-sm leading-relaxed">
              The space diagonal formula is just three applications of Pythagoras chained together —
              first across the base, then up through the height.
            </p>
            <div className="hand text-3xl text-[#F5A623] mt-3">d² = a² + b² + c²</div>
          </div>
        </div>
      </div>
    </StageShell>
  );
}
